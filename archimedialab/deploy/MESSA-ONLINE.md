# Messa online su www.archimedialab.it

Guida passo passo per sostituire il sito attuale con il nuovo sito + pannello, senza perdere il posizionamento su Google.
Tempo stimato: circa un'ora, di cui pochi minuti di sito non raggiungibile (solo il cambio finale).

## 0. Requisiti del server

- Linux con accesso SSH (VPS, server dedicato, o hosting con "Node.js app" in cPanel/Plesk)
- Node.js 22.13 o successivo (`node -v`), oppure Docker
- nginx o Apache davanti (per HTTPS), certificato Let's Encrypt
- Un hosting condiviso solo PHP **non** basta: vedi "Alternativa" in fondo

## 1. Prima di toccare qualcosa: salvare il sito attuale

1. Scaricare una copia completa del sito attuale e del suo database (dal pannello dell'hosting o via FTP).
2. **Elenco degli indirizzi attuali**: in Google Search Console → Pagine (oppure Prestazioni → Pagine)
   esportare tutti gli URL indicizzati. Servono per i reindirizzamenti al punto 4.
   Se Search Console non è configurata: cercare `site:archimedialab.it` su Google e annotare gli indirizzi.

## 2. Installare il nuovo sito sul server (in parallelo a quello vecchio)

```bash
cd /var/www
git clone https://github.com/MarcelloFanny/corso-claude.git
cd corso-claude/archimedialab
npm ci --omit=dev
cp deploy/.env.example .env        # poi compilare .env: DATA_DIR, ADMIN_EMAIL, ADMIN_PASSWORD
sudo mkdir -p /var/lib/archimedialab && sudo chown $USER /var/lib/archimedialab
```

Avvio permanente (scegliere **una** delle due strade):

- **PM2**: `npm i -g pm2 && pm2 start deploy/ecosystem.config.cjs && pm2 save && pm2 startup`
- **Docker**: `docker compose -f deploy/docker-compose.yml up -d --build`

Controllo: `curl http://127.0.0.1:3000/salute` deve rispondere `{"ok":true}`.
Dopo il primo accesso al pannello si possono togliere `ADMIN_EMAIL` e `ADMIN_PASSWORD` da `.env`.

## 3. Provare il nuovo sito prima del cambio

Senza toccare il DNS, si può aprire il nuovo sito dal proprio computer aggiungendo al file `hosts`
la riga `IP-DEL-SERVER www.archimedialab.it` (oppure usare un sottodominio di prova, es. `nuovo.archimedialab.it`).
Controllare home, pannello (`/admin`), modulo contatti, e completare nel pannello:

- **Impostazioni**: telefono, P.IVA, indirizzo esatto, social
- **Lavori**: progetti veri con le immagini
- **Immagini**: testo alternativo per ogni foto

## 4. Reindirizzamenti dai vecchi indirizzi (fondamentale per la SEO)

Pannello → **Impostazioni → Reindirizzamenti 301**: per ogni vecchio URL dell'elenco del punto 1
aggiungere dove deve portare. Esempi:

| Vecchio indirizzo | Nuovo |
|---|---|
| `/web-agency/` | `/` (già inserito) |
| `/realizzazione-siti-web/` | `/#servizi` oppure una pagina dedicata |
| `/foto/`, `/video/` | `/#servizi` |
| `/contatti/` | `/#contatti` |

Senza reindirizzamenti Google trova pagine 404 e il posizionamento delle vecchie pagine si perde.
Premere **Pubblica** dopo averli inseriti.

## 5. Il cambio

1. Configurare il proxy HTTPS con `deploy/nginx-archimedialab.conf` oppure `deploy/apache-archimedialab.conf`.
2. Certificato: `sudo certbot --nginx -d www.archimedialab.it -d archimedialab.it` (o `--apache`).
3. Se il server è nuovo: nel pannello del registrar puntare i record **A/AAAA** di `archimedialab.it` e
   `www.archimedialab.it` all'IP del server (conviene abbassare il TTL a 300 secondi un giorno prima).
   Se il sito va sullo **stesso server** di quello attuale, basta sostituire la configurazione del dominio.
4. Verificare: `https://www.archimedialab.it`, `http://archimedialab.it` (deve portare a https://www),
   un paio di vecchi indirizzi (devono dare 301), `/sitemap.xml`, `/robots.txt`, `/admin`.

## 6. Dopo il cambio

- **Google Search Console**: inviare `https://www.archimedialab.it/sitemap.xml`; nelle settimane successive
  controllare il report "Pagine" per eventuali 404 e aggiungere i reindirizzamenti mancanti.
- **Bing Webmaster Tools**: stessa sitemap.
- **Google Business Profile**: nome, indirizzo e telefono identici a quelli del sito.
- **Backup notturno**: aggiungere la riga di `deploy/backup.cron` al crontab (`crontab -e`).
  Conviene copiare periodicamente `DATA_DIR/backup` anche fuori dal server.
- **Aggiornamenti del codice**: `git pull && npm ci --omit=dev && pm2 restart archimedialab`.

## Alternativa: hosting solo PHP/Apache

Il pannello resta su un computer o server interno; sull'hosting si carica solo il sito generato:

1. `npm run pubblica` (o il pulsante Pubblica) → cartella `public/`
2. caricare via FTP il **contenuto** di `public/` (compreso `.htaccess`, che contiene già https, www e reindirizzamenti)
3. il modulo contatti va collegato a un servizio di invio esterno (Formspree, Getform, o uno script PHP di invio)
