// La vraie app sur une partie de test, ouverte au Wi-Fi pour l'essayer sur un téléphone :
//   npx vite --config design/accueil/essai.config.mjs   puis http://<adresse du PC>:5290/Capy/
//   Un second essai en même temps : --port 5346, avec son propre TRICHE_CACHE
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vite'
import triche from '../../tools/triche/vite.config.mjs'
const racine = fileURLToPath(new URL('../../', import.meta.url))
// Couleurs de la fleur à l'essai (design/couleurs-fleur/) : seulement sur ce serveur, jamais dans l'app
const couleurs = { name: 'couleurs-fleur', transformIndexHtml: () => [{ tag: 'script', attrs: { type: 'module', src: '/Capy/design/couleurs-fleur/couleurs.js' }, injectTo: 'head' }] }
export default defineConfig({
  ...mergeConfig(triche, { root: racine, plugins: [couleurs], cacheDir: process.env.TRICHE_CACHE || 'node_modules/.vite-essai-accueil' }),
  // Copie de travail : ses modules et ses compagnons sont ceux du dossier principal
  server: { ...triche.server, host: '0.0.0.0', port: 5290, watch: null, fs: { allow: [racine, realpathSync(racine + 'node_modules'), realpathSync(racine + 'public/models/compagnons')] } },
})
