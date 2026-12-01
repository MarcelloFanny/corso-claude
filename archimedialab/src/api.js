// API del pannello di amministrazione (tutte protette da login).
import express from "express";
import multer from "multer";
import { db, listPages, getPage, getBlocks, listMedia, getMedia, getSettings, saveSettings, getMeta, setMeta, markChanged } from "./db.js";
import { BLOCKS, SETTINGS_FIELDS, PAGE_FIELDS } from "./blocks.js";
import { saveUpload, deleteMedia, mediaUsage } from "./media.js";
import { publish } from "./build.js";
import { ftpConfig, SITE_MODE } from "./target.js";
import { uploadSite, downloadMessages, downloadNotFound } from "./ftp.js";
import { normPath, findRedirect, redirectList } from "./redirects.js";
import { pagePath } from "./render.js";
import { MAINTENANCE_FILE } from "./maintenance.js";
import { PUBLIC_DIR, DOCS_DIR } from "./paths.js";
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { login, logout, currentUser, requireUser, userCount, upsertUser, verifyPassword } from "./auth.js";

export const api = express.Router();
api.use(express.json({ limit: "2mb" }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 20 } });

const slugify = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9/]+/g, "-").replace(/\/+/g, "/").replace(/^[-/]+|[-/]+$/g, "").slice(0, 120);
const RESERVED = new Set(["admin", "api", "assets", "media", "documenti", "404"]);
const touchPage = (id) => { db.prepare("UPDATE pages SET updated_at = datetime('now') WHERE id = ?").run(id); markChanged(); };
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

// ---------- accesso ----------
api.get("/sessione", (req, res) => res.json({ user: currentUser(req), setup: userCount() === 0 }));
api.post("/login", (req, res) => {
  if (req.headers["x-cms"] !== "1") return bad(res, "Richiesta non consentita.", 403);
  const r = login(req, res, req.body.email, req.body.password);
  r.ok ? res.json({ user: { email: r.email } }) : bad(res, r.error, r.status);
});
api.post("/logout", (req, res) => { logout(req, res); res.json({ ok: true }); });

api.use(requireUser);

api.post("/password", (req, res) => {
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!verifyPassword(String(req.body.current || ""), u.password_hash)) return bad(res, "La password attuale non è corretta.");
  try { upsertUser(u.email, String(req.body.next || "")); res.json({ ok: true }); } catch (e) { bad(res, e.message); }
});

// ---------- schema dei blocchi e stato ----------
api.get("/schema", (req, res) => res.json({ blocks: BLOCKS, settings: SETTINGS_FIELDS, page: PAGE_FIELDS }));
api.get("/stato", (req, res) => {
  const changed = Number(getMeta("changed_at") || 0), published = Number(getMeta("published_at") || 0);
  res.json({ changed, published, pending: changed > published, unread: db.prepare("SELECT COUNT(*) n FROM messages WHERE read = 0").get().n,
    mode: SITE_MODE, ftp: !!ftpConfig(),
    // manutenzione: "online" = pubblicata ora; "impostata" = interruttore nelle Impostazioni
    maintenanceOnline: existsSync(path.join(PUBLIC_DIR, MAINTENANCE_FILE)), maintenanceSet: !!getSettings().maintenance });
});

