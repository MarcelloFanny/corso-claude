// Contenuti iniziali: la home page attuale di ArchimediaLAB, già divisa in blocchi modificabili.
import { db, saveSettings, markChanged } from "./db.js";

export function seedIfEmpty() {
  if (db.prepare("SELECT COUNT(*) n FROM pages").get().n > 0) return;

  saveSettings({
    siteName: "ArchimediaLAB",
    legalName: "Archimedia srl",
    siteUrl: "https://www.archimedialab.it",
    description: "Web agency a Bologna specializzata nella realizzazione di siti web WordPress e su misura, ottimizzazione SEO, sviluppo app e hosting.",
    email: "info@archimedialab.it",
    phone: "",
    street: "Via Turchese 12", postalCode: "40138", city: "Bologna", region: "BO",
    vat: "", foundingYear: "1996",
    privacyUrl: "https://www.iubenda.com/privacy-policy/723833",
    social: [{ label: "Facebook", url: "https://www.facebook.com/archimedialabsrl/" }],
    nav: [
      { label: "Servizi", link: "/#servizi" }, { label: "Metodo", link: "/#metodo" }, { label: "Lavori", link: "/#lavori" },
      { label: "Chi siamo", link: "/#studio" }, { label: "Domande", link: "/#faq" }, { label: "Preventivo", link: "/#contatti", cta: true },
    ],
    footerLinks: [
      { label: "Realizzazione siti web", link: "/#servizi" }, { label: "Siti WordPress", link: "/#servizi" },
      { label: "SEO", link: "/#servizi" }, { label: "Hosting", link: "/#servizi" },
    ],
    ogImage: null,
    // indirizzi del sito precedente: da completare con l'elenco di Google Search Console
    redirects: [{ from: "/web-agency/", to: "/" }],
  });

  const page = db.prepare(`INSERT INTO pages(title, slug, meta_title, meta_description, status, position) VALUES(?, '', ?, ?, 'published', 0)`)
    .run("Home page", "Realizzazione Siti Web Bologna | ArchimediaLAB Web Agency",
      "Web agency a Bologna dal 1996: realizzazione siti web professionali in WordPress o su misura, SEO, app e hosting. Richiedi un preventivo senza impegno.");
  const pageId = Number(page.lastInsertRowid);

  const blocks = [
    ["hero", {
      tag: "Web agency a Bologna · dal 1996",
      title: "Realizzazione\n*siti web* a Bologna",
      rotatorPrefix: "Siti che",
      rotatorWords: ["si trovano su Google.", "si aggiornano da soli.", "caricano in un attimo.", "crescono con te."],
      lead: "ArchimediaLAB è la web agency di Bologna che dal 1996 progetta e realizza siti web per aziende e professionisti: siti WordPress facili da aggiornare, siti sviluppati su misura, ottimizzazione SEO per farsi trovare su Google, app e hosting. Un solo studio, dal progetto alla messa online.",
      primaryLabel: "Richiedi un preventivo", primaryLink: "#contatti",
      secondaryLabel: "Scopri i servizi", secondaryLink: "#servizi", image: null,
    }],
    ["marquee", { items: ["Siti WordPress", "Siti su misura", "SEO", "App mobile", "Hosting", "Assistenza", "Dal 1996 a Bologna"] }],
    ["services", {
      anchor: "servizi", kicker: "Servizi",
      title: "Web design e sviluppo\nsiti web per aziende\ne professionisti.",
      intro: "La realizzazione di siti web è il nostro mestiere principale. Che ti serva un sito vetrina, un sito aziendale con molte pagine o un portale con funzioni dedicate, seguiamo tutto internamente: progettazione, sviluppo, posizionamento sui motori di ricerca, hosting e assistenza.",
      items: [
        { title: "Creazione siti WordPress", text: "WordPress è il CMS open source più usato al mondo. Disegniamo un tema esclusivo per la tua azienda e ti consegniamo un pannello semplice per aggiornare testi, immagini e pagine in autonomia." },
        { title: "Sviluppo siti web su misura", text: "Quando servono funzioni specifiche, come aree riservate, configuratori di prodotto o integrazioni con il gestionale, scriviamo il codice da zero, senza i limiti di un modello già pronto." },
        { title: "Siti responsive e posizionamento SEO", text: "Siti veloci su smartphone, tablet e computer, costruiti per comparire su Google e sugli altri motori di ricerca: architettura delle pagine, testi ottimizzati, dati strutturati e Core Web Vitals." },
        { title: "Sviluppo app iOS e Android", text: "App mobile collegate al tuo sito e ai tuoi dati, per offrire ai clienti prenotazioni, cataloghi o servizi direttamente dallo smartphone." },
        { title: "Hosting e manutenzione siti", text: "Hosting dimensionato su ogni sito, con backup, certificato SSL, aggiornamenti di sicurezza e un'assistenza fatta da persone che conoscono il tuo progetto." },
      ],
      extraTitle: "Foto e video per il tuo sito",
      extraItems: ["Fotografia di prodotto", "Video aziendali", "Grafica e immagine coordinata", "Sala posa a noleggio"],
    }],
    ["steps", {
      anchor: "metodo", kicker: "Il metodo",
      title: "Come realizziamo il tuo sito web, in quattro passaggi.",
      lead: "Ogni sito è un teorema: si parte da un'ipotesi e si arriva a una dimostrazione.",
      items: [
        { label: "Ipotesi", title: "Analisi e preventivo", text: "Studiamo obiettivi, pubblico, concorrenti e le parole chiave che i tuoi clienti cercano su Google. Da qui nascono il progetto del sito e un preventivo chiaro.", need: "un'ora per il primo incontro, in studio o online" },
        { label: "Costruzione", title: "Web design e sviluppo", text: "Disegniamo la struttura delle pagine e l'interfaccia, poi sviluppiamo il sito in WordPress o con codice dedicato. Vedi il sito crescere passo dopo passo.", need: "testi, logo e foto; se non le hai, le scattiamo noi" },
        { label: "Dimostrazione", title: "Test, SEO e messa online", text: "Controlliamo il sito su browser e dispositivi diversi, ottimizziamo SEO e velocità di caricamento, poi lo pubblichiamo sul nostro hosting.", need: "l'ultima revisione e il tuo via libera" },
        { label: "C.V.D.", title: "Assistenza nel tempo", text: "Come volevasi dimostrare: il sito è online e lavora per te. Restiamo al tuo fianco con assistenza, aggiornamenti e nuove funzioni quando la tua attività cresce.", need: "solo un'email o una telefonata" },
      ],
    }],
    ["works", {
      anchor: "lavori", kicker: "Lavori",
      title: "Siti web realizzati,\ncon i crediti in chiaro.",
      intro: "Per ogni progetto indichiamo cosa abbiamo fatto noi: il sito, le foto, il video, l'hosting. Spesso tutto, sotto lo stesso tetto.",
      items: [
        { name: "Nome cliente", subtitle: "Sito per studio professionale · Bologna", credits: ["Sito WordPress", "Foto", "Hosting"], category: "WordPress" },
        { name: "Nome cliente", subtitle: "Sito aziendale · Emilia-Romagna", credits: ["Sviluppo su misura", "SEO", "Hosting"], category: "Su misura" },
        { name: "Nome cliente", subtitle: "App di servizi · Italia", credits: ["App iOS e Android", "Sito"], category: "App" },
        { name: "Nome cliente", subtitle: "Sito per ristorante · Bologna", credits: ["Sito WordPress", "Foto", "Video"], category: "WordPress" },
      ],
    }],
    ["studio", {
      anchor: "studio", kicker: "Chi siamo", title: "Web agency a Bologna\ndal 1996.",
      number: "30", numberCaption: "anni di siti web a Bologna",
      body: "ArchimediaLAB nasce a Bologna nel 1996 come laboratorio multimediale, quando il web in Italia muoveva i primi passi. Da allora realizziamo siti internet per professionisti, aziende e realtà del territorio, seguendo ogni evoluzione: dalle prime pagine statiche ai CMS, dal responsive alle app.\n\nIl nome viene da Archimede: «Datemi un punto d'appoggio e solleverò il mondo». Per un'azienda quel punto d'appoggio oggi è il sito web. Lavoriamo in un gruppo piccolo: per te significa un unico referente, tempi chiari e la possibilità di passare in studio, in Via Turchese, per parlare del progetto di persona.",
      facts: [{ value: "1996", label: "anno di fondazione" }, { value: "WP + codice", label: "WordPress o sviluppo su misura" }, { value: "1 referente", label: "dal preventivo all'assistenza" }, { value: "Bologna", label: "studio in Via Turchese 12" }],
    }],
    ["faq", {
      anchor: "faq", kicker: "Domande frequenti", title: "Domande sulla\nrealizzazione\ndi un sito web.",
      items: [
        { question: "Quanto costa realizzare un sito web a Bologna?", answer: "Il prezzo di un sito web dipende dal numero di pagine, dalle funzioni richieste e dai contenuti da preparare. Dopo un primo incontro prepariamo un preventivo dettagliato voce per voce, senza costi nascosti." },
        { question: "Quanto tempo serve per realizzare un sito web?", answer: "Un sito vetrina in WordPress richiede in genere alcune settimane. Un sito sviluppato su misura o collegato a un gestionale richiede più tempo. Il calendario si fissa insieme all'avvio del progetto." },
        { question: "Meglio un sito WordPress o un sito sviluppato su misura?", answer: "WordPress è ideale per siti vetrina, siti aziendali e blog che vuoi aggiornare in autonomia. Lo sviluppo su misura serve quando hai bisogno di funzioni specifiche, come aree riservate, configuratori o integrazioni. Ti consigliamo la soluzione più adatta dopo l'analisi iniziale." },
        { question: "Il sito sarà ottimizzato per Google e per gli smartphone?", answer: "Sì. Ogni sito è responsive, cioè si adatta a smartphone e tablet, ed è costruito secondo le buone pratiche SEO: struttura delle pagine, testi, dati strutturati, velocità di caricamento e Core Web Vitals." },
        { question: "Potrò aggiornare il sito in autonomia?", answer: "Sì. Con WordPress modifichi testi, immagini e pagine da un pannello di gestione semplice, e ti mostriamo come usarlo." },
        { question: "Vi occupate anche di hosting e manutenzione del sito?", answer: "Sì. Offriamo hosting dimensionato su ogni sito, con backup, certificato SSL, aggiornamenti di sicurezza e assistenza diretta dal nostro studio di Bologna." },
        { question: "Lavorate solo con aziende di Bologna?", answer: "No. Il nostro studio è a Bologna e seguiamo volentieri chi passa a trovarci, ma realizziamo siti web per clienti in tutta l'Emilia-Romagna e in Italia, anche a distanza." },
      ],
    }],
    ["contact", {
      anchor: "contatti", marquee: "Preventivo sito web", kicker: "Contatti",
      title: "Richiedi un preventivo per il tuo sito web.",
      text: "Raccontaci il tuo progetto: ti rispondiamo con una proposta e un preventivo voce per voce, senza impegno.",
      showForm: true, options: ["Nuovo sito", "Rifacimento sito", "SEO", "App", "Hosting", "Foto e video"],
    }],
  ];
  const ins = db.prepare("INSERT INTO blocks(page_id, type, position, data) VALUES(?, ?, ?, ?)");
  blocks.forEach(([type, data], i) => ins.run(pageId, type, i, JSON.stringify(data)));
  markChanged();
  console.log("Contenuti iniziali importati (home page di ArchimediaLAB).");
}
