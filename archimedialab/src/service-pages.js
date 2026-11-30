// Pagine dedicate ai servizi: una pagina per ogni servizio, pensata per le ricerche su Google
// ("siti WordPress Bologna", "posizionamento SEO Bologna", ...). Ogni pagina rimanda alle altre e al portfolio.
// Migrazione eseguita una volta: non sovrascrive pagine già presenti con lo stesso indirizzo.
import { db, getSettings, saveSettings, getMeta, setMeta, markChanged } from "./db.js";

const VERSION = "services-v1";

const cta = (title, text) => ["cta", { title, text, buttonLabel: "Richiedi un preventivo", buttonLink: "/#contatti", background: "blu" }];
const altri = (escludi) => [
  ["/siti-wordpress/", "Creazione siti WordPress"], ["/siti-web-su-misura/", "Siti web su misura"],
  ["/posizionamento-seo/", "Posizionamento SEO"], ["/sviluppo-app/", "Sviluppo app iOS e Android"],
  ["/hosting/", "Hosting e manutenzione"], ["/comunicazione-multimediale/", "Foto, video e grafica"],
].filter(([u]) => u !== escludi).map(([u, t]) => `- [${t}](${u})`).join("\n");

export const SERVICE_PAGES = [
  {
    slug: "siti-wordpress", title: "Siti WordPress", homeIndex: 0,
    metaTitle: "Creazione Siti WordPress a Bologna | ArchimediaLAB",
    metaDescription: "Siti WordPress a Bologna con tema grafico esclusivo, veloci, ottimizzati per Google e facili da aggiornare in autonomia. Hosting e assistenza dallo stesso studio.",
    blocks: [
      ["intro", { kicker: "Servizi · WordPress", title: "Creazione siti\n*WordPress* a Bologna.",
        lead: "Realizziamo siti WordPress su misura per aziende e professionisti: un tema grafico disegnato sul vostro marchio, un pannello semplice per aggiornare i contenuti da soli e un sito veloce, pronto per farsi trovare su Google." }],
      ["services", { anchor: "cosa-comprende", kicker: "Cosa comprende", title: "Un sito WordPress\ncompleto, chiavi in mano.", intro: "",
        items: [
          { title: "Tema grafico esclusivo", text: "Disegniamo il sito sul vostro marchio e sui vostri contenuti, senza modelli preconfezionati uguali a mille altri." },
          { title: "Aggiornamenti in autonomia", text: "Testi, immagini, pagine e notizie si modificano da un pannello semplice. Vi mostriamo come usarlo e restiamo a disposizione." },
          { title: "Velocità e SEO di base", text: "Struttura delle pagine, titoli e descrizioni per Google, dati strutturati, immagini ottimizzate e attenzione ai Core Web Vitals." },
          { title: "Solo i plugin necessari", text: "Moduli di contatto, più lingue, newsletter o negozio online con WooCommerce: scegliamo poche estensioni affidabili, per un sito leggero e sicuro." },
          { title: "Sicurezza e aggiornamenti", text: "Certificato SSL, backup e aggiornamenti di WordPress e dei plugin, per un sito che resta in salute nel tempo." },
        ], extraTitle: "", extraItems: [] }],
      ["text", { anchor: "perche-wordpress", kicker: "Perché WordPress", title: "Il CMS più usato al mondo,\n*su misura* per voi.", background: "grigio",
        body: `WordPress è la piattaforma open source più diffusa per i siti web: è stabile, ha una grande comunità e non vi lega a un fornitore. È la scelta giusta per siti vetrina, siti aziendali, blog e piccoli negozi online che volete aggiornare in autonomia.

Quando servono funzioni particolari, come aree riservate o integrazioni con il gestionale, valutiamo insieme un [sito sviluppato su misura](/siti-web-su-misura/). Per comparire nelle prime posizioni affianchiamo il sito con il [posizionamento SEO](/posizionamento-seo/), e lo ospitiamo sul nostro [hosting](/hosting/).

Alcuni esempi di lavori sono nel [portfolio](/portfolio/).` }],
      ["faq", { anchor: "domande", kicker: "Domande frequenti", title: "Domande sui\nsiti WordPress.", items: [
        { question: "Quanto costa un sito WordPress a Bologna?", answer: "Dipende dal numero di pagine, dalle funzioni e dai contenuti da preparare. Dopo un primo incontro prepariamo un preventivo dettagliato voce per voce, senza costi nascosti." },
        { question: "Potrò aggiornare il sito WordPress da solo?", answer: "Sì. Modificate testi, immagini e pagine dal pannello di WordPress; vi mostriamo come usarlo e restiamo disponibili per qualsiasi dubbio." },
        { question: "Si può aggiungere un negozio online?", answer: "Sì. Con WooCommerce il sito WordPress può vendere prodotti online, con pagamenti, spedizioni e gestione degli ordini." },
        { question: "Rifate anche siti WordPress esistenti?", answer: "Sì. Partiamo da un'analisi del sito attuale, ne conserviamo i contenuti utili e impostiamo i reindirizzamenti per non perdere il posizionamento su Google." },
      ] }],
      ["text", { kicker: "Altri servizi", title: "", body: altri("/siti-wordpress/"), background: "chiaro" }],
      cta("Parliamo del tuo\nsito *WordPress*.", "Raccontaci il progetto: ti rispondiamo con una proposta e un preventivo voce per voce."),
    ],
  },
  {
    slug: "siti-web-su-misura", title: "Siti web su misura", homeIndex: 1,
    metaTitle: "Sviluppo Siti Web su Misura a Bologna | ArchimediaLAB",
    metaDescription: "Sviluppo di siti web su misura a Bologna: aree riservate, configuratori di prodotto, portali e integrazioni con gestionali e CRM. Codice scritto da zero, senza limiti.",
    blocks: [
      ["intro", { kicker: "Servizi · Sviluppo", title: "Siti web\n*su misura* a Bologna.",
        lead: "Quando un modello già pronto non basta, scriviamo il sito da zero: funzioni dedicate, integrazioni con i vostri sistemi e prestazioni curate in ogni dettaglio." }],
      ["services", { anchor: "cosa-sviluppiamo", kicker: "Cosa sviluppiamo", title: "Funzioni costruite\nsul vostro lavoro.", intro: "",
        items: [
          { title: "Aree riservate", text: "Accesso per clienti, agenti o rivenditori con documenti, listini, ordini o materiali dedicati." },
          { title: "Configuratori e preventivatori", text: "Strumenti che guidano il cliente nella scelta di un prodotto o nel calcolo di un preventivo." },
          { title: "Integrazioni", text: "Collegamenti con gestionale, CRM, magazzino o servizi esterni, per evitare di inserire due volte gli stessi dati." },
          { title: "Portali e prenotazioni", text: "Cataloghi complessi, prenotazioni, iscrizioni e flussi su misura per la vostra organizzazione." },
          { title: "Pannello di gestione dedicato", text: "Un pannello pensato per i vostri contenuti, semplice da usare, per aggiornare il sito senza dipendere da noi." },
        ], extraTitle: "", extraItems: [] }],
      ["text", { anchor: "come-lavoriamo", kicker: "Come lavoriamo", title: "Prima l'analisi,\npoi il *codice*.", background: "grigio",
        body: `Ogni progetto su misura parte da un'analisi: cosa deve fare il sito, chi lo userà e con quali sistemi deve dialogare. Da qui scegliamo la tecnologia più adatta e prepariamo un preventivo chiaro.

Sviluppiamo il sito in fasi, con versioni di prova che potete vedere e commentare. Alla consegna il sito è veloce, responsive e costruito secondo le buone pratiche [SEO](/posizionamento-seo/); lo pubblichiamo sul nostro [hosting](/hosting/) e lo seguiamo nel tempo.

Se il progetto non richiede funzioni particolari, un [sito WordPress](/siti-wordpress/) è spesso la soluzione più rapida ed economica: ve lo diciamo con franchezza.` }],
      ["faq", { anchor: "domande", kicker: "Domande frequenti", title: "Domande sui\nsiti su misura.", items: [
        { question: "Quando serve un sito sviluppato su misura?", answer: "Quando il sito deve fare cose specifiche del vostro lavoro: aree riservate, configuratori, integrazioni con il gestionale o processi che un CMS standard non gestisce bene." },
        { question: "Potrò aggiornare i contenuti da solo?", answer: "Sì. Insieme al sito realizziamo un pannello di gestione dedicato, semplice da usare." },
        { question: "Quanto tempo serve per sviluppare un sito su misura?", answer: "Dipende dalle funzioni richieste. Dopo l'analisi iniziale fissiamo un calendario con le fasi di lavoro e le date di consegna." },
      ] }],
      ["text", { kicker: "Altri servizi", title: "", body: altri("/siti-web-su-misura/"), background: "chiaro" }],
      cta("Hai un progetto\n*particolare*?", "Raccontaci cosa deve fare il sito: ti proponiamo la soluzione più adatta e un preventivo chiaro."),
    ],
  },
  {
    slug: "posizionamento-seo", title: "Posizionamento SEO", homeIndex: 2,
    metaTitle: "Posizionamento SEO a Bologna | ArchimediaLAB Web Agency",
    metaDescription: "Posizionamento SEO a Bologna per siti aziendali: analisi delle parole chiave, SEO tecnica, contenuti ottimizzati, SEO locale e migrazioni senza perdere visite.",
    blocks: [
      ["intro", { kicker: "Servizi · SEO", title: "Posizionamento\n*SEO* a Bologna.",
        lead: "Un bel sito serve poco se nessuno lo trova. Lavoriamo su struttura, contenuti e aspetti tecnici perché il vostro sito compaia su Google quando i clienti cercano quello che offrite." }],
      ["services", { anchor: "cosa-facciamo", kicker: "Cosa facciamo", title: "SEO tecnica,\ncontenuti e territorio.", intro: "",
        items: [
          { title: "Analisi delle parole chiave", text: "Scopriamo come i vostri clienti cercano davvero su Google e su quali ricerche conviene puntare." },
          { title: "SEO tecnica", text: "Velocità e Core Web Vitals, struttura delle pagine, sitemap, dati strutturati, versione mobile e indicizzazione corretta." },
          { title: "Contenuti ottimizzati", text: "Titoli, descrizioni e testi scritti per le persone e chiari per i motori di ricerca, una pagina per ogni argomento importante." },
          { title: "SEO locale", text: "Scheda Google Business Profile, dati di contatto coerenti e pagine pensate per chi cerca un servizio a Bologna e dintorni." },
          { title: "Migrazioni senza perdite", text: "Quando rifate il sito, mappiamo i vecchi indirizzi e impostiamo i reindirizzamenti 301 per conservare il posizionamento." },
          { title: "Monitoraggio", text: "Search Console e analisi dei risultati, per correggere ciò che non funziona e migliorare nel tempo." },
        ], extraTitle: "", extraItems: [] }],
      ["text", { anchor: "metodo-seo", kicker: "Il metodo", title: "Risultati costruiti\n*nel tempo*.", background: "grigio",
        body: `La SEO non è un trucco una tantum: è il risultato di un sito tecnicamente solido, di contenuti utili e di un lavoro costante. Diffidate di chi garantisce la prima posizione: nessuno controlla Google. Noi lavoriamo su ciò che si può migliorare e ve lo mostriamo con dati chiari.

La SEO funziona meglio se il sito nasce già ottimizzato: per questo è inclusa nella progettazione dei nostri [siti WordPress](/siti-wordpress/) e dei [siti su misura](/siti-web-su-misura/). Possiamo anche partire dall'analisi di un sito esistente.` }],
      ["faq", { anchor: "domande", kicker: "Domande frequenti", title: "Domande sul\nposizionamento SEO.", items: [
        { question: "In quanto tempo si vedono i risultati della SEO?", answer: "In genere servono alcune settimane per i primi segnali e alcuni mesi per risultati stabili; dipende dalla concorrenza e dalla situazione di partenza del sito." },
        { question: "Potete garantire la prima posizione su Google?", answer: "No, e nessuno può farlo onestamente. Possiamo migliorare tutto ciò che dipende dal sito e misurare i progressi con dati chiari." },
        { question: "Lavorate anche su siti che non avete realizzato voi?", answer: "Sì. Partiamo da un'analisi tecnica e dei contenuti del sito attuale e vi indichiamo gli interventi con il miglior rapporto tra impegno e risultato." },
        { question: "Cos'è la SEO locale?", answer: "È il lavoro per comparire nelle ricerche legate a un luogo, come \"web agency Bologna\": scheda Google Business Profile, recensioni, dati di contatto coerenti e pagine dedicate al territorio." },
      ] }],
      ["text", { kicker: "Altri servizi", title: "", body: altri("/posizionamento-seo/"), background: "chiaro" }],
      cta("Vuoi farti\n*trovare* su Google?", "Partiamo da un'analisi del tuo sito e delle ricerche dei tuoi clienti."),
    ],
  },
  {
    slug: "sviluppo-app", title: "Sviluppo app", homeIndex: 3,
    metaTitle: "Sviluppo App iOS e Android a Bologna | ArchimediaLAB",
    metaDescription: "Sviluppo di app iOS e Android a Bologna collegate al tuo sito e ai tuoi dati: prenotazioni, cataloghi, area clienti e notifiche. Dalla progettazione alla pubblicazione.",
    blocks: [
      ["intro", { kicker: "Servizi · App", title: "Sviluppo app\n*iOS e Android*.",
        lead: "Progettiamo e sviluppiamo app per smartphone collegate al vostro sito e ai vostri dati, per offrire ai clienti un servizio sempre a portata di mano." }],
      ["services", { anchor: "cosa-realizziamo", kicker: "Cosa realizziamo", title: "App utili,\nnon app per forza.", intro: "",
        items: [
          { title: "App per iPhone e Android", text: "Un'unica progettazione per entrambe le piattaforme, con un'interfaccia chiara e coerente con il vostro marchio." },
          { title: "Prenotazioni e cataloghi", text: "Prenotazione di servizi, consultazione di prodotti e listini, richieste di informazioni." },
          { title: "Area clienti", text: "Documenti, ordini, storico e comunicazioni riservate, sincronizzati con il sito e il gestionale." },
          { title: "Notifiche", text: "Avvisi e promemoria per tenere informati i clienti nel momento giusto." },
          { title: "Pubblicazione e manutenzione", text: "Pubblicazione sull'App Store e su Google Play, aggiornamenti per le nuove versioni dei sistemi operativi." },
        ], extraTitle: "", extraItems: [] }],
      ["text", { anchor: "app-o-sito", kicker: "App o sito?", title: "Prima capiamo\nse serve *davvero*.", background: "grigio",
        body: `Un'app ha senso quando i clienti la usano spesso: prenotazioni ricorrenti, area riservata, servizi da avere sempre in tasca. In molti altri casi un sito veloce e ottimizzato per smartphone fa lo stesso lavoro a un costo minore: ve lo diciamo prima di iniziare.

Le app che realizziamo dialogano con i [siti su misura](/siti-web-su-misura/) e con i dati della vostra azienda, e si appoggiano al nostro [hosting](/hosting/) per i servizi online.` }],
      ["faq", { anchor: "domande", kicker: "Domande frequenti", title: "Domande sullo\nsviluppo di app.", items: [
        { question: "Meglio un'app o un sito responsive?", answer: "Dipende da quanto spesso i clienti useranno il servizio. Per un uso occasionale un sito responsive è spesso sufficiente; per servizi ricorrenti un'app offre un'esperienza migliore. Ve lo consigliamo dopo l'analisi." },
        { question: "Pubblicate voi l'app sugli store?", answer: "Sì, curiamo la pubblicazione su App Store e Google Play e gli aggiornamenti successivi." },
        { question: "L'app può collegarsi al mio gestionale?", answer: "Sì, se il gestionale lo consente: valutiamo insieme come scambiare i dati in modo sicuro." },
      ] }],
      ["text", { kicker: "Altri servizi", title: "", body: altri("/sviluppo-app/"), background: "chiaro" }],
      cta("Hai un'idea\nper un'*app*?", "Raccontacela: valutiamo insieme se un'app è la soluzione giusta e quanto costa realizzarla."),
    ],
  },
  {
    slug: "hosting", title: "Hosting e manutenzione", homeIndex: 4,
    metaTitle: "Hosting e Manutenzione Siti Web a Bologna | ArchimediaLAB",
    metaDescription: "Hosting per siti web e WordPress con backup, certificato SSL, aggiornamenti di sicurezza e assistenza diretta da Bologna. Migrazione del sito esistente inclusa nel servizio.",
    blocks: [
      ["intro", { kicker: "Servizi · Hosting", title: "Hosting e\n*manutenzione* siti.",
        lead: "Un sito ha bisogno di una casa affidabile e di cure costanti. Ospitiamo e manteniamo i siti dei nostri clienti, con un'assistenza fatta da persone che conoscono il vostro progetto." }],
      ["services", { anchor: "cosa-comprende", kicker: "Cosa comprende", title: "Il sito online,\nsicuro e veloce.", intro: "",
        items: [
          { title: "Hosting dimensionato", text: "Spazio e risorse scelti in base al sito, per tempi di caricamento rapidi anche nei momenti di traffico." },
          { title: "Backup", text: "Copie di sicurezza regolari del sito, per ripristinarlo rapidamente in caso di problemi." },
          { title: "Certificato SSL", text: "Connessione sicura https, oggi indispensabile anche per Google e per i browser." },
          { title: "Aggiornamenti di sicurezza", text: "Aggiornamento di CMS, plugin e componenti, per proteggere il sito dalle vulnerabilità note." },
          { title: "Assistenza diretta", text: "Un riferimento a Bologna che conosce il vostro sito: niente call center, niente ticket anonimi." },
        ], extraTitle: "", extraItems: [] }],
      ["text", { anchor: "trasferimento", kicker: "Trasferimento", title: "Portare il sito\nda *noi*.", background: "grigio",
        body: `Se il vostro sito è ospitato altrove, ci occupiamo noi del trasferimento: copia dei file e del database, verifica del funzionamento, attivazione del certificato SSL e passaggio finale con il minimo disservizio.

L'hosting si abbina naturalmente ai nostri [siti WordPress](/siti-wordpress/) e [siti su misura](/siti-web-su-misura/): chi ha costruito il sito è anche chi lo tiene in salute.` }],
      ["faq", { anchor: "domande", kicker: "Domande frequenti", title: "Domande su\nhosting e manutenzione.", items: [
        { question: "Posso spostare da voi un sito esistente?", answer: "Sì. Ci occupiamo del trasferimento di file e database e verifichiamo che tutto funzioni prima del passaggio definitivo." },
        { question: "Cosa succede se il sito ha un problema?", answer: "Ci contattate direttamente: interveniamo sul sito e, se serve, lo ripristiniamo da un backup." },
        { question: "La manutenzione è obbligatoria?", answer: "No, ma è consigliata: un sito non aggiornato diventa più lento e più esposto a problemi di sicurezza nel tempo." },
      ] }],
      ["text", { kicker: "Altri servizi", title: "", body: altri("/hosting/"), background: "chiaro" }],
      cta("Un sito sempre\n*in salute*.", "Chiedici un preventivo per hosting e manutenzione, anche per un sito che non abbiamo realizzato noi."),
    ],
  },
];

