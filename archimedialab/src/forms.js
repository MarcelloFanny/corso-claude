// Moduli personalizzati (blocco "Modulo"): definizione dei campi, validazione e testo della richiesta.
// La stessa definizione viene usata dal server Node e, pubblicata in _dati/moduli/<id>.json, dallo script PHP su Aruba.
import { db, getBlocks, listPages } from "./db.js";
import { FIELD_TYPES } from "./blocks.js";
export { FIELD_TYPES };

const INPUT_TYPES = new Set(["testo", "email", "telefono", "testo-lungo", "menu", "scelta", "casella"]);
const lines = (v) => (Array.isArray(v) ? v : String(v || "").split("\n")).map((s) => String(s).trim()).filter(Boolean);

// Definizione "pulita" di un modulo a partire dai dati del blocco: ogni campo ha un nome stabile f<n>
export function formDefinition(block) {
  const d = block.data || {};
  let n = 0;
  const fields = (d.items || []).map((it) => {
    const type = FIELD_TYPES.some(([k]) => k === it.type) ? it.type : "testo";
    const base = { type, label: String(it.label || "").trim(), help: String(it.help || "").trim() };
    if (!INPUT_TYPES.has(type)) return base;
    return { ...base, name: `f${++n}`, required: !!it.required, options: lines(it.options), half: it.width === "meta" };
  });
  return {
    id: block.id,
    title: String(d.title || d.emailSubject || "Modulo").replace(/\*/g, "").replace(/\n/g, " ").trim(),
    subject: String(d.emailSubject || "").trim() || `Nuovo modulo dal sito: ${String(d.title || "Modulo").replace(/\*/g, "").replace(/\n/g, " ").trim()}`,
    consent: String(d.consentText || "").trim(),
    success: String(d.successMessage || "").trim() || "Grazie! Abbiamo ricevuto i dati e ti contatteremo a breve.",
    fields,
  };
}

// Tutti i moduli presenti nelle pagine pubblicate
export function publishedForms() {
  const out = [];
  for (const p of listPages().filter((x) => x.status === "published"))
    for (const b of getBlocks(p.id)) if (b.type === "form" && b.visible) out.push(formDefinition(b));
  return out;
}

export function findForm(id) {
  const b = db.prepare("SELECT * FROM blocks WHERE id = ? AND type = 'form'").get(Number(id));
  return b ? formDefinition({ ...b, data: JSON.parse(b.data) }) : null;
}

// Valida i dati inviati; restituisce { ok, error } oppure { ok, text, email, values }
export function validateSubmission(def, body) {
  const values = [];
  let section = "", replyTo = "", name = "";
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  for (const f of def.fields) {
    if (f.type === "sezione") { section = f.label; values.push({ section }); continue; }
    if (!f.name) continue;
    let v = body[f.name];
    if (f.type === "scelta") v = [].concat(v || []).map(String).filter((x) => f.options.includes(x)).join(", ");
    else if (f.type === "casella") v = v ? "Sì" : "";
    else v = String(Array.isArray(v) ? v[0] : v ?? "").trim().slice(0, f.type === "testo-lungo" ? 5000 : 300);
    if (f.type === "menu" && v && !f.options.includes(v)) v = "";
    if (f.required && !v) return { ok: false, error: `Compila il campo obbligatorio "${f.label}".` };
    if (f.type === "email" && v && !isEmail(v)) return { ok: false, error: `Controlla l'indirizzo email nel campo "${f.label}".` };
    if (f.type === "email" && v && !replyTo) replyTo = v;
    if (f.type === "testo" && v && !name) name = v;
    values.push({ label: f.label, value: v, section });
  }
  if (def.consent && !body.consenso) return { ok: false, error: "Per inviare il modulo devi accettare le condizioni indicate in fondo." };
  // nel testo solo i campi compilati; una sezione compare solo se ha almeno un campo compilato
  const out = [];
  let pending = null;
  for (const x of values) {
    if (x.label === undefined) { pending = x.section; continue; }
    if (!x.value) continue;
    if (pending !== null) { out.push(`\n— ${pending} —`); pending = null; }
    out.push(`${x.label}: ${x.value}`);
  }
  const text = out.join("\n").trim();
  return { ok: true, text: text + (def.consent ? "\n\nConsenso: accettato" : ""), email: replyTo, name: name || def.title, values };
}
