// Migrazione dal vecchio sito WordPress di archimedialab.it.
// 1) ricrea come pagine vere i contenuti che avevano un valore (portfolio, progetti, comunicazione multimediale)
// 2) aggiunge i reindirizzamenti 301 per tutti gli altri vecchi indirizzi noti o tipici di WordPress
// Viene eseguita una sola volta (anche su un database già esistente) e non sovrascrive nulla di già presente.
import { db, getSettings, saveSettings, getMeta, setMeta, markChanged } from "./db.js";

const VERSION = "legacy-v1";

// Progetti del vecchio portfolio (testi brevi da completare nel pannello con dettagli e immagini)
export const PROJECTS = [
  {
    slug: "acqua-degli-dei", name: "Acqua degli Dei", category: "Siti web",
    subtitle: "Profumi e prodotti per la cura del corpo", credits: ["Sito web"],
    lead: "Il sito di Acqua degli Dei, marchio di profumi e prodotti per la cura del corpo.",
    body: "Per Acqua degli Dei abbiamo realizzato il sito web del marchio: una vetrina pensata per raccontare le fragranze e la linea di prodotti per la cura del corpo.\n\nUn progetto di ArchimediaLAB, web agency a Bologna dal 1996.",
  },
  {
    slug: "collegio-san-luigi", name: "Collegio San Luigi", category: "Siti web",
    subtitle: "Scuola nel centro di Bologna", credits: ["Sito web"],
    lead: "Il nuovo sito del Collegio San Luigi, scuola nel centro storico di Bologna.",
    body: "Per il Collegio San Luigi abbiamo realizzato la nuova versione del sito della scuola: informazioni per famiglie e studenti, offerta formativa e comunicazioni, in un sito facile da aggiornare.\n\nUn progetto di ArchimediaLAB, web agency a Bologna dal 1996.",
  },
  {
    slug: "terra-demilia", name: "Terra d'Emilia", category: "E-commerce",
    subtitle: "Agriturismo · sito web ed e-commerce", credits: ["Sito web", "E-commerce"],
    lead: "Sito web ed e-commerce per Terra d'Emilia, agriturismo in Emilia-Romagna.",
    body: "Per Terra d'Emilia abbiamo realizzato il sito web dell'agriturismo e il negozio online per la vendita dei prodotti.\n\nUn progetto di ArchimediaLAB, web agency a Bologna dal 1996.",
  },
  {
    slug: "lookbook-sharu", name: "Lookbook Sharu", category: "Foto",
    subtitle: "Lookbook fotografico", credits: ["Fotografia"],
    lead: "Il lookbook fotografico realizzato per Sharu.",
    body: "Per Sharu abbiamo realizzato il lookbook fotografico della collezione, con gli scatti realizzati nel nostro studio di Bologna.\n\nUn progetto di ArchimediaLAB, web agency a Bologna dal 1996.",
  },
];

export const workItems = () => PROJECTS.map((p) => ({
  name: p.name, subtitle: p.subtitle, credits: p.credits, category: p.category, image: null, link: `/portfolio/${p.slug}/`,
}));

