// La même leçon (« estar ») montée de trois façons, avec ses vraies voix : node donnees.mjs → donnees.js et son/duree.json (hors git)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { exerciseOf, tileWords, visibleLessons } from '../../js/course.js'
import { phraseKey, phraseUrl, wordKey, wordUrl } from '../../js/voice.js'
import { lexiqueDe } from '../ecouter-ecrire/dictee.js'
let g = 20261225; const rnd = () => { g = Math.imul(g ^ g >>> 15, 1 | g); g ^= g + Math.imul(g ^ g >>> 7, 61 | g); return ((g ^ g >>> 14) >>> 0) / 4294967296 } // toujours la même leçon
const course = COURSES.espagnol, lecon = course.lessons.find(l => l.id === 'es-estar'), pool = lecon.items, voix = {}, mots = {}, sons = {}
const pub = new URL('../../public/', import.meta.url), ici = new URL('./', import.meta.url)
const copie = (url, nom) => { const de = new URL(url, pub); if (!existsSync(de)) return null; sons[`l-${nom}`] = readFileSync(de, 'base64'); return `l-${nom}` }
let tour = 0
const dit = (t, qui) => { voix[t] ??= copie(phraseUrl('espagnol', t, qui ?? (tour++ % 2 ? 'esau' : 'matilda')), phraseKey(t)) }, mot = m => { mots[m] ??= copie(wordUrl('espagnol', m, 'matilda'), wordKey(m)) }

const P = Object.fromEntries('bien fatigue comment maison ou ici ensemble content malade repas'.split(' ').map((k, i) => [k, pool[i]])), item = k => { const { t, tr, alt } = P[k]; dit(t); return { t, tr, ...(alt ? { alt } : {}) } }
const vrai = (sorte, ks, plus) => { const s = exerciseOf(sorte, { items: ks.map(k => P[k]), lessonItems: pool, ...plus }, pool, rnd), { kind, reverse, native, prompt, answer, choices, pairs, left, right, tiles } = s
  if (pairs) pairs.forEach(p => dit(p.t)); if (kind === 'tiles' && !native) { dit(s.item.t); tiles.forEach(mot) } if (kind === 'tiles' && native) dit(prompt); if (kind === 'drill') dit(answer); if (kind === 'qcm') dit(s.item.t)
  return { kind, reverse, native, prompt, answer, choices, item: s.item && { t: s.item.t, tr: s.item.tr }, pairs, left, right, tiles } }
// nom : ce qu'on dit à la fin ; autre : l'exercice qui prend la place si on ne peut pas écouter
const F = {
  neuve: k => ({ kind: 'new', item: item(k) }),
  ecoute: (k, ...a) => ({ kind: 'ecoute', nom: 'écouter', item: item(k), autres: a.map(x => ({ t: P[x].t, tr: P[x].tr })), autre: { ...vrai('sens', [k]), nom: 'lire' } }),
  trou: (k, m, ...v) => { if (!tileWords(P[k].t).includes(m)) throw new Error(m); return { kind: 'trou', nom: 'compléter', item: item(k), mot: m, voisins: v } },
  ecris: k => ({ kind: 'dictee', nom: 'écrire', item: item(k), autre: { ...vrai('construire', [k]), nom: 'construire' } }),
  dis: k => ({ kind: 'say', nom: 'parler', item: item(k) }),
  construis: k => ({ ...vrai('construire', [k]), nom: 'construire' }), traduis: k => ({ ...vrai('traduire', [k]), nom: 'traduire' }), retrouve: k => ({ ...vrai('dire', [k]), nom: 'retrouver' }),
  paires: (...k) => ({ ...vrai('paires', k), nom: 'associer' }), grammaire: n => ({ ...vrai('grammaire', [], { drill: lecon.drills[n] }), nom: 'transformer' }),
}
const scene = { kind: 'scene', ou: lecon.scene.where, lignes: lecon.scene.lines.map(({ who, t, tr }) => { dit(t, who); return { qui: course.cast[who], t, tr } }) }
const { neuve, ecoute, trou, ecris, dis, construis, traduis, retrouve, paires, grammaire } = F
const un = [neuve('bien'), neuve('fatigue'), neuve('comment'), ecoute('fatigue', 'bien', 'maison', 'content'), trou('comment', 'estás', 'estoy', 'está'), neuve('maison'), neuve('ou'), paires('bien', 'comment', 'maison', 'ou'),
  ecoute('ou', 'comment', 'maison', 'ici'), dis('maison'), construis('maison'), retrouve('comment'), ecris('fatigue')]
