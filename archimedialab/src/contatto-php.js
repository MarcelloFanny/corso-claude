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
