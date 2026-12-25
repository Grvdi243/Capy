// La page : choisir qui réveiller, faire connaissance, rentrer à la maison
import { deroule, nouveau, el, bouton, quitte, son, arrive, precharge, LANGUES } from './commun.js'
import { conversation } from './decor.js'
import { visite } from './visite.js'
import { choixEtReveil } from './choix.js'
const ecran = document.getElementById('ecran'); son.paquetSons('son.json'); let S = null
const vide = () => { for (const v of ecran.querySelectorAll('video')) { v.pause(); v.removeAttribute('src'); v.load() } }
const rends = () => { quitte(); vide(); delete ecran.dataset.arret; ecran.replaceChildren() }
async function commence(depart) {
  rends(); const look = await choixEtReveil(ecran, depart); precharge(look, 'essai')
  await deroule(conversation, ecran, look, async (fini, etat) => { if (fini !== true) return commence(look); S = etat; vide(); await visite(ecran, S, LANGUES[S.langue]); fin() })
}
function fin() {
  const f = el('div', 'fiche'), v = el('div', 'voile')
  f.append(el('h2', '', 'Fin de la maquette'), el('p', 'aide', `${S.nom} se souvient de toi : ${S.prenom}, ${S.age}, ${S.raison}. Tu commences à la leçon ${S.lecon}.`), bouton('btn', 'Réveiller un autre animal', () => commence(S.look)), bouton('discret', 'Revoir la maison', async () => { const s = S; rends(); nouveau(); await visite(ecran, s, LANGUES[s.langue]); fin() }))
  ecran.append(v, f); arrive(v); arrive(f, 60)
}
window.maquette = { LANGUES, commence, async chez(langue, lecon = 6, look = 'renard-roux') { rends(); S = { look, langue, lecon, nom: 'Biscuit', prenom: 'Camille', age: 'entre 18 et 29 ans', raison: 'pour parler avec tes grands-parents' }; nouveau(); await visite(ecran, S, LANGUES[langue]); fin() } }
if (!location.hash) commence()
