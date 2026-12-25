// La page : les cinq maquettes à choisir, puis chacune en entier
import { deroule, el, bouton, fr, quitte, son, arrive, LANGUES } from './commun.js'
import { MAQUETTES } from './maquettes.js'
import { visite } from './visite.js'
const ecran = document.getElementById('ecran'), choix = document.getElementById('choix'), liste = choix.querySelector('div')
son.paquetSons('son.json'); let S = null
liste.append(...MAQUETTES.map((m, i) => { const b = bouton('carte', undefined, () => { son.reveille(); son.joue('tap', { volume: .4 }); ouvre(m.id) }), t = el('span'); const g = new Image(); g.src = `img/${m.id}.webp`; g.alt = ''; t.append(el('b', '', `${i + 1}. ${m.nom}`), el('small', '', m.quoi)); b.append(g, t); return b }))
function accueil() { quitte(); rends(); ecran.hidden = true; choix.hidden = false; history.replaceState(null, '', location.pathname) }
const rends = () => { for (const v of ecran.querySelectorAll('video')) { v.pause(); v.removeAttribute('src'); v.load() } delete ecran.dataset.arret; ecran.replaceChildren() }
async function ouvre(id) {
  const m = MAQUETTES.find(x => x.id === id); if (!m) return accueil()
  quitte(); rends(); choix.hidden = true; ecran.hidden = false; history.replaceState(null, '', `#${id}`)
  await deroule(m, ecran, async (fini, etat) => { if (!fini || typeof fini !== 'string') return accueil(); S = etat; for (const v of ecran.querySelectorAll('video')) { v.pause(); v.removeAttribute('src'); v.load() } await visite(ecran, S, LANGUES[S.langue]); fin(m) })
}
function fin(m) {
  const f = el('div', 'fiche'), i = MAQUETTES.indexOf(m), n = MAQUETTES[(i + 1) % 5], v = el('div', 'voile')
  f.append(el('h2', '', `Fin de « ${m.nom} »`), el('p', 'aide', `Il se souvient de toi : ${S.prenom}, ${S.age}, ${S.raison}. Tu commences à la leçon ${S.lecon}.`), bouton('btn', `Voir la ${i === 4 ? 'première' : 'suivante'} : ${n.nom}`, () => ouvre(n.id)), bouton('discret', 'Recommencer celle-ci', () => ouvre(m.id)), bouton('discret', 'Les cinq maquettes', accueil))
  ecran.append(v, f); arrive(v); arrive(f, 60)
}
window.maquette = { ouvre, LANGUES }
if (location.hash.length > 1) ouvre(location.hash.slice(1))