// ---------- pagine ----------
api.get("/pagine", (req, res) => res.json(listPages().map((p) => ({ ...p, blocks: db.prepare("SELECT COUNT(*) n FROM blocks WHERE page_id = ?").get(p.id).n }))));
api.get("/pagine/:id", (req, res) => {
  const page = getPage(+req.params.id);
  page ? res.json({ page, blocks: getBlocks(page.id) }) : bad(res, "Pagina non trovata.", 404);
});
function cleanPage(body, id) {
  const slug = slugify(body.slug);
  if (RESERVED.has(slug.split("/")[0])) throw new Error(`L'indirizzo "${slug}" è riservato, scegline un altro.`);
  const clash = db.prepare("SELECT id FROM pages WHERE slug = ? AND id != ?").get(slug, id || 0);
  if (clash) throw new Error(slug ? `Esiste già una pagina con indirizzo /${slug}/.` : "Esiste già una home page.");
  return {
    title: String(body.title || "Senza titolo").slice(0, 200), slug,
    meta_title: String(body.meta_title || "").slice(0, 200), meta_description: String(body.meta_description || "").slice(0, 400),
    og_image: body.og_image ? Number(body.og_image) : null,
    status: body.status === "published" ? "published" : "draft", noindex: body.noindex ? 1 : 0,
  };
}
api.post("/pagine", (req, res) => {
  try {
    const p = cleanPage({ ...req.body, slug: req.body.slug ?? slugify(req.body.title) });
    const pos = db.prepare("SELECT COALESCE(MAX(position), 0) + 1 AS n FROM pages").get().n;
    const r = db.prepare("INSERT INTO pages(title, slug, meta_title, meta_description, og_image, status, noindex, position) VALUES(?,?,?,?,?,?,?,?)")
      .run(p.title, p.slug, p.meta_title, p.meta_description, p.og_image, p.status, p.noindex, pos);
    const id = Number(r.lastInsertRowid);
    // ogni nuova pagina parte con un'intestazione
    db.prepare("INSERT INTO blocks(page_id, type, position, data) VALUES(?, 'intro', 0, ?)").run(id, JSON.stringify({ kicker: "", title: p.title, lead: "" }));
    markChanged();
    res.json(getPage(id));
  } catch (e) { bad(res, e.message); }
});
api.put("/pagine/:id", (req, res) => {
  const id = +req.params.id;
  if (!getPage(id)) return bad(res, "Pagina non trovata.", 404);
  try {
    const p = cleanPage(req.body, id);
    db.prepare("UPDATE pages SET title=?, slug=?, meta_title=?, meta_description=?, og_image=?, status=?, noindex=? WHERE id=?")
      .run(p.title, p.slug, p.meta_title, p.meta_description, p.og_image, p.status, p.noindex, id);
    touchPage(id);
    res.json(getPage(id));
  } catch (e) { bad(res, e.message); }
});
api.delete("/pagine/:id", (req, res) => {
  const p = getPage(+req.params.id);
  if (!p) return bad(res, "Pagina non trovata.", 404);
  if (p.slug === "") return bad(res, "La home page non si può eliminare: puoi modificarne i blocchi.");
  db.prepare("DELETE FROM pages WHERE id = ?").run(p.id);
  markChanged();
  res.json({ ok: true });
});
api.post("/pagine/:id/duplica", (req, res) => {
  const p = getPage(+req.params.id);
  if (!p) return bad(res, "Pagina non trovata.", 404);
  let slug = `${p.slug || "home"}-copia`, n = 2;
  while (db.prepare("SELECT 1 FROM pages WHERE slug = ?").get(slug)) slug = `${p.slug || "home"}-copia-${n++}`;
  const r = db.prepare("INSERT INTO pages(title, slug, meta_title, meta_description, og_image, status, noindex, position) VALUES(?,?,?,?,?, 'draft', ?, ?)")
    .run(`${p.title} (copia)`, slug, p.meta_title, p.meta_description, p.og_image, p.noindex, p.position + 1);
  const id = Number(r.lastInsertRowid);
  for (const b of db.prepare("SELECT * FROM blocks WHERE page_id = ? ORDER BY position").all(p.id))
    db.prepare("INSERT INTO blocks(page_id, type, position, visible, data) VALUES(?,?,?,?,?)").run(id, b.type, b.position, b.visible, b.data);
  markChanged();
  res.json(getPage(id));
});
api.put("/ordine-pagine", (req, res) => {
  (req.body.ids || []).forEach((id, i) => db.prepare("UPDATE pages SET position = ? WHERE id = ?").run(i, +id));
  markChanged();
  res.json({ ok: true });
});

