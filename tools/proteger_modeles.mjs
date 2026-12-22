// Protège les modèles des compagnons avant leur envoi dans Supabase (licence BlendKit : pas de modèle ouvrable).
//   node tools/proteger_modeles.mjs            brouille public/models/compagnons/*.glb -> .modeles-proteges/*.bin (hors git)
//                                              et note leurs noms dans js/modeles-fichiers.js
//   node tools/proteger_modeles.mjs --envoyer  puis les envoie : la clé dans app_secrets, les fichiers dans l'espace privé
//                                              (--yes : ne lancer --envoyer qu'avec l'accord de Glady) « modeles » (migration 030 déjà appliquée ; CLI Supabase connectée)
// La clé (MODELES_CLE) est créée une fois dans le .env, jamais dans git ni dans l'app. La perdre : en refaire une et tout renvoyer.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { chiffrer, dechiffrer, ouvrirCle } from "../js/coffre.js";
import { COMPAGNONS } from "../js/compagnons.js";

const PROJET = "mevnzobjecijiajkbjny", SORTIE = ".modeles-proteges";
// Le .env du projet, aussi depuis un dossier de travail git à part
const commun = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
const ENV = existsSync(".env") ? resolve(".env") : join(dirname(commun), ".env");
const texte = readFileSync(ENV, "utf8");
let secret = texte.match(/^MODELES_CLE=(\S+)$/m)?.[1];
if (!secret) {
  secret = randomBytes(32).toString("base64");
  appendFileSync(ENV, `${texte.endsWith("\n") ? "" : "\n"}MODELES_CLE=${secret}\n`);
  console.log("clé créée dans .env");
}
const cle = await ouvrirCle(secret);

rmSync(SORTIE, { recursive: true, force: true });
mkdirSync(SORTIE);
const noms = {};
for (const look of Object.keys(COMPAGNONS)) {
  const glb = readFileSync(`public/models/compagnons/${look}.glb`);
  const nom = `${look}.${createHash("sha256").update(glb).digest("hex").slice(0, 12)}.bin`; // le nom change avec le modèle : pas de vieux cache
  const boite = await chiffrer(glb, cle);
  if (!Buffer.from(await dechiffrer(boite, cle)).equals(glb)) throw new Error(`${look} : relecture ratée`);
  writeFileSync(join(SORTIE, nom), boite);
  noms[look] = nom;
}
writeFileSync("js/modeles-fichiers.js", `// Écrit par tools/proteger_modeles.mjs : le fichier protégé de chaque compagnon, dans l'espace privé « modeles » de Supabase
export const FICHIERS = ${JSON.stringify(noms, null, 2)};\n`);
console.log(`${Object.keys(noms).length} modèles protégés dans ${SORTIE}/`);

if (process.argv.includes("--envoyer")) {
  const supabase = (...args) => execFileSync("npx", ["supabase", ...args, `--remote=${PROJET}`, "--yes"], { stdio: "inherit", shell: process.platform === "win32" });
  const sql = join(tmpdir(), `capy-cle-${process.pid}.sql`); // le temps de l'appel : la clé n'apparaît pas dans la ligne de commande
  try {
    writeFileSync(sql, `insert into public.app_secrets (id, value) values ('modeles', '${secret}') on conflict (id) do update set value = excluded.value;`);
    supabase("db", "query", "-f", sql);
  } finally { rmSync(sql, { force: true }); }
  for (const nom of Object.values(noms))
    supabase("storage", "cp", `${SORTIE}/${nom}`, `ss:///modeles/${nom}`, "--content-type", "application/octet-stream", "--cache-control", "max-age=31536000", "--experimental");
  console.log("envoyé");
}
