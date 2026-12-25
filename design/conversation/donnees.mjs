// Ce que la maquette prend dans l'app : node donnees.mjs → donnees.js (dans git) et paquet/son.json (hors git)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const ici = new URL('./', import.meta.url), C = new URL('../connaitre/', import.meta.url), lis = u => JSON.parse(readFileSync(u, 'utf8'))
execFileSync('node', ['donnees.mjs'], { cwd: C, stdio: 'ignore' }); const D = await import('../connaitre/donnees.js'), sons = lis(new URL('paquet/son.json', C))
for (const s of ['chat', 'renard', 'alpaga', 'lemur', 'canard'].flatMap(a => [`hello_${a}`, `pet_${a}`]).concat('eat_kibble')) sons[s] = readFileSync(new URL(`../../public/audio/sfx/${s}.mp3`, ici), 'base64')
// Où est sa tête à l'écran, mesurée au tournage (film.py) ; le renard garde son film d'origine
const TETES = { 'renard-roux': { dort: [.6, .345], attend: [.56, .365], faim: [.52, .365] } }
for (const l of ['chat-gris', 'alpaga-noir', 'lemur-roux', 'caneton']) { const f = new URL(`film/${l}.json`, ici); TETES[l] = existsSync(f) ? lis(f) : (console.log('pas encore tourné :', l), TETES['renard-roux']) }
const ecris = Object.entries({ LANGUES: Object.fromEntries(Object.entries(D.LANGUES).map(([k, { jour, ...l }]) => [k, l])), DRAPEAUX: D.DRAPEAUX, MORCEAUX: D.MORCEAUX, RENCONTRE: D.RENCONTRE, TETES }).map(([n, v]) => `export const ${n} = ${JSON.stringify(v, null, n === 'LANGUES' ? 1 : 0)}`)
mkdirSync(new URL('paquet/', ici), { recursive: true }); writeFileSync(new URL('paquet/son.json', ici), JSON.stringify(sons)); writeFileSync(new URL('donnees.js', ici), `// Écrit par donnees.mjs : ne pas modifier à la main\n${ecris.join('\n')}\n`); console.log(TETES)
