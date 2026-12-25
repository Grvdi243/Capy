// Les premiers pas : essayer d'abord, créer le compte ensuite. Démo jetable, rien n'est branché sur l'app et rien n'est envoyé.
// Un fil : le drapeau touché s'envole et ouvre la scène ; le sens trouvé rejoint la bulle ; la réponse construite devient ma bulle.
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { DRAPEAUX, LANGUES, LOGO, MORCEAUX } from './donnees.js'

const doux = son.doux, OUT = 'cubic-bezier(.2,.8,.2,1)', RESSORT = 'cubic-bezier(.34,1.56,.64,1)'
const attends = ms => new Promise(ok => setTimeout(ok, ms))
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
const bouton = (classe, texte, fait) => { const b = el('button', classe, texte); b.type = 'button'; b.onclick = fait; return b }
const svg = (boite, dedans) => `<svg viewBox="${boite}" aria-hidden="true">${dedans}</svg>`
const HP = svg('0 0 24 24', '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>')
const drapeau = (k, t) => `<svg class="drapeau" width="${t}" height="${t}" viewBox="0 0 32 32" aria-hidden="true">${DRAPEAUX[k]}</svg>`
const EN = { lingala: 'en lingala', espagnol: 'en espagnol', anglais: 'en anglais' }, LE = { lingala: 'Le lingala', espagnol: "L'espagnol", anglais: "L'anglais" }
const PETALES = ['#ffcf70', '#8ccaf8', '#f8bda0', '#ffe39b', '#244c78']

const ecran = document.getElementById('ecran')
const VAGUE = '<path d="M0 17C34 5 62 6 98 17S158 33 196 27S252 6 296 9S362 30.4 400 17V40H0Z"/>', vague = `<svg viewBox="0 0 400 40" preserveAspectRatio="none">${VAGUE}</svg>`
ecran.innerHTML = `<section class="scene"><div class="film" id="ouverture"><img src="film/connexion.webp" alt=""><video src="film/connexion.mp4" muted loop playsinline autoplay preload="auto"></video></div>
  <div class="film" id="essai"><img src="film/essai.webp" alt=""><video muted playsinline preload="auto"></video><video muted playsinline preload="auto"></video></div>
  <div class="rive" aria-hidden="true">${vague}${vague}</div><svg class="logo" viewBox="455 441 1141 449" role="img" aria-label="Capy"><path fill-rule="evenodd" d="${LOGO}"/></svg><div class="bulles" aria-live="polite"></div></section><section class="panneau"></section><canvas class="fx"></canvas>`
const $ = s => ecran.querySelector(s), scene = $('.scene'), bulles = $('.bulles'), panneau = $('.panneau'), rideau = $('#essai'), fx = creeFx($('.fx'))
for (const v of ecran.querySelectorAll('video')) v.muted = true
son.paquetSons('son.json')

// Un mouvement, ou un simple fondu si le téléphone le demande
const anime = (e, pas, o) => e.animate(doux ? [{ opacity: pas[0].opacity ?? 1 }, { opacity: pas.at(-1).opacity ?? 1 }] : pas, { duration: 260, easing: OUT, fill: 'backwards', ...o }).finished.catch(() => {})
const arrive = (e, delay = 0) => anime(e, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay })
const centre = e => { const a = ecran.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 } }
// e est déjà à sa place d'arrivée : il part d'où était « avant » (un rectangle)
function vient(e, avant, ms = 420) {
  const b = e.getBoundingClientRect(), dx = avant.left + avant.width / 2 - b.left - b.width / 2, dy = avant.top + avant.height / 2 - b.top - b.height / 2
  return doux ? anime(e, [{ opacity: 0 }, { opacity: 1 }]) : e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.9,.25,1)' }).finished.catch(() => {})
}

