// Pagina del modulo "Richiesta dati registrazione dominio", ricreata dal vecchio sito WordPress allo stesso indirizzo.
// Migrazione eseguita una volta: non sovrascrive una pagina già presente con lo stesso indirizzo.
import { db, getSettings, saveSettings, getMeta, setMeta, markChanged } from "./db.js";

const VERSION = "forms-v1";
export const FORM_SLUG = "modulo-di-richiesta-dati-registrazione-sito";

const f = (label, type = "testo", extra = {}) => ({ label, type, required: false, width: "meta", options: [], help: "", ...extra });
const req = (label, type = "testo", extra = {}) => f(label, type, { required: true, ...extra });
const sezione = (label, help = "") => ({ label, type: "sezione", help, width: "intera", options: [] });

export const DOMAIN_FORM = {
  anchor: "modulo",
  kicker: "",
  title: "",
  intro: "",
  items: [
    sezione("Dominio"),
    req("Nome del dominio", "testo", { width: "intera", help: "Es. nomeazienda.it. Per i domini .it il titolare deve risiedere nell'Unione Europea." }),

    sezione("Dati del responsabile legale del dominio", "La persona fisica intestataria del dominio o il legale rappresentante dell'organizzazione."),
    req("Nome"), req("Cognome"),
    req("Codice fiscale"), req("Nazionalità"),
    req("Indirizzo di residenza (via e numero)", "testo", { width: "intera" }),
    req("Città"), req("Provincia"),
    req("CAP"), f("Nazione di residenza", "testo", { help: "Se diversa dall'Italia." }),
    req("Email personale", "email", { help: "Per le comunicazioni amministrative sul dominio." }),
    req("Cellulare", "telefono", { help: "Per le comunicazioni amministrative sul dominio." }),

    sezione("Dati della società", "Da compilare solo se il dominio è intestato a un soggetto con partita IVA."),
    f("Tipo di organizzazione", "menu", { options: ["Società", "Ditta individuale", "Ente no profit", "Ente pubblico", "Associazione", "Altri soggetti"] }),
    f("Ragione sociale"),
    f("Partita IVA"), f("Codice fiscale della società"),
    f("Codice destinatario SDI", "testo", { help: "Per la fatturazione elettronica." }), f("Email PEC", "email"),
    f("Indirizzo della sede (via e numero)", "testo", { width: "intera" }),
    f("Città della sede"), f("Provincia della sede"),
    f("CAP della sede"), f("Nazione della sede"),
    f("Telefono", "telefono", { help: "Per i contatti amministrativi." }), f("Email amministrativa", "email", { help: "Per le comunicazioni amministrative." }),

    sezione("Trasferimento di un dominio esistente", "Compila solo se il dominio è già registrato presso un altro fornitore."),
    f("Codice AuthCode / AuthInfo", "testo", { width: "intera", help: "Il codice di trasferimento rilasciato dal fornitore attuale del dominio." }),
    f("Il dominio resta registrato presso un altro fornitore: confermo la registrazione esterna (AuthCode non necessario)", "casella", { width: "intera" }),

    sezione("Note"),
    f("Note o richieste particolari", "testo-lungo", { width: "intera" }),
  ],
  consentText: "Dichiaro di aver preso visione delle condizioni contrattuali e di accettare il trattamento dei dati personali come descritto nei documenti qui sotto.",
  documents: [
    { label: "Contratto di hosting (PDF)", link: "/documenti/contratto-hosting.pdf" },
    { label: "Informativa sulla privacy", link: "" },
  ],
  submitLabel: "Invia i dati",
  successMessage: "Grazie! Abbiamo ricevuto i dati per la registrazione del dominio. Ti contatteremo per confermare l'attivazione.",
  emailSubject: "Dati registrazione dominio",
  background: "chiaro",
};

export function migrateForms() {
  if (getMeta(VERSION)) return;
  const st = getSettings();
  let created = false;
  if (!db.prepare("SELECT 1 FROM pages WHERE slug = ?").get(FORM_SLUG)) {
    const pos = db.prepare("SELECT COALESCE(MAX(position), 0) + 1 AS n FROM pages").get().n;
    // pagina per i clienti (si raggiunge dal link inviato o dalla pagina hosting): non serve nei risultati di Google
    const r = db.prepare("INSERT INTO pages(title, slug, meta_title, meta_description, status, noindex, position) VALUES(?, ?, ?, ?, 'published', 1, ?)")
      .run("Modulo dati registrazione dominio", FORM_SLUG, "Modulo dati per registrazione e trasferimento dominio | ArchimediaLAB",
        "Modulo per inviare ad ArchimediaLAB i dati necessari alla registrazione di un nuovo dominio o al trasferimento di un dominio esistente.", pos);
    const id = Number(r.lastInsertRowid);
    const ins = db.prepare("INSERT INTO blocks(page_id, type, position, data) VALUES(?, ?, ?, ?)");
    ins.run(id, "intro", 0, JSON.stringify({ kicker: "Domini · Registrazione e trasferimento", title: "Modulo dati per\nil tuo *dominio*.",
      lead: "Per registrare un nuovo dominio o trasferirne uno esistente ci servono i dati dell'intestatario. Compila il modulo: li usiamo solo per la registrazione presso l'autorità competente (per i .it il Registro .it) e per la fatturazione." }));
    const doc = { ...DOMAIN_FORM, documents: DOMAIN_FORM.documents.map((d) => (d.link ? d : { ...d, link: st.privacyUrl || "" })).filter((d) => d.link) };
    ins.run(id, "form", 1, JSON.stringify(doc));
    created = true;
  }
  // il vecchio indirizzo del PDF privacy porta all'informativa attuale
  const redirects = st.redirects || [];
  const have = new Set(redirects.map((r) => r.from));
  if (st.privacyUrl && !have.has("/PRIVACY.pdf")) redirects.push({ from: "/PRIVACY.pdf", to: st.privacyUrl });

  // pagina hosting: link al modulo per chi deve registrare o trasferire un dominio
  const hosting = db.prepare("SELECT id FROM pages WHERE slug = 'hosting'").get();
  if (hosting) {
    for (const b of db.prepare("SELECT id, data FROM blocks WHERE page_id = ? AND type = 'text'").all(hosting.id)) {
      const d = JSON.parse(b.data);
      if (!/chi ha costruito il sito/.test(d.body || "") || d.body.includes(FORM_SLUG)) continue;
      d.body += `\n\nDevi registrare un nuovo dominio o trasferirne uno? Compila il [modulo dati per il dominio](/${FORM_SLUG}/).`;
      db.prepare("UPDATE blocks SET data = ? WHERE id = ?").run(JSON.stringify(d), b.id);
    }
  }
  saveSettings({ ...st, redirects });
  setMeta(VERSION, Date.now());
  markChanged();
  if (created) console.log(`Pagina creata: /${FORM_SLUG}/`);
}
