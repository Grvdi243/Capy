// `npm run triche` : Capy sur l'ordinateur, avec une partie de test et la petite fenêtre « Triche ».
// Configuration à part : ni `npm run dev` ni l'app en ligne n'en contiennent une ligne.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vite";
import base from "../../vite.config.ts";
import { creerPartie } from "./base.mjs";

const ici = f => fileURLToPath(new URL(f, import.meta.url));

const triche = {
  name: "triche", apply: "serve",
  configureServer(server) {
    const partie = creerPartie();
    partie.catch(e => server.config.logger.error(`Triche : ${e.message}`));
    server.middlewares.use("/__triche", async (req, res) => {
      const repond = (code, corps) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(corps ?? null)); };
      try {
        // JSON obligatoire : une autre page ouverte dans le navigateur ne peut pas l'envoyer ici
        if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) return repond(405, { message: "POST en JSON" });
        let texte = ""; for await (const bout of req) texte += bout;
        const corps = JSON.parse(texte || "{}"), [, quoi, nom] = req.url.split("?")[0].split("/"), p = await partie;
        if (quoi === "rpc") return repond(200, await p.rpc(nom, corps));
        if (quoi === "agir") return repond(200, await p.agir(nom, corps.valeur));
        if (quoi === "etat") return repond(200, await p.etat());
        repond(404, { message: "inconnu" });
      } catch (e) { repond(400, { message: e.message }); }
    });
  },
  transformIndexHtml: () => [{ tag: "script", attrs: { type: "module", src: "/Capy/tools/triche/panneau.js" }, injectTo: "head-prepend" }],
};

export default defineConfig(mergeConfig(base, {
  plugins: [triche],
  resolve: { alias: { "@supabase/supabase-js": ici("supabase.js") } },
  cacheDir: process.env.TRICHE_CACHE || "node_modules/.vite-triche", // peut tourner en même temps que `npm run dev` ; un second serveur : son propre TRICHE_CACHE
  optimizeDeps: { entries: ["index.html"] }, // sinon Vite fouille toutes les pages du dossier, .worktrees compris
  server: {
    host: "127.0.0.1", port: 5188, strictPort: true, // autre port = autres réglages mémorisés que la vraie app
    fs: { allow: [".", realpathSync("node_modules")] }, // dans une copie de .worktrees/, node_modules est un lien : sans cela, pas de polices
    watch: { ignored: ["**/.worktrees/**", "**/HF-Skills/**", "**/dist/**"] },
  },
}));