// Vecchi indirizzi -> nuovi. Le voci con * coprono un'intera sezione del vecchio sito.
export const LEGACY_REDIRECTS = [
  // indirizzi trovati nell'indice di Google
  { from: "/web-agency/", to: "/" },
  ...PROJECTS.filter((p) => p.slug !== "lookbook-sharu").map((p) => ({ from: `/portfolio_page/${p.slug}/`, to: `/portfolio/${p.slug}/` })),
  // altre pagine di progetto del vecchio portfolio, non ricreate una per una
  { from: "/portfolio_page/*", to: "/portfolio/" },
  { from: "/portfolio_category/*", to: "/portfolio/" },
  { from: "/portfolio-item/*", to: "/portfolio/" },
  // pagine tipiche del vecchio sito (servizi, contatti, chi siamo)
  { from: "/contatti/", to: "/#contatti" },
  { from: "/contact/", to: "/#contatti" },
  { from: "/chi-siamo/", to: "/#studio" },
  { from: "/about/", to: "/#studio" },
  { from: "/servizi/", to: "/#servizi" },
  { from: "/siti-web/", to: "/#servizi" },
  { from: "/realizzazione-siti-web/", to: "/#servizi" },
  { from: "/hosting/", to: "/#servizi" },
  { from: "/app/", to: "/#servizi" },
  { from: "/fotografia/", to: "/comunicazione-multimediale/" },
  { from: "/foto/", to: "/comunicazione-multimediale/" },
  { from: "/video/", to: "/comunicazione-multimediale/" },
  { from: "/grafica/", to: "/comunicazione-multimediale/" },
  { from: "/sala-posa/", to: "/comunicazione-multimediale/" },
  { from: "/studio-fotografico/", to: "/comunicazione-multimediale/" },
  // sezioni automatiche di WordPress
  { from: "/category/*", to: "/" },
  { from: "/tag/*", to: "/" },
  { from: "/author/*", to: "/" },
  { from: "/feed/*", to: "/" },
  { from: "/comments/*", to: "/" },
  { from: "/page/*", to: "/" },
  { from: "/wp-content/*", to: "/portfolio/" },
  { from: "/wp-includes/*", to: "/" },
];

function addPage({ title, slug, metaTitle, metaDescription, blocks }) {
  if (db.prepare("SELECT 1 FROM pages WHERE slug = ?").get(slug)) return false;
  const pos = db.prepare("SELECT COALESCE(MAX(position), 0) + 1 AS n FROM pages").get().n;
  const r = db.prepare("INSERT INTO pages(title, slug, meta_title, meta_description, status, position) VALUES(?, ?, ?, ?, 'published', ?)")
    .run(title, slug, metaTitle, metaDescription, pos);
  const id = Number(r.lastInsertRowid);
  const ins = db.prepare("INSERT INTO blocks(page_id, type, position, data) VALUES(?, ?, ?, ?)");
  blocks.forEach(([type, data], i) => ins.run(id, type, i, JSON.stringify(data)));
  return true;
}

const ctaBlock = { title: "Hai un progetto *simile*?", text: "Raccontacelo: ti rispondiamo con una proposta e un preventivo voce per voce.", buttonLabel: "Richiedi un preventivo", buttonLink: "/#contatti", background: "blu" };

