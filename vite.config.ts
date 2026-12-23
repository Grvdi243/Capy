import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { defineConfig } from 'vite'

// En ligne sur https://grvdi243.github.io/Capy/ : tous les chemins partent de /Capy/
// Le numéro de cette construction : dans l'app et en ligne (version.json), comparés par js/version.js
const version = process.env.GITHUB_SHA ?? String(Date.now())

export default defineConfig({
  base: '/Capy/',
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [react(), {
    // Les modèles d'origine (licence : pas de fichier ouvrable) ne partent jamais avec l'app : src/lib/modeles.ts
    name: 'sans-modeles-ouvrables', apply: 'build', closeBundle() { rmSync('dist/models/compagnons', { recursive: true, force: true }) },
  }, {
    name: 'numero-de-version', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) }) },
  }],
})