// ---------- Le renard : deux lecteurs du même film. L'un joue, l'autre attend déjà sur le morceau suivant ----------
const renard = (() => {
  const v = [...rideau.querySelectorAll('video')]; let ici = 0, fin = 0, demande = 0
  const pret = x => new Promise(ok => { if (!x.seeking && x.readyState > 1) return ok(); const f = () => ok(); x.addEventListener('seeked', f, { once: true }); setTimeout(f, 700) })
  async function joue(nom) {
    const moi = ++demande, x = v[1 - ici], [a, b] = MORCEAUX[nom]
    if (Math.abs(x.currentTime - a - .01) > .02) x.currentTime = a + .01
    await pret(x); if (moi !== demande) return
    try { await x.play() } catch { return } // économie d'énergie : l'image reste, la suite marche
    if (moi !== demande) { x.pause(); return }
    fin = b; x.dataset.la = ''; delete v[ici].dataset.la; const vieux = v[ici]; ici = 1 - ici
    vieux.pause(); vieux.currentTime = MORCEAUX.attend[0] + .01
  }
  const suit = () => { const x = v[ici]; if (fin && x.currentTime >= fin - .05) { x.pause(); fin = 0; joue('attend') } requestAnimationFrame(suit) }
  return {
    // Le film entier en mémoire : on y saute sans attendre le réseau. Un navigateur qui n'en veut pas ainsi le lit à son adresse
    async charge() {
      const u = await fetch('film/essai.mp4').then(r => r.blob()).then(b => URL.createObjectURL(b)).catch(() => 'film/essai.mp4')
      for (const x of v) { x.addEventListener('error', () => { x.src = 'film/essai.mp4'; x.load() }, { once: true }); x.src = u; x.load() }
      requestAnimationFrame(suit)
    },
    joue, reveille() { for (const x of v) x.play().then(() => { if (x !== v[ici] || !fin) x.pause() }, () => {}) }, // l'iPhone n'accepte que dans un toucher
    tete() { const r = scene.getBoundingClientRect(), e = Math.max(r.width / 1440, r.height / 1728), h = 1728 * e; return { x: r.width / 2, y: 1728 * .64 * e - (h - r.height) * .82 } },
  }
})()

