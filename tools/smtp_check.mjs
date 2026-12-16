// ============================================================
//  Vérifie la connexion SMTP utilisée par Supabase pour les emails (mot de passe oublié) :
//  se connecte au serveur, s'identifie, et affiche sa réponse exacte. N'envoie AUCUN email
//  et n'affiche jamais le mot de passe.
//
//  Dans .env (ignoré par git) :
//    SMTP_USER=ton.adresse@gmail.com
//    SMTP_PASS=le code de 16 lettres (mot de passe d'application Google)
//    SMTP_HOST=smtp.gmail.com   (facultatif)
//  puis : node tools/smtp_check.mjs
//  Port 465 (connexion chiffrée d'emblée), comme le réglage conseillé dans Supabase.
// ============================================================
import tls from "node:tls";

process.loadEnvFile(".env");
const host = process.env.SMTP_HOST || "smtp.gmail.com";
const user = process.env.SMTP_USER?.trim();
const pass = process.env.SMTP_PASS;
if (!user || !pass) { console.error("Ajoute SMTP_USER et SMTP_PASS dans .env"); process.exit(1); }

const spaces = /\s/.test(pass);
const clean = pass.replace(/\s+/g, "");
console.log(`Serveur : ${host}:465 · identifiant : ${user} · mot de passe : ${clean.length} caractères${spaces ? " (contenait des espaces : retirés pour le test)" : ""}`);
if (clean.length !== 16) console.log("⚠️  Un mot de passe d'application Google fait 16 lettres : ce n'est sans doute pas lui.");

const socket = tls.connect(465, host, { servername: host });
socket.setEncoding("utf8");
socket.setTimeout(15000, () => { console.error("✗ Pas de réponse du serveur (délai dépassé)"); socket.destroy(); });
socket.on("error", e => console.error("✗ Connexion impossible :", e.message));

let buf = "";
const steps = [
  { send: null, expect: "220", what: "accueil du serveur" },
  { send: "EHLO capy.local", expect: "250", what: "présentation" },
  { send: "AUTH PLAIN " + Buffer.from(`\0${user}\0${clean}`).toString("base64"), expect: "235", what: "identification", secret: true },
  { send: "QUIT", expect: "221", what: "au revoir" },
];
let i = 0;
socket.on("data", chunk => {
  buf += chunk;
  // Une réponse SMTP est complète quand sa dernière ligne a la forme « 123 texte »
  const lines = buf.split("\r\n").filter(Boolean);
  const last = lines[lines.length - 1];
  if (!last || !/^\d{3} /.test(last)) return;
  buf = "";
  const step = steps[i];
  const ok = last.startsWith(step.expect);
  console.log(`${ok ? "✓" : "✗"} ${step.what} : ${last}`);
  if (!ok) {
    if (step.what === "identification") {
      console.log("\n→ Gmail refuse l'identifiant ou le mot de passe. Dans Supabase (SMTP Settings) :");
      console.log("  · Password = un code de 16 lettres créé sur https://myaccount.google.com/apppasswords (pas ton mot de passe Gmail) ;");
      console.log("  · Username = l'adresse Gmail complète, et Sender email = exactement la même ;");
      console.log("  · la validation en deux étapes doit être active sur le compte Google.");
    }
    socket.end(); return;
  }
  i++;
  if (i >= steps.length) {
    console.log("\n✓ Gmail accepte ces réglages. Recopie-les tels quels dans Supabase : host " + host + ", port 465, username " + user + ", et ce mot de passe sans espaces.");
    socket.end(); return;
  }
  socket.write(steps[i].send + "\r\n");
});
