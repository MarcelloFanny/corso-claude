# ArchimediaLAB: guida all'installazione

Questa guida porta dal pacchetto scaricato al sito online su **www.archimedialab.it** (hosting Aruba),
con il pannello per modificarlo. Non servono competenze di programmazione: tempo stimato 1–2 ore,
di cui pochi minuti con il sito non raggiungibile.

---

## Come funziona, in breve

```
  IL TUO COMPUTER                                   ARUBA  (www.archimedialab.it)
  ┌──────────────────────────────┐   "Pubblica"     ┌────────────────────────────────┐
  │ Pannello  http://localhost   │ ───── FTP ─────▶ │ Sito: pagine già pronte, veloci│
  │ testi, pagine, immagini      │                  │ Modulo contatti → email a voi  │
  │ (cartella data/)             │ ◀──── FTP ────── │ Messaggi e indirizzi non trovati│
  └──────────────────────────────┘                  └────────────────────────────────┘
```

- Il **pannello** gira sul vostro computer. Lì modificate pagine, blocchi, immagini, menu e reindirizzamenti.
- Il pulsante **Pubblica** genera il sito e lo carica su Aruba via FTP (solo i file cambiati).
- Su Aruba resta un sito fatto di pagine statiche (velocissimo) più due piccoli script PHP:
  il modulo contatti (invia le richieste per email) e la pagina 404 (registra i link sbagliati).
- Aruba non può eseguire il pannello: l'hosting Linux di Aruba supporta PHP ma non Node.js.
  Per avere il pannello online servirebbe un server diverso (vedi la Parte D).

---

## Contenuto del pacchetto

| File / cartella | A cosa serve |
|---|---|
| `INSTALLAZIONE.md` / `.pdf` | questa guida |
| `Avvia ArchimediaLAB.bat` | avvio del pannello su **Windows** (doppio clic) |
| `Avvia ArchimediaLAB.command` | avvio del pannello su **Mac** (doppio clic) |
| `README.md` | descrizione tecnica del progetto |
| `admin/` | il pannello |
| `assets/` | grafica del sito: stili, animazioni, font, logo, icone |
| `logo/` | marchio ArchimediaLAB in alta risoluzione (PNG) |
| `src/`, `scripts/`, `server.js` | il programma |
| `deploy/` | guide e configurazioni per i server (Aruba, nginx, Apache, Docker…) |

Le cartelle `data/` (database e immagini caricate) e `public/` (sito generato) vengono create al primo avvio.

---

# Parte A — Installare il pannello sul computer

Scegliete il computer da cui gestirete il sito (Windows 10/11 o macOS recente).
Più persone possono lavorarci a turno sullo stesso computer; vedi "Domande frequenti" per l'uso in rete.

### A1. Installare Node.js (una volta sola)

1. Aprire **https://nodejs.org** e scaricare la versione **LTS** (numero 22 o superiore).
2. Installarla lasciando tutte le opzioni predefinite.
3. Verifica (facoltativa): aprire il **Terminale** (Mac) o **Prompt dei comandi** (Windows) e scrivere
   `node -v`: deve comparire `v22…` o un numero più alto.

### A2. Copiare il pacchetto

1. Estrarre lo ZIP in una cartella stabile, per esempio
   - Windows: `Documenti\ArchimediaLAB`
   - Mac: `Documenti/ArchimediaLAB`
2. Non metterla in una cartella sincronizzata (OneDrive, iCloud, Dropbox): il database non lo gradisce.
   Per le copie di sicurezza c'è la funzione di backup (Parte C).

### A3. Primo avvio e configurazione guidata

- **Windows**: doppio clic su `Avvia ArchimediaLAB.bat`.
  Se Windows mostra "PC protetto da Windows", cliccare *Ulteriori informazioni* → *Esegui comunque*.
