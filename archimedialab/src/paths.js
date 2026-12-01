import { fileURLToPath } from "node:url";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// I dati (database e immagini caricate) possono stare fuori dal codice: variabile DATA_DIR
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, "data"));
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
// documenti caricati dal pannello (PDF): pubblicati su /documenti/
export const DOCS_DIR = path.join(DATA_DIR, "documenti");
export const PUBLIC_DIR = path.resolve(process.env.PUBLIC_DIR || path.join(ROOT, "public"));
export const ASSETS_DIR = path.join(ROOT, "assets");
export const ADMIN_DIR = path.join(ROOT, "admin");
