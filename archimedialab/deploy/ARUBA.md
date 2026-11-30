# ArchimediaLAB su Aruba

L'hosting Linux di Aruba esegue PHP ma non Node.js. Per questo il sito funziona così:

```
 il tuo computer                                  Aruba (www.archimedialab.it)
 ┌───────────────────────────┐   "Pubblica"      ┌──────────────────────────────┐
 │ pannello  localhost/admin │ ───── FTP ──────▶ │ pagine HTML statiche (veloci)│
 │ database + immagini       │                   │ contatto.php → email a te    │
 │ (cartella data/)          │ ◀──── FTP ─────── │ _dati/messaggi (protetti)    │
 └───────────────────────────┘  "Scarica messaggi"└──────────────────────────────┘
```

- Modifichi il sito dal pannello sul tuo computer; con **Pubblica** il sito viene generato e caricato su Aruba
  (solo i file cambiati, di solito pochi secondi).
- Le richieste del modulo contatti arrivano **per email** e restano salvate su Aruba in una cartella protetta;
  dal pannello, sezione Messaggi, **Scarica messaggi dal sito** le porta anche lì.
- Sull'hosting non gira nessun programma tranne il piccolo script PHP del modulo: nulla da aggiornare o mantenere.

## Installazione sul computer (una volta)

1. Installare **Node.js 22 LTS** da nodejs.org (Windows, Mac o Linux).
2. Scaricare il progetto (cartella `archimedialab`) e, da terminale in quella cartella:
   ```
   npm install
   ```
3. Copiare `deploy/.env.aruba.example` in `archimedialab/.env` e compilare:
   - `FTP_USER` e `FTP_PASSWORD`: dal pannello di controllo Aruba (Hosting → Gestione FTP)
   - `FTP_DIR`: la cartella del sito sull'hosting (con un client FTP come FileZilla si vede: di solito `/www.archimedialab.it`)
   - `ADMIN_EMAIL` e `ADMIN_PASSWORD`: l'utente del pannello
4. Avviare:
   ```
   npm start
   ```
   e aprire http://localhost:3000/admin

Per lavorare in più persone, il pannello può stare su un computer dell'ufficio sempre acceso e raggiungibile in rete locale.

## Prima pubblicazione su Aruba

1. **Salvare il sito attuale**: con FileZilla scaricare tutta la cartella del sito, ed esportare il database
   da Aruba (pannello → MySQL → phpMyAdmin → Esporta) se il sito attuale ne usa uno.
2. **Elenco degli indirizzi attuali** da Google Search Console (Pagine → esporta), per i reindirizzamenti.
3. **Spostare i file del vecchio sito** in una sottocartella (es. `/www.archimedialab.it/_vecchio-sito/`)
   oppure eliminarli dopo il backup. Il pannello non cancella mai file che non ha caricato lui:
   se restano, possono restare raggiungibili.
4. Nel pannello completare **Impostazioni** (P.IVA, email) e controllare **Reindirizzamenti**: sono già inseriti
   tutti i vecchi indirizzi trovati su Google (`/web-agency/`, `/portfolio_page/…`, `/comunicazione-multimediale/` è
   diventata una pagina vera) e le sezioni tipiche di WordPress (`/category/*`, `/tag/*`, `/wp-content/*`, `?p=123`…).
   Confrontarli con l'elenco esportato da Search Console e aggiungere quelli mancanti.
5. Premere **Pubblica**: compare "Sito pubblicato online: … file caricati".
6. Verificare:
   - https://www.archimedialab.it si apre e `http://archimedialab.it` porta a `https://www.archimedialab.it`
   - inviare una richiesta di prova dal modulo contatti e controllare che l'email arrivi
   - un vecchio indirizzo (es. /web-agency/) porta alla nuova pagina
7. **Google Search Console**: inviare `https://www.archimedialab.it/sitemap.xml`.
8. **Nelle settimane successive**: pannello → Reindirizzamenti → **Aggiorna dal sito**. Compaiono gli indirizzi
   che qualcuno (o Google) ha cercato senza trovarli: con **Reindirizza** li porti alla pagina giusta e premi Pubblica.

### Note su Aruba
- **HTTPS**: il certificato SSL va attivato dal pannello Aruba (il `.htaccess` generato forza già https e www).
- **Email del modulo**: Aruba invia solo se il mittente è una casella del dominio: `CONTACT_FROM` deve esistere
  (es. info@archimedialab.it). Se le email non arrivano, controllare anche la cartella spam.
- **Compressione e cache** sono già nel `.htaccess`; se Aruba non ha un modulo, quella parte viene ignorata senza errori.
- Se la connessione FTP cifrata viene rifiutata, impostare `FTP_SECURE=false`.

## Backup

Tutto il sito (testi, pagine, immagini, impostazioni) è nella cartella `data/` del computer con il pannello:
`npm run backup` ne crea una copia datata in `data/backup/`. Conviene copiarla anche su un disco esterno o un cloud.
In ogni caso su Aruba resta sempre l'ultima versione pubblicata del sito.

## Se in futuro si vuole il pannello online

Serve un servizio che esegua Node.js (es. un Cloud VPS Aruba): la guida è in `deploy/MESSA-ONLINE.md`.
Basta togliere `SITE_MODE=aruba` e le righe FTP dal `.env`.
