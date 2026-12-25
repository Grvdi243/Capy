// `npm run usage` : Capy tracking, sur cet ordinateur seulement (http://127.0.0.1:5190/Capy/tools/usage/).
// Pour travailler dessus ; le logiciel installé, lui, vient de installer.mjs. Rien de tout ça dans l'app construite.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { donne } from "./lecture.mjs";

const ici = f => fileURLToPath(new URL(f, import.meta.url));

const donnees = {
  name: "usage", apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__usage", (req, res) => donne(req, res, ici("question.sql")));
    server.httpServer?.once("listening", () => setTimeout(() => {
      const base = `http://127.0.0.1:${server.config.server.port}/Capy/tools/usage/`;
      server.config.logger.info(`\n  Capy tracking   : ${base}\n  Avec un exemple : ${base}?demo=1\n`);
    }, 50));
  },
};

export default defineConfig({
  root: ici("../.."), base: "/Capy/", plugins: [react(), donnees],
  cacheDir: process.env.USAGE_CACHE || "node_modules/.vite-usage",
  optimizeDeps: { entries: ["tools/usage/index.html"] },
  server: { host: "127.0.0.1", port: 5190, strictPort: true, watch: { ignored: [".worktrees", "HF-Skills", "dist"].map(d => `${ici("../..").replaceAll("\\", "/").replace(/\/$/, "")}/${d}/**`) } },
});
