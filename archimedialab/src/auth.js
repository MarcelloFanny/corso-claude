// Accesso al pannello: password cifrate con scrypt, sessioni in un cookie HttpOnly,
// limite ai tentativi di accesso e controllo dell'origine delle richieste che modificano dati.
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db.js";

const COOKIE = "alab_sessione";
const DAYS = 14;

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
export function verifyPassword(pw, stored) {
  const [, saltHex, hashHex] = String(stored).split("$");
  if (!saltHex || !hashHex) return false;
  const hash = scryptSync(pw, Buffer.from(saltHex, "hex"), 64, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(hash, Buffer.from(hashHex, "hex"));
}
export function upsertUser(email, password) {
  if (!email || !password || password.length < 10) throw new Error("Serve un'email e una password di almeno 10 caratteri.");
  const h = hashPassword(password);
  db.prepare("INSERT INTO users(email, password_hash) VALUES(?, ?) ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash")
    .run(email.toLowerCase().trim(), h);
}
export const userCount = () => db.prepare("SELECT COUNT(*) AS n FROM users").get().n;

function parseCookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split("=")).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join("="))]));
}

// ---- limite tentativi: 8 errori ogni 15 minuti per indirizzo IP ----
const attempts = new Map();
export function tooManyAttempts(ip) {
  const a = attempts.get(ip);
  if (!a) return false;
  if (Date.now() - a.first > 15 * 60 * 1000) { attempts.delete(ip); return false; }
  return a.count >= 8;
}
function recordFailure(ip) {
  const a = attempts.get(ip);
  if (!a || Date.now() - a.first > 15 * 60 * 1000) attempts.set(ip, { first: Date.now(), count: 1 });
  else a.count++;
}

export function login(req, res, email, password) {
  const ip = req.ip;
  if (tooManyAttempts(ip)) return { ok: false, status: 429, error: "Troppi tentativi. Riprova tra 15 minuti." };
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(String(email || "").toLowerCase().trim());
  if (!user || !verifyPassword(String(password || ""), user.password_hash)) {
    recordFailure(ip);
    return { ok: false, status: 401, error: "Email o password non corretti." };
  }
  attempts.delete(ip);
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions(token, user_id, expires_at) VALUES(?, ?, ?)").run(token, user.id, Date.now() + DAYS * 864e5);
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DAYS * 86400}${req.secure ? "; Secure" : ""}`);
  return { ok: true, email: user.email };
}

export function logout(req, res) {
  const t = parseCookies(req)[COOKIE];
  if (t) db.prepare("DELETE FROM sessions WHERE token = ?").run(t);
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
}

export function currentUser(req) {
  const t = parseCookies(req)[COOKIE];
  if (!t) return null;
  const row = db.prepare("SELECT u.id, u.email, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?").get(t);
  if (!row || row.expires_at < Date.now()) return null;
  return { id: row.id, email: row.email };
}

// Middleware: solo utenti collegati; per le modifiche, la richiesta deve arrivare dal pannello stesso.
export function requireUser(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: "Accesso richiesto." });
  if (!["GET", "HEAD"].includes(req.method)) {
    const origin = req.headers.origin;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    if (req.headers["x-cms"] !== "1" || (origin && new URL(origin).host !== host))
      return res.status(403).json({ error: "Richiesta non consentita." });
  }
  req.user = user;
  next();
}
