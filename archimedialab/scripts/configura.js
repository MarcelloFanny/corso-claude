// Configurazione guidata: crea il file .env, prova la connessione FTP con Aruba e crea l'utente del pannello.
// Uso: npm run configura   (si può rilanciare quando si vuole: propone i valori già salvati)
import { createInterface } from "node:readline";
import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import path from "node:path";
import { ROOT } from "../src/paths.js";

const ENV = path.join(ROOT, ".env");
const old = existsSync(ENV)
  ? Object.fromEntries(readFileSync(ENV, "utf8").split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]))
  : {};

// lettura delle risposte (la password non viene mostrata mentre si scrive)
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
let muted = false;
if (process.stdin.isTTY) rl._writeToOutput = function (s) { if (!muted || /\n|\r/.test(s)) rl.output.write(muted ? s.replace(/[^\r\n]/g, "") : s); };
const lines = [];
let waiter = null;
rl.on("line", (l) => (waiter ? (waiter(l), (waiter = null)) : lines.push(l)));
const readLine = () => new Promise((res) => (lines.length ? res(lines.shift()) : (waiter = res)));
async function ask(question, def = "", { secret = false } = {}) {
  const hint = def ? (secret ? " [già impostata, Invio per tenerla]" : ` [${def}]`) : "";
  process.stdout.write(`${question}${hint}: `);
  muted = secret;
  const a = (await readLine()).trim();
  muted = false;
  if (secret && process.stdin.isTTY) process.stdout.write("\n");
  return a || def;
}
const yes = (a) => /^(s|si|sì|y|yes)$/i.test(a);

console.log("\n=== Configurazione di ArchimediaLAB ===\n");
console.log("Dove verrà pubblicato il sito?");
console.log("  1) Su Aruba (o altro hosting PHP) - il pannello resta su questo computer");
console.log("  2) Su un server che esegue Node.js - pannello e sito sullo stesso server\n");
const mode = (await ask("Scegli 1 o 2", old.SITE_MODE === "aruba" || !old.SITE_MODE ? "1" : "2")) === "2" ? "node" : "aruba";

