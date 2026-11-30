// Genera il sito statico in public/ senza avviare il server (utile per caricarlo su un hosting Apache).
import { seedIfEmpty } from "../src/seed.js";
import { migrateLegacy } from "../src/legacy.js";
import { migrateServices } from "../src/service-pages.js";
import { publish } from "../src/build.js";
import { PUBLIC_DIR } from "../src/paths.js";

seedIfEmpty();
migrateLegacy();
migrateServices();
const r = await publish();
console.log(`Pubblicate ${r.pages} pagine in ${PUBLIC_DIR}`);
