// ArchimediaLAB CMS: serve il sito pubblicato (public/), il pannello (/admin) e le API.
import express from "express";
import compression from "compression";
import { existsSync } from "node:fs";
import path from "node:path";
import { api } from "./src/api.js";
import { db, getPage, getBlocks, getSettings, listPages } from "./src/db.js";
import { renderPage } from "./src/render.js";
import { currentUser, userCount, upsertUser } from "./src/auth.js";
import { PUBLIC_DIR, ASSETS_DIR, ADMIN_DIR, UPLOADS_DIR, DOCS_DIR } from "./src/paths.js";
import { findForm, validateSubmission } from "./src/forms.js";
import { migrateForms } from "./src/form-pages.js";
import { seedIfEmpty } from "./src/seed.js";
import { migrateLegacy } from "./src/legacy.js";
import { migrateServices } from "./src/service-pages.js";
import { publish } from "./src/build.js";
import { findRedirect } from "./src/redirects.js";
import { MAINTENANCE_FILE } from "./src/maintenance.js";

seedIfEmpty();
migrateLegacy();
migrateServices();
migrateForms();
// primo avvio: utente creato dalle variabili d'ambiente (in alternativa: npm run crea-utente)
if (userCount() === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  upsertUser(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  console.log(`Utente amministratore creato: ${process.env.ADMIN_EMAIL}`);
}
if (!existsSync(path.join(PUBLIC_DIR, "index.html"))) await publish().catch((e) => console.error("Prima pubblicazione non riuscita:", e.message));

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY ? 1 : false);
app.use(compression());
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// ---------- API del pannello ----------
app.use("/api/admin", api);

// ---------- modulo contatti del sito ----------
const contactHits = new Map();
// torna solo a pagine di questo sito (mai a indirizzi esterni)
const backTo = (p) => { const s = "/" + String(p || "").replace(/[^a-z0-9\-/]/gi, "").replace(/^\/+/, ""); return s; };
// in modalità "aruba" il sito online usa contatto.php; in locale lo stesso indirizzo arriva qui, così l'anteprima funziona
app.post(["/api/contatto", "/contatto.php"], express.urlencoded({ extended: false, limit: "50kb" }), express.json({ limit: "50kb" }), (req, res) => {
  const wantsJson = (req.headers.accept || "").includes("application/json");
  const reply = (ok, msg) => wantsJson ? res.status(ok ? 200 : 400).json({ ok, message: msg })
    : res.redirect(303, `${backTo(req.body.pagina)}?${ok ? "inviato=1" : "errore=1"}#contatti`);
  const b = req.body || {};
  if (b.sito_web) return reply(true, "Grazie, ti risponderemo a breve."); // campo trappola per i bot
  const now = Date.now(), hit = contactHits.get(req.ip) || [];
  const recent = hit.filter((t) => now - t < 3600e3);
  if (recent.length >= 5) return reply(false, "Hai inviato troppe richieste. Riprova più tardi o scrivici via email.");
  const name = String(b.nome || "").trim().slice(0, 200), email = String(b.email || "").trim().slice(0, 200);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(false, "Controlla nome ed email e riprova.");
  const services = [].concat(b.servizi || []).map(String).join(", ").slice(0, 500);
  db.prepare("INSERT INTO messages(name, email, services, body, page) VALUES(?,?,?,?,?)")
    .run(name, email, services, String(b.messaggio || "").slice(0, 5000), String(b.pagina || "").slice(0, 200));
  contactHits.set(req.ip, [...recent, now]);
  reply(true, "Grazie! Abbiamo ricevuto la richiesta e ti risponderemo a breve.");
});

