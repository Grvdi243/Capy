// La vraie leçon « estar » de l'app pour la démo : son déroulé (js/course.js), ses voix. Écrit lecon-donnees.js et son/lecon.json (tous les sons de la démo).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { buildSession, tileWords } from '../../js/course.js'
import { phraseUrl, wordUrl, phraseKey, wordKey } from '../../js/voice.js'
let g = 20261225; Math.random = () => { g = Math.imul(g ^ g >>> 15, 1 | g); g ^= g + Math.imul(g ^ g >>> 7, 61 | g); return ((g ^ g >>> 14) >>> 0) / 4294967296 } // toujours la même leçon
const course = COURSES.espagnol, lecon = course.lessons.find(l => l.id === 'es-estar'), voix = {}, mots = {}, sons = {}, public_ = new URL('../../public/', import.meta.url), ici = new URL('./son/', import.meta.url)
const copie = (url, nom) => { const de = new URL(url, public_); if (!existsSync(de)) return null; sons[`l-${nom}`] = readFileSync(de, 'base64'); return `l-${nom}` }
let tour = 0
const dit = t => { voix[t] ??= copie(phraseUrl('espagnol', t, tour++ % 2 ? 'esau' : 'matilda'), phraseKey(t)) }, mot = m => { mots[m] ??= copie(wordUrl('espagnol', m, 'matilda'), wordKey(m)) }
let neuves = 0
const etapes = buildSession(course, lecon, new Set()).filter(e => e.kind !== 'scene' && (e.kind !== 'new' || neuves++ % 3 === 0)) // la démo ne garde que quelques cartes « Nouveau »
  .map(({ kind, reverse, prompt, answer, choices, item, pairs, left, right, native, tiles }) => ({ kind, reverse, prompt, answer, choices, item: item && { t: item.t, tr: item.tr }, pairs, left, right, native, tiles }))
for (const e of etapes) {
  if (e.kind === 'new' || e.kind === 'qcm') dit(e.item.t)
  if (e.kind === 'pairs') e.pairs.forEach(p => dit(p.t))
  if (e.kind === 'tiles') { dit(e.native ? e.prompt : e.item.t); if (!e.native) e.tiles.forEach(mot) }
  if (e.kind === 'drill') dit(e.answer)
}
writeFileSync(new URL('./lecon-donnees.js', import.meta.url), `// Écrit par donnees-lecon.mjs : ne pas modifier à la main\nexport const REGLE = ${JSON.stringify(lecon.explain)}\nexport const VOIX = ${JSON.stringify(voix)}\nexport const MOTS = ${JSON.stringify(mots)}\nexport const ETAPES = [\n${etapes.map(e => '  ' + JSON.stringify(e)).join(',\n')}\n]\n`)
for (const s of 'tap tile bad zip streak good lesson_win coins huff fahh laugh_1 laugh_2 laugh_3 laugh_4 hello_chat hello_renard hello_alpaga hello_lemur hello_canard'.split(' ')) sons[s] = readFileSync(new URL(`audio/sfx/${s}.mp3`, public_), 'base64')
writeFileSync(new URL('lecon.json', ici), JSON.stringify(sons))
console.log(etapes.map(e => e.kind).join(' '), etapes.filter(e => e.kind !== 'new').length, 'notés', voix, Object.values(mots).filter(x => !x).length, 'mots sans voix')
