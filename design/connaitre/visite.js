// « Bienvenue à la maison » : il fait le tour de l'accueil. On n'écoute pas, on essaie : chaque arrêt attend qu'on touche la vraie chose.
import { anime, arrive, attends, bouton, centre, doux, drapeau, el, fr, renard, son, surgit, PETALES } from './commun.js'
import { creeFx } from './fx.js'
const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const MENU = ico('<path d="M4 6h16M4 12h16M4 18h16"/>'), ETAL = ico('<path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9"/><path d="M5 4h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M10 20v-5h4v5"/>'), PLUS = ico('<circle cx="10" cy="8" r="4.4"/><path d="M2.5 20.5a7.5 7.5 0 0 1 13-5M19 14.5v6M16 17.5h6"/>'), FLECHE = ico('<path d="M5 12h14M12 5l7 7-7 7"/>')
const ARRETS = [
  ['.a-nourrir', "Ici, c'est ma cuisine. Quand mon ventre se vide, touche ma gamelle. Tu essaies ?", 'Miam ! Tu fais ça très bien.'],
  ['.a-moi', "Et ça, c'est moi. J'adore les caresses. Vas-y, touche-moi !", 'Encore ! Euh… quand tu veux.'],
  ['.a-pieces', "Là, tes pièces. Tu en gagnes en apprenant, et elles ouvrent la boutique.", "On y achète mes repas, et de quoi décorer la maison."],
  ['.a-inviter', "Ici, tu peux inviter quelqu'un que tu aimes.", "Vous prendrez de mes nouvelles à deux."],
  ['.a-lecon', "Et voilà ta leçon. Elle t'attend toujours là, juste à ton niveau.", "Tu sais tout. Tu es ici chez toi."],
]
export async function visite(ecran, S, L) {
  ecran.className = 'chez'; const lec = L.lecons[S.lecon - 1], meme = L.lecons.filter(l => l.chapitre === lec.chapitre), rang = meme.indexOf(lec) + 1
  const f = el('div', 'film'); ecran.replaceChildren(f); const r = renard(f, 'essai')
  const jauge = (nom, v, c) => `<div class="jauge" data-j="${nom}"><b>${nom}</b><span><i style="width:${v}%;background:${c}"></i></span></div>`
  const ui = el('div', 'chez-ui')
  ui.innerHTML = `<div class="barre"><span class="jeton">${MENU}</span><button type="button" class="a-pieces"><i class="piece"></i>100 ${ETAL}</button></div><div class="jauges">${jauge('Ventre', 55, '#f6c1a8')}${jauge('Amour', 60, '#e2836a')}${jauge('Santé', 100, '#86a7dc')}</div>
    <button type="button" class="a-moi" aria-label="Filou"></button>
    <div class="cotes"><button type="button" class="a-nourrir"><em>3</em><img src="img/gamelle.webp" alt="">Nourrir</button><button type="button" class="a-inviter"><span>${PLUS}</span>Inviter</button></div>
    <button type="button" class="a-lecon"><span>${drapeau(S.langue, 24)} Chapitre ${lec.chapitre} · Leçon ${rang} / ${meme.length}</span><b></b><u>${meme.map((_, i) => `<i${i < rang ? ' data-on' : ''}></i>`).join('')}</u><s>${FLECHE}</s></button>`
  ui.querySelector('.a-lecon b').textContent = fr(lec.titre)
  const bulle = el('p', 'parole'), canvas = el('canvas', 'fx'); bulle.setAttribute('aria-live', 'polite'); ecran.append(ui, bulle, canvas); const fx = creeFx(canvas)
  const dit = (t, h = 'parle') => { bulle.textContent = fr(t); anime(bulle, [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' }); r.joue(h) }
  if (!doux) f.animate([{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1000, easing: 'cubic-bezier(.2,.8,.2,1)' })
  ecran.dataset.arret = 'debut'; son.joue('hello_renard', { delai: .4, volume: .6 }); await attends(700); dit(`Bienvenue à la maison, ${S.prenom} ! Tu viens ? Je te fais visiter.`, 'fete')
  const choix = el('div', 'visite'); let passe
  const suit = await new Promise(ok => { choix.append(bouton('btn', 'Je te suis', () => ok(true)), bouton('discret', 'Plus tard', () => ok(false))); ecran.append(choix); arrive(choix, 200) }); son.joue('tap', { volume: .4 }); choix.remove()
  if (suit) {
    const points = el('div', 'arrets'); points.innerHTML = ARRETS.map(() => '<i></i>').join(''); const saute = bouton('passer', 'Passer', () => passe?.()); ecran.append(points, saute); let fini = false
    for (const [k, [quoi, avant, apres]] of ARRETS.entries()) {
      const b = ui.querySelector(quoi); ecran.dataset.arret = quoi.slice(3); points.children[k].dataset.on = 1; b.dataset.ici = 1; dit(avant)
      const ok = await new Promise(ok => { passe = () => ok(false); b.onclick = () => { b.onclick = null; ok(true) } }); delete b.dataset.ici; if (!ok) { fini = true; break }
      const c = centre(b, ecran); son.vibre(15); fx.anneau(c.x, c.y, '#fff', { r0: 20, r1: 90, s: 8, vie: .5 }); fx.eclate(c.x, c.y, { n: 14, couleurs: PETALES, force: 260, g: 240, taille: [6, 12], vie: .9 })
      const monte = (j, v) => { ui.querySelector(`[data-j="${j}"] i`).style.width = `${v}%` }
      if (quoi === '.a-nourrir') { b.querySelector('em').textContent = '2'; monte('Ventre', 80); son.joue('good', { volume: .3 }) } else if (quoi === '.a-moi') { monte('Amour', 90); son.joue('hello_renard', { volume: .5 }) } else son.joue('tap', { volume: .4 })
      dit(apres, k < 2 || k === 4 ? 'fete' : 'parle'); await attends(900 + apres.length * 34)
    }
    points.remove(); saute.remove(); if (fini) son.joue('tap', { volume: .4 })
  }
  ecran.dataset.arret = 'fin'
}
