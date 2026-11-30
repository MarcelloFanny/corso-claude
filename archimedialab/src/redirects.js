// Reindirizzamenti 301 dai vecchi indirizzi del sito (gestiti dal pannello, sezione Reindirizzamenti).
// "Da" può essere un indirizzo preciso (/web-agency/) oppure un'intera sezione con * finale (/category/*).
import { getSettings, listPages } from "./db.js";
import { safeUrl, pagePath } from "./render.js";

// "/web-agency", "web-agency/", "/web-agency/index.php" -> "/web-agency"
export const normPath = (p) => {
  let s = String(p || "").trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  if (!s.startsWith("/")) s = "/" + s;
  s = s.replace(/\/index\.(html?|php)$/i, "/").replace(/\/+$/, "");
  try { s = decodeURIComponent(s); } catch {}
  return (s || "/").toLowerCase();
};

export function redirectList() {
  const list = (getSettings().redirects || []).map((r) => {
    const raw = String(r.from || "").trim();
    const wildcard = /\*$/.test(raw);
    return { from: normPath(raw.replace(/\*+$/, "")), wildcard, to: safeUrl(r.to) };
  }).filter((r) => r.to && (r.wildcard || (r.from !== "/" && normPath(r.to) !== r.from)));
  // una pagina pubblicata ha sempre la precedenza su un reindirizzamento con lo stesso indirizzo
  const live = new Set(listPages().filter((p) => p.status === "published").map((p) => normPath(pagePath(p))));
  return list.filter((r) => r.wildcard || !live.has(r.from))
    // prima gli indirizzi precisi, poi le sezioni (dalla più specifica alla più generica)
    .sort((a, b) => (a.wildcard - b.wildcard) || (b.from.length - a.from.length));
}

export function findRedirect(reqPath, list = redirectList()) {
  const p = normPath(reqPath);
  for (const r of list) {
    if (!r.wildcard && r.from === p) return r.to;
    if (r.wildcard && (r.from === "/" || p === r.from || p.startsWith(r.from + "/"))) {
      if (normPath(r.to) === p) continue; // mai un reindirizzamento verso sé stesso
      return r.to;
    }
  }
  return null;
}

// righe per il .htaccess di Apache (hosting Aruba)
export function htaccessRules(list = redirectList()) {
  const rx = (s) => s.slice(1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return list.map((r) => {
    if (!r.wildcard) return `RewriteRule ^${rx(r.from)}/?$ ${r.to} [R=301,L,NC,NE]`;
    const base = r.from === "/" ? "" : rx(r.from);
    return `RewriteRule ^${base}(/.*)?$ ${r.to} [R=301,L,NC,NE]`;
  }).join("\n");
}