// ---------- blocchi ----------
function cleanData(type, data) {
  if (!BLOCKS[type]) throw new Error("Tipo di blocco sconosciuto.");
  const json = JSON.stringify(data && typeof data === "object" ? data : {});
  if (json.length > 500000) throw new Error("Contenuto troppo lungo.");
  return json;
}
api.post("/pagine/:id/blocchi", (req, res) => {
  const pageId = +req.params.id;
  if (!getPage(pageId)) return bad(res, "Pagina non trovata.", 404);
  try {
    const type = req.body.type;
    const data = cleanData(type, req.body.data ?? BLOCKS[type]?.defaults);
    const after = req.body.position ?? null;
    const blocks = getBlocks(pageId);
    const pos = after === null ? blocks.length : Math.max(0, Math.min(+after, blocks.length));
    db.prepare("UPDATE blocks SET position = position + 1 WHERE page_id = ? AND position >= ?").run(pageId, pos);
    const r = db.prepare("INSERT INTO blocks(page_id, type, position, data) VALUES(?,?,?,?)").run(pageId, type, pos, data);
    renumber(pageId); touchPage(pageId);
    res.json({ id: Number(r.lastInsertRowid) });
  } catch (e) { bad(res, e.message); }
});
api.put("/blocchi/:id", (req, res) => {
  const b = db.prepare("SELECT * FROM blocks WHERE id = ?").get(+req.params.id);
  if (!b) return bad(res, "Blocco non trovato.", 404);
  try {
    const data = req.body.data !== undefined ? cleanData(b.type, req.body.data) : b.data;
    const visible = req.body.visible !== undefined ? (req.body.visible ? 1 : 0) : b.visible;
    db.prepare("UPDATE blocks SET data = ?, visible = ? WHERE id = ?").run(data, visible, b.id);
    touchPage(b.page_id);
    res.json({ ok: true });
  } catch (e) { bad(res, e.message); }
});
api.delete("/blocchi/:id", (req, res) => {
  const b = db.prepare("SELECT * FROM blocks WHERE id = ?").get(+req.params.id);
  if (!b) return bad(res, "Blocco non trovato.", 404);
  db.prepare("DELETE FROM blocks WHERE id = ?").run(b.id);
  renumber(b.page_id); touchPage(b.page_id);
  res.json({ ok: true });
});
api.post("/blocchi/:id/duplica", (req, res) => {
  const b = db.prepare("SELECT * FROM blocks WHERE id = ?").get(+req.params.id);
  if (!b) return bad(res, "Blocco non trovato.", 404);
  db.prepare("UPDATE blocks SET position = position + 1 WHERE page_id = ? AND position > ?").run(b.page_id, b.position);
  const r = db.prepare("INSERT INTO blocks(page_id, type, position, visible, data) VALUES(?,?,?,?,?)").run(b.page_id, b.type, b.position + 1, b.visible, b.data);
  renumber(b.page_id); touchPage(b.page_id);
  res.json({ id: Number(r.lastInsertRowid) });
});
api.put("/pagine/:id/ordine", (req, res) => {
  const pageId = +req.params.id;
  (req.body.ids || []).forEach((id, i) => db.prepare("UPDATE blocks SET position = ? WHERE id = ? AND page_id = ?").run(i, +id, pageId));
  touchPage(pageId);
  res.json({ ok: true });
});
function renumber(pageId) {
  db.prepare("SELECT id FROM blocks WHERE page_id = ? ORDER BY position, id").all(pageId)
    .forEach((b, i) => db.prepare("UPDATE blocks SET position = ? WHERE id = ?").run(i, b.id));
}

// ---------- immagini ----------
api.get("/immagini", (req, res) => res.json(listMedia()));
api.post("/immagini", upload.array("file", 20), async (req, res) => {
  const done = [], errors = [];
  for (const f of req.files || []) {
    try { done.push(await saveUpload(f)); } catch (e) { errors.push(`${f.originalname}: ${e.message.includes("Formato") ? e.message : "file non leggibile come immagine."}`); }
  }
  if (done.length) markChanged();
  res.status(done.length ? 200 : 400).json({ media: done, errors, error: done.length ? undefined : errors.join(" ") || "Nessun file ricevuto." });
});
api.put("/immagini/:id", (req, res) => {
  if (!getMedia(+req.params.id)) return bad(res, "Immagine non trovata.", 404);
  db.prepare("UPDATE media SET alt = ? WHERE id = ?").run(String(req.body.alt || "").slice(0, 300), +req.params.id);
  markChanged();
  res.json(getMedia(+req.params.id));
});
api.get("/immagini/:id/uso", (req, res) => res.json({ pages: mediaUsage(+req.params.id) }));
api.delete("/immagini/:id", (req, res) => {
  deleteMedia(+req.params.id) ? (markChanged(), res.json({ ok: true })) : bad(res, "Immagine non trovata.", 404);
});