// ---------- Les étapes : le panneau change de hauteur, l'image prend le reste ----------
let sens = 1
const mesure = new ResizeObserver(() => { const e = panneau.querySelector('.etape:not([data-part])'); if (e) panneau.style.height = `${e.offsetHeight}px` }) // police en retard, texte agrandi, écran tourné
function etape(...dedans) {
  const avant = panneau.querySelector('.etape:not([data-part])'), e = el('div', 'etape'); e.append(...dedans.filter(Boolean)); panneau.append(e); mesure.disconnect(); mesure.observe(e); panneau.style.height = `${e.offsetHeight}px`
  if (avant) { avant.dataset.part = 1; avant.inert = true; anime(avant, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-36 * sens}px)` }], { duration: 120, fill: 'forwards' }).then(() => avant.remove()) }
  ;[...e.children].forEach((x, i) => anime(x, [{ opacity: 0, transform: `translateX(${40 * sens}px)` }, { opacity: 1, transform: 'none' }], { delay: avant ? 80 + i * 45 : 0, duration: 280 }))
  return e
}
async function oteBulles() { const l = [...bulles.children]; await Promise.all(l.map(b => anime(b, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.88)' }], { duration: 120, fill: 'forwards' }))); l.forEach(b => b.remove()) }
const pose = b => { bulles.append(b); anime(b, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 360, easing: RESSORT }); return b }
async function bulle(texte) { await oteBulles(); return pose(el('p', 'bulle', texte)) }
// Une bulle qu'on entend : ses mots s'allument avec la voix
function bulleDite(p, voix, classe = '') {
  const b = el('div', `bulle dite ${classe}`), ph = el('span', 'phrase'); ph.lang = voix.startsWith('lin') ? 'ln' : voix.startsWith('esp') ? 'es' : 'en'
  const mots = fr(p.t).split(' '); mots.forEach((m, i) => { if (i) ph.append(' '); ph.append(el('span', 'mot', m)) })
  const hp = bouton('hp', undefined, () => { delete hp.dataset.appel; dis() }); hp.innerHTML = HP; hp.setAttribute('aria-label', 'Réécouter'); b.append(ph, hp)
  if (!classe) b.append(el('span', 'sens'))
  let tour = 0
  async function dis() {
    const moi = ++tour, l = [...ph.children]; l.forEach(m => delete m.dataset.dit)
    const d = await son.dis(voix, 1.5) || .9, poids = l.map(m => m.textContent.length + 1), tout = poids.reduce((a, x) => a + x, 0); let t = 0
    l.forEach((m, i) => { setTimeout(() => { if (moi === tour) m.dataset.dit = 1 }, t * 1000); t += d * .92 * poids[i] / tout })
    await attends(d * 1000)
  }
  return Object.assign(b, { dis, hp })
}
const doucement = texte => { const m = el('p', 'mot-doux', texte); m.setAttribute('role', 'status'); ecran.append(m); arrive(m); setTimeout(() => anime(m, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).then(() => m.remove()), 2600) }

// ---------- 1. L'ouverture ----------
const SALUTS = [['français', 'Français', 'Salut !', 'Bienvenue !'], ['lingala', 'Lingala', 'Mbote !', 'Oyei malamu !'], ['espagnol', 'Español', '¡Hola!', 'Te doy la bienvenida.'], ['anglais', 'English', 'Hi!', 'Welcome!']]
let langue = 'lingala', partie = 0, depart = 0, compris = 0, prenom = '', horlogeSalut = 0
function ouverture() {
  const moi = ++partie; sens = 1; compris = 0; depart = performance.now(); son.taisToi()
  ecran.querySelectorAll('.photo,.legende,.voile,.fiche,.bilan,.passer,.vole').forEach(x => x.remove())
  rideau.style.clipPath = ''; const f = $('#ouverture'); f.hidden = false; f.querySelector('video').play().catch(() => {})
  bulles.replaceChildren(); const b = pose(el('div', 'bulle salut')); let n = -1
  const change = () => { if (moi !== partie || !b.isConnected) return; const [k, nom, mot, suite] = SALUTS[n = (n + 1) % SALUTS.length], p = el('div'); p.innerHTML = '<div></div><div></div><small></small>'
    p.children[0].append(...[...fr(mot)].map(c => el('span', '', c === ' ' ? '\u00a0' : c))); p.children[1].textContent = fr(suite); p.children[2].innerHTML = `${drapeau(k, 18)} ${nom}`; b.replaceChildren(p)
    if (n || b.dataset.vu) { [...p.children[0].children].forEach((s, i) => anime(s, [{ opacity: 0, transform: 'translateY(20px) rotate(-14deg)' }, { opacity: 1, transform: 'none' }], { delay: i * 35, duration: 340, easing: RESSORT })); arrive(p.children[1], 130) } b.dataset.vu = 1 }
  clearInterval(horlogeSalut); change(); horlogeSalut = setInterval(change, 3300)
  const l = el('div', 'langues')
  for (const k of ['lingala', 'espagnol', 'anglais']) { const x = bouton('', undefined, () => choisit(k, x)); x.innerHTML = `${drapeau(k, 46)}<span>${LE[k]}</span>`; l.append(x) }
  const c = bouton('discret', undefined, () => { son.reveille(); son.joue('tap', { volume: .4 }); doucement("Dans l'app : l'écran de connexion d'aujourd'hui.") }); c.innerHTML = "J'ai déjà un compte\u00a0: <b>me connecter</b>"
  etape(el('h1', '', 'Tu veux apprendre quoi ?'), l, c)
}
async function choisit(k, b) {
  if (b.dataset.pris) return; b.parentNode.querySelectorAll('button').forEach(x => { x.dataset.pris = 1 }); const moi = partie
  langue = k; son.reveille(); renard.reveille(); son.prepare(['q', 'r'].map(x => `${k}-${x}`).concat(LANGUES[k].r.mots.map((_, i) => `${k}-m${i}`), 'good', 'bad', 'tile', 'streak', 'lesson_win', 'hello_renard'))
  son.joue('zip', { volume: .5 }); clearInterval(horlogeSalut); oteBulles()
  // Le drapeau s'envole jusqu'au renard ; là où il arrive, la scène s'ouvre
  const d = b.querySelector('.drapeau'), a = centre(d), v = el('div', 'vole'), T = renard.tete(); v.innerHTML = drapeau(k, 46); ecran.append(v); d.style.visibility = 'hidden'
  const ou = (x, y, e, r) => `translate(${x - 25}px,${y - 25}px) scale(${e}) rotate(${r}deg)`, pas = Array.from({ length: 17 }, (_, i) => { const t = i / 16, s = t * t * (3 - 2 * t); return { transform: ou(a.x + (T.x - a.x) * s, a.y + (T.y - a.y) * s - 60 * 4 * s * (1 - s), 1 + .5 * s, 360 * s), opacity: 1 } })
  renard.joue('attend'); await anime(v, pas, { duration: 480, easing: 'linear', fill: 'forwards' }); if (moi !== partie) return
  const R = Math.hypot(scene.clientWidth, scene.clientHeight); son.joue('hello_renard', { volume: .5 })
  anime(v, [{ transform: ou(T.x, T.y, 1.5, 360), opacity: 1 }, { transform: ou(T.x, T.y, 2.6, 360), opacity: 0 }], { duration: 240, fill: 'forwards' }).then(() => v.remove())
  fx.anneau(T.x, T.y, '#ffffff', { r0: 30, r1: R * .7, s: 14, vie: .6 })
  rideau.style.clipPath = `circle(${R}px at ${T.x}px ${T.y}px)`
  if (!doux) rideau.animate([{ clipPath: `circle(20px at ${T.x}px ${T.y}px)` }, { clipPath: `circle(${R}px at ${T.x}px ${T.y}px)` }], { duration: 560, easing: 'cubic-bezier(.45,.05,.25,1)' })
  await attends(doux ? 0 : 300) // la suite arrive pendant que la scène finit de s'ouvrir
  if (moi !== partie) return; setTimeout(() => { if (moi === partie) $('#ouverture video').pause() }, 400); comprendre(moi)
}

// ---------- 2. L'essai : comprendre, puis répondre ----------
const carillon = (n = 0) => { [0, 4, 7, 12].forEach((d, i) => son.note(60 + n + d, { t: i * .055, vol: .14, dur: 1.4, timbre: 'verre' })); son.vibre(20) }
async function comprendre(moi) {
  const { q, autres } = LANGUES[langue], p = bouton('passer', 'Passer', () => { son.joue('tap', { volume: .4 }); son.taisToi(); partie++; p.remove(); demandePrenom() }); scene.append(p); arrive(p)
  const b = pose(bulleDite(q, `${langue}-q`)), choix = el('div', 'choix'), aide = el('h2', '', 'Il te demande quoi, à ton avis ?')
  let rates = 0, fini = false
  const mel = [q.tr, ...autres].map((t, i) => [t, (i * 7 + langue.length) % 3]).sort((x, y) => x[1] - y[1]).map(x => x[0])
  for (const t of mel) { const x = bouton('', t, async () => {
    if (fini || x.disabled) return
    if (t !== q.tr) { rates++; x.dataset.faux = 1; x.disabled = true; son.joue('bad', { volume: .5 }); renard.joue('doute'); aide.textContent = fr(rates > 1 ? 'Il ne reste que la bonne !' : 'Pas tout à fait. Réécoute-le !'); arrive(aide)
      if (!doux) x.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 260 }); delete b.hp.dataset.appel; void b.hp.offsetWidth; b.hp.dataset.appel = 1; return }
    fini = true; compris = compris || performance.now() - depart; delete b.hp.dataset.appel; x.dataset.juste = 1; choix.querySelectorAll('button').forEach(o => { if (o !== x) { o.disabled = true; o.dataset.reste = 1 } })
    carillon(); const c = centre(x); fx.eclate(c.x, c.y, { n: 12, couleurs: PETALES, force: 260, g: 260, taille: [6, 12], vie: .9 }); await attends(260); if (moi !== partie) return
    const s = b.querySelector('.sens'); s.textContent = fr(t); vient(s, x.getBoundingClientRect(), 480); await attends(420); renard.joue('parle'); await b.dis(); await attends(650); if (moi === partie) repondre(moi, b)
  }); choix.append(x) }
  etape(aide, choix); await attends(480); if (moi !== partie) return; renard.joue('parle'); b.dis()
}
async function repondre(moi, question) {
  const { r } = LANGUES[langue], h = el('h2', '', 'À toi ! Réponds-lui :'), sens2 = el('p', 'aide', `« ${r.tr} »`), ligne = el('div', 'ligne'), reserve = el('div', 'reserve'); let fini = false
  const tete = el('div'); tete.append(h, sens2)
  const ordre = [1, 3, 0, 2] // les quatre mots, jamais dans le bon ordre
  for (const i of ordre) { const place = el('span', 'place'), t = bouton('tuile', r.mots[i], () => touche(t)); t.append(el('small', '', r.sens[i])); t.i = i; t.maison = place; place.append(t); reserve.append(place) }
  function va(t, ou) { const avant = t.getBoundingClientRect(); ou.append(t); vient(t, avant, 260) }
  async function touche(t) {
    if (fini) return
    if (t.parentNode === ligne) { son.joue('tile', { volume: .4 }); va(t, t.maison); return }
    va(t, ligne); son.dis(`${langue}-m${t.i}`, 1.4)
    const l = [...ligne.children]; if (l.length < r.mots.length) return
    if (l.some((x, k) => r.mots[x.i] !== r.mots[k])) { // les mots mal placés reviennent, les premiers justes restent
      const k = l.findIndex((x, n) => r.mots[x.i] !== r.mots[n]); await attends(320); son.joue('bad', { volume: .5 }); renard.joue('doute'); h.textContent = fr(k ? 'Le début est bon, continue !' : 'Presque ! Essaie un autre ordre :'); l.slice(k).forEach((x, n) => setTimeout(() => { if (x.parentNode === ligne) va(x, x.maison) }, n * 60)); return }
    fini = true; await son.finVoix(); if (moi !== partie) return
    // La ligne devient ma bulle, et le renard l'entend
    const avant = ligne.getBoundingClientRect(), mienne = bulleDite(r, `${langue}-r`, 'moi'); bulles.append(mienne); vient(mienne, avant, 460); son.joue('zip', { volume: .4 }); ligne.style.visibility = 'hidden'
    await attends(360); await mienne.dis(); if (moi !== partie) return; fete(moi, question, mienne)
  }
  etape(tete, ligne, reserve)
  for (const p of reserve.children) p.style.cssText = `width:${p.offsetWidth}px;height:${p.offsetHeight}px` // la case garde sa taille, vide
}
async function fete(moi) {
  const { q, r } = LANGUES[langue], T = renard.tete(); $('.passer')?.remove()
  renard.joue('fete'); son.joue('lesson_win', { volume: .6 }); son.joue('hello_renard', { delai: .5, volume: .6 }); carillon(5)
  fx.anneau(T.x, T.y, '#ffcf70', { r0: 40, r1: 300, s: 16, vie: .8 }); fx.eclate(T.x, T.y, { n: 46, couleurs: PETALES, force: 560, g: 300, taille: [8, 17], vie: 1.6 })
  await attends(500); if (moi !== partie) return; bulle(`Tu viens de me répondre ${EN[langue]} !`)
  const l = el('div', 'sais')
  for (const [p, v] of [[q, 'q'], [r, 'r']]) { const d = el('div'), hp = bouton('hp', undefined, () => son.dis(`${langue}-${v}`, 1.5)); hp.innerHTML = HP; hp.setAttribute('aria-label', `Écouter ${p.t}`); d.append(el('b', '', p.t), el('small', '', p.tr), hp); l.append(d) }
  etape(el('h2', '', 'Tu sais déjà dire'), l, bouton('btn', 'Continuer', () => { son.joue('tap', { volume: .4 }); demandePrenom() }))
}

// ---------- 3. Le compte : il garde ce qu'on vient d'apprendre ----------
const pied = (n, retour) => { const p = el('div', 'pied'); p.innerHTML = `<span class="points" role="img" aria-label="Étape ${n} sur 2">${[1, 2].map(i => `<i${i <= n ? ' data-on' : ''}></i>`).join('')}</span>`; if (retour) p.prepend(bouton('discret', '‹ Retour', () => { sens = -1; retour(); sens = 1 })); else p.prepend(el('span')); return p }
function demandePrenom() {
  partie++; const passe = !compris; rideau.style.clipPath = 'none'; bulle("Et toi, c'est quoi ton prénom ?")
  const i = el('input'); i.id = 'prenom'; i.placeholder = 'Ton prénom'; i.maxLength = 20; i.value = prenom; i.autocomplete = 'off'; i.setAttribute('aria-label', 'Ton prénom')
  const b = bouton('btn', 'Suivant', () => { prenom = i.value.trim(); if (!prenom) return; i.blur(); son.joue('tap', { volume: .4 }); compte(passe) }); b.disabled = !prenom
  i.oninput = () => { b.disabled = !i.value.trim() }; i.onkeydown = e => { if (e.key === 'Enter') b.click() }
  etape(i, b, pied(1))
}
function compte(passe) {
  const { q, r } = LANGUES[langue]; bulle(passe ? `Enchanté, ${prenom} ! Il me faut juste ton email.` : `Enchanté, ${prenom} ! On garde ce que tu viens d'apprendre ?`); renard.joue('parle')
  const g = el('div', 'garde'); if (!passe) for (const p of [q, r]) g.append(el('span', '', p.t))
  const champ = (v, n) => { const i = el('input'); i.value = v; i.readOnly = true; i.tabIndex = -1; i.setAttribute('aria-label', n); return i }
  etape(passe ? null : g, champ('toi@exemple.com', 'Ton email (exemple)'), champ('••••••••••', 'Ton mot de passe (exemple)'), bouton('btn', passe ? "C'est parti !" : 'Oui, on garde', () => { son.joue('streak', { volume: .5 }); photos() }), el('p', 'petit', "Démo : ces cases sont déjà remplies, rien n'est envoyé."), pied(2, demandePrenom))
}

