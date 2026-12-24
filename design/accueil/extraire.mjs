// Copie les dessins et icônes de l'app dans dessins.js : node design/accueil/extraire.mjs (à relancer si un dessin change)
import { writeFileSync, copyFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import * as L from 'lucide-react'
import { createServer } from 'vite'
const v = await createServer({ server: { middlewareMode: true, watch: null, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true },
  // ui.tsx a besoin d'un navigateur : Pagne n'en prend que cx
  plugins: [{ name: 'sans-ui', enforce: 'pre', transform: (c, id) => /Pagne\.tsx/.test(id) ? c.replace(/import \{ cx \}.*/, "const cx = (...a) => a.filter(Boolean).join(' ')") : null }] })
const charge = f => v.ssrLoadModule(`/src/components/${f}.tsx`)
const D = await charge('Dessins'), { Bombe } = await charge('Bombe'), { FoodIcon } = await charge('FoodIcon'), { Flag } = await charge('Flag'), { Pagne } = await charge('Pagne')
const { COURSES } = await v.ssrLoadModule('/js/lessons.js'), { visibleLessons } = await v.ssrLoadModule('/js/course.js')
const S = { etal: h(D.Etal), fauteuil: h(D.Fauteuil), lettre: h(D.Lettre), farce: h(D.Deguisement), flacon: h(D.Flacon), boite: h(D.BoiteLettres, { pleine: true }), rideau: h(D.Rideaux, { tissu: '#d29a35', mur: '#4f8f93' }), boiteVide: h(D.BoiteLettres, { pleine: false }), bouclier: h(D.Bouclier, { on: true }), bombe: h(Bombe), gamelle: h(FoodIcon, { eats: 'chat' }), drapeau: h(Flag, { of: 'espagnol', size: 24 }), pagne: h(Pagne, { clair: 'var(--voile-clair)', sombre: 'var(--voile-sombre)' }) }
for (const n of ['Menu', 'Store', 'ArrowRight', 'Check', 'NotebookText', 'House', 'Users', 'BookOpen', 'UserPlus', 'Eye', 'Maximize2', 'Lock', 'ChevronRight']) S['i' + n] = h(L[n], { size: 22, strokeWidth: 2.75, 'aria-hidden': true })
const lecons = visibleLessons(COURSES.espagnol).filter(l => (l.chapter ?? 1) === 1)
const phrases = lecons.slice(0, 3).reduce((n, l) => n + l.items.length, 0)
writeFileSync(new URL('dessins.js', import.meta.url), `// Fabriqué par extraire.mjs, ne pas modifier à la main\nconst D = ${JSON.stringify(Object.fromEntries(Object.entries(S).map(([k, e]) => [k, html(e)])), null, 1)};\nconst LECONS = ${JSON.stringify(lecons.map(l => l.title))};\nconst PHRASES = ${phrases};\n`)
for (const [de, a] of [['node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff2', 'young-serif.woff2'], ['node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2', 'atkinson.woff2'], ['public/compagnons/chat-gris.webp', 'chat.webp'], ['public/compagnons/renard-roux.webp', 'renard.webp'], ['public/duel/affiche-bomb.webp', 'affiche-bombe.webp'], ['public/duel/affiche-tug.webp', 'affiche-corde.webp']]) copyFileSync(de, new URL('images/' + a, import.meta.url))
await v.close(); console.log(lecons.length, 'leçons,', phrases, 'phrases'); process.exit(0)
