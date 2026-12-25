// « Bienvenue à la maison » : il fait le tour de l'accueil. On n'écoute pas, on essaie : chaque arrêt attend qu'on touche la vraie chose.
import { anime, arrive, attends, bouton, centre, doux, drapeau, el, fr, renard, son, tete, PETALES } from './commun.js'
import { creeFx } from './fx.js'
const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const MENU = ico('<path d="M4 6h16M4 12h16M4 18h16"/>'), ETAL = ico('<path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9"/><path d="M5 4h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M10 20v-5h4v5"/>'), PLUS = ico('<circle cx="10" cy="8" r="4.4"/><path d="M2.5 20.5a7.5 7.5 0 0 1 13-5M19 14.5v6M16 17.5h6"/>'), FLECHE = ico('<path d="M5 12h14M12 5l7 7-7 7"/>')
// [ce qu'on touche, ce qu'il en dit, ce qu'il répond]. « mot » : il le dit d'abord dans la langue, avec sa petite voix
const ARRETS = [
  ['.a-nourrir', "J'ai faim ! Quand mon ventre se vide, touche ma gamelle. Elle est là.", 'Miam ! Tu fais ça très bien.', 'faim'],
  ['.a-moi', "Et ça, c'est moi. J'adore les caresses. Vas-y, touche-moi !", '', 'bien'],
  ['.a-pieces', 'Là, tes pièces. Tu en gagnes en apprenant, et elles ouvrent la boutique.', 'On y achète mes repas, et de quoi décorer la maison.'],
  ['.a-inviter', "Ici, tu peux inviter quelqu'un que tu aimes.", "Vous prendrez de mes nouvelles à deux."],
  ['.a-lecon', "Et voilà ta leçon. Elle t'attend toujours là, juste à ton niveau.", 'Tu sais tout. Tu es ici chez toi.'],
]
const CADRE = .35
export async function visite(ecran, S, L) {
  ecran.className = 'chez'; const lec = L.lecons[S.lecon - 1], meme = L.lecons.filter(l => l.chapitre === lec.chapitre), rang = meme.indexOf(lec) + 1
  const f = el('div', 'film'); ecran.replaceChildren(f); const r = renard(f, 'rencontre'); const mots = L.mots, petit = n => son.dis(`${S.langue}-${n}-petit`, 1.6)
  const jauge = (nom, v, c) => `<div class="jauge" data-j="${nom}"><b>${nom}</b><span><i style="width:${v}%;background:${c}"></i></span></div>`
  const ui = el('div', 'chez-ui')
  ui.innerHTML = `<div class="barre"><span class="jeton">${MENU}</span><button type="button" class="a-pieces"><i class="piece"></i>100 ${ETAL}</button></div><div class="jauges">${jauge('Ventre', 55, '#f6c1a8')}${jauge('Amour', 60, '#e2836a')}${jauge('Santé', 100, '#86a7dc')}</div>
    <button type="button" class="a-moi" aria-label="Lui"></button>
    <div class="cotes"><button type="button" class="a-nourrir"><em>3</em><img src="img/gamelle.webp" alt="">Nourrir</button><button type="button" class="a-inviter"><span>${PLUS}</span>Inviter</button></div>
    <button type="button" class="a-lecon"><span>${drapeau(S.langue, 24)} Chapitre ${lec.chapitre} · Leçon ${rang} / ${meme.length}</span><b></b><u>${meme.map((_, i) => `<i${i < rang ? ' data-on' : ''}></i>`).join('')}</u><s>${FLECHE}</s></button>`
  const T = tete(ecran, CADRE), moi = ui.querySelector('.a-moi'); moi.style.cssText = `left:${T.x}px;top:${T.y + T.t * .28}px;width:${T.t * .5}px`; moi.setAttribute('aria-label', `Caresser ${S.nom}`)
  ui.querySelector('.a-lecon b').textContent = fr(lec.titre)
  const bulle = el('p', 'parole'), canvas = el('canvas', 'fx'); bulle.setAttribute('aria-live', 'polite'); ecran.append(ui, bulle, canvas); bulle.style.bottom = `${ecran.clientHeight - T.y + 6}px`; const fx = creeFx(canvas)
  const dit = (t, h = 'parle') => { bulle.textContent = fr(t); anime(bulle, [{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' }); return r.joue(h) }
  if (!doux) f.animate([{ transform: 'scale(1.35)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1000, easing: 'cubic-bezier(.2,.8,.2,1)' })
  ecran.dataset.arret = 'debut'; son.joue('hello_renard', { delai: .4, volume: .6 }); await attends(700); dit(`Bienvenue à la maison, ${S.prenom} ! Tu viens ? Je te fais visiter.`, 'joie')
  const choix = el('div', 'visite'); let passe
  const suit = await new Promise(ok => { choix.append(bouton('btn', 'Je te suis', () => ok(true)), bouton('discret', 'Plus tard', () => ok(false))); ecran.append(choix); arrive(choix, 200) }); son.joue('tap', { volume: .4 }); choix.remove()
  if (suit) {
    const points = el('div', 'arrets'); points.innerHTML = ARRETS.map(() => '<i></i>').join(''); const saute = bouton('passer', 'Passer', () => passe?.()); ecran.append(points, saute); let fini = false
    for (const [k, [quoi, avant, apres]] of ARRETS.entries()) {
      const b = ui.querySelector(quoi); ecran.dataset.arret = quoi.slice(3); points.children[k].dataset.on = 1; b.dataset.ici = 1; // On peut toucher tout de suite : on n'attend jamais qu'il ait fini de parler
      let la = false; const touche = new Promise(ok => { passe = () => ok(false); b.onclick = () => { b.onclick = null; ok(true) } }).then(x => { la = true; return x })
      if (ARRETS[k][3] === 'faim') { dit(`« ${mots.faim.t} »`, 'gamelle'); setTimeout(() => la || petit('faim'), 500); await Promise.race([attends(2300), touche]) } if (!la) dit(avant, k ? 'parle' : 'ditfaim')
      const ok = await touche; delete b.dataset.ici; if (!ok) { fini = true; break }
      const c = centre(b, ecran); son.vibre(15); fx.anneau(c.x, c.y, '#fff', { r0: 20, r1: 90, s: 8, vie: .5 }); fx.eclate(c.x, c.y, { n: 14, couleurs: PETALES, force: 260, g: 240, taille: [6, 12], vie: .9 })
      const monte = (j, v) => { ui.querySelector(`[data-j="${j}"] i`).style.width = `${v}%` }
      if (quoi === '.a-nourrir') { b.querySelector('em').textContent = '2'; monte('Ventre', 80); son.joue('pour', { volume: .4 }); son.joue('eat_fruit', { volume: .5, delai: .9 }); son.joue('eat_fruit', { volume: .4, delai: 3 }); dit(apres, 'mange'); await attends(5200); continue } else if (quoi === '.a-moi') { monte('Amour', 90); son.joue('pet_renard', { volume: .6 }); anime(bulle, [{ opacity: 1 }, { opacity: 0 }], { duration: 140 }); bulle.textContent = ''; r.joue('vacalin'); for (let j = 0; j < 7; j++) { await attends(330); fx.eclate(c.x - 40 + Math.random() * 80, c.y - 60, { n: 1, couleurs: ['#ee8a72', '#f8bda0'], haut: 1, ouvre: .9, force: 140, g: -40, taille: [13, 20], vie: 1.3 }) } petit('bien'); dit(`« ${mots.bien.t} » : ${mots.bien.tr[0].toLowerCase()}${mots.bien.tr.slice(1)}.`, 'fincalin'); await attends(2500); continue } else son.joue('tap', { volume: .4 })
      dit(apres, k === 4 ? 'danse' : 'parle'); await attends(900 + apres.length * 34)
    }
    points.remove(); saute.remove(); if (fini) son.joue('tap', { volume: .4 })
  }
  // La phrase qu'on ne comprend pas encore : une raison de revenir. Déjà apprise ? Il s'en réjouit
  ecran.dataset.arret = 'secret'; const s = mots.secret, sait = S.lecon > s.lecon; await attends(300); dit(`« ${s.t} »`, 'tendre'); setTimeout(() => petit('secret'), 350); await attends(2600)
  const b = el('div', 'visite'); b.append(el('h2', '', sait ? `Celle-là, tu la comprends déjà, ${S.prenom}.` : 'Celle-là, je ne te la traduis pas.'), el('p', 'aide', sait ? `${S.nom} avait hâte de te le dire.` : `Tu la comprendras après ta leçon ${s.lecon}. ${S.nom} te la redira.`)); ecran.append(b); arrive(b)
  await new Promise(ok => b.append(bouton('btn', sait ? 'Moi aussi' : 'Je reviendrai', () => { son.joue('tap', { volume: .4 }); ok() })))
}
