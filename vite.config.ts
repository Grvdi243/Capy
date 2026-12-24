import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { defineConfig } from 'vite'
import { SUPABASE_URL } from './config.js'
import { csp } from './tools/csp.mjs'

// En ligne sur https://grvdi243.github.io/Capy/ : tous les chemins partent de /Capy/
// Le numéro de cette construction : dans l'app et en ligne (version.json), comparés par js/version.js
const version = process.env.GITHUB_SHA ?? String(Date.now())

// Les autres copies du projet rangées dans ce dossier : sans ça, une session qui y travaille rechargeait la page ouverte ici.
// Chemin complet, et pas « **/.worktrees/** » : une copie, elle-même dans .worktrees/, ne verrait plus ses propres fichiers.
const ici = import.meta.dirname.replaceAll('\\', '/')

export default defineConfig({
  base: '/Capy/',
  server: { watch: { ignored: ['.worktrees', 'HF-Skills', 'dist'].map(d => `${ici}/${d}/**`) } },
  optimizeDeps: { entries: ['index.html'] }, // sinon Vite fouille toutes les pages du dossier, .worktrees compris
  define: { __VERSION__: JSON.stringify(version) },
  build: { rolldownOptions: { input: ['index.html', 'confidentialite.html'].map(f => `${ici}/${f}`) } }, // l'app, et la page de confidentialité
  plugins: [react(), csp(SUPABASE_URL), {
    // Les modèles d'origine (licence : pas de fichier ouvrable) ne partent jamais avec l'app : src/lib/modeles.ts
    name: 'sans-modeles-ouvrables', apply: 'build', closeBundle() { rmSync('dist/models/compagnons', { recursive: true, force: true }) },
  }, {
    name: 'numero-de-version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) }) },
  }],
})
