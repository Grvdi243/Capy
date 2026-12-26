// Ce qu'il dit : rien que des phrases des leçons, avec leur sens et leur numéro de leçon. node phrases.mjs → phrases.json
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { COURSES } from '../../js/lessons.js'
import { phraseUrl, wordUrl, VOICES } from '../../js/voice.js'
//          son salut, il a faim, il va bien, il demande notre prénom, et celle qu'on ne comprend pas encore
const DIT = {
  espagnol: { salut: 'Hola', faim: 'Tengo hambre', bien: 'Estoy contento', tonnom: '¿Cómo te llamas?', secret: 'Te quiero' },
  lingala: { salut: 'Mbote', faim: 'Nazali na nzala', bien: 'Nazali malamu', tonnom: 'Kombo na yo nani ?', secret: 'Nalingi yo' },
  anglais: { salut: 'Hi', faim: 'I want to eat', bien: "I'm full", tonnom: "What's your name?", secret: 'I like your smile' },
}
// Deux phrases qui ne sont dans aucune leçon : il demande un nom, puis dit le sien (… = le nom, écrit par la personne, sans voix). Lingala : « Pesa ngai kombo », sur le modèle de « Pesa ngai mayi », acceptée par Glady le 26/12/2026 (réponse globale sur la démo).
const NEUF = {
  espagnol: { quelnom: ['Dame un nombre', 'Donne-moi un nom'], monnom: ['¡Me llamo…!', 'Je m’appelle…', 'Me llamo...'] },
  lingala: { quelnom: ['Pesa ngai kombo', 'Donne-moi un nom'], monnom: ['Kombo na ngai… !', 'Je m’appelle…', 'Kombo na ngai...'] },
  anglais: { quelnom: ['Give me a name', 'Donne-moi un nom'], monnom: ['My name is…!', 'Je m’appelle…', 'My name is...'] },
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
// Leur voix : la même que le reste, fabriquée une fois (ELEVENLABS_API_KEY du .env principal)
for (const [k, d] of Object.entries(NEUF)) for (const [n, [t, tr, lu = t]] of Object.entries(d)) {
  const f = new URL(`voix/source/${k}-${n}.mp3`, import.meta.url); sortie[k].dit[n] = { t, tr, url: `../design/animal-parle/voix/source/${k}-${n}.mp3` }
  if (existsSync(f)) continue
  if (!process.env.ELEVENLABS_API_KEY) process.loadEnvFile(process.argv[2] ?? '.env')
  const v = VOICES[k].find(x => x.id === FEMME[k]), r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voiceId}?output_format=mp3_44100_64`, { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ text: lu, model_id: v.model, language_code: v.lang }) })
  if (!r.ok) throw new Error(`${k} ${n} : HTTP ${r.status}`); mkdirSync(new URL('voix/source/', import.meta.url), { recursive: true }); writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log('voix faite :', t)
}
writeFileSync(new URL('phrases.json', import.meta.url), JSON.stringify(sortie, null, 1)); console.log(JSON.stringify(sortie, null, 1))