- **Mac**: clic destro su `Avvia ArchimediaLAB.command` → **Apri** → **Apri** (solo la prima volta,
  perché il file non viene dall'App Store).

Al primo avvio:

1. Vengono installati i componenti (serve internet, 1–3 minuti).
2. Parte la **configurazione guidata**, che chiede:

| Domanda | Cosa rispondere |
|---|---|
| Dove verrà pubblicato il sito? | `1` (Aruba) |
| Server FTP | di solito `ftp.archimedialab.it` |
| Utente FTP / Password FTP | dal pannello di controllo Aruba → *Hosting Linux* → *Gestione FTP* (o dall'email di attivazione del servizio) |
| Cartella del sito sull'hosting | **Aruba Business (Plesk)**: `/httpdocs`; Aruba Hosting Linux: `/www.archimedialab.it` (la "Radice documento" indicata nel pannello Aruba) |
| Casella mittente | una casella email **esistente** sul vostro dominio, es. `info@archimedialab.it` |
| Porta del pannello | lasciare `3000` |
| Email e password del pannello | quelle con cui entrerete nel pannello (password di almeno 10 caratteri) |

3. La configurazione **prova subito la connessione con Aruba** e avvisa se trova ancora i file del vecchio sito.
4. Si apre il browser su **http://localhost:3000/admin**: accedete con l'email e la password appena scelte.

> I dati FTP vengono salvati nel file `.env` della cartella, leggibile solo dal vostro utente.
> Non inviate mai quel file per email. Per cambiarli: Prompt/Terminale nella cartella e `npm run configura`.

### Uso quotidiano

- Doppio clic su **Avvia ArchimediaLAB** → si apre il pannello nel browser.
- Lasciare aperta la finestra nera mentre si lavora; chiuderla per spegnere il pannello.
- Le modifiche si salvano da sole; diventano visibili sul sito solo con **Pubblica**.

---

# Parte B — Prima pubblicazione su www.archimedialab.it

Fate questi passi nell'ordine, in un momento di poco traffico.

### B1. Backup del sito attuale (obbligatorio)

1. Installare **FileZilla** (filezilla-project.org) e collegarsi con gli stessi dati FTP.
2. Scaricare sul computer **tutta** la cartella del sito (es. `/www.archimedialab.it`).
3. Il vecchio sito è WordPress e usa un database: dal pannello di controllo Aruba →
   *Database MySQL* → *phpMyAdmin* → selezionare il database → **Esporta** → Esegui. Conservare il file.

### B2. Elenco degli indirizzi del vecchio sito

Servono per non perdere il posizionamento su Google.

1. **Google Search Console** → proprietà archimedialab.it → *Indicizzazione* → *Pagine* → **Esporta**.
   (Se Search Console non è ancora attiva: cercare `site:archimedialab.it` su Google e annotare gli indirizzi.)
2. Nel pannello → **Reindirizzamenti**: ci sono già 30 regole preparate e alcune pagine sono state ricreate:

| Vecchio indirizzo | Nel nuovo sito |
|---|---|
| `/portfolio/` | pagina Portfolio (stesso indirizzo) |
| `/portfolio_page/acqua-degli-dei/` e gli altri progetti | `/portfolio/acqua-degli-dei/` … (301) |
| `/portfolio/lookbook-sharu/`, `/comunicazione-multimediale/` | pagine vere, stesso indirizzo |
| `/web-agency/` | home (301) |
| `/hosting/` | pagina Hosting e manutenzione (stesso indirizzo) |
| `/app/`, `/seo/`, `/siti-web/` | pagine dei servizi: Sviluppo app, Posizionamento SEO, Siti WordPress (301) |
| `/category/*`, `/tag/*`, `/wp-content/*`, `?p=123` … | pagina più adatta (301) |

3. Con la casella **Prova un indirizzo** controllate ogni indirizzo dell'elenco esportato: se risulta
   "Non trovato", aggiungete un reindirizzamento verso la pagina nuova più simile. Poi **Salva reindirizzamenti**.

### B3. Completare i contenuti

Nel pannello:

- **Impostazioni**: P.IVA, telefono (già inserito 051 4070493: verificare), email, social, link del menu.
- **Pagine → Portfolio** e le pagine dei 4 progetti: i testi sono brevi, completateli e aggiungete le immagini.
- **Pagine dei servizi** (Siti WordPress, Siti su misura, Posizionamento SEO, Sviluppo app, Hosting): rileggete testi e
  domande frequenti e adattateli a ciò che offrite davvero (es. se non sviluppate app, mettete la pagina in bozza
  e togliete il servizio dalla home).
- **Immagini**: per ogni foto scrivete il *testo alternativo* (serve a Google e all'accessibilità).
- Controllate tutte le pagine con l'**anteprima** (Computer / Telefono) a destra dell'editor.

### B4. HTTPS su Aruba

Pannello di controllo Aruba → *Hosting* → **Certificato SSL**: verificare che sia attivo per
`www.archimedialab.it` e `archimedialab.it`. Il sito nuovo porta automaticamente tutti su `https://www.`.

### B5. Togliere il vecchio sito

Con FileZilla, dentro la cartella del sito, creare una cartella `_vecchio-sito` e **spostarci tutti i file e le
cartelle del vecchio WordPress** (`wp-admin`, `wp-content`, `wp-includes`, `index.php`, `.htaccess`, `wp-config.php`…).

> Il pannello non cancella mai file che non ha caricato lui: i file vecchi rimasti sarebbero ancora raggiungibili
> e il vecchio `.htaccess` potrebbe interferire con quello nuovo. Dopo qualche settimana di verifica,
> la cartella `_vecchio-sito` si può eliminare (il backup del passo B1 resta).

### B6. Pubblicare

Nel pannello premere **Pubblica**. Al primo invio vengono caricati tutti i file (qualche minuto);
al termine compare *"Sito pubblicato online: … file caricati"*.

### B7. Verifiche

| Prova | Risultato atteso |
|---|---|
| aprire `https://www.archimedialab.it` | il nuovo sito |
| aprire `http://archimedialab.it` | porta a `https://www.archimedialab.it` |
| aprire `https://www.archimedialab.it/web-agency/` | porta alla home |
| aprire `https://www.archimedialab.it/portfolio_page/terra-demilia/` | porta a `/portfolio/terra-demilia/` |
| inviare una richiesta dal modulo contatti | arriva un'email alla casella delle Impostazioni (controllare anche lo spam) |
| pannello → Messaggi → *Scarica messaggi dal sito* | compare la richiesta di prova |
| `https://www.archimedialab.it/sitemap.xml` | elenco delle pagine |

### B8. Google e motori di ricerca

1. **Google Search Console** → *Sitemap* → inviare `https://www.archimedialab.it/sitemap.xml`.
2. **Bing Webmaster Tools** → stessa sitemap.
3. **Google Business Profile**: nome, indirizzo e telefono identici a quelli del sito.

### B9. Nelle settimane successive

Una volta a settimana per il primo mese: pannello → **Reindirizzamenti** → **Aggiorna dal sito**.
Compaiono gli indirizzi cercati senza successo (link vecchi, errori di battitura): con **Reindirizza**
li mandate alla pagina giusta, poi **Pubblica**.

---

# Parte C — Lavorare con il pannello

| Cosa | Dove |
|---|---|
| Modificare un testo | Pagine → pagina → clic sul blocco → modificare (salva da solo) |
| Aggiungere una sezione | "+ Aggiungi un blocco qui" → scegliere il tipo (14 tipi: testo, immagine, galleria, servizi, FAQ…) |
| Spostare una sezione | trascinare con la maniglia ⋮⋮ oppure frecce ↑ ↓ |
| Nascondere senza eliminare | pulsante ◉ sul blocco |
| Nuova pagina | Pagine → "+ Nuova pagina" (nasce in bozza) → impostazioni pagina → Stato: Pubblicata |
| Titolo e descrizione per Google | apri la pagina → riquadro "Pagina" in alto (con anteprima del risultato Google) |
| Voci del menu | Impostazioni → Menu principale |
| Parole in rosso nei titoli | scriverle `*tra asterischi*` |
| Grassetto, link, elenchi nei testi | pulsanti sopra il campo di testo |
| Rendere visibili le modifiche | **Pubblica** (in alto a destra compare "Modifiche da pubblicare") |
| Mettere il sito in manutenzione | Impostazioni → spunta **Sito in manutenzione** (titolo e messaggio facoltativi) → Salva → **Pubblica**. Tutte le pagine mostrano la pagina di manutenzione con codice 503, così Google non le toglie dai risultati; in alto nel pannello compare il bollino rosso. Per tornare online: togli la spunta → Salva → Pubblica |

### Backup

- Tutto il contenuto (pagine, testi, immagini, impostazioni) è nella cartella **`data/`**.
- Copia datata: Prompt/Terminale nella cartella del pannello → `npm run backup`
  (crea `data/backup/AAAA-MM-GG_HHMM`, tiene gli ultimi 14).
- Copiate regolarmente `data/` (o `data/backup/`) su un disco esterno o un cloud.
- **Per spostare il pannello su un altro computer**: installate il pacchetto sul nuovo computer
  (Parte A, senza rifare la configurazione) e copiate lì la cartella `data/` e il file `.env`.

---

# Parte D — In alternativa: pannello online su un server

Se in futuro volete il pannello raggiungibile da qualunque luogo (più persone, da casa e ufficio),
serve un server che esegua Node.js 22+ (es. **Aruba Cloud VPS**, o servizi come Render, Railway, Fly.io).
Con questa soluzione il sito e il pannello stanno sullo stesso server e il modulo contatti salva i messaggi
direttamente nel pannello.

In breve (dettagli in `deploy/MESSA-ONLINE.md`):

```bash
git clone https://github.com/MarcelloFanny/corso-claude.git
cd corso-claude/archimedialab
npm ci --omit=dev
npm run configura                    # scegliere 2 (server Node.js)
npm i -g pm2 && pm2 start deploy/ecosystem.config.cjs && pm2 save && pm2 startup
```

poi configurare HTTPS con `deploy/nginx-archimedialab.conf` (o Apache) e certbot.
In alternativa c'è Docker: `docker compose -f deploy/docker-compose.yml up -d --build`.

---

## Domande frequenti

**Il pannello si apre ma la pagina è bianca / "impossibile raggiungere il sito".**
La finestra nera è stata chiusa o mostra un errore: riavviate con *Avvia ArchimediaLAB*.
Se l'errore parla di "porta già in uso", un'altra copia è già aperta oppure cambiate porta con `npm run configura`.

**"Pubblica" dà errore di caricamento.**
Il sito viene comunque generato in `public/`. Controllate la connessione internet e i dati FTP
(`npm run configura` li riprova), poi premete di nuovo Pubblica: riparte da dove si era fermato.

**Le email del modulo non arrivano.**
Controllate lo spam e che la *casella mittente* (`npm run configura`) esista davvero su Aruba.
I messaggi sono comunque salvati: pannello → Messaggi → *Scarica messaggi dal sito*.

**Possiamo lavorarci in più persone?**
Sì, a turno sullo stesso computer (ognuno con il suo utente: `npm run configura` → crea un altro utente).
Per lavorare da computer diversi conviene la Parte D (pannello online).

**Come aggiorno il programma quando arriva una nuova versione?**
Sostituite tutto **tranne** la cartella `data/` e il file `.env`, poi riavviate (se compare la richiesta,
lasciate che reinstalli i componenti). Prima fate un backup.

**Il sito è lento o ha problemi su Google?**
Il sito generato ottiene 100/100 in Lighthouse (velocità, accessibilità, buone pratiche, SEO).
Se una pagina peggiora, di solito è un'immagine molto grande: il pannello le ottimizza, ma conviene
caricare foto di al massimo 3000 px di lato.

---

## Promemoria finale

- [ ] Node.js installato, pacchetto estratto, configurazione completata (connessione FTP riuscita)
- [ ] Backup del vecchio sito (file + database)
- [ ] Elenco indirizzi da Search Console controllato nei Reindirizzamenti
- [ ] Impostazioni complete (P.IVA, telefono, email), progetti con testi e immagini
- [ ] SSL attivo su Aruba
- [ ] Vecchi file spostati in `_vecchio-sito`
- [ ] Pubblica → verifiche B7 tutte superate
- [ ] Sitemap inviata a Google e Bing, Google Business Profile allineato
- [ ] Backup periodico di `data/` organizzato
