# Archimedia Lab: proposta di redesign

Apri `index.html` nel browser (nessuna build necessaria).

## Concept
Linguaggio fatto solo di linee rette e rettangoli, nessuna stondatura. Il movimento racconta il mestiere: costruire siti.
- Hero: un sito che si assembla da blocchi e ogni 4 secondi si ricompone in un layout diverso (Vetrina, Editoriale, Catalogo); i blocchi seguono il mouse con profondità diverse
- Titoli che entrano con effetto maschera, parole che ruotano ("Siti che si trovano su Google…")
- Nastri scorrevoli che accelerano con lo scroll
- Servizi in righe: al passaggio del mouse la riga si riempie di blu
- Metodo come teorema (Ipotesi, Costruzione, Dimostrazione, C.V.D.) con barra di avanzamento legata allo scroll
- Lavori con apertura a tendina e parallasse; contatore 0 → 30 anni
- Header che si nasconde scendendo, barra di lettura in alto
- Tutte le animazioni si disattivano se l'utente ha scelto "riduci movimento"

## Palette (dal logo)
| Nome | Hex | Uso |
|---|---|---|
| Nero | #111111 | scritta del logo, testi, pulsanti |
| Rosso | #E30613 | punto rosso del logo, accenti |
| Blu | #0071BB | punto blu del logo, accenti |
| Blu profondo | #004A7C | sezione Metodo |
| Ocra | #E2A93B | terzo colore, i portici di Bologna |
| Carta | #FAFAF7 | fondo |

Font: Urbanist per titoli e testi, geometrico e pulito come il logo.

Marchio: "ArchimediaLAB" = logo ufficiale ARCHIMEDIA + "LAB" in Urbanist, blu come il punto destro del logo, alto l'80% delle maiuscole. Archimedia srl resta la ragione sociale.
File del marchio in `logo/` (7167x848 px): `archimedialab-logo.png` (trasparente), `archimedialab-logo-bianco.png` (per fondi scuri), `archimedialab-logo-fondo-bianco.png`. Logo in img/ (versione nera, bianca e completa). Tratti sottili da 1px, nessuna ombra, nessun corsivo.

## Da completare prima della pubblicazione
- Sezione "Lavori": inserire progetti reali (ora ci sono segnaposto)
- Verificare email (info@archimedialab.it), aggiungere telefono e P.IVA
- Collegare il modulo contatti a un vero invio (ora usa mailto)

## Velocità e SEO

Risultato Lighthouse sulla versione di produzione (`dist/`, servita con compressione e cache come da `.htaccess`):
**100 Prestazioni · 100 Accessibilità · 100 Best practice · 100 SEO**, sia su mobile sia su desktop
(mobile: FCP 0,7 s, LCP 1,2 s, TBT 0 ms, CLS 0,001).

Cosa lo rende veloce:
- font Urbanist servito dal sito (un solo file WOFF2 da 28 KB, precaricato), nessuna richiesta a server esterni
- CSS minificato e incorporato nella pagina, JavaScript minificato e caricato in differita (6 KB)
- titolo e testi della prima schermata visibili dal primo fotogramma: l'animazione è in CSS e non aspetta lo script
- logo in WebP alle dimensioni esatte (1x e 2x); immagini con larghezza e altezza dichiarate (niente salti di layout)
- animazioni che si fermano quando sono fuori schermo o con la scheda del browser in secondo piano
- sezioni fuori schermo disegnate solo quando servono (`content-visibility`)
- `.htaccess`: compressione Brotli/gzip, cache di un anno per font, script e immagini, redirect a https://www

SEO tecnica:
- title, meta description, canonical, Open Graph e Twitter con immagine 1200x630 (`img/og-archimedialab.jpg`)
- dati strutturati: Organization/ProfessionalService (indirizzo, servizi, logo), WebSite, FAQPage
- `robots.txt`, `sitemap.xml`, favicon, apple-touch-icon e `site.webmanifest`
- un solo H1, titoli di sezione con le parole chiave, testi alternativi sulle immagini

## Pubblicazione

```
npm install
npm run build     # crea dist/
```
Caricare sul server il contenuto di `dist/` (compreso il file nascosto `.htaccess`).
Dopo la pubblicazione: inviare la sitemap in Google Search Console e Bing Webmaster Tools.
