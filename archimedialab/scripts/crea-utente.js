// Crea un utente del pannello o cambia la sua password.
// Uso: npm run crea-utente -- nome@dominio.it   (la password viene chiesta a terminale)
import { createInterface } from "node:readline/promises";
import { upsertUser } from "../src/auth.js";

const email = process.argv[2];
if (!email) { console.error("Uso: npm run crea-utente -- nome@dominio.it"); process.exit(1); }
const rl = createInterface({ input: process.stdin, output: process.stdout });
const pw = process.env.ADMIN_PASSWORD || await rl.question("Password (almeno 10 caratteri): ");
rl.close();
try { upsertUser(email, pw); console.log(`Utente pronto: ${email}`); }
catch (e) { console.error(e.message); process.exit(1); }
