import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { defineConfig } from 'vite'

// En ligne sur https://grvdi243.github.io/Capy/ : tous les chemins partent de /Capy/
export default defineConfig({
  base: '/Capy/',
  plugins: [react(), {
    // Les modèles d'origine (licence : pas de fichier ouvrable) ne partent jamais avec l'app : src/lib/modeles.ts
    name: 'sans-modeles-ouvrables', apply: 'build', closeBundle() { rmSync('dist/models/compagnons', { recursive: true, force: true }) },
  }],
})
