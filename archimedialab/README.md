# ArchimediaLAB: sito e CMS

Sito di ArchimediaLAB con un pannello di gestione su misura. Dal pannello si modificano, aggiungono, spostano,
nascondono ed eliminano pagine, blocchi di contenuto e immagini. Ogni volta che si preme **Pubblica**
il sito viene rigenerato come pagine HTML statiche: resta velocissimo (Lighthouse 100/100/100/100).

## Installazione

**Guida completa passo passo: [INSTALLAZIONE.md](INSTALLAZIONE.md)** (anche in PDF).
In breve: installare Node.js LTS, doppio clic su `Avvia ArchimediaLAB.bat` (Windows) o `Avvia ArchimediaLAB.command` (Mac):
installa i componenti, avvia la configurazione guidata (`npm run configura`: dati FTP di Aruba con prova di connessione,
utente del pannello) e apre il pannello nel browser.

## Avvio manuale

Serve Node.js 22.13 o successivo (il database SQLite è incluso in Node, non va installato nulla).

```
npm install
ADMIN_EMAIL=nome@archimedialab.it ADMIN_PASSWORD='una-password-lunga' npm start
```

- Sito: http://localhost:3000
- Pannello: http://localhost:3000/admin

`ADMIN_EMAIL` e `ADMIN_PASSWORD` servono solo al primo avvio per creare l'utente. In alternativa,
o per aggiungere altri utenti e cambiare password:

```
npm run crea-utente -- nome@archimedialab.it
```

Al primo avvio il database viene riempito con la home page attuale, già divisa in blocchi.

## Cosa si fa dal pannello

| Sezione | Cosa permette |
|---|---|
| **Pagine** | creare, duplicare, riordinare ed eliminare pagine; indirizzo, titolo e descrizione per Google, immagine social, bozza/pubblicata, esclusione dai motori di ricerca |
| **Editor di pagina** | aggiungere blocchi in qualunque punto, modificarli (salvataggio automatico), trascinarli o spostarli con le frecce, nasconderli, duplicarli, eliminarli; anteprima dal vivo su computer e telefono; anteprima del risultato su Google con conteggio caratteri |
| **Immagini** | caricamento multiplo con trascinamento; ogni foto diventa WebP in più larghezze (480–2400 px); testo alternativo; avviso se l'immagine è usata prima di eliminarla |
| **Documenti** | PDF da far scaricare dal sito (contratto hosting, informative): pubblicati in `/documenti/` |
| **Messaggi** | le richieste inviate dal modulo contatti e dai moduli personalizzati |
| **Reindirizzamenti** | vecchi indirizzi → nuovi (301), anche per intere sezioni con `*`; elenco degli indirizzi non trovati (404) con reindirizzamento in un clic; prova di un indirizzo |
| **Impostazioni** | nome, ragione sociale, indirizzo, telefono, email, P.IVA, social, menu principale, link del piè di pagina, immagine social predefinita |
| **Account** | cambio password |

Le modifiche restano in bozza finché non si preme **Pubblica** (in alto a destra compare "Modifiche da pubblicare").

### Blocchi disponibili

Apertura (hero) · Intestazione pagina · Nastro scorrevole · Elenco servizi · Metodo/passaggi · Lavori/portfolio
· Chi siamo con numero grande · Domande frequenti · Contatti e modulo · Testo · Testo e immagine · Immagine
· Galleria · Invito all'azione · Modulo personalizzato.

Nei titoli, le parole `*tra asterischi*` diventano rosse. Nei testi: riga vuota tra i paragrafi, `**grassetto**`,
`[testo](link)`, righe che iniziano con `- ` per gli elenchi e `## ` per i sottotitoli.

## SEO automatica a ogni pubblicazione

- title, description, canonical, Open Graph e Twitter per ogni pagina
- dati strutturati: Organization/ProfessionalService su tutte le pagine, WebSite sulla home,
  BreadcrumbList sulle pagine interne, FAQPage dove c'è un blocco Domande frequenti
- un solo H1 per pagina (il primo titolo), `sitemap.xml`, `robots.txt`, pagina 404
- immagini WebP con `srcset`, dimensioni dichiarate e caricamento differito

## Struttura

```
server.js          server: sito pubblicato, pannello, API, modulo contatti
src/blocks.js      catalogo dei blocchi e dei campi (da qui il pannello genera i moduli)
src/render.js      trasforma blocchi e pagine in HTML
src/build.js       "Pubblica": genera public/ (CSS incorporato, JS minificato, sitemap, .htaccess)
src/api.js         API del pannello (protette da login)
src/auth.js        utenti, sessioni, limite tentativi, protezione CSRF
src/media.js       caricamento e ottimizzazione immagini
src/seed.js        contenuti iniziali
src/target.js      modalità "node" o "aruba" (hosting PHP + FTP)
src/ftp.js         caricamento incrementale su FTP e lettura dei messaggi dall'hosting
src/contatto-php.js script PHP del modulo contatti per hosting PHP
src/redirects.js   reindirizzamenti 301 (anche con *)
src/legacy.js      migrazione dal vecchio sito WordPress: pagine portfolio e servizi ricreate, reindirizzamenti
src/service-pages.js pagine dedicate ai servizi (WordPress, su misura, SEO, app, hosting)
admin/             il pannello (HTML, CSS, JS senza framework)
assets/            CSS, JS, font, logo e icone del sito
logo/              file del marchio ArchimediaLAB in alta risoluzione
data/              database e immagini caricate (creata al primo avvio, non va nel repository)
public/            sito generato (creato da "Pubblica", non va nel repository)
```

