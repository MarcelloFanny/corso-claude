// Database SQLite (incluso in Node.js): pagine, blocchi, immagini, impostazioni, utenti, messaggi.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { DATA_DIR } from "./paths.js";

mkdirSync(DATA_DIR, { recursive: true });
export const db = new DatabaseSync(`${DATA_DIR}/cms.db`);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,            -- '' = home page
  meta_title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  og_image INTEGER,                     -- id immagine
  status TEXT NOT NULL DEFAULT 'draft', -- 'published' | 'draft'
  noindex INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS blocks (
  id INTEGER PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS blocks_page ON blocks(page_id, position);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,          -- nome originale del file
  folder TEXT NOT NULL,        -- cartella dentro data/uploads
  alt TEXT DEFAULT '',
  width INTEGER, height INTEGER,
  sizes TEXT NOT NULL DEFAULT '[]', -- larghezze WebP generate
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, name TEXT, email TEXT, services TEXT, body TEXT,
  page TEXT, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);
// indirizzi richiesti ma non trovati (404): servono a scoprire i vecchi link da reindirizzare
db.exec(`CREATE TABLE IF NOT EXISTS not_found (
  path TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, first_seen TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen TEXT NOT NULL DEFAULT (datetime('now')), referrer TEXT DEFAULT '', bot INTEGER NOT NULL DEFAULT 0, ignored INTEGER NOT NULL DEFAULT 0
)`);
// colonna aggiunta in seguito: identificativo dei messaggi importati dall'hosting
if (!db.prepare("PRAGMA table_info(messages)").all().some((c) => c.name === "ext_id")) db.exec("ALTER TABLE messages ADD COLUMN ext_id TEXT");

// ---------- impostazioni (oggetto JSON unico) ----------
export function getSettings() {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get();
  return row ? JSON.parse(row.value) : {};
}
export function saveSettings(obj) {
  db.prepare("INSERT INTO settings(key, value) VALUES('site', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .run(JSON.stringify(obj));
}
export function getMeta(key) {
  return db.prepare("SELECT value FROM settings WHERE key = ?").get(key)?.value ?? null;
}
export function setMeta(key, value) {
  db.prepare("INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, String(value));
}
export const markChanged = () => setMeta("changed_at", Date.now());

// ---------- pagine e blocchi ----------
export const listPages = () => db.prepare("SELECT * FROM pages ORDER BY position, id").all();
export const getPage = (id) => db.prepare("SELECT * FROM pages WHERE id = ?").get(id);
export const getBlocks = (pageId) =>
  db.prepare("SELECT * FROM blocks WHERE page_id = ? ORDER BY position, id").all(pageId)
    .map((b) => ({ ...b, data: JSON.parse(b.data), visible: !!b.visible }));

export const listMedia = () => db.prepare("SELECT * FROM media ORDER BY id DESC").all()
  .map((m) => ({ ...m, sizes: JSON.parse(m.sizes) }));
export const getMedia = (id) => {
  const m = db.prepare("SELECT * FROM media WHERE id = ?").get(id);
  return m ? { ...m, sizes: JSON.parse(m.sizes) } : null;
};
