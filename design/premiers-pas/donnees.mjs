// Les voix, bruitages et drapeaux de la démo, pris dans l'app : node donnees.mjs → donnees.js (dans git) et paquet/son.json (hors git)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { tileWords } from '../../js/course.js'
import { phraseUrl, wordUrl, VOICES } from '../../js/voice.js'
const pub = new URL('../../public/', import.meta.url), ici = new URL('./', import.meta.url), b64 = u => readFileSync(new URL(u, pub), 'base64')
// Tout vient de la première leçon : la question du renard, la réponse, et le sens de deux autres phrases comme mauvais choix
const CHOIX = {
  lingala: { q: 'Ndenge nini ?', r: 'Ngai malamu, bongo yo ?', sens: ['moi', 'ça va', 'et', 'toi'], autres: ['Matondo mingi', 'Tikala malamu'], voix: 0 },
  espagnol: { q: '¿Qué tal?', r: 'Muy bien, ¿y tú?', sens: ['très', 'bien', 'et', 'toi'], autres: ['Gracias', 'Hasta mañana'], voix: 1 },
  anglais: { q: 'How are you?', r: "I'm good, and you?", sens: ['ça va', 'bien', 'et', 'toi'], autres: ['Thank you', 'See you tomorrow'], voix: 1 },
}
const sons = {}, sortie = {}
for (const [k, c] of Object.entries(CHOIX)) {
  const items = COURSES[k].lessons[0].items, tr = t => { const i = items.find(x => x.t === t); if (!i) throw new Error(`${k} : ${t}`); return i.tr.replace(/ \(.*\)/, '') }
  const [lui, moi] = [VOICES[k][c.voix].id, VOICES[k][1 - c.voix].id], mots = tileWords(c.r) // le renard et toi : deux voix différentes
  sons[`${k}-q`] = b64(phraseUrl(k, c.q, lui)); sons[`${k}-r`] = b64(phraseUrl(k, c.r, moi)); mots.forEach((m, i) => { sons[`${k}-m${i}`] = b64(wordUrl(k, m, moi)) })
  sortie[k] = { q: { t: c.q, tr: tr(c.q) }, r: { t: c.r, tr: tr(c.r), mots, sens: c.sens }, autres: c.autres.map(tr) }
}
for (const s of 'tap tile zip good bad streak lesson_win hello_renard'.split(' ')) sons[s] = b64(`audio/sfx/${s}.mp3`)
const flag = readFileSync(new URL('../../src/components/Flag.tsx', import.meta.url), 'utf8'), cst = Object.fromEntries([...flag.matchAll(/([A-Z]+) = '(#\w+)'/g)].map(m => [m[1], m[2]]))
const drapeaux = Object.fromEntries(['lingala', 'espagnol', 'anglais', 'français', 'portugais'].map(k => [k, flag.match(new RegExp(`\\n  ${k}: <>([\\s\\S]*?)</>`))[1].replace(/=\{([A-Z]+)\}/g, (_, n) => `="${cst[n]}"`).replace(/strokeWidth/g, 'stroke-width').replace(/strokeLinejoin/g, 'stroke-linejoin').replace(/\s+/g, ' ').trim()]))
const logo = [...readFileSync(new URL('../../design/logo/capy-logo.svg', import.meta.url), 'utf8').matchAll(/\sd="([^"]+)"/g)][0][1]
mkdirSync(new URL('paquet/', ici), { recursive: true })
writeFileSync(new URL('paquet/son.json', ici), JSON.stringify(sons))
writeFileSync(new URL('donnees.js', ici), `// Écrit par donnees.mjs : ne pas modifier à la main\nexport const LANGUES = ${JSON.stringify(sortie, null, 1)}\nexport const DRAPEAUX = ${JSON.stringify(drapeaux)}\nexport const LOGO = '${logo}'\nexport const MORCEAUX = ${readFileSync(new URL('film/morceaux.json', ici), 'utf8')}\n`)
console.log(JSON.stringify(sortie))
