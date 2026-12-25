// La page : les cinq maquettes à choisir, puis chacune en entier
import { deroule, nouveau, precharge, el, bouton, fr, quitte, son, arrive, LANGUES } from './commun.js'
import { MAQUETTES } from './maquettes.js'
import { visite } from './visite.js'
import { reveil } from './reveil.js'
const ecran = document.getElementById('ecran'), choix = document.getElementById('choix'), liste = choix.querySelector('div')
son.paquetSons('son.json'); let S = null
liste.append(...MAQUETTES.map((m, i) => { const b = bouton('carte', undefined, () => { son.reveille(); son.joue('tap', { volume: .4 }); ouvre(m.id) }), t = el('span'); const g = new Image(); g.src = `img/${m.id}.webp`; g.alt = ''; t.append(el('b', '', `${i + 1}. ${m.nom}`), el('small', '', m.quoi)); b.append(g, t); return b }))
function accueil() { quitte(); rends(); ecran.hidden = true; choix.hidden = false; history.replaceState(null, '', location.pathname) }
const vide = () => { for (const v of ecran.querySelectorAll('video')) { v.pause(); v.removeAttribute('src'); v.load() } }
const rends = () => { vide(); delete ecran.dataset.arret; ecran.replaceChildren() }
async function ouvre(id) {
  const m = MAQUETTES.find(x => x.id === id); if (!m) return accueil()
  quitte(); rends(); choix.hidden = true; ecran.hidden = false; history.replaceState(null, '', `#${id}`)
  await reveil(ecran, accueil); vide(); await deroule(m, ecran, async (fini, etat) => { if (!fini || typeof fini !== 'string') return accueil(); S = etat; vide(); await visite(ecran, S, LANGUES[S.langue]); fin(m) })
}
function fin(m) {
  const f = el('div', 'fiche'), i = MAQUETTES.indexOf(m), n = MAQUETTES[(i + 1) % 5], v = el('div', 'voile')
  f.append(el('h2', '', `Fin de « ${m.nom} »`), el('p', 'aide', `${S.nom} se souvient de toi : ${S.prenom}, ${S.age}, ${S.raison}. Tu commences à la leçon ${S.lecon}.`), bouton('btn', `Voir la ${i === 4 ? 'première' : 'suivante'} : ${n.nom}`, () => ouvre(n.id)), bouton('discret', 'Recommencer celle-ci', () => ouvre(m.id)), bouton('discret', 'Les cinq maquettes', accueil))
  ecran.append(v, f); arrive(v); arrive(f, 60)
}
precharge('rencontre'); window.maquette = { ouvre, LANGUES, async chez(langue, lecon = 6) { quitte(); rends(); choix.hidden = true; ecran.hidden = false; S = { langue, lecon, nom: 'Biscuit', prenom: 'Camille', age: 'entre 18 et 29 ans', raison: 'pour parler avec tes grands-parents' }; nouveau(); await visite(ecran, S, LANGUES[langue]); fin(MAQUETTES[0]) } }
if (location.hash.length > 1) ouvre(location.hash.slice(1))
