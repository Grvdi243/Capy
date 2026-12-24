// Serveur local léger pour les aperçus : npx vite --host --config tools/vite-apercu.config.mjs
// Vite ne surveille ni .worktrees/ ni HF-Skills/ (des copies entières du projet : le serveur habituel s’y étouffe), mais bien le dossier où on le lance, même s’il est lui-même dans .worktrees/.
import react from "@vitejs/plugin-react";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const dehors = [".worktrees", "HF-Skills", "dist"];
export default defineConfig({
  root: ".", base: "/Capy/", plugins: [react()], cacheDir: process.env.APERCU_CACHE || "node_modules/.vite-apercu", // un second serveur : son propre APERCU_CACHE
  server: { watch: { ignored: dehors.map(d => `${resolve(d).replaceAll("\\", "/")}/**`) },
    fs: { allow: [".", realpathSync("node_modules")] } }, // dans un dossier de .worktrees/, node_modules est un lien vers le dossier principal
  optimizeDeps: { entries: ["index.html", "design/apercu-bombe.html", "design/apercu-corde.html"] },
});
