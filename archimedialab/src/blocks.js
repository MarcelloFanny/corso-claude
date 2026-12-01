// Catalogo dei blocchi: da qui il pannello genera i moduli di modifica.
// Tipi di campo: text, textarea, richtext, lines (una voce per riga), image, select, checkbox, link, list (voci ripetibili).

const anchor = { name: "anchor", label: "Ancora (per i link del menu, es. servizi)", type: "text", help: "Facoltativa. Senza spazi: il menu può puntare a #servizi." };
const kicker = { name: "kicker", label: "Etichetta sopra il titolo", type: "text" };
const title = { name: "title", label: "Titolo", type: "textarea", rows: 3, help: "Ogni riga va a capo. Metti *tra asterischi* le parole da evidenziare in rosso." };
const bg = { name: "background", label: "Sfondo", type: "select", options: [["chiaro", "Chiaro"], ["grigio", "Grigio caldo"], ["blu", "Blu"], ["nero", "Nero"]] };

// tipi di campo del blocco "Modulo personalizzato"
export const FIELD_TYPES = [
  ["testo", "Testo breve"], ["email", "Email"], ["telefono", "Telefono"], ["testo-lungo", "Testo lungo"],
  ["menu", "Menu a tendina"], ["scelta", "Scelte multiple (caselle)"], ["casella", "Casella singola (sì/no)"],
  ["sezione", "Titolo di sezione"], ["nota", "Nota informativa"],
];

