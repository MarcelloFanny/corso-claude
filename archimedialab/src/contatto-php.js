// Script PHP del modulo contatti per hosting PHP (Aruba): valida, blocca i bot, limita gli invii,
// salva la richiesta in _dati/messaggi.jsonl (protetta, letta dal pannello via FTP) e la invia per email.
const phpStr = (s) => `'${String(s ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

export function contactPhp(settings) {
  const to = settings.email || "";
  // Aruba consegna le email solo se il mittente è una casella del dominio ospitato: si usa la stessa casella di destinazione
  const from = process.env.CONTACT_FROM || to;
  const site = settings.siteName || "Sito";
  return `<?php
// Generato da ArchimediaLAB CMS a ogni pubblicazione: le modifiche fatte qui verrebbero sovrascritte.
declare(strict_types=1);
const DESTINATARIO = ${phpStr(to)};
const MITTENTE = ${phpStr(from)};
const SITO = ${phpStr(site)};
const DATI = __DIR__ . '/_dati';

$json = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
function rispondi(bool $ok, string $msg, string $pagina = '/'): void {
  global $json;
  if ($json) {
    http_response_code($ok ? 200 : 400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => $ok, 'message' => $msg], JSON_UNESCAPED_UNICODE);
  } else {
    $p = '/' . ltrim(preg_replace('~[^a-z0-9/\\-]~i', '', $pagina), '/');
    header('Location: ' . $p . '?' . ($ok ? 'inviato=1' : 'errore=1') . '#contatti', true, 303);
  }
  exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); exit; }
$pagina = substr((string)($_POST['pagina'] ?? '/'), 0, 200);
if (!empty($_POST['sito_web'])) rispondi(true, 'Grazie, ti risponderemo a breve.', $pagina); // campo trappola per i bot

if (!is_dir(DATI)) { @mkdir(DATI, 0750, true); }
if (!file_exists(DATI . '/.htaccess')) { @file_put_contents(DATI . '/.htaccess', "Require all denied\\nDeny from all\\n"); }

// massimo 5 invii all'ora per indirizzo
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$limiti = DATI . '/limiti.json';
$fh = @fopen($limiti, 'c+');
$ora = time(); $tutti = [];
if ($fh && flock($fh, LOCK_EX)) {
  $tutti = json_decode(stream_get_contents($fh) ?: '{}', true) ?: [];
  foreach ($tutti as $k => $v) { $tutti[$k] = array_values(array_filter($v, fn($t) => $ora - $t < 3600)); if (!$tutti[$k]) unset($tutti[$k]); }
  $chiave = hash('sha256', $ip);
  if (count($tutti[$chiave] ?? []) >= 5) { flock($fh, LOCK_UN); fclose($fh); rispondi(false, 'Hai inviato troppe richieste. Riprova più tardi o scrivici via email.', $pagina); }
  $tutti[$chiave][] = $ora;
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($tutti)); fflush($fh); flock($fh, LOCK_UN); fclose($fh);
}

$pulisci = fn($s, $n) => trim(mb_substr(str_replace(["\\r", "\\0"], '', (string)$s), 0, $n));
$nome = $pulisci($_POST['nome'] ?? '', 200);
$email = $pulisci($_POST['email'] ?? '', 200);
$testo = $pulisci($_POST['messaggio'] ?? '', 5000);
$servizi = $_POST['servizi'] ?? [];
$servizi = $pulisci(implode(', ', array_map('strval', is_array($servizi) ? $servizi : [$servizi])), 500);
if ($nome === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) rispondi(false, 'Controlla nome ed email e riprova.', $pagina);

$id = bin2hex(random_bytes(8));
$riga = ['id' => $id, 'name' => $nome, 'email' => $email, 'services' => $servizi, 'body' => $testo, 'page' => $pagina, 'created_at' => gmdate('Y-m-d H:i:s')];
@file_put_contents(DATI . '/messaggi.jsonl', json_encode($riga, JSON_UNESCAPED_UNICODE) . "\\n", FILE_APPEND | LOCK_EX);

