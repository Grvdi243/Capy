// La vraie app sur une partie de test, pour y essayer des polices : npx vite --config design/polices/essai.config.mjs
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vite'
import triche from '../../tools/triche/vite.config.mjs'
const racine = fileURLToPath(new URL('../../', import.meta.url))
export default defineConfig({
  ...mergeConfig(triche, { root: racine, cacheDir: process.env.TRICHE_CACHE || 'node_modules/.vite-essai-polices' }),
  server: { ...triche.server, port: 5297, watch: null, fs: { allow: [racine, realpathSync(racine + 'node_modules'), realpathSync(racine + 'public/models/compagnons')] } },
})
