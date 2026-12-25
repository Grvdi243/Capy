// Ce qu'il dit : rien que des phrases des leçons, avec leur sens et leur numéro de leçon. node phrases.mjs → phrases.json
import { existsSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { phraseUrl, wordUrl, VOICES } from '../../js/voice.js'
//          son salut, il a faim, il va bien, et celle qu'on ne comprend pas encore ; pas : deux autres sens, pour le salut
const DIT = {
  espagnol: { salut: 'Hola', faim: 'Tengo hambre', bien: 'Estoy contento', secret: 'Te quiero' },
  lingala: { salut: 'Mbote', faim: 'Nazali na nzala', bien: 'Nazali malamu', secret: 'Nalingi yo' },
  anglais: { salut: 'Hi', faim: 'I want to eat', bien: "I'm full", secret: 'I like your smile' },
}
const FEMME = { espagnol: 'matilda', lingala: 'abi', anglais: 'abigail' }, sortie = {}
for (const [k, d] of Object.entries(DIT)) {
  sortie[k] = { dit: {} }
  for (const [n, t] of Object.entries(d)) {
    const i = COURSES[k].lessons.findIndex(l => l.verified && l.items.some(x => x.t === t)); if (i < 0) throw new Error(`${k} : ${t} n'est dans aucune leçon relue`)
    const v = VOICES[k].find(x => x.id === FEMME[k]).id, url = [phraseUrl(k, t, v), wordUrl(k, t, v)].find(u => existsSync(new URL(`../../public/${u}`, import.meta.url))); if (!url) throw new Error(`pas de voix : ${t}`)
    sortie[k].dit[n] = { t, tr: COURSES[k].lessons[i].items.find(x => x.t === t).tr, lecon: i + 1, titre: COURSES[k].lessons[i].title, url }
  }
}
writeFileSync(new URL('phrases.json', import.meta.url), JSON.stringify(sortie, null, 1)); console.log(JSON.stringify(sortie, null, 1))
