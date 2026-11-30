// Caricamento immagini: ogni foto viene convertita in WebP in più larghezze (480, 960, 1600, 2400 px)
// così il sito scarica solo la dimensione che serve al dispositivo.
import sharp from "sharp";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { db, getMedia } from "./db.js";
import { UPLOADS_DIR } from "./paths.js";

const WIDTHS = [480, 960, 1600, 2400];
const ALLOWED = new Set(["jpeg", "png", "webp", "gif", "avif", "tiff", "heif"]);

export async function saveUpload(file) {
  const img = sharp(file.buffer, { failOn: "error" }).rotate(); // rotate(): rispetta l'orientamento EXIF
  const meta = await img.metadata();
  if (!ALLOWED.has(meta.format)) throw new Error("Formato non supportato. Usa JPG, PNG, WebP, GIF o AVIF.");
  const folder = `${new Date().toISOString().slice(0, 7)}-${randomBytes(5).toString("hex")}`;
  const dir = path.join(UPLOADS_DIR, folder);
  mkdirSync(dir, { recursive: true });

  const rotated = meta.orientation >= 5; // larghezza e altezza scambiate
  const origW = rotated ? meta.height : meta.width;
  const origH = rotated ? meta.width : meta.height;
  const sizes = WIDTHS.filter((w) => w < origW);
  if (!sizes.length || origW <= 2400) sizes.push(Math.min(origW, 2400));
  const uniq = [...new Set(sizes)].sort((a, b) => a - b);
  for (const w of uniq) {
    await sharp(file.buffer).rotate().resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80, effort: 5 }).toFile(path.join(dir, `${w}.webp`));
  }
  const name = path.basename(file.originalname || "immagine").slice(0, 200);
  const alt = name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim();
  const r = db.prepare("INSERT INTO media(name, folder, alt, width, height, sizes) VALUES(?, ?, ?, ?, ?, ?)")
    .run(name, folder, alt, origW, origH, JSON.stringify(uniq));
  return getMedia(Number(r.lastInsertRowid));
}

export function deleteMedia(id) {
  const m = getMedia(id);
  if (!m) return false;
  db.prepare("DELETE FROM media WHERE id = ?").run(id);
  if (/^[\w-]+$/.test(m.folder)) rmSync(path.join(UPLOADS_DIR, m.folder), { recursive: true, force: true });
  return true;
}

// Dove viene usata un'immagine (per avvisare prima di cancellarla)
export function mediaUsage(id) {
  const used = [];
  const needle = new RegExp(`"(image|ogImage)":\\s*"?${id}"?[,}]`);
  for (const b of db.prepare("SELECT b.data, p.title FROM blocks b JOIN pages p ON p.id = b.page_id").all())
    if (needle.test(b.data)) used.push(b.title);
  for (const p of db.prepare("SELECT title FROM pages WHERE og_image = ?").all(id)) used.push(p.title);
  return [...new Set(used)];
}