if (DESTINATARIO !== '') {
  $oggetto = '=?UTF-8?B?' . base64_encode('Nuova richiesta dal sito: ' . str_replace("\\n", ' ', $nome)) . '?=';
  $corpo = "Nuova richiesta dal modulo contatti di " . SITO . "\\n\\n"
    . "Nome e azienda: $nome\\nEmail: $email\\n" . ($servizi !== '' ? "Interessato a: $servizi\\n" : '')
    . "Pagina: $pagina\\n\\n$testo\\n";
  $intestazioni = implode("\\r\\n", [
    'From: ' . SITO . ' <' . MITTENTE . '>',
    'Reply-To: ' . str_replace(["\\n", ','], '', $email),
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
  ]);
  @mail(DESTINATARIO, $oggetto, $corpo, $intestazioni, '-f' . MITTENTE);
}
rispondi(true, 'Grazie! Abbiamo ricevuto la richiesta e ti risponderemo a breve.', $pagina);
`;
}

// Pagina 404 per hosting PHP: registra l'indirizzo non trovato (per il pannello) e mostra la pagina 404 del sito.
export function notFoundPhp() {
  return `<?php
// Generato da ArchimediaLAB CMS.
http_response_code(404);
$dati = __DIR__ . '/_dati';
$uri = substr(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/', 0, 300);
$ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
// le scansioni automatiche (bot di attacco, file di sistema) non interessano
$rumore = preg_match('~\\.(env|git|sql|bak|ini|log|aspx?|jsp|cgi)$|/(wp-login|xmlrpc)\\.php$|^/(\\.|cgi-bin|phpmyadmin)~i', $uri);
if (!$rumore && is_dir($dati)) {
  $file = $dati . '/404.json';
  $fh = @fopen($file, 'c+');
  if ($fh && flock($fh, LOCK_EX)) {
    $tutti = json_decode(stream_get_contents($fh) ?: '{}', true) ?: [];
    $voce = $tutti[$uri] ?? ['count' => 0, 'first' => gmdate('Y-m-d H:i:s')];
    $voce['count']++;
    $voce['last'] = gmdate('Y-m-d H:i:s');
    $voce['ref'] = substr((string)($_SERVER['HTTP_REFERER'] ?? ($voce['ref'] ?? '')), 0, 300);
    $voce['bot'] = (bool)preg_match('~bot|crawl|spider|slurp~i', $ua);
    $tutti[$uri] = $voce;
    if (count($tutti) > 2000) { uasort($tutti, fn($a, $b) => strcmp($b['last'], $a['last'])); $tutti = array_slice($tutti, 0, 2000, true); }
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($tutti, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)); fflush($fh); flock($fh, LOCK_UN);
  }
  if ($fh) fclose($fh);
}
readfile(__DIR__ . '/404.html');
`;
}

// Script PHP dei moduli personalizzati (blocco "Modulo"): la definizione dei campi di ogni modulo pubblicato
// è incorporata nello script, così la validazione sull'hosting è la stessa del pannello.
export function formPhp(settings, forms) {
  const to = settings.email || "";
  const from = process.env.CONTACT_FROM || to;
  const site = settings.siteName || "Sito";
  const defs = Object.fromEntries(forms.map((f) => [String(f.id), f]));
  return `<?php
// Generato da ArchimediaLAB CMS a ogni pubblicazione: le modifiche fatte qui verrebbero sovrascritte.
declare(strict_types=1);
const DESTINATARIO = ${phpStr(to)};
const MITTENTE = ${phpStr(from)};
const SITO = ${phpStr(site)};
const DATI = __DIR__ . '/_dati';
$MODULI = json_decode(${phpStr(JSON.stringify(defs))}, true);

$json = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
$idModulo = preg_replace('~\\D~', '', (string)($_POST['modulo'] ?? ''));
function rispondi(bool $ok, string $msg, string $pagina = '/'): void {
  global $json, $idModulo;
  if ($json) {
    http_response_code($ok ? 200 : 400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => $ok, 'message' => $msg], JSON_UNESCAPED_UNICODE);
  } else {
    $p = '/' . ltrim(preg_replace('~[^a-z0-9/\\-]~i', '', $pagina), '/');
    header('Location: ' . $p . '?' . ($ok ? 'inviato=1' : 'errore=1') . '&modulo=' . $idModulo . '#modulo-' . $idModulo, true, 303);
  }
  exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); exit; }
$pagina = substr((string)($_POST['pagina'] ?? '/'), 0, 200);
$def = $MODULI[$idModulo] ?? null;
if (!$def) rispondi(false, 'Modulo non trovato: ricarica la pagina e riprova.', $pagina);
if (!empty($_POST['sito_web'])) rispondi(true, $def['success'], $pagina); // campo trappola per i bot

