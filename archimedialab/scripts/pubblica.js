// Genera il sito statico in public/ e, se l'FTP è configurato (.env), lo carica sull'hosting.
// Fa la stessa cosa del pulsante "Pubblica" del pannello, ma da terminale: npm run pubblica
import { seedIfEmpty } from "../src/seed.js";
import { migrateLegacy } from "../src/legacy.js";
import { migrateServices } from "../src/service-pages.js";
import { migrateForms } from "../src/form-pages.js";
import { publish } from "../src/build.js";
import { PUBLIC_DIR } from "../src/paths.js";
import { ftpConfig } from "../src/target.js";
import { setMeta } from "../src/db.js";

seedIfEmpty();
migrateLegacy();
migrateServices();
migrateForms();
const r = await publish();
console.log(`Pubblicate ${r.pages} pagine in ${PUBLIC_DIR}`);
if (ftpConfig() && !process.argv.includes("--solo-locale")) {
  const { uploadSite } = await import("../src/ftp.js");
  console.log("Caricamento sull'hosting via FTP…");
  const up = await uploadSite();
  setMeta("uploaded_at", Date.now());
  console.log(`Sito online aggiornato: ${up.uploaded} file caricati, ${up.deleted} eliminati.`);
}
