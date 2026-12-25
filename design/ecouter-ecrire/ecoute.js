// Écouter et écrire : trois nouveaux exercices, dans la fleur. Démo jetable, rien n'est branché sur l'app.
// La fleur, la moquerie et les sons viennent de la démo de la leçon (../maquettes-reussite), copiés par paquet.sh.
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { creeRenard, chargeAnimal } from './animal.js'
import { passage as courbePassage, PASSAGE, NERF } from './mouvement.js'
import { LANGUES } from './donnees.js'
import { corrige } from '../../js/dictee.js'

const attends = ms => new Promise(r => setTimeout(r, ms)), REPOS = 800, LIRE = 1300 // LIRE : le temps de voir l'accent oublié
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" class="plein"/><path class="onde" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>'
const NOMS = { espagnol: 'Espagnol', lingala: 'Lingala', anglais: 'Anglais' }
const C = ['#66d6ab', '#d2f5e6', '#ff9f80', '#ffd37d', '#ffffff', '#8fcbf6'], PARTS = [2, 2, 2, 1, 1, 1], PLACE = PARTS.flatMap((n, c) => Array.from({ length: n }, (_, p) => ({ c, p })))
const COURONNES = [[14, 'M0-104 C20-122 20-142 0-158 C-20-142-20-122 0-104Z'], [28, 'M0-160 a8 8 0 1 0 .1 0Z'], [20, 'M0-180 L15-203 L0-226 L-15-203Z'], [20, 'M0-206 C24-226 24-252 0-270 C-24-252-24-226 0-206Z'], [40, 'M0-272 a7 7 0 1 0 .1 0Z'], [24, 'M0-288 C22-296 26-318 0-328 C-26-318-22-296 0-288Z']]

const racine = document.getElementById('ecran'), scene = el('div', 'scene'), haut = el('header', 'haut'), zone = el('section', 'zone'), toile = el('canvas', 'fx')
scene.style.background = 'radial-gradient(circle at 50% 26%, #2f649b, #18365a 62%, #122a48)'
haut.innerHTML = `<button class="rond" id="quitter" aria-label="Quitter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="barre" role="progressbar" aria-label="Progression"><i></i></div><button class="rond" id="son" aria-label="Couper ou remettre le son">${HP}</button>`
racine.append(scene, zone, haut, toile)
const fx = creeFx(toile), barre = haut.querySelector('.barre i'), bSon = haut.querySelector('#son')
const coupe = v => { son.silence(v); bSon.dataset.muet = v }
bSon.onclick = () => { coupe(!son.muet()); if (son.muet()) stop() }
let langue = 'espagnol', partie = 0
try { langue = NOMS[localStorage.ecoute_langue] ? localStorage.ecoute_langue : langue } catch { /* pas de stockage */ }
const ici = e => { const r = racine.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 } }
const L = () => racine.clientWidth, H = () => racine.clientHeight

// ---------- La voix : normale, ou lente sans devenir grave ----------
const paquets = {}, prets = {}
const paquet = k => paquets[k] ??= fetch(`son/${k}.json`).then(r => r.json())
async function prepareVoix(k) { for (const [id, b] of Object.entries(await paquet(k))) prets[id] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'audio/mpeg' })) }
const lecteur = new Audio(); let finie = null, voix = Promise.resolve()
const stop = () => { lecteur.pause(); finie?.(); finie = null }
lecteur.onended = () => { finie?.(); finie = null }
function dit(id, { lent = false, bouton = null } = {}) {
  stop(); if (son.muet() || !prets[id]) return
  voix = new Promise(ok => { finie = ok }); const fini = finie
  lecteur.src = prets[id]; lecteur.preservesPitch = lecteur.webkitPreservesPitch = true; lecteur.defaultPlaybackRate = lecteur.playbackRate = lent ? .62 : 1
  document.querySelectorAll('[data-joue]').forEach(b => delete b.dataset.joue); if (bouton) { bouton.dataset.joue = 1; voix.then(() => { if (finie !== fini) delete bouton.dataset.joue }) }
  lecteur.play().catch(() => fini())
}
const finVoix = () => Promise.race([voix, attends(6000)])
function debloque() { // iPhone : le lecteur doit avoir joué une fois dans un toucher
  son.reveille(); if (debloque.fait) return; debloque.fait = true
  const w = new Uint8Array(444).fill(128), v = new DataView(w.buffer), m = (i, s) => [...s].forEach((c, k) => { w[i + k] = c.charCodeAt(0) })
  m(0, 'RIFF'); v.setUint32(4, 436, true); m(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); m(36, 'data'); v.setUint32(40, 400, true)
  lecteur.src = URL.createObjectURL(new Blob([w], { type: 'audio/wav' })); lecteur.play().catch(() => {})
}

