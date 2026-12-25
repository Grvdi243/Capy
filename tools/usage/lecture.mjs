// La lecture de la base pour Capy tracking, partagée par `npm run usage` et par le logiciel installé (logiciel.mjs).
// En lecture seule, par la CLI Supabase déjà connectée sur cet ordinateur : aucune clé ici.
import { execFile } from "node:child_process";
import { exemple } from "./demo.mjs";

const PROJET = "mevnzobjecijiajkbjny";

/** Le résultat de la question dans ce que renvoie la CLI : un tableau de lignes, la nôtre n'en a qu'une. */
export const resultat = sortie => JSON.parse(sortie.slice(sortie.indexOf("[")))[0].d;

function litLaBase(question) {
  return new Promise((ok, ko) => {
    // Une commande fixe, sans rien qui vienne de la page (le shell est nécessaire à npx sous Windows).
    // --agent no : sinon la CLI répond sous une autre forme quand c'est Claude qui la lance, et ses essais ne prouvent rien.
    execFile(`npx --yes supabase db query --remote=${PROJET} --read-only --agent no -f "${question}" -o json`, { shell: true, windowsHide: true, maxBuffer: 256e6, timeout: 60_000, encoding: "utf8" }, (e, sortie, plainte) => {
      if (!e) try { return ok(resultat(sortie)); } catch { return ko(new Error("La base a répondu, mais sa réponse est illisible : la CLI Supabase a sans doute changé.")); }
      const tout = `${plainte ?? ""}${sortie ?? ""}`;
      ko(new Error(/usage_ok|app_visits/.test(tout) ? "La base ne connaît pas encore le suivi : la migration 050 est à appliquer."
        : /login|access token|unauthorized/i.test(tout) ? "La CLI Supabase n'est pas connectée : lance « npx supabase login », puis recharge."
        : `La base n'a pas répondu. ${tout.trim().slice(-300)}`));
    });
  });
}

/** Répond à la page. JSON obligatoire : une autre page ouverte dans le navigateur ne peut pas lire ces données. */
export async function donne(req, res, question) {
  const repond = (code, corps) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.setHeader("cache-control", "no-store"); res.end(JSON.stringify(corps)); };
  if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) return repond(405, { message: "POST en JSON" });
  try {
    let texte = ""; for await (const bout of req) texte += bout;
    repond(200, JSON.parse(texte || "{}").demo ? exemple(Date.now()) : await litLaBase(question));
  } catch (e) { repond(500, { message: e.message }); }
}