const deux = [neuve('ici'), neuve('ensemble'), neuve('content'), trou('ensemble', 'Estamos', 'Estoy', 'Estás'), ecoute('content', 'fatigue', 'bien', 'ensemble'), neuve('malade'), neuve('repas'), paires('ici', 'ensemble', 'content', 'repas'), scene,
  construis('repas'), dis('content'), traduis('malade'), grammaire(1), construis('ou'), ecris('ici')]
const courte = [neuve('bien'), neuve('fatigue'), neuve('comment'), ecoute('fatigue', 'bien', 'maison', 'content'), trou('comment', 'estás', 'estoy', 'está'), neuve('maison'), neuve('ou'), neuve('ici'), paires('bien', 'maison', 'ou', 'ici'), construis('maison'),
  neuve('ensemble'), neuve('content'), dis('content'), ecoute('ensemble', 'ici', 'content', 'fatigue'), retrouve('comment'), neuve('malade'), neuve('repas'), scene, traduis('malade'), construis('repas'), grammaire(1), ecris('ici')]
const LECONS = { moities: [...un, { kind: 'pause' }, ...deux], courte, longue: [...un, ...deux] }, note = e => !['new', 'scene', 'say', 'pause'].includes(e.kind)
for (const [k, l] of Object.entries(LECONS)) { // les règles promises : 15 ou 10 notés, jamais deux fois de suite la même sorte
  const n = l.filter(note), suite = l.filter(e => note(e) || e.kind === 'say').map(e => e.nom); if (n.length !== (k === 'courte' ? 10 : 15)) throw new Error(`${k} : ${n.length}`)
  suite.forEach((s, i) => { if (s === suite[i - 1]) throw new Error(`${k} : ${s} deux fois`) }); console.log(k, l.filter(e => e.kind !== 'pause').length, 'cartes,', n.length, 'notés |', l.map(e => e.nom ?? e.kind).join(' '))
}
const manque = Object.entries(voix).filter(([, v]) => !v).map(([t]) => t); console.log('phrases sans voix :', manque.join(', ') || 'aucune')
for (const s of 'tap tile bad zip streak lesson_win lesson_fail coins huff fahh laugh_1 laugh_2 laugh_3 laugh_4 hello_chat'.split(' ')) sons[s] = readFileSync(new URL(`audio/sfx/${s}.mp3`, pub), 'base64')
writeFileSync(new URL('son/duree.json', ici), JSON.stringify(sons))
writeFileSync(new URL('donnees.js', ici), `// Écrit par donnees.mjs : ne pas modifier à la main\nexport const TITRE = ${JSON.stringify(lecon.title)}\nexport const REGLE = ${JSON.stringify(lecon.explain)}\nexport const LEXIQUE = ${JSON.stringify([...lexiqueDe(visibleLessons(course).flatMap(l => l.items.map(i => i.t)))])}\nexport const VOIX = ${JSON.stringify(voix)}\nexport const MOTS = ${JSON.stringify(mots)}\nexport const LECONS = {\n${Object.entries(LECONS).map(([k, l]) => `  ${k}: [\n${l.map(e => '    ' + JSON.stringify(e)).join(',\n')}\n  ]`).join(',\n')}\n}\n`)