export function migrateServices() {
  if (getMeta(VERSION)) return;
  let created = 0;
  const ins = db.prepare("INSERT INTO blocks(page_id, type, position, data) VALUES(?, ?, ?, ?)");
  for (const s of SERVICE_PAGES) {
    if (db.prepare("SELECT 1 FROM pages WHERE slug = ?").get(s.slug)) continue;
    const pos = db.prepare("SELECT COALESCE(MAX(position), 0) + 1 AS n FROM pages").get().n;
    const r = db.prepare("INSERT INTO pages(title, slug, meta_title, meta_description, status, position) VALUES(?, ?, ?, ?, 'published', ?)")
      .run(s.title, s.slug, s.metaTitle, s.metaDescription, pos);
    s.blocks.forEach(([type, data], i) => ins.run(Number(r.lastInsertRowid), type, i, JSON.stringify(data)));
    created++;
  }

  // home: ogni servizio dell'elenco porta alla sua pagina; "Foto e video" porta alla comunicazione multimediale
  const home = db.prepare("SELECT id FROM pages WHERE slug = ''").get();
  if (home) {
    for (const b of db.prepare("SELECT id, data FROM blocks WHERE page_id = ? AND type = 'services'").all(home.id)) {
      const d = JSON.parse(b.data);
      SERVICE_PAGES.forEach((s) => { const it = d.items?.[s.homeIndex]; if (it && !it.link) it.link = `/${s.slug}/`; });
      if (d.extraTitle && !d.extraLink) d.extraLink = "/comunicazione-multimediale/";
      db.prepare("UPDATE blocks SET data = ? WHERE id = ?").run(JSON.stringify(d), b.id);
    }
  }

  // reindirizzamenti: i vecchi indirizzi dei servizi ora portano alle pagine dedicate
  const st = getSettings();
  const retarget = { "/hosting/": null, "/app/": "/sviluppo-app/", "/siti-web/": "/siti-wordpress/", "/realizzazione-siti-web/": "/siti-wordpress/" };
  let redirects = (st.redirects || []).filter((r) => !(r.from === "/hosting/" && r.to === "/#servizi"))
    .map((r) => (retarget[r.from] && r.to === "/#servizi" ? { ...r, to: retarget[r.from] } : r));
  const have = new Set(redirects.map((r) => r.from));
  for (const r of [{ from: "/seo/", to: "/posizionamento-seo/" }, { from: "/wordpress/", to: "/siti-wordpress/" }, { from: "/applicazioni/", to: "/sviluppo-app/" }, { from: "/manutenzione/", to: "/hosting/" }])
    if (!have.has(r.from)) redirects.push(r);

  // piè di pagina: link diretti alle pagine dei servizi
  const footerLinks = [
    { label: "Siti WordPress", link: "/siti-wordpress/" }, { label: "Siti su misura", link: "/siti-web-su-misura/" },
    { label: "SEO", link: "/posizionamento-seo/" }, { label: "App", link: "/sviluppo-app/" }, { label: "Hosting", link: "/hosting/" },
    ...(st.footerLinks || []).filter((l) => !/#servizi$/.test(l.link) && !["/siti-wordpress/", "/posizionamento-seo/", "/hosting/", "/sviluppo-app/", "/siti-web-su-misura/"].includes(l.link)),
  ];
  saveSettings({ ...st, redirects, footerLinks });
  setMeta(VERSION, Date.now());
  markChanged();
  console.log(`Pagine dei servizi: ${created} create.`);
}
