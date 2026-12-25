// Phrases, voix, sons et leçons des maquettes, pris dans l'app : node donnees.mjs → donnees.js (dans git) et paquet/son.json (hors git)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { makeTiles, normalize, tileWords, visibleLessons } from '../../js/course.js'
import { phraseUrl, wordUrl, VOICES } from '../../js/voice.js'
const pub = new URL('../../public/', import.meta.url), ici = new URL('./', import.meta.url), b64 = u => readFileSync(new URL(u, pub), 'base64')
// L'échelle du test : c = comprendre, d = comment dit-on, b = construire. Du plus facile au plus dur, une leçon de plus en plus loin
const ECHELLE = {
  espagnol: [['¿Qué tal?', 'c'], ['Estoy en casa', 'c'], ['¿Cómo te llamas?', 'c'], ['Quiero comer', 'd'], ['¿Te gusta la comida?', 'b'], ['Cuesta veinte dólares', 'c'], ['Mi hermana trabaja aquí', 'b'], ['¿Puedes ayudarme?', 'd'], ['No voy porque llueve', 'b']],
  anglais: [['How are you?', 'c'], ["I'm at home", 'c'], ["What's your name?", 'c'], ['I want to eat', 'd'], ['Do you like dogs?', 'b'], ["It's twenty dollars", 'c'], ['I saw your brother', 'b'], ['Can you help me?', 'd'], ["It's late, so I'm leaving", 'b']],
  lingala: [['Ndenge nini ?', 'c'], ['Ozali wapi ?', 'c'], ['Kombo na yo nani ?', 'c'], ['Nalingi kolia', 'd'], ['Ozali kosala nini ?', 'b'], ['Tokomonana lobi', 'c'], ['Nalingi kolia mbisi', 'd'], ['Nazalaki na ndako', 'b'], ['Okoki kosalisa ngai ?', 'd']],
}
// Une journée : l'heure, ce qui se passe, ce qu'on dit
const JOUR = {
  espagnol: [[8, 'Tu arrives. Tu salues tout le monde.', 'Buenos días'], [10, 'Tu rencontres quelqu’un. Tu demandes son prénom.', '¿Cómo te llamas?'], [12, 'Il est midi, tu as faim. Tu le dis.', 'Quiero comer'], [15, 'Tu dois filer. Tu promets d’appeler.', 'Voy a llamarte'], [19, 'On dîne. Il te manque le sel.', 'Pásame la sal, por favor'], [20, 'Il faut tout ranger. Tu demandes un coup de main.', '¿Puedes ayudarme?'], [22, 'On t’invite à sortir, mais il pleut. Tu expliques.', 'No voy porque llueve']],
  anglais: [[8, 'Tu arrives. Tu salues tout le monde.', 'Good morning'], [10, 'Tu rencontres quelqu’un. Tu demandes son prénom.', "What's your name?"], [12, 'Il est midi, tu as faim. Tu le dis.', 'I want to eat'], [15, 'Tu dois filer. Tu promets d’appeler.', "I'm going to call you"], [19, 'On dîne. Il te manque le sel.', 'Pass me the salt, please'], [20, 'Il faut tout ranger. Tu demandes un coup de main.', 'Can you help me?'], [22, 'On t’invite à sortir, mais il pleut. Tu expliques.', "I'm staying because it's raining"]],
  lingala: [[8, 'Tu arrives. Tu salues tout le monde.', 'Mbote', ['Matondo mingi', 'Tikala malamu']], [10, 'Tu rencontres quelqu’un. Tu demandes son prénom.', 'Kombo na yo nani ?'], [12, 'Il est midi, tu as faim. Tu le dis.', 'Nalingi kolia'], [15, 'Tu dois filer. Tu promets d’appeler.', 'Nakobenga yo'], [17, 'On te demande où tu étais hier.', 'Nazalaki na ndako'], [19, 'On dîne. Il te manque le sel.', 'Pesa ngai mungwa'], [20, 'Il faut tout ranger. Tu demandes un coup de main.', 'Okoki kosalisa ngai ?']],
}
// L'escalier : ce qu'on sait faire, une phrase à écouter, et l'exercice de l'échelle d'où part le test
const MARCHES = {
  espagnol: [['Dire bonjour', 'Buenos días', 0], ['Dire ce que je veux', 'Quiero comer', 3], ['Parler de mes goûts', 'Me gusta bailar', 4], ['Acheter, payer', 'Cuesta veinte dólares', 5], ['Expliquer pourquoi', 'Estudio para viajar', 7]],
  anglais: [['Dire bonjour', 'Good morning', 0], ['Dire ce que je veux', 'I want to eat', 3], ['Parler de mes goûts', 'I like music', 4], ['Acheter, payer', "It's twenty dollars", 5], ['Expliquer pourquoi', "I'm tired, but happy", 7]],
  lingala: [['Dire bonjour', 'Mbote', 0], ['Dire ce que je veux', 'Nalingi kolia', 3], ['Dire ce que je fais', 'Nazali kosala', 4], ['Parler de demain', 'Tokomonana lobi', 5], ['Raconter hier', 'Nalalaki malamu', 7]],
}
const THEMES = {
  espagnol: { famille: ['es-familia', 'es-mi-tu'], voyage: ['es-precios', 'es-mercado', 'es-puedo'], travail: ['es-dias', 'es-presente'], plaisir: ['es-comida', 'es-mesa', 'es-porque'] },
  anglais: { famille: ['en-family', 'en-my-your'], voyage: ['en-prices', 'en-shopping', 'en-can'], travail: ['en-days', 'en-can'], plaisir: ['en-food', 'en-table', 'en-because'] },
  lingala: { famille: ['lin-na-ngai', 'lin-mesa'], voyage: ['lin-prix', 'lin-koki'], travail: ['lin-nombres', 'lin-koki'], plaisir: ['lin-bilei', 'lin-mesa'] },
}
let graine = 11; const hasard = () => { graine = graine * 16807 % 2147483647; return graine / 2147483647 }
const sons = {}, sortie = {}, propre = t => t.replace(/ \(.*?\)/g, '')
for (const k of Object.keys(ECHELLE)) {
  const v = visibleLessons(COURSES[k]), voix = {}
  const trouve = t => { for (const [i, l] of v.entries()) { const it = l.items.find(x => x.t === t); if (it) return { n: i + 1, l, it } } throw new Error(`${k} : ${t}`) }
  const dis = t => { voix[t] ??= `${k}-${Object.keys(voix).length}`; const id = VOICES[k][+voix[t].split('-')[1] % 2].id; sons[voix[t]] ??= b64((tileWords(t).length > 1 ? phraseUrl(k, t, id) : wordUrl(k, tileWords(t)[0], id))); return voix[t] }
  // Deux mauvais choix de la même leçon, de longueur voisine, jamais une variante acceptée
  const autres = ({ l, it }, champ) => l.items.filter(x => x !== it && !x.t.includes('/') && propre(x.tr) !== propre(it.tr) && !(it.alt ?? []).some(a => normalize(a) === normalize(x.t))).sort((a, b) => Math.abs(a[champ].length - it[champ].length) - Math.abs(b[champ].length - it[champ].length)).slice(0, 2).map(x => propre(x[champ]))
  const melange = l => l.map(x => [hasard(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
  const exo = (t, sorte, plus = {}) => { const x = trouve(t), base = { sorte, t, tr: propre(x.it.tr), lecon: x.n, voix: dis(t), ...plus }
    if (sorte === 'b') return { ...base, mots: tileWords(t), alt: x.it.alt ?? [], tuiles: makeTiles(x.it, x.l.items, hasard) }
    const c = sorte === 'c' ? 'tr' : 't', choix = melange([propre(x.it[c]), ...(plus.non ?? autres(x, c))]); return { ...base, choix, bon: propre(x.it[c]), ...(c === 't' && { voixDe: Object.fromEntries(choix.map(y => [y, dis(y)])) }) } }
  sortie[k] = { lecons: v.map(l => ({ id: l.id, titre: (l.title.fr ?? l.title), chapitre: l.chapter ?? 1 })), echelle: ECHELLE[k].map(([t, s]) => exo(t, s)), jour: JOUR[k].map(([h, quoi, t, non]) => exo(t, 'd', { h, quoi, non })),
    marches: MARCHES[k].map(([nom, t, depart]) => ({ nom, t, tr: propre(trouve(t).it.tr), voix: dis(t), depart })), themes: Object.fromEntries(Object.entries(THEMES[k]).map(([b, ids]) => [b, ids.map(id => { const i = v.findIndex(l => l.id === id); if (i < 0) throw new Error(id); return i + 1 })])) }
  for (const s of ['echelle', 'jour']) sortie[k][s].reduce((a, x) => { if (x.lecon < a) throw new Error(`${k} ${s} : ${x.t} redescend`); return x.lecon }, 0)
}
for (const s of 'tap tile zip good bad streak lesson_win hello_renard'.split(' ')) sons[s] = b64(`audio/sfx/${s}.mp3`)
// La rencontre (design/animal-parle) : ses premiers mots, sa petite voix et son film
const { LANGUES: MOTS } = await import('../animal-parle/donnees.js'), RENCONTRE = JSON.parse(readFileSync(new URL('../animal-parle/film/morceaux.json', ici), 'utf8'))
for (const k of Object.keys(sortie)) { sortie[k].mots = MOTS[k]; for (const n of ['salut', 'faim', 'bien', 'secret']) sons[`${k}-${n}-petit`] = readFileSync(new URL(`../animal-parle/voix/${k}-${n}-petit.mp3`, ici), 'base64') }
for (const s of ['pet_renard', 'huff', 'eat_fruit', 'pour']) sons[s] = b64(`audio/sfx/${s}.mp3`)
const { DRAPEAUX, LOGO, MORCEAUX } = await import('../premiers-pas/donnees.js')
mkdirSync(new URL('paquet/', ici), { recursive: true }); writeFileSync(new URL('paquet/son.json', ici), JSON.stringify(sons))
writeFileSync(new URL('donnees.js', ici), `// Écrit par donnees.mjs : ne pas modifier à la main\nexport const LANGUES = ${JSON.stringify(sortie, null, 1)}\nexport const DRAPEAUX = ${JSON.stringify(DRAPEAUX)}\nexport const LOGO = '${LOGO}'\nexport const MORCEAUX = ${JSON.stringify(MORCEAUX)}\nexport const RENCONTRE = ${JSON.stringify(RENCONTRE)}\n`)
for (const [k, l] of Object.entries(sortie)) for (const x of [...l.echelle, ...l.jour]) console.log(k, x.lecon, x.sorte, x.t, '|', (x.choix ?? x.tuiles).join(' / '))