## Messa online

**Su Aruba (hosting attuale)**: pannello sul proprio computer, sito pubblicato su Aruba via FTP con un clic,
modulo contatti in PHP con invio email. Guida: **[deploy/ARUBA.md](deploy/ARUBA.md)**, configurazione: `deploy/.env.aruba.example`.

**Su un server Node.js** (VPS, cloud): pannello online.

Guida completa per www.archimedialab.it: **[deploy/MESSA-ONLINE.md](deploy/MESSA-ONLINE.md)**
(salvataggio del sito attuale, installazione, prova, reindirizzamenti 301, cambio DNS/HTTPS, Search Console).

File pronti in `deploy/`: configurazione nginx e Apache con HTTPS, PM2, Docker/docker-compose, `.env.example`, backup notturno.

- `npm run backup`: copia coerente di database e immagini in `DATA_DIR/backup/` (tiene gli ultimi 14)
- `/salute`: risponde `{"ok":true}`, per il monitoraggio
- Pannello → Impostazioni → **Reindirizzamenti 301** per i vecchi indirizzi del sito (inclusi anche nel `.htaccess` generato)

## Sicurezza

- password cifrate con scrypt, sessioni in cookie HttpOnly e SameSite=Strict
- massimo 8 tentativi di accesso sbagliati ogni 15 minuti per indirizzo
- le richieste che modificano dati devono arrivare dal pannello (intestazione dedicata e controllo dell'origine)
- tutto il testo inserito viene "escapato": nel sito non finisce HTML o JavaScript arbitrario; link `javascript:` scartati
- i file caricati vengono aperti come immagini e riconvertiti: un file che non è un'immagine viene rifiutato
- modulo contatti con campo trappola per i bot e limite di 5 invii all'ora per indirizzo

## Da completare

- notifiche email dei nuovi messaggi (serve un account SMTP: ora i messaggi si leggono nel pannello)
- progetti veri nella sezione Lavori, telefono e P.IVA nelle Impostazioni

## Migrazione dal vecchio sito

Al primo avvio (`src/legacy.js`) vengono create le pagine che sul vecchio sito avevano valore per Google:
`/portfolio/`, `/portfolio/acqua-degli-dei/`, `/portfolio/collegio-san-luigi/`, `/portfolio/terra-demilia/`,
`/portfolio/lookbook-sharu/`, `/comunicazione-multimediale/`, e 30 reindirizzamenti 301 per gli altri vecchi indirizzi.
Gli indirizzi non previsti vengono registrati (pannello → Reindirizzamenti) per essere sistemati in un clic.
I testi delle pagine dei progetti sono brevi: vanno completati con dettagli e immagini dal pannello.

## Pagine dei servizi

Al primo avvio (`src/service-pages.js`) vengono create cinque pagine dedicate, ognuna pensata per le ricerche su Google
del proprio servizio, con elenco di ciò che comprende, approfondimento, domande frequenti (con dati strutturati FAQ),
link agli altri servizi e invito al preventivo:

| Pagina | Ricerca principale |
|---|---|
| `/siti-wordpress/` | siti WordPress Bologna |
| `/siti-web-su-misura/` | sviluppo siti web su misura Bologna |
| `/posizionamento-seo/` | posizionamento SEO Bologna |
| `/sviluppo-app/` | sviluppo app iOS Android Bologna |
| `/hosting/` | hosting e manutenzione siti Bologna |

Nella home ogni servizio porta alla sua pagina; il piè di pagina le collega tutte. I vecchi indirizzi
`/app/`, `/seo/`, `/siti-web/`, `/realizzazione-siti-web/` reindirizzano alle pagine nuove.
Una pagina pubblicata ha sempre la precedenza su un reindirizzamento con lo stesso indirizzo.

## Modalità manutenzione

Impostazioni → **Sito in manutenzione** (con titolo e messaggio facoltativi) → Pubblica.
Ogni pagina risponde **503** con `Retry-After: 3600` e mostra `manutenzione.html` (logo, messaggio, telefono, email):
Google non toglie le pagine dai risultati. Restano raggiungibili risorse grafiche, `robots.txt` e il modulo contatti.
Su Aruba lo fa il `.htaccess` generato, sul server Node un middleware. Si spegne togliendo la spunta e ripubblicando.

## Moduli personalizzati

Il blocco **Modulo personalizzato** crea moduli con i campi che servono: testo, email, telefono, testo lungo,
menu a tendina, scelte multiple, casella sì/no, titoli di sezione e note, obbligatori o facoltativi, a riga intera
o a metà riga, più una casella di consenso con i documenti da scaricare (sezione **Documenti**).
Le richieste arrivano per email (solo i campi compilati, ordinati per sezione, con "Rispondi" all'email del cliente)
e in **Messaggi**. Su Aruba le gestisce `modulo.php`, generato a ogni pubblicazione; sul server Node `/api/modulo`.

Al primo avvio (`src/form-pages.js`) viene ricreato il vecchio modulo **dati per la registrazione e il trasferimento
dei domini** allo stesso indirizzo `/modulo-di-richiesta-dati-registrazione-sito/` (esclusa da Google), collegato dalla
pagina Hosting. Il link al contratto compare quando si carica `contratto-hosting.pdf` in Documenti;
il vecchio `/PRIVACY.pdf` reindirizza all'informativa privacy attuale.
