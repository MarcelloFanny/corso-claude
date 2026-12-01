// Modalità manutenzione: pagina mostrata al posto del sito, con codice 503 ("temporaneamente non disponibile").
// Con il 503 Google non toglie le pagine dai risultati e torna a controllare più tardi.
import { esc } from "./render.js";

export const MAINTENANCE_FILE = "manutenzione.html";
export const isMaintenance = (settings) => !!settings.maintenance;

const highlight = (s) => esc(s).replace(/\*([^*]+)\*/g, '<span class="hl">$1</span>').replace(/\n/g, "<br>");

export function renderMaintenance(settings, css) {
  const s = settings;
  const title = s.maintenanceTitle || "Stiamo *aggiornando*\nil sito.";
  const message = s.maintenanceMessage || "Torniamo online a breve. Nel frattempo puoi contattarci:";
  const tel = s.phone ? `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ""))}">${esc(s.phone)}</a>` : "";
  const mail = s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : "";
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Sito in manutenzione | ${esc(s.siteName || "")}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#111111">
<link rel="icon" href="/assets/favicon.ico" sizes="48x48">
<link rel="preload" href="/assets/fonts/urbanist-latin.woff2" as="font" type="font/woff2" crossorigin>
<style>${css}
.mnt { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; justify-content: center; padding-block: 48px; }
.mnt .brand { height: 30px; width: auto; margin-bottom: clamp(48px, 10vh, 96px); }
.mnt h1 { margin-bottom: 1.6rem; }
.mnt .lead { margin-bottom: 1.6rem; }
.mnt-contacts { display: flex; flex-wrap: wrap; gap: 10px 28px; font-size: 1.1rem; }
.mnt-contacts a { color: var(--nero); text-decoration: none; border-bottom: 1px solid var(--rosso); }
.mnt-bar { position: fixed; left: 0; right: 0; top: 0; height: 3px; background: var(--linea); overflow: hidden; }
.mnt-bar::after { content: ""; position: absolute; inset: 0; width: 30%; background: var(--rosso); animation: mnt 2.4s var(--ease-io) infinite; }
@keyframes mnt { from { transform: translateX(-100%); } to { transform: translateX(340%); } }
@media (prefers-reduced-motion: reduce) { .mnt-bar::after { animation: none; width: 100%; } }
</style>
</head>
<body>
<div class="mnt-bar" aria-hidden="true"></div>
<main class="mnt"><div class="wrap">
<picture><source type="image/webp" srcset="/assets/img/archimedialab-30.webp 1x, /assets/img/archimedialab-60.webp 2x"><img class="brand" src="/assets/img/archimedialab-30.png" srcset="/assets/img/archimedialab-60.png 2x" width="307" height="30" alt="${esc(s.siteName || "")}"></picture>
<p class="kicker">Sito in manutenzione</p>
<h1>${highlight(title)}</h1>
<p class="lead">${esc(message)}</p>
<p class="mnt-contacts">${[tel, mail].filter(Boolean).join("")}</p>
</div></main>
</body>
</html>`;
}

// Regole Apache: ogni pagina risponde 503 con la pagina di manutenzione; restano raggiungibili
// le risorse grafiche (per la pagina stessa), il modulo contatti e robots.txt.
export function maintenanceHtaccess() {
  return `# SITO IN MANUTENZIONE: tutte le pagine rispondono 503 (Google aspetta e non le toglie dai risultati)
ErrorDocument 503 /${MAINTENANCE_FILE}
RewriteCond %{REQUEST_URI} !^/(${MAINTENANCE_FILE.replace(".", "\\.")}|assets/|media/|contatto\\.php|robots\\.txt|favicon) [NC]
RewriteRule ^ - [R=503,L]
<IfModule mod_headers.c>
  Header always set Retry-After "3600" "expr=%{REQUEST_STATUS} == 503"
</IfModule>
`;
}