// ---------- 4. La suite, comme aujourd'hui, puis les notifications au bon moment ----------
const HAUTEURS = [664, 740, 844]
function image(nom) { const r = ecran.clientHeight / ecran.clientWidth, h = HAUTEURS.reduce((a, b) => Math.abs(b / 390 - r) < Math.abs(a / 390 - r) ? b : a); return `img/${nom}-${h}.webp` }
async function photo(nom, texte, alt) {
  const b = bouton('photo'), i = new Image(); i.src = image(nom); i.alt = alt; await i.decode().catch(() => {}); b.append(i); const l = el('p', 'legende', texte), vieux = ecran.querySelectorAll('.photo,.legende')
  ecran.append(b, l); arrive(l, 200); await anime(b, [{ opacity: 0 }, { opacity: 1 }], { duration: 240 }); vieux.forEach(x => x.remove())
  return new Promise(ok => { b.onclick = () => { b.onclick = null; son.joue('tap', { volume: .4 }); ok() } })
}
async function photos() {
  await photo('choix', "Comme aujourd'hui. Touche l'écran.", "Le choix du compagnon, l'écran actuel"); son.joue('lesson_win', { volume: .5 })
  await photo('nom', 'Tu lui donnes un nom. Touche encore.', "Le nom du compagnon, l'écran actuel")
  await photo(`accueil-${langue}`, "Tu arrives chez lui. Rien ne s'ouvre par-dessus.", "L'accueil, l'écran actuel")
  const l = $('.legende'); l.textContent = 'Plus tard, ta première leçon est réussie…'; arrive(l); await attends(1700); notifications()
}
function notifications() {
  const v = el('div', 'voile'), f = el('div', 'fiche'), n = el('div', 'notif'); n.innerHTML = `<i><svg viewBox="455 441 1141 449"><path fill-rule="evenodd" d="${LOGO}"/></svg></i><b>Filou</b><time>maintenant</time><p>${fr("J'ai faim ! Une petite leçon et on mange ?")}</p>`
  const fin = () => { son.joue('tap', { volume: .4 }); bilan() }
  f.append(el('h2', '', "Je peux t'appeler ?"), el('p', 'aide', "Un petit message comme celui-ci, quand j'ai besoin de toi :"), n, bouton('btn', 'Oui, appelle-moi', fin), bouton('discret', 'Plus tard', fin))
  $('.legende')?.remove(); ecran.append(v, f); anime(v, [{ opacity: 0 }, { opacity: 1 }]); anime(f, [{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' }); anime(n, [{ opacity: 0, transform: 'translateY(-14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { delay: 280, duration: 380, easing: RESSORT }); son.joue('tile', { delai: .3, volume: .4 })
}
function bilan() {
  const b = el('section', 'bilan'), barre = (nom, n) => `<div><p><span style="display:inline">${nom}</span><span style="display:inline">${n}<sup>e</sup> écran</span></p><span>${Array.from({ length: 12 }, (_, i) => `<i${i < n ? ' data-bon' : ''}></i>`).join('')}</span></div>`
  b.innerHTML = `<div><h2>${compris ? 'Ta première phrase comprise' : "Tu as passé l'essai"}</h2>${compris ? `<p class="chrono">${Math.round(compris / 1000)} s</p><p class="aide">après l'ouverture de Capy</p>` : ''}</div><div class="compare" aria-label="Moment du premier exercice">${barre("Aujourd'hui, le premier exercice", 12)}${barre('Dans cette démo', 2)}</div>`
  b.append(bouton('btn', 'Recommencer', () => { son.joue('tap', { volume: .4 }); ouverture() })); ecran.append(b); arrive(b)
}

document.addEventListener('visibilitychange', () => { if (document.hidden) son.taisToi() })
ecran.addEventListener('pointerdown', () => { const v = $('#ouverture video'); if (v.paused && rideau.style.clipPath === '') v.play().catch(() => {}) })
window.demo = { renard, essai: () => [...rideau.querySelectorAll('video')].map(x => ({ la: 'la' in x.dataset, t: +x.currentTime.toFixed(2), joue: !x.paused })), LANGUES, etat: () => ({ langue, compris, partie }) }
{ const v = $('#ouverture video'); v.addEventListener('error', () => fetch('film/connexion.mp4').then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); return v.play() }).catch(() => {}), { once: true }) }
const debut = () => { son.reveille(); ecran.dataset.pret = ''; ouverture() } // le son se prépare avant le premier toucher, qui le débloque
const dessins = [...ecran.querySelectorAll('.film img')].map(i => i.decode().catch(() => {})) // prêtes avant de se montrer : rien ne bloque l'envol du drapeau
Promise.race([Promise.all([...dessins, ...['800 20px Gabarito', "700 16px 'Reddit Sans'"].map(f => document.fonts.load(f))]), attends(2500)]).then(debut, debut); renard.charge(); for (const n of ['choix', 'nom']) new Image().src = image(n)