// ---------- documenti (PDF da scaricare, es. contratto hosting) ----------
const docName = (n) => {
  const base = String(n || "").replace(/\.pdf$/i, "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return base ? `${base}.pdf` : "";
};
const docUsage = (url) => db.prepare("SELECT DISTINCT p.title FROM blocks b JOIN pages p ON p.id = b.page_id WHERE b.data LIKE ?").all(`%${url}%`).map((r) => r.title);
api.get("/documenti", (req, res) => {
  if (!existsSync(DOCS_DIR)) return res.json([]);
  res.json(readdirSync(DOCS_DIR).filter((f) => f.endsWith(".pdf")).map((f) => {
    const st = statSync(path.join(DOCS_DIR, f));
    const url = `/documenti/${f}`;
    return { name: f, url, size: st.size, updated: st.mtime.toISOString(), usedIn: docUsage(url) };
  }).sort((a, b) => a.name.localeCompare(b.name)));
});
api.post("/documenti", upload.array("file", 20), (req, res) => {
  const done = [], errors = [];
  mkdirSync(DOCS_DIR, { recursive: true });
  for (const f of req.files || []) {
    const name = docName(f.originalname);
    if (!name || f.buffer.subarray(0, 5).toString("latin1") !== "%PDF-") { errors.push(`${f.originalname}: si possono caricare solo file PDF.`); continue; }
    writeFileSync(path.join(DOCS_DIR, name), f.buffer);
    done.push({ name, url: `/documenti/${name}` });
  }
  if (done.length) markChanged();
  res.status(done.length ? 200 : 400).json({ docs: done, errors, error: done.length ? undefined : errors.join(" ") || "Nessun file ricevuto." });
});
api.delete("/documenti/:name", (req, res) => {
  const name = docName(req.params.name);
  const file = path.join(DOCS_DIR, name);
  if (!name || !existsSync(file)) return bad(res, "Documento non trovato.", 404);
  unlinkSync(file);
  markChanged();
  res.json({ ok: true });
});

// ---------- impostazioni ----------
api.get("/impostazioni", (req, res) => res.json(getSettings()));
api.put("/impostazioni", (req, res) => {
  const allowed = new Set(SETTINGS_FIELDS.map((f) => f.name));
  const clean = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.has(k)));
  saveSettings({ ...getSettings(), ...clean });
  markChanged();
  res.json(getSettings());
});

// ---------- messaggi dal modulo contatti ----------
api.get("/messaggi", (req, res) => res.json(db.prepare("SELECT * FROM messages ORDER BY id DESC LIMIT 500").all()));
api.put("/messaggi/:id", (req, res) => { db.prepare("UPDATE messages SET read = ? WHERE id = ?").run(req.body.read ? 1 : 0, +req.params.id); res.json({ ok: true }); });
api.delete("/messaggi/:id", (req, res) => { db.prepare("DELETE FROM messages WHERE id = ?").run(+req.params.id); res.json({ ok: true }); });