export const BLOCKS = {
  hero: {
    label: "Apertura (hero)",
    description: "Titolo grande, frase che ruota, testo, pulsanti e animazione del sito che si costruisce (o un'immagine).",
    fields: [
      { name: "tag", label: "Riga sopra il titolo", type: "text" },
      title,
      { name: "rotatorPrefix", label: "Frase che ruota: parte fissa", type: "text" },
      { name: "rotatorWords", label: "Frase che ruota: varianti", type: "lines", help: "Una variante per riga." },
      { name: "lead", label: "Testo introduttivo", type: "textarea", rows: 4 },
      { name: "primaryLabel", label: "Pulsante principale: testo", type: "text" },
      { name: "primaryLink", label: "Pulsante principale: link", type: "link" },
      { name: "secondaryLabel", label: "Link secondario: testo", type: "text" },
      { name: "secondaryLink", label: "Link secondario: link", type: "link" },
      { name: "image", label: "Immagine al posto dell'animazione", type: "image", help: "Facoltativa. Se vuota resta l'animazione." },
    ],
    defaults: { tag: "Web agency a Bologna", title: "Nuovo *titolo*", rotatorPrefix: "", rotatorWords: [], lead: "", primaryLabel: "Richiedi un preventivo", primaryLink: "/#contatti" },
  },
  intro: {
    label: "Intestazione pagina",
    description: "Apertura semplice per le pagine interne: etichetta, titolo e testo.",
    fields: [kicker, title, { name: "lead", label: "Testo", type: "textarea", rows: 4 }],
    defaults: { kicker: "", title: "Titolo della pagina", lead: "" },
  },
  marquee: {
    label: "Nastro scorrevole",
    description: "Parole che scorrono in orizzontale, separate dai punti del logo.",
    fields: [{ name: "items", label: "Voci", type: "lines", help: "Una voce per riga." }],
    defaults: { items: ["Siti web", "SEO", "Hosting"] },
  },
  services: {
    label: "Elenco servizi",
    description: "Righe numerate che si colorano al passaggio del mouse.",
    fields: [anchor, kicker, title, { name: "intro", label: "Introduzione", type: "textarea", rows: 4 },
      { name: "items", label: "Servizi", type: "list", itemLabel: "Servizio", fields: [
        { name: "title", label: "Nome del servizio", type: "text" },
        { name: "text", label: "Descrizione", type: "textarea", rows: 3 },
        { name: "link", label: "Link (facoltativo)", type: "link" },
      ] },
      { name: "extraTitle", label: "Servizi secondari: titolo", type: "text" },
      { name: "extraItems", label: "Servizi secondari", type: "lines" },
      { name: "extraLink", label: "Servizi secondari: link \"Scopri di più\"", type: "link" },
    ],
    defaults: { kicker: "Servizi", title: "I nostri servizi", items: [{ title: "Nuovo servizio", text: "" }] },
  },
  steps: {
    label: "Metodo / passaggi",
    description: "Sezione blu con titolo fisso e passaggi che si accendono scorrendo.",
    fields: [anchor, kicker, title, { name: "lead", label: "Sottotitolo", type: "textarea", rows: 2 },
      { name: "items", label: "Passaggi", type: "list", itemLabel: "Passaggio", fields: [
        { name: "label", label: "Etichetta", type: "text" },
        { name: "title", label: "Titolo", type: "text" },
        { name: "text", label: "Testo", type: "textarea", rows: 3 },
        { name: "need", label: "Ti serve (facoltativo)", type: "text" },
      ] },
    ],
    defaults: { kicker: "Il metodo", title: "Come lavoriamo", items: [{ label: "Fase 1", title: "Primo passo", text: "" }] },
  },
  works: {
    label: "Lavori / portfolio",
    description: "Progetti con immagine, crediti e filtri per categoria.",
    fields: [anchor, kicker, title, { name: "intro", label: "Introduzione", type: "textarea", rows: 3 },
      { name: "items", label: "Progetti", type: "list", itemLabel: "Progetto", fields: [
        { name: "name", label: "Nome cliente o progetto", type: "text" },
        { name: "subtitle", label: "Sottotitolo", type: "text" },
        { name: "image", label: "Immagine", type: "image" },
        { name: "credits", label: "Crediti (uno per riga)", type: "lines" },
        { name: "category", label: "Categoria per i filtri (es. WordPress)", type: "text" },
        { name: "link", label: "Link al sito (facoltativo)", type: "link" },
      ] },
    ],
    defaults: { kicker: "Lavori", title: "Progetti", items: [] },
  },
  studio: {
    label: "Chi siamo con numero grande",
    description: "Numero animato, titolo, testo e dati in evidenza.",
    fields: [anchor, kicker, title,
      { name: "number", label: "Numero grande", type: "text" },
      { name: "numberCaption", label: "Didascalia del numero", type: "text" },
      { name: "body", label: "Testo", type: "richtext" },
      { name: "facts", label: "Dati in evidenza", type: "list", itemLabel: "Dato", fields: [
        { name: "value", label: "Valore", type: "text" }, { name: "label", label: "Descrizione", type: "text" },
      ] },
    ],
    defaults: { kicker: "Chi siamo", title: "Lo studio", number: "30", numberCaption: "anni", body: "", facts: [] },
  },
  faq: {
    label: "Domande frequenti",
    description: "Domande apribili. Google le riceve anche come dati strutturati.",
    fields: [anchor, kicker, title,
      { name: "items", label: "Domande", type: "list", itemLabel: "Domanda", fields: [
        { name: "question", label: "Domanda", type: "text" }, { name: "answer", label: "Risposta", type: "textarea", rows: 4 },
      ] },
    ],
    defaults: { kicker: "Domande frequenti", title: "Domande", items: [{ question: "Nuova domanda?", answer: "" }] },
  },
  contact: {
    label: "Contatti e modulo",
    description: "Sezione scura con indirizzo e modulo di richiesta preventivo.",
    fields: [anchor, { name: "marquee", label: "Scritta scorrevole grande", type: "text" }, kicker, title,
      { name: "text", label: "Testo", type: "textarea", rows: 3 },
      { name: "showForm", label: "Mostra il modulo", type: "checkbox" },
      { name: "options", label: "Opzioni \"Di cosa hai bisogno?\"", type: "lines" },
    ],
    defaults: { kicker: "Contatti", title: "Scrivici", showForm: true, options: ["Nuovo sito", "SEO"] },
  },
  form: {
    label: "Modulo personalizzato",
    description: "Modulo con campi a scelta (es. dati per registrare un dominio). Le richieste arrivano per email e in Messaggi.",
    fields: [anchor, kicker, title, { name: "intro", label: "Testo introduttivo", type: "richtext" },
      { name: "items", label: "Campi del modulo", type: "list", itemLabel: "Campo", fields: [
        { name: "label", label: "Etichetta (o titolo della sezione)", type: "text" },
        { name: "type", label: "Tipo", type: "select", options: FIELD_TYPES },
        { name: "required", label: "Obbligatorio", type: "checkbox" },
        { name: "width", label: "Larghezza", type: "select", options: [["intera", "Intera riga"], ["meta", "Metà riga"]] },
        { name: "options", label: "Opzioni (una per riga, per menu e scelte multiple)", type: "lines" },
        { name: "help", label: "Spiegazione sotto il campo (o testo della nota)", type: "textarea", rows: 2 },
      ] },
      { name: "consentText", label: "Testo del consenso finale (obbligatorio da spuntare)", type: "textarea", rows: 3, help: "Vuoto = nessuna casella di consenso. Accetta [testo](link)." },
      { name: "documents", label: "Documenti da scaricare (sotto il consenso)", type: "list", itemLabel: "Documento", fields: [
        { name: "label", label: "Testo del link", type: "text" }, { name: "link", label: "Link (es. /documenti/contratto.pdf)", type: "link" }] },
      { name: "submitLabel", label: "Testo del pulsante", type: "text" },
      { name: "successMessage", label: "Messaggio dopo l'invio", type: "textarea", rows: 2 },
      { name: "emailSubject", label: "Oggetto dell'email che ricevi", type: "text" }, bg],
    defaults: { kicker: "Modulo", title: "Richiesta *dati*", submitLabel: "Invia", background: "chiaro",
      items: [{ label: "Nome e cognome", type: "testo", required: true, width: "meta" }, { label: "Email", type: "email", required: true, width: "meta" }] },
  },
  text: {
    label: "Testo",
    description: "Titolo e testo libero con grassetti, link ed elenchi.",
    fields: [anchor, kicker, title, { name: "body", label: "Testo", type: "richtext" }, bg],
    defaults: { kicker: "", title: "Titolo", body: "Scrivi qui il testo.", background: "chiaro" },
  },
  textImage: {
    label: "Testo e immagine",
    description: "Testo affiancato a un'immagine, a destra o a sinistra.",
    fields: [anchor, kicker, title, { name: "body", label: "Testo", type: "richtext" },
      { name: "image", label: "Immagine", type: "image" },
      { name: "imageSide", label: "Posizione immagine", type: "select", options: [["destra", "A destra"], ["sinistra", "A sinistra"]] },
      { name: "buttonLabel", label: "Pulsante: testo", type: "text" }, { name: "buttonLink", label: "Pulsante: link", type: "link" }, bg],
    defaults: { title: "Titolo", body: "", imageSide: "destra", background: "chiaro" },
  },
  image: {
    label: "Immagine",
    description: "Una sola immagine con didascalia.",
    fields: [{ name: "image", label: "Immagine", type: "image" }, { name: "caption", label: "Didascalia", type: "text" },
      { name: "size", label: "Larghezza", type: "select", options: [["contenuto", "Come il testo"], ["largo", "Larga"], ["intero", "Tutto schermo"]] }],
    defaults: { size: "largo" },
  },
  gallery: {
    label: "Galleria",
    description: "Griglia di immagini.",
    fields: [anchor, kicker, title,
      { name: "columns", label: "Colonne", type: "select", options: [["2", "2"], ["3", "3"], ["4", "4"]] },
      { name: "items", label: "Immagini", type: "list", itemLabel: "Immagine", fields: [
        { name: "image", label: "Immagine", type: "image" }, { name: "caption", label: "Didascalia", type: "text" },
      ] }],
    defaults: { columns: "3", items: [] },
  },
  cta: {
    label: "Invito all'azione",
    description: "Fascia con titolo e pulsante.",
    fields: [title, { name: "text", label: "Testo", type: "textarea", rows: 2 },
      { name: "buttonLabel", label: "Pulsante: testo", type: "text" }, { name: "buttonLink", label: "Pulsante: link", type: "link" }, bg],
    defaults: { title: "Parliamo del tuo *sito*", buttonLabel: "Richiedi un preventivo", buttonLink: "/#contatti", background: "blu" },
  },
};

