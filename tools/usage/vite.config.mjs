// `npm run usage` : où passe leur temps, sur cet ordinateur seulement (http://127.0.0.1:5190/Capy/tools/usage/).
// Lit la base en lecture seule par la CLI Supabase déjà connectée : aucune clé ici, et rien de tout ça dans l'app construite.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { exemple } from "./demo.mjs";

const ici = f => fileURLToPath(new URL(f, import.meta.url)), PROJET = "mevnzobjecijiajkbjny";

function litLaBase() {
  return new Promise((ok, ko) => {
    // Une commande fixe, sans rien qui vienne de la page (le shell est nécessaire à npx sous Windows)
    execFile(`npx supabase db query --remote=${PROJET} --read-only -f "${ici("question.sql")}" -o json`, { shell: true, cwd: ici("../.."), maxBuffer: 256e6, timeout: 60_000, encoding: "utf8" }, (e, sortie, plainte) => {
      if (!e) try { return ok(JSON.parse(sortie.slice(sortie.indexOf("{"))).rows[0].d); } catch { /* dit plus bas */ }
      const tout = `${plainte ?? ""}${sortie ?? ""}`;
      ko(new Error(/usage_ok|app_visits/.test(tout) ? "La base ne connaît pas encore le suivi : la migration 050 est à appliquer."
        : /login|access token|unauthorized/i.test(tout) ? "La CLI Supabase n'est pas connectée : lance « npx supabase login », puis recharge."
        : `La base n'a pas répondu. ${tout.trim().slice(-300)}`));
    });
  });
}

const donnees = {
  name: "usage", apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__usage", async (req, res) => {
      const repond = (code, corps) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.setHeader("cache-control", "no-store"); res.end(JSON.stringify(corps)); };
      // JSON obligatoire : une autre page ouverte dans le navigateur ne peut pas lire ces données
      if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) return repond(405, { message: "POST en JSON" });
      try {
        let texte = ""; for await (const bout of req) texte += bout;
        repond(200, JSON.parse(texte || "{}").demo ? exemple(Date.now()) : await litLaBase());
      } catch (e) { repond(500, { message: e.message }); }
    });
    server.httpServer?.once("listening", () => setTimeout(() => {
      const base = `http://127.0.0.1:${server.config.server.port}/Capy/tools/usage/`;
      server.config.logger.info(`\n  Où passe leur temps : ${base}\n  Avec un exemple     : ${base}?demo=1\n`);
    }, 50));
  },
};

export default defineConfig({
  root: ici("../.."), base: "/Capy/", plugins: [react(), donnees],
  cacheDir: process.env.USAGE_CACHE || "node_modules/.vite-usage",
  optimizeDeps: { entries: ["tools/usage/index.html"] },
  server: { host: "127.0.0.1", port: 5190, strictPort: true, watch: { ignored: [".worktrees", "HF-Skills", "dist"].map(d => `${ici("../..").replaceAll("\\", "/").replace(/\/$/, "")}/${d}/**`) } },
});
