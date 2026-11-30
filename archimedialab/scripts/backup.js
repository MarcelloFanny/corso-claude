// Backup completo: copia coerente del database (anche a server acceso) e delle immagini caricate.
// Uso: npm run backup            -> data/backup/AAAA-MM-GG_HHMM/
// Conserva gli ultimi 14 backup (BACKUP_KEEP per cambiarlo).
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { db } from "../src/db.js";
import { DATA_DIR, UPLOADS_DIR } from "../src/paths.js";

const root = process.env.BACKUP_DIR || path.join(DATA_DIR, "backup");
const stamp = new Date().toISOString().slice(0, 16).replace("T", "_").replace(":", "");
const dir = path.join(root, stamp);
mkdirSync(dir, { recursive: true });
db.exec(`VACUUM INTO '${path.join(dir, "cms.db").replace(/'/g, "''")}'`);
if (existsSync(UPLOADS_DIR)) cpSync(UPLOADS_DIR, path.join(dir, "uploads"), { recursive: true });

const keep = Number(process.env.BACKUP_KEEP || 14);
const all = readdirSync(root).filter((d) => /^\d{4}-\d{2}-\d{2}_\d{4}$/.test(d)).sort();
for (const old of all.slice(0, Math.max(0, all.length - keep))) rmSync(path.join(root, old), { recursive: true, force: true });
console.log(`Backup creato in ${dir}`);