const env = { PORT: old.PORT || "3000" };
if (mode === "aruba") {
  env.SITE_MODE = "aruba";
  console.log("\nDati FTP di Aruba (pannello di controllo Aruba > Hosting Linux > Gestione FTP):");
  const hostIn = await ask("Server FTP", (old.FTP_HOST || "ftp.archimedialab.it") + (old.FTP_PORT && old.FTP_PORT !== "21" ? `:${old.FTP_PORT}` : ""));
  [env.FTP_HOST, env.FTP_PORT = "21"] = hostIn.replace(/^s?ftps?:\/\//i, "").replace(/\/.*$/, "").split(":");
  env.FTP_USER = await ask("Utente FTP", old.FTP_USER || "");
  env.FTP_PASSWORD = await ask("Password FTP", old.FTP_PASSWORD || "", { secret: true });
  env.FTP_DIR = await ask("Cartella del sito sull'hosting", old.FTP_DIR || "/www.archimedialab.it");
  env.FTP_SECURE = old.FTP_SECURE || "true";
  console.log("\nIl modulo contatti invia le email da una casella del vostro dominio (Aruba accetta solo quelle).");
  env.CONTACT_FROM = await ask("Casella mittente", old.CONTACT_FROM || "info@archimedialab.it");
} else {
  env.NODE_ENV = "production";
  env.TRUST_PROXY = await ask("C'è nginx o Apache davanti al sito? (s/n)", old.TRUST_PROXY === "0" ? "n" : "s").then((a) => (yes(a) ? "1" : "0"));
  env.DATA_DIR = await ask("Cartella per database e immagini", old.DATA_DIR || path.join(ROOT, "data"));
}
env.PORT = await ask("\nPorta del pannello su questo computer", env.PORT);

const body = `# Configurazione di ArchimediaLAB, creata da "npm run configura".
# Contiene dati riservati (password FTP): non inviarlo per email e non metterlo nel repository.
${Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n")}
`;
writeFileSync(ENV, body);
try { chmodSync(ENV, 0o600); } catch {}
console.log(`\n✔ Configurazione salvata in ${ENV}`);

// prova della connessione FTP
if (mode === "aruba" && env.FTP_USER && env.FTP_PASSWORD) {
  console.log("\nProvo la connessione FTP con l'hosting…");
  const { Client } = await import("basic-ftp");
  const tryConnect = async (secure, tlsName = env.FTP_HOST) => {
    const c = new Client(20_000);
    try {
      await c.access({ host: env.FTP_HOST, port: Number(env.FTP_PORT), user: env.FTP_USER, password: env.FTP_PASSWORD, secure, secureOptions: { servername: tlsName } });
      const list = await c.list(env.FTP_DIR);
      return { ok: true, list };
    } catch (e) { return { ok: false, error: e.message, root: await c.list("/").catch(() => null) }; } finally { c.close(); }
  };
  const save = () => {
    writeFileSync(ENV, `# Configurazione di ArchimediaLAB, creata da "npm run configura".\n# Contiene dati riservati (password FTP): non inviarlo per email e non metterlo nel repository.\n${Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n")}\n`);
    try { chmodSync(ENV, 0o600); } catch {}
  };
  delete env.FTP_TLS_NAME;
  let r = await tryConnect(true);
  // certificato intestato all'hosting (es. Aruba Business: arubabusiness.it): si verifica con quel nome
  const certName = !r.ok && (/altnames.*?DNS:\*?\.?([a-z0-9.-]+)/i.exec(r.error) || [])[1];
  if (certName) {
    const r2 = await tryConnect(true, certName);
    if (r2.ok || !/altnames/i.test(r2.error)) { r = r2; env.FTP_TLS_NAME = certName; env.FTP_SECURE = "true"; save(); console.log(`  (connessione cifrata verificata con il certificato dell'hosting: ${certName})`); }
  }
  if (!r.ok && !env.FTP_TLS_NAME && !/530|login|password|auth/i.test(r.error)) {
    const r2 = await tryConnect(false);
    if (r2.ok) { r = r2; env.FTP_SECURE = "false"; save(); console.log("  (il server non accetta FTP cifrato: uso FTP semplice, la password viaggia in chiaro)"); }
    else r = r2;
  }
  // cartella del sito inesistente: suggerisce quelle trovate nella radice (es. httpdocs su Plesk)
  if (!r.ok && /550|450|ENOENT|no such|non esistente/i.test(r.error) && r.root) {
    const dirs = r.root.filter((f) => f.isDirectory && !f.name.startsWith(".")).map((f) => `/${f.name}`);
    console.log(dirs.length ? `  Cartelle presenti sull'hosting: ${dirs.join(", ")}` : "  Sull'hosting non c'è ancora nessuna cartella del sito: verrà creata alla prima pubblicazione.");
  }
  const spiega = (e) =>
    /530|login|password|auth/i.test(e) ? "utente o password FTP non corretti"
    : /ENOTFOUND|EAI_AGAIN/i.test(e) ? `il server "${env.FTP_HOST}" non esiste o non è raggiungibile`
    : /ECONNREFUSED|ETIMEDOUT|timeout/i.test(e) ? "il server non risponde (controlla l'indirizzo o la connessione a internet)"
    : /550|450|ENOENT|no such|non esistente/i.test(e) ? `la cartella "${env.FTP_DIR}" non esiste sull'hosting`
    : e;
  if (!r.ok) r.error = spiega(r.error);
  if (r.ok) {
    const names = r.list.map((f) => f.name);
    console.log(`✔ Connessione riuscita. Nella cartella ${env.FTP_DIR} ci sono ${names.length} elementi.`);
    const old = names.filter((n) => !["assets", "media", "_dati", "index.html", "404.html", "404.php", "contatto.php", "robots.txt", "sitemap.xml", ".htaccess", ".", ".."].includes(n));
    if (old.length) console.log(`  Attenzione: ci sono file del vecchio sito (${old.slice(0, 6).join(", ")}${old.length > 6 ? ", …" : ""}).\n  Prima della prima pubblicazione fanne un backup e spostali (vedi la guida, passo 5).`);
  } else {
    console.log(`✘ Connessione non riuscita: ${r.error}`);
    console.log("  Controlla server, utente, password e cartella, poi rilancia: npm run configura");
  }
}

// utente del pannello
const { userCount, upsertUser } = await import("../src/auth.js");
if (userCount() === 0 || yes(await ask("\nVuoi creare un altro utente o cambiare una password? (s/n)", "n"))) {
  console.log("\nUtente per entrare nel pannello:");
  for (;;) {
    const email = await ask("Email (es. nome@archimedialab.it)");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { console.log("✘ Scrivi un indirizzo email completo, con @."); continue; }
    const pw = await ask("Password (almeno 10 caratteri)", "", { secret: true });
    try { upsertUser(email, pw); console.log(`✔ Utente pronto: ${email}`); break; } catch (e) { console.log(`✘ ${e.message}`); }
  }
}
rl.close();
console.log(`\nFatto. Avvia il pannello con "npm start" (o con il file "Avvia ArchimediaLAB") e apri http://localhost:${env.PORT}/admin\n`);
process.exit(0);
