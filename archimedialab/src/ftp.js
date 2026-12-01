// Caricamento del sito pubblicato su un hosting via FTP (es. Aruba).
// Carica solo i file cambiati (confronto con l'ultimo caricamento) e cancella solo i file che aveva caricato lui:
// tutto il resto presente sull'hosting (posta, altre cartelle, i messaggi del modulo) non viene mai toccato.
import { Client } from "basic-ftp";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { DATA_DIR, PUBLIC_DIR } from "./paths.js";
import { ftpConfig } from "./target.js";

const MANIFEST = path.join(DATA_DIR, "ftp-manifest.json");
const NEVER_DELETE = /^_dati\//; // dati scritti dall'hosting (messaggi del modulo)

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, base, out);
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out;
}
const sha = (file) => createHash("sha1").update(readFileSync(file)).digest("hex");

async function connect(cfg) {
  const client = new Client(60_000);
  await client.access({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, secure: cfg.secure,
    secureOptions: { servername: cfg.tlsName } });
  return client;
}

export async function uploadSite({ force = false } = {}) {
  const cfg = ftpConfig();
  if (!cfg) throw new Error("FTP non configurato: imposta FTP_HOST, FTP_USER, FTP_PASSWORD e FTP_DIR nel file .env.");
  const local = Object.fromEntries(walk(PUBLIC_DIR).map((f) => [f, sha(path.join(PUBLIC_DIR, f))]));
  const prev = !force && existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
  // ordine: prima risorse e immagini, poi .htaccess e PHP, per ultime le pagine HTML (mai pagine che puntano a file non ancora caricati)
  const rank = (f) => (f.endsWith(".html") ? 3 : /(^|\/)\.htaccess$|\.php$/.test(f) ? 2 : 1);
  const toUpload = Object.keys(local).filter((f) => local[f] !== prev[f]).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const toDelete = Object.keys(prev).filter((f) => !(f in local) && !NEVER_DELETE.test(f));

  const client = await connect(cfg);
  const done = { ...prev };
  try {
    for (const f of toUpload) {
      const remote = `${cfg.dir === "/" ? "" : cfg.dir}/${f}`;
      await client.ensureDir(path.posix.dirname(remote));
      await client.uploadFrom(path.join(PUBLIC_DIR, f), path.posix.basename(remote));
      done[f] = local[f];
    }
    for (const f of toDelete) {
      await client.remove(`${cfg.dir === "/" ? "" : cfg.dir}/${f}`, true).catch(() => {});
      delete done[f];
    }
  } finally {
    client.close();
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(MANIFEST, JSON.stringify(done)); // anche se si interrompe, al prossimo giro riparte da dove era arrivato
  }
  return { uploaded: toUpload.length, deleted: toDelete.length };
}

// Scarica i messaggi arrivati dal modulo contatti PHP (file _dati/messaggi.jsonl sull'hosting)
export async function downloadMessages() {
  const cfg = ftpConfig();
  if (!cfg) throw new Error("FTP non configurato.");
  const tmp = path.join(DATA_DIR, "messaggi-hosting.jsonl");
  const client = await connect(cfg);
  try {
    await client.downloadTo(tmp, `${cfg.dir === "/" ? "" : cfg.dir}/_dati/messaggi.jsonl`);
  } catch (e) {
    if (String(e.message).includes("550")) return []; // nessun messaggio ancora
    throw e;
  } finally { client.close(); }
  return readFileSync(tmp, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

// Scarica il registro degli indirizzi non trovati scritto da 404.php sull'hosting
export async function downloadNotFound() {
  const cfg = ftpConfig();
  if (!cfg) throw new Error("FTP non configurato.");
  const tmp = path.join(DATA_DIR, "404-hosting.json");
  const client = await connect(cfg);
  try {
    await client.downloadTo(tmp, `${cfg.dir === "/" ? "" : cfg.dir}/_dati/404.json`);
  } catch (e) {
    if (String(e.message).includes("550")) return {};
    throw e;
  } finally { client.close(); }
  try { return JSON.parse(readFileSync(tmp, "utf8")) || {}; } catch { return {}; }
}