if (!is_dir(DATI)) { @mkdir(DATI, 0750, true); }
if (!file_exists(DATI . '/.htaccess')) { @file_put_contents(DATI . '/.htaccess', "Require all denied\\nDeny from all\\n"); }

// massimo 10 invii all'ora per indirizzo
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$fh = @fopen(DATI . '/limiti-moduli.json', 'c+');
$ora = time();
if ($fh && flock($fh, LOCK_EX)) {
  $tutti = json_decode(stream_get_contents($fh) ?: '{}', true) ?: [];
  foreach ($tutti as $k => $v) { $tutti[$k] = array_values(array_filter($v, fn($t) => $ora - $t < 3600)); if (!$tutti[$k]) unset($tutti[$k]); }
  $chiave = hash('sha256', $ip);
  if (count($tutti[$chiave] ?? []) >= 10) { flock($fh, LOCK_UN); fclose($fh); rispondi(false, 'Hai inviato troppe richieste. Riprova più tardi o scrivici via email.', $pagina); }
  $tutti[$chiave][] = $ora;
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($tutti)); fflush($fh); flock($fh, LOCK_UN); fclose($fh);
}

$pulisci = fn($s, $n) => trim(mb_substr(str_replace(["\\r", "\\0"], '', (string)$s), 0, $n));
$righe = []; $email = ''; $nome = ''; $sezione = null;
foreach ($def['fields'] as $f) {
  if ($f['type'] === 'sezione') { $sezione = $f['label']; continue; }
  if (empty($f['name'])) continue;
  $v = $_POST[$f['name']] ?? '';
  if ($f['type'] === 'scelta') {
    $v = implode(', ', array_values(array_filter(array_map('strval', is_array($v) ? $v : [$v]), fn($x) => in_array($x, $f['options'], true))));
  } elseif ($f['type'] === 'casella') {
    $v = $v ? 'Sì' : '';
  } else {
    $v = $pulisci(is_array($v) ? ($v[0] ?? '') : $v, $f['type'] === 'testo-lungo' ? 5000 : 300);
    if ($f['type'] === 'menu' && $v !== '' && !in_array($v, $f['options'], true)) $v = '';
  }
  if (!empty($f['required']) && $v === '') rispondi(false, 'Compila il campo obbligatorio "' . $f['label'] . '".', $pagina);
  if ($f['type'] === 'email' && $v !== '' && !filter_var($v, FILTER_VALIDATE_EMAIL)) rispondi(false, 'Controlla l\\'indirizzo email nel campo "' . $f['label'] . '".', $pagina);
  if ($f['type'] === 'email' && $v !== '' && $email === '') $email = $v;
  if ($f['type'] === 'testo' && $v !== '' && $nome === '') $nome = $v;
  if ($v === '') continue; // nel testo solo i campi compilati
  if ($sezione !== null) { $righe[] = "\\n— " . $sezione . " —"; $sezione = null; }
  $righe[] = $f['label'] . ': ' . $v;
}
if ($def['consent'] !== '' && empty($_POST['consenso'])) rispondi(false, 'Per inviare il modulo devi accettare le condizioni indicate in fondo.', $pagina);
$testo = trim(implode("\\n", $righe)) . ($def['consent'] !== '' ? "\\n\\nConsenso: accettato" : '');

$riga = ['id' => bin2hex(random_bytes(8)), 'name' => $nome !== '' ? $nome : $def['title'], 'email' => $email, 'services' => 'Modulo: ' . $def['title'], 'body' => $testo, 'page' => $pagina, 'created_at' => gmdate('Y-m-d H:i:s')];
@file_put_contents(DATI . '/messaggi.jsonl', json_encode($riga, JSON_UNESCAPED_UNICODE) . "\\n", FILE_APPEND | LOCK_EX);

if (DESTINATARIO !== '') {
  $oggetto = '=?UTF-8?B?' . base64_encode($def['subject'] . ($nome !== '' ? ' — ' . str_replace("\\n", ' ', $nome) : '')) . '?=';
  $corpo = $def['title'] . " — inviato dal sito " . SITO . "\\nPagina: $pagina\\n\\n$testo\\n";
  $intestazioni = ['From: ' . SITO . ' <' . MITTENTE . '>', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit'];
  if ($email !== '') $intestazioni[] = 'Reply-To: ' . str_replace(["\\n", ','], '', $email);
  @mail(DESTINATARIO, $oggetto, $corpo, implode("\\r\\n", $intestazioni), '-f' . MITTENTE);
}
rispondi(true, $def['success'], $pagina);
`;
}