// ---------- moduli personalizzati (blocco "Modulo") ----------
// in modalità "aruba" online risponde modulo.php; in locale lo stesso indirizzo arriva qui
const formHits = new Map();
app.post(["/api/modulo", "/modulo.php"], express.urlencoded({ extended: false, limit: "100kb" }), (req, res) => {
  const b = req.body || {};
  const fid = String(b.modulo || "").replace(/\D/g, "");
  const wantsJson = (req.headers.accept || "").includes("application/json");
  const reply = (ok, msg) => wantsJson ? res.status(ok ? 200 : 400).json({ ok, message: msg })
    : res.redirect(303, `${backTo(b.pagina)}?${ok ? "inviato=1" : "errore=1"}&modulo=${fid}#modulo-${fid}`);
  const def = fid && findForm(fid);
  if (!def) return reply(false, "Modulo non trovato: ricarica la pagina e riprova.");
  if (b.sito_web) return reply(true, def.success);
  const now = Date.now(), recent = (formHits.get(req.ip) || []).filter((t) => now - t < 3600e3);
  if (recent.length >= 10) return reply(false, "Hai inviato troppe richieste. Riprova più tardi o scrivici via email.");
  const r = validateSubmission(def, b);
  if (!r.ok) return reply(false, r.error);
  db.prepare("INSERT INTO messages(name, email, services, body, page) VALUES(?,?,?,?,?)")
    .run(r.name.slice(0, 200), r.email, `Modulo: ${def.title}`.slice(0, 500), r.text, String(b.pagina || "").slice(0, 200));
  formHits.set(req.ip, [...recent, now]);
  reply(true, def.success);
});

// ---------- pannello ----------
app.use("/admin", express.static(ADMIN_DIR, { index: "index.html", setHeaders: (res) => res.setHeader("Cache-Control", "no-cache") }));
// anteprima di una pagina con le modifiche non ancora pubblicate (solo per utenti collegati)
app.get("/anteprima/:id", (req, res) => {
  if (!currentUser(req)) return res.redirect("/admin/");
  const page = getPage(+req.params.id);
  if (!page) return res.status(404).send("Pagina non trovata");
  res.setHeader("Cache-Control", "no-store");
  res.send(renderPage({ page, blocks: getBlocks(page.id), settings: getSettings(), pages: listPages(), mode: "preview" }));
});
// in anteprima immagini e risorse arrivano dalle cartelle di lavoro
app.use("/assets", express.static(ASSETS_DIR, { maxAge: "365d", immutable: true }));
app.use("/media", express.static(UPLOADS_DIR, { maxAge: "365d", immutable: true }));
app.use("/documenti", express.static(DOCS_DIR, { maxAge: "1h" }));

// ---------- controllo di funzionamento (per il monitoraggio del server) ----------
app.get("/salute", (req, res) => res.json({ ok: true }));

// ---------- modalità manutenzione (attiva se l'ultima pubblicazione contiene la pagina di manutenzione) ----------
app.use((req, res, next) => {
  const page = path.join(PUBLIC_DIR, MAINTENANCE_FILE);
  if (!existsSync(page) || /^\/(robots\.txt|favicon)/.test(req.path)) return next();
  res.status(503).set({ "Retry-After": "3600", "Cache-Control": "no-store" }).sendFile(page);
});

// ---------- reindirizzamenti 301 dai vecchi indirizzi ----------
app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const to = findRedirect(req.path);
  to ? res.redirect(301, to) : next();
});

// ---------- sito pubblicato ----------
app.use(express.static(PUBLIC_DIR, {
  extensions: ["html"],
  setHeaders(res, file) {
    res.setHeader("Cache-Control", file.endsWith(".html") ? "no-cache" : "public, max-age=31536000, immutable");
  },
}));
// indirizzi non trovati: registrati per il pannello (escluse le scansioni automatiche)
const NOISE = /\.(env|git|sql|bak|ini|log|aspx?|jsp|cgi)$|\/(wp-login|xmlrpc)\.php$|^\/(\.|cgi-bin|phpmyadmin|api\/|admin\/|anteprima\/)/i;
function logNotFound(req) {
  const p = req.path.slice(0, 300);
  if (req.method !== "GET" || NOISE.test(p)) return;
  db.prepare(`INSERT INTO not_found(path, count, referrer, bot) VALUES(?, 1, ?, ?)
    ON CONFLICT(path) DO UPDATE SET count = count + 1, last_seen = datetime('now'), referrer = excluded.referrer, bot = excluded.bot`)
    .run(p, String(req.headers.referer || "").slice(0, 300), /bot|crawl|spider|slurp/i.test(req.headers["user-agent"] || "") ? 1 : 0);
}
app.use((req, res) => {
  logNotFound(req);
  const nf = path.join(PUBLIC_DIR, "404.html");
  existsSync(nf) ? res.status(404).sendFile(nf) : res.status(404).send("Pagina non trovata");
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`ArchimediaLAB CMS in ascolto su http://localhost:${port}  (pannello: /admin)`));