export const SETTINGS_FIELDS = [
  { name: "maintenance", label: "Sito in manutenzione", type: "checkbox" },
  { name: "maintenanceTitle", label: "Manutenzione: titolo", type: "textarea", rows: 2,
    help: "Vale solo con il sito in manutenzione. Parole *tra asterischi* in rosso. Se vuoto: \"Stiamo aggiornando il sito.\"" },
  { name: "maintenanceMessage", label: "Manutenzione: messaggio", type: "textarea", rows: 2,
    help: "Es. \"Torniamo online entro le 18. Nel frattempo puoi contattarci:\". Sotto compaiono telefono ed email. Attiva o disattiva la manutenzione e premi Pubblica." },
  { name: "siteName", label: "Nome del sito (marchio)", type: "text" },
  { name: "legalName", label: "Ragione sociale", type: "text" },
  { name: "siteUrl", label: "Indirizzo del sito", type: "text", help: "Es. https://www.archimedialab.it (senza barra finale)." },
  { name: "description", label: "Descrizione dell'attività (per Google)", type: "textarea", rows: 3 },
  { name: "email", label: "Email", type: "text" },
  { name: "phone", label: "Telefono", type: "text" },
  { name: "street", label: "Indirizzo", type: "text" },
  { name: "postalCode", label: "CAP", type: "text" },
  { name: "city", label: "Città", type: "text" },
  { name: "region", label: "Provincia", type: "text" },
  { name: "vat", label: "Partita IVA", type: "text" },
  { name: "foundingYear", label: "Anno di fondazione", type: "text" },
  { name: "privacyUrl", label: "Link alla privacy policy", type: "link" },
  { name: "social", label: "Profili social", type: "list", itemLabel: "Profilo", fields: [
    { name: "label", label: "Nome (es. Facebook)", type: "text" }, { name: "url", label: "Indirizzo", type: "link" }] },
  { name: "nav", label: "Menu principale", type: "list", itemLabel: "Voce", fields: [
    { name: "label", label: "Testo", type: "text" }, { name: "link", label: "Link", type: "link" },
    { name: "cta", label: "Mostra come pulsante", type: "checkbox" }] },
  { name: "footerLinks", label: "Link nel piè di pagina", type: "list", itemLabel: "Link", fields: [
    { name: "label", label: "Testo", type: "text" }, { name: "link", label: "Link", type: "link" }] },
  { name: "ogImage", label: "Immagine per i social (1200x630)", type: "image", help: "Usata quando una pagina non ne ha una sua." },
  { name: "privateFolders", label: "Cartelle sull'hosting non accessibili dal web", type: "lines",
    help: "Una per riga, es. OLD Site. Restano sull'hosting (scaricabili via FTP) ma dal web rispondono \"accesso negato\". Finché non lo modifichi valgono OLD Site e _vecchio-sito." },
];

export const PAGE_FIELDS = [
  { name: "title", label: "Nome della pagina", type: "text", help: "Usato nel pannello e come titolo se non ne indichi uno per Google." },
  { name: "slug", label: "Indirizzo", type: "text", help: "Es. chi-siamo diventa /chi-siamo/. Vuoto = home page." },
  { name: "meta_title", label: "Titolo per Google", type: "text", help: "Circa 50-60 caratteri, con la parola chiave all'inizio." },
  { name: "meta_description", label: "Descrizione per Google", type: "textarea", rows: 3, help: "Circa 140-160 caratteri." },
  { name: "og_image", label: "Immagine per i social", type: "image" },
  { name: "status", label: "Stato", type: "select", options: [["published", "Pubblicata"], ["draft", "Bozza (non visibile)"]] },
  { name: "noindex", label: "Nascondi ai motori di ricerca", type: "checkbox" },
];
