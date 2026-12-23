// Serveur local léger pour les aperçus : npx vite --host --config tools/vite-apercu.config.mjs
// Vite n'y regarde ni .worktrees/ ni HF-Skills/ (des copies entières du projet : le serveur habituel s'y étouffe).
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const dehors = [".worktrees", "HF-Skills", "dist"];
export default defineConfig({
  root: ".", base: "/Capy/", plugins: [react()], cacheDir: "node_modules/.vite-apercu",
  server: { watch: { ignored: dehors.map(d => `**/${d}/**`) } },
  optimizeDeps: { entries: ["index.html", "design/essai-bombe.html", "design/apercu-bombe.html"] },
});
