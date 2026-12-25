// Les phrases et les voix de la démo, prises dans les vraies leçons : node donnees.mjs → donnees.js et son/*.json (hors git)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { visibleLessons } from '../../js/course.js'
import { phraseUrl, VOICES } from '../../js/voice.js'
import { lexiqueDe } from '../../js/dictee.js'
const pub = new URL('../../public/', import.meta.url), ici = new URL('./', import.meta.url), b64 = u => readFileSync(new URL(u, pub), 'base64')
// ecoute : la phrase, puis trois phrases qui se ressemblent (leur sens sert de mauvais choix) ; trou : la phrase, le mot caché, deux mots voisins
const CHOIX = {
  espagnol: { ecoute: [['¿Dónde estás?', '¿Cómo estás?', '¿De dónde eres?', '¿Adónde vas?'], ['No tengo tiempo', '¿Tienes tiempo?', 'No entiendo', 'Tengo sueño'], ['Hoy no puedo', 'No sé', 'Todavía no', 'No quiero ir']],
    trou: [['Estoy en casa', 'Estoy', 'Estás', 'Está'], ['¿Te gusta la comida?', 'gusta', 'gustan', 'gustas'], ['¿De dónde eres?', 'eres', 'es', 'estás']], dictee: ['Tengo hambre', '¿Cómo estás?', 'Quiero comer'] },
  lingala: { ecoute: [['Okei wapi ?', 'Owuti wapi ?', 'Ozali wapi ?', 'Azali wapi ?'], ['Ozali na ntango ?', 'Ozali na nzala ?', 'Tozali na ntango', 'Ntango nini ?'], ['Nalingi kolala', 'Nalingi kolia', 'Nalingi kokende', 'Azali kolala']],
    trou: [['Tozali malamu', 'Tozali', 'Nazali', 'Ozali'], ['Nazali na nzala', 'nzala', 'ntango', 'mpasi'], ['Nayoki te', 'Nayoki', 'Nayebi', 'Nalingi']], dictee: ['Nazali awa', 'Matondo mingi', 'Pesa ngai mayi'] },
  anglais: { ecoute: [['Is it far?', 'Are you ready?', "It's easy", 'How much is it?'], ["We don't have time", 'Do you have time?', "It doesn't work", "I don't know"], ['Where do you live?', 'Where are you from?', 'What do you do?', 'What do you want?']],
    trou: [["She's here", "She's", "He's", "It's"], ['He drinks tea', 'drinks', 'drink', 'eats'], ['Are they at home?', 'they', 'you', 'we']], dictee: ['Good morning', "I'm tired", 'Do you have time?'] },
}
const ORDRE = ['ecoute', 'trou', 'ecoute', 'trou', 'dictee', 'ecoute', 'trou', 'dictee', 'dictee'], sortie = {}
mkdirSync(new URL('son/', ici), { recursive: true })
for (const [k, choix] of Object.entries(CHOIX)) {
  const items = visibleLessons(COURSES[k]).flatMap(l => l.items), trouve = t => { const i = items.find(x => x.t === t); if (!i) throw new Error(`${k} : ${t}`); return i }, sons = {}
  let n = 0
  const phrase = t => { const { tr, alt } = trouve(t), id = `${k}-${n}`; sons[id] = b64(phraseUrl(k, t, VOICES[k][n++ % 2].id)); return { t, tr, ...(alt ? { alt } : {}), voix: id } }
  const rang = { ecoute: 0, trou: 0, dictee: 0 }
  sortie[k] = { lexique: [...lexiqueDe(items.map(i => i.t))], etapes: ORDRE.map(sorte => {
    const c = choix[sorte][rang[sorte]++]
    if (sorte === 'dictee') return { sorte, ...phrase(c) }
    if (sorte === 'ecoute') { const p = phrase(c[0]), autres = c.slice(1).map(t => ({ t, tr: trouve(t).tr })); if (new Set([p.tr, ...autres.map(a => a.tr)]).size < 4) throw new Error(c[0]); return { sorte, ...p, autres } }
    if (!c[0].split(' ').some(w => w.replace(/[¿?¡!.,]/g, '') === c[1])) throw new Error(c.join())
    return { sorte, ...phrase(c[0]), mot: c[1], voisins: c.slice(2) }
  }) }
  writeFileSync(new URL(`son/${k}.json`, ici), JSON.stringify(sons))
}
writeFileSync(new URL('son/bruits.json', ici), JSON.stringify(Object.fromEntries('tap tile bad zip streak lesson_win lesson_fail coins huff fahh laugh_1 laugh_2 laugh_3 laugh_4 hello_chat'.split(' ').map(s => [s, b64(`audio/sfx/${s}.mp3`)]))))
writeFileSync(new URL('donnees.js', ici), `// Écrit par donnees.mjs : ne pas modifier à la main\nexport const LANGUES = ${JSON.stringify(sortie)}\n`)
for (const [k, v] of Object.entries(sortie)) console.log(k, v.etapes.map(e => `${e.sorte}: ${e.t} = ${e.tr}${e.autres ? ' / ' + e.autres.map(a => a.tr).join(' / ') : ''}`).join('\n  '))