export function migrateLegacy() {
  if (getMeta(VERSION)) return;
  let created = 0;

  // ---- /portfolio/ ----
  created += addPage({
    title: "Portfolio", slug: "portfolio",
    metaTitle: "Portfolio siti web e progetti | ArchimediaLAB Bologna",
    metaDescription: "Siti web, e-commerce e progetti fotografici realizzati da ArchimediaLAB, web agency a Bologna dal 1996. Scopri i lavori e i crediti di ogni progetto.",
    blocks: [
      ["intro", { kicker: "Portfolio", title: "Siti web e progetti\n*realizzati* a Bologna.", lead: "Siti web, e-commerce, fotografia: per ogni lavoro indichiamo cosa abbiamo fatto noi." }],
      ["works", { kicker: "", title: "", intro: "", items: workItems() }],
      ["cta", ctaBlock],
    ],
  }) ? 1 : 0;

  // ---- pagine dei singoli progetti ----
  for (const p of PROJECTS) {
    created += addPage({
      title: p.name, slug: `portfolio/${p.slug}`,
      metaTitle: `${p.name} | Portfolio ArchimediaLAB Bologna`,
      metaDescription: `${p.lead} Progetto di ArchimediaLAB, web agency a Bologna: ${p.credits.join(", ").toLowerCase()}.`,
      blocks: [
        ["intro", { kicker: `Portfolio · ${p.category}`, title: p.name, lead: p.lead }],
        ["text", { kicker: "Il progetto", title: "", body: `${p.body}\n\n- ${p.credits.join("\n- ")}`, background: "chiaro" }],
        ["cta", ctaBlock],
      ],
    }) ? 1 : 0;
  }

  // ---- /comunicazione-multimediale/ ----
  created += addPage({
    title: "Comunicazione multimediale", slug: "comunicazione-multimediale",
    metaTitle: "Fotografia, video e grafica a Bologna | ArchimediaLAB",
    metaDescription: "Comunicazione multimediale a Bologna: fotografia di prodotto, video aziendali, grafica e sala posa a noleggio con o senza attrezzatura. ArchimediaLAB, dal 1996.",
    blocks: [
      ["intro", { kicker: "Comunicazione multimediale", title: "Fotografia, video\ne *grafica* a Bologna.", lead: "Le immagini fanno funzionare un sito. Nel nostro studio di Bologna realizziamo foto, video e grafica per il web e per la comunicazione aziendale." }],
      ["services", {
        anchor: "servizi-multimediali", kicker: "Cosa facciamo", title: "Immagini pensate\nper il tuo sito.",
        intro: "Foto, video e sito escono dallo stesso studio: stile coerente, formati giusti e immagini già ottimizzate per il web.",
        items: [
          { title: "Fotografia di prodotto e still life", text: "Scatti in studio per cataloghi, e-commerce e siti web, con sfondi neutri o ambientazioni." },
          { title: "Video aziendali", text: "Video di presentazione, prodotto e racconto aziendale per il sito e i social." },
          { title: "Grafica e immagine coordinata", text: "Logo, immagine coordinata e grafica per la comunicazione online e stampata." },
          { title: "Sala posa a noleggio", text: "Lo studio, dotato di attrezzatura professionale, si può noleggiare per mezza giornata o per la giornata intera, con o senza attrezzatura. I nostri fotografi sono a disposizione per gli shooting." },
        ],
        extraTitle: "", extraItems: [],
      }],
      ["cta", { title: "Prenota la *sala posa*\no uno shooting.", text: "Scrivici date e tipo di lavoro: ti rispondiamo con disponibilità e preventivo.", buttonLabel: "Richiedi informazioni", buttonLink: "/#contatti", background: "nero" }],
    ],
  }) ? 1 : 0;

  // ---- reindirizzamenti, impostazioni e home ----
  const s = getSettings();
  const existing = new Set((s.redirects || []).map((r) => String(r.from).toLowerCase()));
  const redirects = [...(s.redirects || []), ...LEGACY_REDIRECTS.filter((r) => !existing.has(r.from.toLowerCase()))];
  const footerLinks = [...(s.footerLinks || [])];
  for (const l of [{ label: "Portfolio", link: "/portfolio/" }, { label: "Foto, video e grafica", link: "/comunicazione-multimediale/" }])
    if (!footerLinks.some((x) => x.link === l.link)) footerLinks.push(l);
  saveSettings({ ...s, redirects, footerLinks, phone: s.phone || "051 4070493" });

  // nella home, i lavori segnaposto diventano i progetti veri con link alle loro pagine
  const home = db.prepare("SELECT id FROM pages WHERE slug = ''").get();
  if (home) {
    for (const b of db.prepare("SELECT id, data FROM blocks WHERE page_id = ? AND type = 'works'").all(home.id)) {
      const d = JSON.parse(b.data);
      if ((d.items || []).every((i) => !i.name || i.name === "Nome cliente")) {
        d.items = workItems();
        db.prepare("UPDATE blocks SET data = ? WHERE id = ?").run(JSON.stringify(d), b.id);
      }
    }
  }

  setMeta(VERSION, Date.now());
  markChanged();
  console.log(`Migrazione dal vecchio sito: ${created} pagine create, ${LEGACY_REDIRECTS.length} reindirizzamenti.`);
}
