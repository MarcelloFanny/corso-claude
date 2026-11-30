// Reindirizzamenti 301 dai vecchi indirizzi del sito (impostati nel pannello).
import { getSettings } from "./db.js";
import { safeUrl } from "./render.js";

// "/web-agency", "web-agency/", "/web-agency/index.php" -> "/web-agency"
export const normPath = (p) => {
  let s = String(p || "").trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  if (!s.startsWith("/")) s = "/" + s;
  s = s.replace(/\/index\.(html?|php)$/i, "/").replace(/\/+$/, "");
  try { s = decodeURIComponent(s); } catch {}
  return (s || "/").toLowerCase();
};

export function redirectList() {
  return (getSettings().redirects || [])
    .map((r) => ({ from: normPath(r.from), to: safeUrl(r.to) }))
    .filter((r) => r.from !== "/" && r.to && normPath(r.to) !== r.from);
}

export function findRedirect(reqPath) {
  const p = normPath(reqPath);
  return redirectList().find((r) => r.from === p)?.to || null;
}
