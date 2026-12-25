// La voix du bébé : de vraies voix d'enfant (jouées par des adultes), brutes ici : la légère hausse se fait dans voix.py. (`pitch_shift_semitones` d'ElevenLabs est refusé pour la parole, réservé au chant.)
// node voix.mjs <chemin du .env principal> [voix…] → voix/essais/<voix>/<langue>-<n>.mp3 (hors git ; ne refait que ce qui manque), puis python voix.py <voix> <demi-tons> (la voix choisie) ou python ecoute.py (la page pour comparer)
// Une voix lit elle-même dans sa langue ; dans les autres, elle reprend la prononciation des leçons (Matilda, Abi, Abigail) avec son timbre : aucun accent étranger.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const VOIX = {
  leo: { id: '1tDEBGOo8EqEPApM49eJ', lit: 'espagnol' },
  teddy: { id: 'XjGYkUkzth8BPs29fmcV', lit: 'anglais' }, mishi: { id: 'Pbk8E6dlpCANrnpOLIns' },
}
// Écartée : Winki (XgzC6sja29Hfrswp9tbu), trop aiguë, « I'm full » mal compris
const CODE = { espagnol: 'es', anglais: 'en' }, ici = u => new URL(u, import.meta.url), A = 'https://api.elevenlabs.io/v1/', F = '?output_format=mp3_44100_128'
process.loadEnvFile(process.argv[2] ?? '.env'); const cle = { 'xi-api-key': process.env.ELEVENLABS_API_KEY }, P = JSON.parse(readFileSync(ici('phrases.json')))
const lire = (v, l, x) => fetch(`${A}text-to-speech/${v.id}${F}`, { method: 'POST', headers: { ...cle, 'content-type': 'application/json' }, body: JSON.stringify({ text: x.t.replace('…', '...'), model_id: 'eleven_v4', language_code: CODE[l] }) })
const changer = (v, l, x) => { const f = new FormData(); f.append('audio', new Blob([readFileSync(ici(`../../public/${x.url}`))]), 'a.mp3'); f.append('model_id', 'eleven_voice_changer_v2'); f.append('accent_strength', '0'); return fetch(`${A}voice-changer/${v.id}${F}`, { method: 'POST', headers: cle, body: f }) }
const file = []
for (const [nom, v] of Object.entries(VOIX)) if (process.argv.length < 4 || process.argv.slice(3).includes(nom)) for (const [l, d] of Object.entries(P)) for (const [n, x] of Object.entries(d.dit)) {
  const u = ici(`voix/essais/${nom}/${l}-${n}.mp3`); if (!existsSync(u)) file.push([u, () => (v.lit === l ? lire : changer)(v, l, x), `${nom} ${l} ${n}`]); mkdirSync(ici(`voix/essais/${nom}/`), { recursive: true })
}
const total = file.length; let rate = 0
await Promise.all([1, 2, 3, 4].map(async () => { while (file.length) { const [u, f, nom] = file.shift(); for (let i = 0; ; i++) { const r = await f(); if (r.ok) { writeFileSync(u, Buffer.from(await r.arrayBuffer())); break } const t = await r.text(); if (i < 4 && (r.status === 429 || r.status === 409)) { await new Promise(z => setTimeout(z, 1200)); continue } rate++; console.log(nom, r.status, t.slice(0, 200)); break } } }))
console.log(total, 'à faire,', rate, 'ratées'); process.exitCode = rate ? 1 : 0