// ---------- reindirizzamenti e indirizzi non trovati ----------
function resolvePath(raw) {
  const p = normPath(raw);
  const page = listPages().find((x) => x.status === "published" && normPath(pagePath(x)) === p);
  if (page) return { kind: "page", to: pagePath(page), title: page.title };
  const to = findRedirect(p);
  if (to) return { kind: "redirect", to };
  if (p.startsWith("/assets/") || p.startsWith("/media/") || ["/sitemap.xml", "/robots.txt"].includes(p)) return { kind: "file" };
  return { kind: "404" };
}
api.get("/reindirizzamenti", (req, res) => res.json(getSettings().redirects || []));
api.put("/reindirizzamenti", (req, res) => {
  const list = (Array.isArray(req.body) ? req.body : []).slice(0, 2000).map((r) => ({
    from: String(r.from || "").trim().slice(0, 300), to: String(r.to || "").trim().slice(0, 300),
  })).filter((r) => r.from && r.to);
  for (const r of list) {
    if (!r.from.startsWith("/")) return bad(res, `"${r.from}": il vecchio indirizzo deve iniziare con /`);
    if (/\*./.test(r.from)) return bad(res, `"${r.from}": l'asterisco va solo alla fine (es. /category/*)`);
  }
  saveSettings({ ...getSettings(), redirects: list });
  markChanged();
  res.json(list);
});
api.get("/verifica", (req, res) => res.json(resolvePath(req.query.path)));
api.get("/non-trovati", (req, res) => {
  const rows = db.prepare("SELECT * FROM not_found WHERE ignored = 0 ORDER BY count DESC, last_seen DESC LIMIT 500").all();
  res.json(rows.map((r) => ({ ...r, now: resolvePath(r.path) })));
});
api.post("/non-trovati/aggiorna", async (req, res) => {
  if (!ftpConfig()) return bad(res, "FTP non configurato.");
  try {
    const data = await downloadNotFound();
    const up = db.prepare(`INSERT INTO not_found(path, count, first_seen, last_seen, referrer, bot) VALUES(?,?,?,?,?,?)
      ON CONFLICT(path) DO UPDATE SET count = excluded.count, last_seen = excluded.last_seen, referrer = excluded.referrer, bot = excluded.bot`);
    let n = 0;
    for (const [p, v] of Object.entries(data)) {
      up.run(String(p).slice(0, 300), Number(v.count) || 1, String(v.first || "").slice(0, 19) || new Date().toISOString().slice(0, 19).replace("T", " "),
        String(v.last || "").slice(0, 19) || new Date().toISOString().slice(0, 19).replace("T", " "), String(v.ref || "").slice(0, 300), v.bot ? 1 : 0);
      n++;
    }
    res.json({ count: n });
  } catch (e) { bad(res, `Impossibile leggere il registro dall'hosting: ${e.message}`, 502); }
});
api.put("/non-trovati", (req, res) => {
  db.prepare("UPDATE not_found SET ignored = 1 WHERE path = ?").run(String(req.body.path || ""));
  res.json({ ok: true });
});

// ---------- pubblicazione ----------
api.post("/pubblica", async (req, res) => {
  let built;
  try { built = await publish(); } catch (e) { return bad(res, e.message, 500); }
  if (!ftpConfig()) return res.json(built);
  try {
    const up = await uploadSite();
    setMeta("uploaded_at", Date.now());
    res.json({ ...built, ...up, online: true });
  } catch (e) {
    console.error("Caricamento FTP:", e);
    bad(res, `Sito generato, ma il caricamento sull'hosting non è riuscito: ${e.message}. Riprova con Pubblica.`, 502);
  }
});

// messaggi arrivati dal modulo PHP sull'hosting
api.post("/messaggi/importa", async (req, res) => {
  if (!ftpConfig()) return bad(res, "FTP non configurato.");
  try {
    const rows = await downloadMessages();
    let added = 0;
    for (const m of rows) {
      const ext = `ext:${String(m.id).slice(0, 40)}`;
      if (db.prepare("SELECT 1 FROM messages WHERE ext_id = ?").get(ext)) continue;
      db.prepare("INSERT INTO messages(name, email, services, body, page, created_at, ext_id) VALUES(?,?,?,?,?,COALESCE(?, datetime('now')),?)")
        .run(String(m.name || "").slice(0, 200), String(m.email || "").slice(0, 200), String(m.services || "").slice(0, 500),
          String(m.body || "").slice(0, 5000), String(m.page || "").slice(0, 200), String(m.created_at || "").slice(0, 19) || null, ext);
      added++;
    }
    res.json({ added });
  } catch (e) { bad(res, `Impossibile leggere i messaggi dall'hosting: ${e.message}`, 502); }
});

api.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return bad(res, err.code === "LIMIT_FILE_SIZE" ? "Immagine troppo grande: massimo 20 MB." : "Caricamento non riuscito.");
  console.error(err);
  bad(res, "Errore del server.", 500);
});
