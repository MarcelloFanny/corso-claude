// Prepara la versione di produzione in dist/:
// CSS minificato e incorporato nella pagina (nessuna richiesta che blocca il rendering),
// JavaScript minificato con nome univoco (cache lunga), HTML compatto, solo i file usati.
import { transform } from "esbuild";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, cp, rm } from "node:fs/promises";

const out = "dist";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const [html, css, js] = await Promise.all([
  readFile("index.html", "utf8"), readFile("style.css", "utf8"), readFile("script.js", "utf8"),
]);
const minCss = (await transform(css, { loader: "css", minify: true, target: ["chrome100", "safari15", "firefox100"] })).code.trim();
const minJs = (await transform(js, { loader: "js", minify: true, target: "es2020" })).code;
const hash = createHash("sha256").update(minJs).digest("hex").slice(0, 10);
const jsName = `script.${hash}.js`;
await writeFile(`${out}/${jsName}`, minJs);

let page = html
  .replace('<link rel="stylesheet" href="style.css">', `<style>${minCss}</style>`)
  .replace('src="script.js"', `src="${jsName}"`)
  .replace(/<!--(?!\s*\[)[\s\S]*?-->/g, "")   // via i commenti
  .replace(/[ \t]*\n[ \t\n]*/g, "\n")         // via l'indentazione
  .replace(/>\n</g, ">\n<");
await writeFile(`${out}/index.html`, page);

const files = ["fonts", "img", "favicon.ico", "favicon-32.png", "apple-touch-icon.png", "site.webmanifest", "robots.txt", "sitemap.xml", ".htaccess"];
for (const f of files) await cp(f, `${out}/${f}`, { recursive: true });
await mkdir(`${out}/logo`, { recursive: true });
await cp("logo/archimedialab-logo-fondo-bianco.png", `${out}/logo/archimedialab-logo-fondo-bianco.png`);

const kb = (n) => (n / 1024).toFixed(1) + " KB";
console.log(`index.html ${kb(page.length)} (CSS incorporato ${kb(minCss.length)}), ${jsName} ${kb(minJs.length)}`);
