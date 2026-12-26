// Tout ce que la page charge, pris dans l'app : node donnees.mjs → donnees.js (dans git) et paquet/son.json (hors git). Avant : phrases.mjs, voix.py, film.py
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
const ici = new URL('./', import.meta.url), lis = u => readFileSync(new URL(u, ici)), P = JSON.parse(lis('phrases.json'))
const sons = {}
for (const f of readdirSync(new URL('voix/', ici)).filter(f => f.endsWith('.mp3'))) sons[f.slice(0, -4)] = lis(`voix/${f}`).toString('base64')
for (const s of 'tap tile zip good bad streak lesson_win hello_renard pet_renard huff eat_fruit pour envelope'.split(' ')) sons[s] = lis(`../../public/audio/sfx/${s}.mp3`).toString('base64')
const flag = lis('../../src/components/Flag.tsx').toString(), cst = Object.fromEntries([...flag.matchAll(/([A-Z]+) = '(#\w+)'/g)].map(m => [m[1], m[2]]))
const drapeaux = Object.fromEntries(['lingala', 'espagnol', 'anglais'].map(k => [k, flag.match(new RegExp(`\\n  ${k}: <>([\\s\\S]*?)</>`))[1].replace(/=\{([A-Z]+)\}/g, (_, n) => `="${cst[n]}"`).replace(/strokeWidth/g, 'stroke-width').replace(/strokeLinejoin/g, 'stroke-linejoin').replace(/\s+/g, ' ').trim()]))
const logo = [...lis('../logo/capy-logo.svg').toString().matchAll(/\sd="([^"]+)"/g)][0][1]
const langues = Object.fromEntries(Object.entries(P).map(([k, d]) => [k, Object.fromEntries(Object.entries(d.dit).map(([n, { t, tr, lecon }]) => [n, { t, tr, lecon }]))]))
mkdirSync(new URL('paquet/', ici), { recursive: true }); writeFileSync(new URL('paquet/son.json', ici), JSON.stringify(sons))
writeFileSync(new URL('donnees.js', ici), `// Écrit par donnees.mjs : ne pas modifier à la main\nexport const LANGUES = ${JSON.stringify(langues, null, 1)}\nexport const DRAPEAUX = ${JSON.stringify(drapeaux)}\nexport const LOGO = '${logo}'\nexport const MORCEAUX = ${lis('film/morceaux.json')}\n`)
