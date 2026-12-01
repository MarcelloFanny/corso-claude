// "Pubblica": genera il sito statico in public/ (HTML già pronto = caricamento immediato).
// CSS minificato e incorporato, script minificato con nome univoco, sitemap, robots e .htaccess.
import { transform } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync, cpSync, readFileSync, existsSync, renameSync } from "node:fs";
import path from "node:path";
import { listPages, getBlocks, getSettings, setMeta } from "./db.js";
import { renderPage, pagePath, siteCss } from "./render.js";
import { ASSETS_DIR, PUBLIC_DIR, UPLOADS_DIR, DOCS_DIR } from "./paths.js";
import { redirectList, htaccessRules } from "./redirects.js";
import { isStatic } from "./target.js";
import { contactPhp, notFoundPhp, formPhp } from "./contatto-php.js";
import { publishedForms } from "./forms.js";
import { isMaintenance, renderMaintenance, maintenanceHtaccess, MAINTENANCE_FILE } from "./maintenance.js";

let building = false;

export async function publish() {
  if (building) throw new Error("Pubblicazione già in corso, riprova tra qualche secondo.");
  building = true;
  try {
    const settings = getSettings();
    const siteUrl = (settings.siteUrl || "").replace(/\/$/, "");
    const pages = listPages().filter((p) => p.status === "published");
    if (!pages.some((p) => p.slug === "")) throw new Error("Serve una home page pubblicata (indirizzo vuoto).");

    // si costruisce in una cartella temporanea e poi si sostituisce: il sito non resta mai a metà
    const tmp = `${PUBLIC_DIR}.tmp`;
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });

    const css = (await transform(siteCss(), { loader: "css", minify: true, target: ["chrome100", "safari15", "firefox100"] })).code.trim();
    const js = (await transform(readFileSync(path.join(ASSETS_DIR, "script.js"), "utf8"), { loader: "js", minify: true, target: "es2020" })).code;
    const jsName = `script.${createHash("sha256").update(js).digest("hex").slice(0, 10)}.js`;

    cpSync(ASSETS_DIR, path.join(tmp, "assets"), { recursive: true, filter: (src) => !/style\.css$|script\.js$/.test(src) });
    writeFileSync(path.join(tmp, "assets", jsName), js);
    if (existsSync(UPLOADS_DIR)) cpSync(UPLOADS_DIR, path.join(tmp, "media"), { recursive: true });
    if (existsSync(DOCS_DIR)) cpSync(DOCS_DIR, path.join(tmp, "documenti"), { recursive: true });

    for (const page of pages) {
      const html = renderPage({ page, blocks: getBlocks(page.id), settings, pages, css, scriptSrc: `/assets/${jsName}` })
        .replace(/\n\s*\n/g, "\n");
      const dir = path.join(tmp, pagePath(page));
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, "index.html"), html);
    }

    const today = new Date().toISOString().slice(0, 10);
    const indexable = pages.filter((p) => !p.noindex);
    writeFileSync(path.join(tmp, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable.map((p) => `  <url><loc>${siteUrl}${pagePath(p)}</loc><lastmod>${(p.updated_at || today).slice(0, 10)}</lastmod></url>`).join("\n")}
</urlset>
`);
    writeFileSync(path.join(tmp, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
    writeFileSync(path.join(tmp, "404.html"), renderPage({
      page: { title: "Pagina non trovata", slug: "404", status: "published", noindex: 1, meta_title: `Pagina non trovata | ${settings.siteName}` },
      blocks: [{ id: 0, type: "intro", visible: true, data: { kicker: "Errore 404", title: "Questa pagina\n*non esiste*.", lead: "Forse è stata spostata. Torna alla home page o scrivici." } },
        { id: 1, type: "cta", visible: true, data: { title: "Torna alla *home*", buttonLabel: "Home page", buttonLink: "/", background: "chiaro" } }],
      settings, pages, css, scriptSrc: `/assets/${jsName}` }));
    // modalità manutenzione: la pagina viene pubblicata solo quando è attiva (la sua presenza è l'interruttore)
    const maintenance = isMaintenance(settings);
    if (maintenance) writeFileSync(path.join(tmp, MAINTENANCE_FILE), renderMaintenance(settings, css));
    writeFileSync(path.join(tmp, ".htaccess"), htaccess(siteUrl, redirectList(), settings.privateFolders ?? ["OLD Site", "_vecchio-sito"], maintenance));
    if (isStatic) {
      writeFileSync(path.join(tmp, "contatto.php"), contactPhp(settings));
      writeFileSync(path.join(tmp, "404.php"), notFoundPhp());
      writeFileSync(path.join(tmp, "modulo.php"), formPhp(settings, publishedForms()));
      mkdirSync(path.join(tmp, "_dati"), { recursive: true });
      writeFileSync(path.join(tmp, "_dati", ".htaccess"), "Require all denied\nDeny from all\n");
    }

    const old = `${PUBLIC_DIR}.old`;
    rmSync(old, { recursive: true, force: true });
    if (existsSync(PUBLIC_DIR)) renameSync(PUBLIC_DIR, old);
    renameSync(tmp, PUBLIC_DIR);
    rmSync(old, { recursive: true, force: true });

    const at = Date.now();
    setMeta("published_at", at);
    return { pages: pages.length, at, maintenance };
  } finally {
    building = false;
  }
}

// Per chi carica public/ su un hosting Apache invece di usare il server Node
function htaccess(siteUrl, redirects = [], privateFolders = [], maintenance = false) {
  const host = siteUrl.replace(/^https?:\/\//, "");
  // cartelle lasciate sull'hosting (es. il vecchio sito) che non devono essere raggiungibili dal web
  // Si usa "Require all denied": a differenza delle regole di riscrittura, vale anche se la cartella
  // ha un suo .htaccess (es. un vecchio WordPress con "RewriteEngine On", che annullerebbe quelle del sito).
  const rx = (s) => s.replace(/[.*+?^${}()|[\]\\#"]/g, "\\$&").replace(/ /g, "(\\s|%20)");
  const folders = privateFolders.map((f) => String(f).trim().replace(/^\/+|\/+$/g, "")).filter((f) => f && !f.includes(".."));
  const blocked = folders.length
    ? `<If "%{REQUEST_URI} =~ m#^/(${folders.map(rx).join("|")})(/|$)#i">\n  Require all denied\n</If>`
    : "";
  return `# Generato da ArchimediaLAB CMS
RewriteEngine On
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} !^${host.replace(/\./g, "\\.")}$ [NC]
RewriteRule ^ ${siteUrl}%{REQUEST_URI} [L,R=301]
${blocked ? `# cartelle private (non raggiungibili dal web)\n${blocked}\n` : ""}${maintenance ? maintenanceHtaccess() : ""}ErrorDocument 404 ${isStatic ? "/404.php" : "/404.html"}
DirectoryIndex index.html index.php
Options -Indexes
# vecchi indirizzi di WordPress con parametri (?p=123, ?page_id=45, ?cat=…)
RewriteCond %{QUERY_STRING} (^|&)(p|page_id|cat|tag|author|attachment_id)=[^&]+ [NC]
RewriteRule ^$ /? [R=301,L]
${htaccessRules(redirects)}
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml application/manifest+json text/plain application/xml
</IfModule>
AddType font/woff2 .woff2
AddType application/manifest+json .webmanifest
<IfModule mod_headers.c>
  <FilesMatch "\\.(html)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  <FilesMatch "\\.(pdf)$">
    Header set Cache-Control "public, max-age=3600"
  </FilesMatch>
  <FilesMatch "\\.(woff2|js|png|jpg|webp|ico)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>
`;
}
