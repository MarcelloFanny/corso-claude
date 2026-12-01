// Dove vive il sito pubblicato.
// - "node" (predefinito): il server Node serve sito, pannello e modulo contatti.
// - "aruba" (o qualunque hosting PHP): il pannello gira sul proprio computer, "Pubblica" carica il sito via FTP
//   e il modulo contatti è uno script PHP che invia le richieste per email.
export const SITE_MODE = (process.env.SITE_MODE || "node").toLowerCase() === "aruba" ? "aruba" : "node";
export const isStatic = SITE_MODE === "aruba";
export const CONTACT_ACTION = isStatic ? "/contatto.php" : "/api/contatto";
export const FORM_ACTION = isStatic ? "/modulo.php" : "/api/modulo";

export const ftpConfig = () => (process.env.FTP_HOST ? {
  host: process.env.FTP_HOST,
  port: Number(process.env.FTP_PORT || 21),
  user: process.env.FTP_USER,
  password: process.env.FTP_PASSWORD,
  // Aruba supporta FTP con TLS esplicito: è il valore predefinito. FTP_SECURE=false solo se il server non lo accetta.
  secure: process.env.FTP_SECURE === "false" ? false : true,
  // nome atteso nel certificato TLS del server (su Aruba Business è "arubabusiness.it", non il vostro dominio)
  tlsName: process.env.FTP_TLS_NAME || process.env.FTP_HOST,
  dir: (process.env.FTP_DIR || "/").replace(/\/+$/, "") || "/",
} : null);