// ---------- La fleur ----------
const rosace = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); rosace.setAttribute('viewBox', '-330 -330 660 660'); rosace.setAttribute('class', 'rosace'); rosace.setAttribute('aria-hidden', 'true')
rosace.innerHTML = COURONNES.map(([n, d], c) => `<g class="couronne" style="--c:${C[c]}"><g class="tourne" style="animation-duration:${38 + c * 9}s;animation-direction:${c % 2 ? 'reverse' : 'normal'}">${Array.from({ length: n }, (_, i) => `<g transform="rotate(${360 / n * i + (c % 2 ? 180 / n : 0)})"><path class="petale" d="${d}" data-c="${c}" data-p="${Math.floor(i / n * PARTS[c])}"/></g>`).join('')}</g></g>`).join('') + '<circle r="96" fill="#fff"/><circle r="96" fill="none" stroke="#c3f1de" stroke-width="9"/>'
scene.append(rosace)
const coeur = creeRenard('chat-gris'); racine.append(coeur.el)
let cx = 0, cy = 0, place = .225
function pose(y = place, ms = 0) {
  place = y; cx = L() / 2; cy = H() * y; const t = Math.min(L() * 1.12, H() * .75), r = t * 96 / 660, avant = coeur.ou()
  rosace.style.width = rosace.style.height = `${t}px`; rosace.style.transition = ms && !son.doux ? `transform ${ms}ms cubic-bezier(.3,.9,.25,1)` : 'none'; rosace.style.transform = `translate(${cx - t / 2}px,${cy - t / 2}px)`
  coeur.place({ x: cx, y: cy + r * 1.02, l: r * 2.25 }); const a = coeur.ou()
  if (ms && !son.doux && avant.y !== a.y) coeur.el.animate([{ translate: `0 ${avant.y - a.y}px` }, { translate: '0 0' }], { duration: ms, easing: 'cubic-bezier(.3,.9,.25,1)' })
}
const petales = i => { const { c, p } = PLACE[i]; return [...rosace.querySelectorAll(`[data-c="${c}"][data-p="${p}"]`)] }
const vide = () => rosace.querySelectorAll('.petale').forEach(x => { delete x.dataset.on; delete x.dataset.rate })
function colore(i, demi) { petales(i).forEach((x, k) => { if (demi && k % 2) { x.dataset.rate = 1; return } // un demi-point : un pétale sur deux
  x.dataset.on = 1; delete x.dataset.rate; if (!son.doux) x.animate([{ transform: 'scale(.2)', opacity: .1 }, { transform: 'scale(1.35)', opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: k * 34, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }) }) }
async function inonde(ou) { // écran discret : la nuit se teinte à peine
  if (son.doux) return
  const f = el('i', 'flot'), R = Math.hypot(L(), H()) * 1.05; f.style.cssText = `background:${C[0]}4d;width:${2 * R}px;height:${2 * R}px;left:${-R}px;top:${-R}px`; scene.append(f)
  await f.animate([{ transform: `translate(${ou.x}px,${ou.y}px) scale(.01)` }, { transform: `translate(${ou.x}px,${ou.y}px) scale(1)` }], { duration: 330, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).finished; await attends(90)
  await f.animate([{ transform: `translate(${cx}px,${cy}px) scale(1)` }, { transform: `translate(${cx}px,${cy}px) scale(.09)`, opacity: 1, offset: .9 }, { transform: `translate(${cx}px,${cy}px) scale(.07)`, opacity: 0 }], { duration: 430, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished; f.remove()
}
async function juste(parts, ou, demi) {
  coeur.regarde(1); [0, 4, 7, 12].forEach((d, i) => son.note(57 + parts[0] * 1.6 + d | 0, { t: i * .055, vol: .14, dur: 1.4, timbre: 'verre' })); son.souffle({ dur: .5, vol: .07, freq: 500, type: 'bandpass', monte: 4200 }); son.vibre(25)
  if (!demi) await inonde(ou); parts.forEach(i => colore(i, demi)); const { c } = PLACE[parts.at(-1)], finie = !demi && parts.some(i => !rosace.querySelector(`[data-c="${PLACE[i].c}"]:not([data-on])`))
  coeur.joue('saut', finie ? 'danse' : 'fier'); if (finie) son.joue('streak', { volume: .6 })
  fx.anneau(cx, cy, C[c], { r0: 60, r1: L() * .8, s: 18, vie: .8 }); fx.eclate(cx, cy, { n: finie ? 50 : demi ? 9 : 22, couleurs: C, force: finie ? 580 : 420, g: 220, taille: [8, 17], vie: 1.4 }); await attends(finie ? 1100 : 640)
}
// L'animal de l'autre : dès la 2e erreur, puis de temps en temps
let erreurs = 0, cote = -1, passages = 0
async function moque() {
  const moi = ++passages; await chargeAnimal('renard-roux-moque'); if (moi !== passages) return
  racine.querySelectorAll('.moqueur,.haha').forEach(x => x.remove()); cote = -cote
  const a = creeRenard('renard-roux-moque'), l = Math.min(L() * .34, H() * .19), y = H() * Math.min(.94, place + .18), x = L() / 2 + cote * L() * .335, loin = L() / 2 + l / 2 - L() * .335, F = courbePassage(false)
  a.el.classList.add('moqueur'); racine.append(a.el); a.place({ x: x + cote * loin, y, l }); a.regarde(-cote); a.joue('rire'); son.joue('zip', { volume: .6 }); coeur.regarde(cote); coeur.joue('vexe', 'repos')
  son.joue(erreurs === 2 ? 'fahh' : `laugh_${1 + Math.floor(Math.random() * 4)}`, { delai: .24, volume: .9 })
  const fini = a.suit(t => x + cote * loin * F(t).x, PASSAGE)
  setTimeout(() => { if (moi !== passages) return; const b = el('b', 'haha', 'HA HA'); b.dataset.cote = cote; racine.append(b); b.style.translate = `${x - cote * 22 - b.offsetWidth / 2}px ${y - l * .98 - 20 - b.offsetHeight / 2}px`; setTimeout(() => b.remove(), 1500 / NERF) }, 380)
  await fini; a.el.remove(); a.fin()
}

// ---------- L'écran ----------
async function montre(...e) {
  const vieux = [...zone.children]
  if (vieux.length) { await Promise.all(vieux.map(v => v.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 120, fill: 'forwards' }).finished.catch(() => {}))); vieux.forEach(v => v.remove()) }
  zone.append(...e); e.forEach((v, i) => v.animate([{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }))
}
const bouton = (texte, classe, fait) => { const b = el('button', classe, texte); b.type = 'button'; if (fait) b.onclick = () => { debloque(); son.joue('tap', { volume: .6 }); son.vibre(8); fait() }; return b }
function ecoute(id) { // le grand bouton et « Lentement » ; les toucher remet le son s'il était coupé
  const d = el('div', 'ecoute'), g = el('button', 'grand-hp'), l = el('button', 'lent', 'Lentement'); g.type = l.type = 'button'; g.setAttribute('aria-label', 'Écouter la phrase'); g.innerHTML = `${HP}<span class="barres-son" aria-hidden="true">${'<i></i>'.repeat(17)}</span>`
  g.onclick = () => { coupe(false); dit(id, { bouton: g }) }; l.onclick = () => { coupe(false); dit(id, { lent: true, bouton: l }) }
  g.onpointerdown = l.onpointerdown = e => { if (document.activeElement?.tagName === 'INPUT') e.preventDefault() } // réécouter sans fermer le clavier
  d.append(g, l); return { d, lance: () => dit(id, { bouton: g }) }
}
const melange = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

// Rend { noeuds, lance, fini } ; fini donne { premier, ou, points?, faux?, note? }
function exercice(e, lexique) {
  const carte = el('article', 'carte'), bas = el('div', 'choix'), son1 = ecoute(e.voix), consigne = el('p', 'consigne')
  let essais = 0, fin; const fini = new Promise(ok => { fin = ok })
  const rate = (b, donne, autre) => { son.joue('bad', { volume: .6 }); son.vibre([20, 40, 20]); b.animate([0, -7, 6, -4, 2, 0].map(v => ({ transform: `translateX(${v}px)` })), { duration: 280 }); if (++essais === 1) { erreurs++; if (erreurs === 2 || (erreurs > 2 && Math.random() < .6)) moque(); consigne.textContent = 'Encore un essai'; consigne.dataset.rate = 1; return false } fin({ premier: false, faux: donne, autre, ou: ici(b) }); return true }
  if (e.sorte === 'ecoute') {
    consigne.textContent = fr('Qu’est-ce que tu entends ?'); carte.append(consigne, son1.d)
    for (const o of melange([{ tr: e.tr, bon: true }, ...e.autres])) { const b = bouton(o.tr, ''); bas.append(b); b.onclick = () => {
      stop(); if (!o.bon) { b.disabled = true; b.dataset.etat = 'faux'; rate(b, o.tr, o.t); return }
      bas.querySelectorAll('button').forEach(x => { x.disabled = true; if (x !== b) x.dataset.etat ??= 'passe' }); b.dataset.etat = 'juste'; consigne.replaceWith(el('p', 'revelee', e.t)); son1.lance(); fin({ premier: essais === 0, ou: ici(b) }) } }
    return { noeuds: [carte, bas], lance: son1.lance, fini }
  }
  if (e.sorte === 'trou') {
    consigne.textContent = 'Quel mot manque ?'; const p = el('p', 'enonce'), t = el('span', 'trou', '\u00a0')
    p.append(...fr(e.t).split(/[ \u00a0](?![?!])/).map(m => { const i = m.indexOf(e.mot); if (i < 0 || m.replace(/[¿?¡!.,\u00a0]/g, '') !== e.mot) return el('span', '', m); const s = el('span'); s.append(m.slice(0, i), t, m.slice(i + e.mot.length)); return s }))
    carte.append(consigne, p, el('p', 'sens', e.tr), son1.d);
    for (const m of melange([e.mot, ...e.voisins])) { const b = bouton(m, ''); bas.append(b); b.onclick = () => {
      stop(); if (m !== e.mot) { b.disabled = true; b.dataset.etat = 'faux'; rate(b, e.t.replace(e.mot, m)); return }
      bas.querySelectorAll('button').forEach(x => { x.disabled = true; if (x !== b) x.dataset.etat ??= 'passe' }); b.dataset.etat = 'juste'; t.textContent = m; t.dataset.plein = 1; son1.lance(); fin({ premier: essais === 0, ou: ici(b) }) } }
    return { noeuds: [carte, bas], lance: son1.lance, fini }
  }
  // Écrire ce qu'on entend
  consigne.textContent = 'Écris ce que tu entends'; const f = el('form', 'saisie'), i = el('input'), ok = el('button', 'grand', 'Vérifier'), rep = el('div')
  Object.assign(i, { type: 'text', id: 'reponse', placeholder: 'Touche ici pour écrire', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', maxLength: 80 }); i.setAttribute('autocapitalize', 'none'); i.setAttribute('autocorrect', 'off'); i.setAttribute('aria-label', 'Ce que tu entends')
  ok.type = 'submit'; ok.disabled = true; f.append(i, ok); carte.append(consigne, son1.d, f); rep.hidden = true; f.insertBefore(rep, ok)
  i.oninput = () => { ok.disabled = !i.value.trim(); delete i.dataset.etat }; i.onfocus = () => { debloque() }
  const accents = w => { const s = el('span'); s.dataset.mot = 'juste'; for (const c of w) { if (c.normalize('NFD').length > 1) { const k = el('mark'); k.textContent = c; s.append(k) } else s.append(c) } return s }
  f.onsubmit = ev => {
    ev.preventDefault(); if (!i.value.trim() || i.disabled) return
    const r = corrige(e, i.value, new Set(lexique)); i.blur(); stop(); rep.className = 'reconnu'; rep.replaceChildren(...r.mots.map(m => { if (m.etat === 'accent') return accents(m.w); const s = el('span', '', r.ok || m.etat !== 'faux' ? m.w : '…'); s.dataset.mot = m.etat; return s }))
    if (!r.ok) { rep.hidden = !r.mots.some(m => m.etat !== 'faux'); i.dataset.etat = 'faux'; if (rate(i, i.value.trim())) { i.disabled = ok.disabled = true } return }
    // Le même mot, écrit avec son accent, son apostrophe ou ses espaces ; une seule remarque, la plus utile
    const petits = r.mots.filter(m => m.etat === 'accent'), signes = petits.some(m => !/['’]/.test(m.w)) ? (petits.length > 1 ? 'les accents' : 'l’accent') : 'l’apostrophe'
    const demi = r.points < 1, dire = !demi ? 'Juste !' : r.espaces === 'colles' ? 'Presque ! Ces mots se séparent.' : r.espaces ? 'Presque ! Un mot est coupé en deux.' : petits.length ? `Presque ! Il manque ${signes}.` : 'Presque ! Une lettre de travers.'
    i.disabled = true; ok.remove(); i.remove(); rep.hidden = false; const consigneFin = el('p', 'consigne', dire); consigne.replaceWith(consigneFin); f.append(el('p', 'sens', e.tr)); f.lastChild.style.textAlign = 'center'
    if (demi && essais === 0) { const d = el('span', 'demi', '½ point'); consigneFin.append(d) }
    son1.lance(); fin({ premier: essais === 0, ou: ici(rep), points: r.points, note: demi })
  }
  return { noeuds: [carte], lance: son1.lance, fini }
}
async function correction(e, r) {
  const c = el('article', 'carte correction'), p = el('p', '', 'Ta réponse : '); p.append(el('del', '', r.faux)); c.append(el('p', 'consigne', 'La bonne réponse'), el('h2', '', e.t), el('p', 'sens', e.tr), p)
  if (r.autre) c.append(el('p', '', `« ${r.tr ?? r.faux} » se dit : ${r.autre}`))
  const s = ecoute(e.voix); c.append(s.d); await new Promise(async ok => { await montre(c, bouton('Continuer', 'grand', ok)); s.lance() }); stop()
}

// ---------- La séance ----------
async function seance(sorte) {
  const moi = ++partie, vivant = () => moi === partie, { etapes, lexique } = LANGUES[langue], liste = etapes.filter(e => !sorte || e.sorte === sorte), k = PLACE.length / liste.length; let points = 0
  racine.dataset.phase = 'lecon'; erreurs = 0; vide(); coeur.joue('repos'); barre.style.transform = 'scaleX(.03)'; await prepareVoix(langue)
  for (const [n, e] of liste.entries()) {
    const parts = Array.from({ length: k }, (_, i) => n * k + i), ecrire = e.sorte === 'dictee'
    if (ecrire !== ('haut' in racine.dataset)) { await montre(); if (!vivant()) return; if (ecrire) racine.dataset.haut = 1; else delete racine.dataset.haut; pose(ecrire ? .7 : .225, 480) }
    barre.style.transform = `scaleX(${Math.max(.03, n / liste.length)})`; const x = exercice(e, lexique); await montre(...x.noeuds); if (!vivant()) return
    const t = setTimeout(x.lance, 420), r = await x.fini; clearTimeout(t); if (!vivant()) return
    if (r.premier) { points += r.points ?? 1; await juste(parts, r.ou, r.points === .5) } else { parts.flatMap(petales).forEach(q => { q.dataset.rate = 1 }); if (r.faux !== undefined) { await attends(600); if (!vivant()) return; await correction(e, r) } else { son.note(64, { vol: .16 }); son.note(67, { t: .1, vol: .16 }); await attends(700) } }
    if (!vivant()) return
    if (r.faux === undefined) { await finVoix(); await attends(REPOS + (r.note ? LIRE : 0)) }
    if (!vivant()) return
  }
  barre.style.transform = 'none'; await montre(); if (!vivant()) return; delete racine.dataset.haut; pose(.27, 520); coeur.regarde(1)
  // Il fête ce qui le mérite (Glady, 25/12/2026) : sans faute, il danse ; à partir de 2/3, il est fier ; en dessous il encourage, attentif, jamais triste
  const total = liste.length, dit3 = String(points).replace('.', ','), humeur = racine.dataset.humeur = points === total ? 'fete' : points >= total * 2 / 3 ? 'fier' : 'encourage'
  if (humeur === 'encourage') { coeur.joue('ecoute'); son.joue('lesson_fail', { volume: .7 }); son.joue('hello_chat', { volume: .6, delai: 1.1 }) }
  else { const f = humeur === 'fete'; coeur.joue('saut', f ? 'danse' : 'fier'); son.joue('lesson_win', { volume: .8 }); fx.eclate(L() / 2, H() * .27, { n: f ? 110 : 40, couleurs: C, force: f ? 740 : 520, g: 160, taille: [9, 20], vie: 2 }) }
  const parole = { fete: 'Sans faute ! Tu m’épates !', fier: 'Bien joué ! Tu les tiens presque toutes.', encourage: points ? `Tu as déjà ${dit3} ${points < 2 ? 'point' : 'points'}. On va chercher le reste ?` : 'C’était dur, hein ? On réécoute ensemble ?' }[humeur]
  const p = el('div', 'fin'), a = el('div', 'actions'); p.append(el('h2', '', `${dit3} sur ${total}`), el('p', '', humeur === 'fete' ? 'Tout juste du premier coup.' : 'Un point du premier coup, un demi pour une petite faute.'))
  a.append(bouton(humeur === 'encourage' ? 'On réessaie' : 'Recommencer', 'grand', () => seance(sorte)), bouton('Essayer autre chose', 'lien', choix)); a.lastChild.style.color = 'var(--bleu)'; p.append(a); await montre(el('p', 'bulle', parole), p)
}
async function choix() {
  partie++; passages++; stop(); fx.vide(); racine.querySelectorAll('.moqueur,.haha,.flot').forEach(x => x.remove()); delete racine.dataset.haut; racine.dataset.phase = 'choix'; pose(.225, 400); vide(); [0, 1, 2, 3, 6].forEach(colore); coeur.regarde(1); coeur.joue('repos')
  const q = el('div', 'qui'); q.append(el('h1', '', 'Écouter et écrire'), el('p', '', 'Trois nouveaux exercices, avec le son.'))
  const g = el('div', 'langues'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Langue'); for (const [k, nom] of Object.entries(NOMS)) { const b = bouton(nom, '', () => { langue = k; try { localStorage.ecoute_langue = k } catch { /* rien */ } [...g.children].forEach(x => x.setAttribute('aria-pressed', x === b)); prepareVoix(k) }); b.setAttribute('aria-pressed', k === langue); g.append(b) }
  const t = el('div', 'trois'); for (const [s, a, b] of [['ecoute', 'Écouter', 'Trouver le sens sans voir la phrase'], ['trou', 'Compléter', 'Reconnaître le mot qui manque'], ['dictee', 'Écrire', 'Petite faute, demi-point']]) { const x = bouton('', '', () => seance(s)); x.append(el('b', '', a), el('span', '', b)); t.append(x) }
  await montre(q, g, bouton('Tout essayer, 9 questions', 'grand', () => seance()), t)
}
haut.querySelector('#quitter').onclick = choix
addEventListener('resize', () => pose())
son.paquetSons('son/bruits.json'); racine.dataset.phase = 'choix'
await chargeAnimal('chat-gris'); choix(); prepareVoix(langue); chargeAnimal('renard-roux-moque')
window.demo = { LANGUES, etat: () => ({ langue, place, erreurs }) }
