// La rencontre : un bébé renard qui ne parle que la langue qu'on apprend. Démo jetable, rien n'est branché sur l'app et rien n'est envoyé.
// Un fil : il dort, on le réveille, il nous salue, il a faim (on le devine à ce qu'il fait), on le caresse ; il demande un nom, puis le nôtre ; il dit une
// phrase qu'on ne comprend pas encore. Le lendemain, son message arrive sans traduction, et on le comprend.
import * as son from './sons.js'
import { creeFx } from './fx.js'
import { DRAPEAUX, LANGUES, LOGO, MORCEAUX } from './donnees.js'

const doux = son.doux, OUT = 'cubic-bezier(.2,.8,.2,1)', RESSORT = 'cubic-bezier(.34,1.56,.64,1)'
const attends = ms => new Promise(ok => setTimeout(ok, ms)), borne = (x, a, b) => Math.min(b, Math.max(a, x))
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = fr(texte); return e }
const bouton = (classe, texte, fait) => { const b = el('button', classe, texte); b.type = 'button'; b.onclick = fait; return b }
const HP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
const CADENAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>'
const MAIN = '<svg class="main" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 12.2V5.4a1.5 1.5 0 0 1 3 0v4.7V3.6a1.5 1.5 0 0 1 3 0v6.3V4.8a1.5 1.5 0 0 1 3 0v6.4l.1-3a1.45 1.45 0 0 1 2.9 0v6.3c0 4-2.6 6.9-6.6 6.9-3.100 0-4.700-1.200-6.100-3.500L3.900 13.600c-.900-1.500 1-2.900 2.200-1.700z"/></svg>'
const drapeau = (k, t) => `<svg class="drapeau" width="${t}" height="${t}" viewBox="0 0 32 32" aria-hidden="true">${DRAPEAUX[k]}</svg>`
const NOMS = { lingala: 'Lingala', espagnol: 'Espagnol', anglais: 'Anglais' }, SALUT = { lingala: 'Mbote !', espagnol: '¡Hola!', anglais: 'Hi!' }
const OR = ['#ffcf70', '#ffe39b', '#8ccaf8', '#f8bda0', '#ffffff'], CORAIL = ['#ee8a72', '#f8bda0', '#ffd9c9']

const ecran = document.getElementById('ecran')
ecran.innerHTML = '<div class="film"><img src="film/rencontre.webp" alt="Un bébé renard dort dans une prairie, à côté de sa gamelle vide."><video muted playsinline preload="auto"></video><video muted playsinline preload="auto"></video></div><div class="dodos"></div><div class="bulles" aria-live="polite"></div><canvas class="fx"></canvas>'
const $ = s => ecran.querySelector(s), film = $('.film'), bulles = $('.bulles'), dodos = $('.dodos'), fx = creeFx($('.fx'))
son.paquetSons('son.json')
const CADRE = .75 // la part cachée en haut quand l'écran est plus court que le film (object-position)
let partie = 0, langue = 'espagnol', nom = '', prenom = ''
const L = () => LANGUES[langue], dire = (n, v = 1.6) => { baisse(); return son.dis(`${langue}-${n}-petit`, v) }

// Un mouvement, ou un simple fondu si le téléphone le demande
const anime = (e, pas, o) => e.animate(doux ? [{ opacity: pas[0].opacity ?? 1 }, { opacity: pas.at(-1).opacity ?? 1 }] : pas, { duration: 260, easing: OUT, fill: 'backwards', ...o }).finished.catch(() => {})
const arrive = (e, delay = 0) => anime(e, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay })
const part = e => anime(e, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 140, fill: 'forwards' }).then(() => e.remove())

// ---------- La musique, tout bas, qui s'efface quand il parle ----------
let fond = null
async function musique() {
  if (fond || !son.contexte()) return; fond = {}
  try {
    const c = son.contexte(), b = await c.decodeAudioData(await (await fetch('son/musique.mp3')).arrayBuffer()), g = c.createGain(); g.gain.value = 0; g.connect(son.bus()); fond.g = g
    const tour = 60 * 60 / 84; let t = c.currentTime + .1; const lance = () => { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); t += tour; setTimeout(lance, (t - c.currentTime - 4) * 1000) }; lance()
    g.gain.linearRampToValueAtTime(.2, c.currentTime + 4)
  } catch { /* sans musique, la rencontre se passe quand même */ }
}
function baisse() { const c = son.contexte(), g = fond?.g?.gain; if (!g) return; g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(.05, c.currentTime, .08); g.setTargetAtTime(.2, c.currentTime + 2.2, .5) }

// ---------- Le renard : deux lecteurs du même film. L'un joue, l'autre attend déjà sur le morceau suivant ----------
const SUITE = { reveil: 'attend', parle: 'attend', doute: 'attend', joie: 'attend', gamelle: 'faim', ditfaim: 'faim', non: 'faim', mange: 'attend', vacalin: 'calin', fincalin: 'attend', danse: 'attend', tendre: 'attend' }
const TETE = { dort: [.64, .345], attend: [.56, .365], calin: [.53, .345], faim: [.52, .365], tendre: [.49, .34], danse: [.56, .34], joie: [.56, .34] } // le haut de sa tête, en parts de l'image
const renard = (() => {
  const v = [...film.querySelectorAll('video')]; let ici = 0, quoi = 'dort', demande = 0, fini = () => {}
  for (const x of v) x.muted = true
  const pret = x => new Promise(ok => { if (!x.seeking && x.readyState > 1) return ok(); const f = () => ok(); x.addEventListener('seeked', f, { once: true }); setTimeout(f, 700) })
  const cale = (x, n) => { const t = MORCEAUX[n][0] + .012; if (Math.abs(x.currentTime - t) > .02) x.currentTime = t }
  // Rend quand le morceau est fini ; une boucle, elle, tourne jusqu'à la demande suivante
  async function joue(n, attendre = true) {
    const moi = ++demande
    if (attendre && quoi === 'faim') { const t = v[ici].currentTime - MORCEAUX.faim[0]; if (t > 1.15 && t < 2.8) { await attends((2.8 - t) * 1000); if (moi !== demande) return } } // il finit de regarder sa gamelle
    const x = v[1 - ici]; cale(x, n); await pret(x); if (moi !== demande) return
    try { await x.play() } catch { return } // économie d'énergie : l'image reste, la suite marche
    if (moi !== demande) { x.pause(); return }
    const vieux = v[ici]; ici = 1 - ici; quoi = n; vieux.style.zIndex = 0; x.style.zIndex = 1; x.dataset.la = ''
    setTimeout(() => { if (v[ici] !== vieux) { delete vieux.dataset.la; vieux.pause(); cale(vieux, SUITE[n] ?? n) } }, 180)
    fini(); if (MORCEAUX[n][2]) return
    return new Promise(ok => { fini = ok })
  }
  const suit = () => { const x = v[ici], [, b, boucle] = MORCEAUX[quoi]; if ('la' in x.dataset && !x.paused && x.currentTime >= b - .045 && !v.enRoute) { v.enRoute = true; const n = boucle ? quoi : SUITE[quoi]; x.pause(); joue(n, false).finally(() => { v.enRoute = false }); setTimeout(() => { v.enRoute = false }, 300) } requestAnimationFrame(suit) }
  return {
    async charge() { // le film entier en mémoire : on y saute sans attendre le réseau
      const u = await fetch('film/rencontre.mp4').then(r => { if (!r.ok) throw 0; return r.blob() }).then(b => URL.createObjectURL(b)).catch(() => 'film/rencontre.mp4')
      await Promise.all(v.map(x => new Promise(ok => { x.addEventListener('loadeddata', ok, { once: true }); setTimeout(ok, 6000); x.addEventListener('error', () => { x.src = 'film/rencontre.mp4'; x.load() }, { once: true }); x.src = u; x.load() }))); requestAnimationFrame(suit)
    },
    pause() { demande++; for (const x of v) x.pause() }, // caché derrière un autre écran : il ne tourne pas pour rien
    joue, get quoi() { return quoi },
    reveille() { for (const x of v) if (x.paused) x.play().then(() => { if (x !== v[ici]) x.pause() }, () => {}) }, // l'iPhone n'accepte que dans un toucher
    tete(n = quoi) { const [x, y] = TETE[n] ?? TETE[SUITE[n]] ?? TETE.attend, l = ecran.clientWidth, h = ecran.clientHeight, e = Math.max(l / 1200, h / 2592); return { x: l / 2 + (x - .5) * 1200 * e, y: y * 2592 * e - (2592 * e - h) * CADRE, e: e * 1200, bol: { x: l / 2 + (.27 - .5) * 1200 * e, y: .63 * 2592 * e - (2592 * e - h) * CADRE } } },
  }
})()

// ---------- La bulle : on l'entend, on la lit ; un toucher la redit, puis donne le sens ----------
// Au-dessus de sa tête, sans jamais sortir de l'écran : la bulle s'arrête au bord, sa pointe continue vers lui
function place(n) {
  const t = renard.tete(n), b = bulles.lastElementChild, vers = t.x - ecran.clientWidth / 2, libre = Math.max(0, (bulles.clientWidth - (b?.offsetWidth ?? 0)) / 2), dx = borne(vers, -libre, libre)
  bulles.style.bottom = `${ecran.clientHeight - t.y + 16}px`; bulles.style.translate = `${dx}px 0`; b?.style.setProperty('--pointe', `${vers - dx}px`)
}
async function oteBulle() { await Promise.all([...bulles.children].map(b => anime(b, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.85)' }], { duration: 120, fill: 'forwards' }).then(() => b.remove()))) }
// qui : un prénom que la personne a écrit. Aucune voix ne le connaît : il s'allume sur son petit cri. champ : on lui répond en écrivant dans sa bulle
async function bulle(n, { ou, sens = false, texte, qui = '', champ } = {}) {
  await oteBulle()
  const b = champ ? el('div', 'bulle') : bouton('bulle'), p = el(champ ? 'button' : 'span', 'phrase'), s = el('span', 'sens'), dedans = el('span', '', L()[n].tr.replace(/ \(.*\)/, '').replace('…', ` ${qui}`)); s.append(dedans); b.append(p, s)
  p.lang = { lingala: 'ln', espagnol: 'es', anglais: 'en' }[langue]
  const [debut, reste = ''] = fr(texte ?? L()[n].t).split('…')
  debut.trim().split(' ').forEach((m, i) => { if (i) p.append(' '); p.append(el('span', 'mot', m)) })
  if (qui) { p.append(' '); const m = el('span', 'mot', qui); m.dataset.nom = 1; p.append(m, reste); if (qui.length > 9) p.style.fontSize = '1.7rem' }
  let tour = 0
  b.dis = async () => {
    const moi = ++tour, l = [...p.querySelectorAll('.mot:not([data-nom])')], q = p.querySelector('[data-nom]'); p.querySelectorAll('.mot').forEach(m => delete m.dataset.dit)
    const d = await dire(n) || 1, poids = l.map(m => m.textContent.length + 1), tout = poids.reduce((a, x) => a + x, 0); let t = 0
    l.forEach((m, i) => { setTimeout(() => { if (moi === tour) m.dataset.dit = 1 }, t * 1000); t += d * .85 * poids[i] / tout }); await attends(d * (q ? 900 : 1000))
    if (q && moi === tour) { q.dataset.dit = 1; son.joue('hello_renard', { volume: .6 }); anime(q, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420 }); await attends(500) }
  }
  b.montre = () => { s.dataset.ouvert = ''; place(ou) }
  const redis = () => { b.dis(); if (sens) { b.montre(); b.onsens?.() } }
  if (champ) {
    p.type = 'button'; p.onclick = redis
    const f = el('form', 'champ'), i = el('input'), ok = el('button', 'ok'); i.id = champ.id; i.placeholder = champ.vide; i.setAttribute('aria-label', champ.vide); i.maxLength = 20; i.autocomplete = champ.id === 'prenom' ? 'given-name' : 'off'; i.setAttribute('autocapitalize', 'words'); i.enterKeyHint = 'done'
    ok.type = 'submit'; ok.disabled = true; ok.setAttribute('aria-label', 'Valider'); ok.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    i.oninput = () => { ok.disabled = !i.value.trim() }
    f.onsubmit = async e => { e.preventDefault(); const x = i.value.trim().replace(/\s+/g, ' '); if (!x || f.inert) return; f.inert = true; i.blur(); son.joue('tap', { volume: .4 }); await attends(260); scrollTo(0, 0); champ.recu(x) } // le clavier se range d'abord
    f.append(i, ok); b.append(f)
  } else { b.onclick = redis; b.setAttribute('aria-label', `Réécouter : ${L()[n].t.replace('…', ` ${qui}`)}`) }
  bulles.append(b); place(ou); anime(b, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: RESSORT }); return b
}

// ---------- Le bas de l'écran ----------
let sol = null
function bas(...dedans) { const vieux = sol; if (vieux) { vieux.inert = true; part(vieux) } dedans = dedans.filter(Boolean); film.style.setProperty('--sombre', dedans.length ? 1 : 0); if (!dedans.length) { sol = null; return null } const e = el('section', 'bas'); e.append(...dedans); ecran.append(e); [...e.children].forEach((x, i) => arrive(x, (vieux ? 110 : 0) + i * 70)); return sol = e }
function dit(titre, sous, balise = 'h2') { const d = el('div', 'dire'); d.append(el(balise, '', titre)); if (sous) d.append(el('p', '', sous)); return d }
const carillon = (n = 0) => { [0, 4, 7, 12].forEach((d, i) => son.note(60 + n + d, { t: i * .06, vol: .13, dur: 1.5, timbre: 'verre' })); son.vibre(20) }
const centre = e => { const a = ecran.getBoundingClientRect(), b = e.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, l: b.width } }
// Une chose touchée s'envole jusqu'à lui
async function envole(source, vers, taille, fin = .3, ms = 560) {
  const a = centre(source), v = el('div', 'vole'), c = source.cloneNode(true); c.style.cssText = `width:${taille}px;height:${taille}px`; v.append(c); ecran.append(v); source.style.visibility = 'hidden'
  const pas = Array.from({ length: 19 }, (_, i) => { const t = i / 18, s = t * t * (3 - 2 * t); return { opacity: 1, transform: `translate(${a.x + (vers.x - a.x) * s - taille / 2}px,${a.y + (vers.y - a.y) * s - 230 * s * (1 - s) - taille / 2}px) scale(${a.l / taille + (fin - a.l / taille) * s}) rotate(${-14 * Math.sin(s * 3.14)}deg)` } })
  await anime(v, pas, { duration: doux ? 160 : ms, easing: 'linear', fill: 'forwards' }); v.remove()
}

// ---------- 1. Il dort ----------
let pret = false
async function ouverture() {
  const moi = ++partie; son.taisToi(); ecran.querySelectorAll('.verrou,.fin,.nom,.moi,.vole').forEach(x => x.remove()); bulles.replaceChildren(); nom = prenom = ''; bas()
  if (pret) renard.joue('dort', false)
  const T = renard.tete('dort'); dodos.innerHTML = '<span class="dodo">z</span><span class="dodo">z</span><span class="dodo">z</span>'; for (const z of dodos.children) z.style.cssText = `left:${T.x + 34}px;top:${T.y - 24}px`
  const d = dit('Chut… il dort.', undefined, 'h1'), e = bas(d); await charge; if (moi !== partie) return
  await attends(900); if (moi !== partie || sol !== e) return
  const p = el('p', '', 'Touche-le tout doucement.'); d.append(p); arrive(p); ecran.dataset.dort = 1
}
async function reveil(x, y) {
  delete ecran.dataset.dort; const moi = partie; son.reveille(); renard.reveille(); musique()
  son.prepare(['hello_renard', 'huff', 'good', 'bad', 'zip', 'tap', 'pour', 'eat_fruit', 'pet_renard', 'lesson_win', 'envelope'])
  fx.anneau(x, y, '#ffffff', { r0: 8, r1: 90, s: 9, vie: .7 }); son.vibre(12); son.joue('huff', { volume: .45, delai: .35 })
  dodos.replaceChildren(); bas(); const f = renard.joue('reveil', false); setTimeout(() => { if (moi === partie) son.joue('hello_renard', { volume: .5 }) }, 2050); await f; if (moi !== partie) return
  // ---------- 2. Il parle quelle langue ? ----------
  const l = el('div', 'trois')
  for (const k of ['espagnol', 'lingala', 'anglais']) { const b = bouton('', undefined, () => choisit(k, b)); b.innerHTML = `${drapeau(k, 46)}<span>${NOMS[k]}</span>`; l.append(b) }
  bas(dit('Il parle quelle langue ?', "Choisis celle que tu veux apprendre. Il n'en connaît pas d'autre."), l)
}
async function choisit(k, b) {
  const moi = partie; if (sol.inert) return; sol.inert = true; langue = k; son.prepare(['salut', 'faim', 'bien', 'quelnom', 'monnom', 'tonnom', 'secret'].map(n => `${k}-${n}-petit`)); son.joue('zip', { volume: .5 })
  const T = renard.tete('attend'); [...sol.querySelectorAll('button')].forEach(o => { if (o !== b) anime(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }) })
  await envole(b.querySelector('svg'), { x: T.x, y: T.y + 60 }, 46, .4); if (moi !== partie) return
  fx.anneau(T.x, T.y + 60, '#ffffff', { r0: 20, r1: 170, s: 12, vie: .6 }); bas(); await attends(260); if (moi !== partie) return
  // ---------- 3. Son premier mot ----------
  renard.joue('parle'); const u = await bulle('salut', { texte: SALUT[k] }); await u.dis(); await attends(500); if (moi !== partie) return
  const c = el('div', 'trois'), juste = L().salut.tr
  for (const t of { espagnol: ["J'ai froid", juste, 'Au revoir'], lingala: [juste, "J'ai froid", 'Au revoir'], anglais: ['Au revoir', "J'ai froid", juste] }[k]) { const x = bouton('', t, async () => {
    if (sol.inert || x.disabled) return
    if (t !== juste) { x.disabled = true; son.joue('bad', { volume: .4 }); renard.joue('doute'); u.dis(); return }
    sol.inert = true; x.dataset.juste = 1; carillon(); u.montre(); await attends(900); if (moi !== partie) return; reponds(moi)
  }); c.append(x) }
  bas(dit("Il te dit quoi, à ton avis ?"), c)
}
function reponds(moi) {
  const b = bouton('btn parole', SALUT[langue], async () => {
    if (sol.inert) return; sol.inert = true; const a = b.getBoundingClientRect(), e = ecran.getBoundingClientRect(), m = el('div', 'moi', SALUT[langue]); await oteBulle(); bas()
    ecran.append(m); m.style.top = `${.70 * renard.tete().e * 2.16 - (renard.tete().e * 2.16 - ecran.clientHeight) * CADRE}px`
    anime(m, [{ opacity: 1, transform: `translateY(${a.top - e.top - m.offsetTop}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.9,.25,1)' })
    baisse(); await son.dis(`${langue}-salut-moi`, 1.5); await attends(850); if (moi !== partie) return
    const T = renard.tete(); const f = renard.joue('joie'); son.joue('hello_renard', { volume: .6, delai: .15 }); carillon(5); fx.anneau(T.x, T.y + 60, '#ffcf70', { r0: 40, r1: 260, s: 14, vie: .8 }); fx.eclate(T.x, T.y + 60, { n: 34, couleurs: OR, force: 480, g: 300, taille: [8, 16], vie: 1.5 })
    part(m); bas(dit("Quelqu'un le comprend enfin !")); await f; await attends(500); if (moi === partie) faim(moi)
  })
  bas(dit('Réponds-lui.'), b)
}

// ---------- 4. Il a faim : personne ne traduit, il montre ----------
async function faim(moi) {
  bas(); await renard.joue('gamelle'); if (moi !== partie) return
  renard.joue('ditfaim'); const u = await bulle('faim', { ou: 'faim' }); await u.dis(); await attends(450); if (moi !== partie) return
  const o = el('div', 'trois objets')
  for (const [n, f, alt] of [['ballon', 'chien-ballon-pagne', 'Un ballon'], ['baies', 'renard-baies', 'Des fruits des bois'], ['coussin', 'chien-coussin-pagne', 'Un coussin']]) {
    const x = bouton('', undefined, async () => {
      if (sol.inert || x.disabled) return
      if (n !== 'baies') { x.disabled = true; son.joue('bad', { volume: .35 }); d.querySelector('p').textContent = 'Pas ça… Regarde où il regarde.'; arrive(d.querySelector('p')); await renard.joue('non'); if (moi === partie && !sol?.inert && u.isConnected) { renard.joue('ditfaim'); u.dis() } return }
      sol.inert = true; const i = x.querySelector('img'), B = renard.tete('faim').bol; o.querySelectorAll('button').forEach(z => { if (z !== x) anime(z, [{ opacity: z.disabled ? .42 : 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }) }); son.joue('zip', { volume: .5 })
      u.montre(); anime(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); await envole(i, B, 96, .42, 620); if (moi !== partie) return
      son.joue('pour', { volume: .4 }); fx.eclate(B.x, B.y, { n: 10, couleurs: ['#7d3b6b', '#c94f5d', '#5a8f3c'], force: 150, g: 420, taille: [5, 9], vie: .7 }); bas(); setTimeout(() => { if (moi === partie) oteBulle() }, 900); repas(moi)
    }); const i = new Image(); i.src = `img/${f}.webp`; i.alt = alt; x.append(i); o.append(x) }
  const d = dit('Il veut quoi ?', 'Regarde-le bien.'); bas(d, o)
}
async function repas(moi) {
  const f = renard.joue('mange', false); son.joue('eat_fruit', { volume: .5, delai: .6 }); son.joue('eat_fruit', { volume: .45, delai: 2.9 }); await f; if (moi !== partie) return
  carillon(3)
  bas(dit('Tu as compris sans traduction.', `« ${L().faim.t} » : ${L().faim.tr[0].toLowerCase()}${L().faim.tr.slice(1)}.`), bouton('btn', 'Continuer', () => { if (sol.inert) return; sol.inert = true; son.joue('tap', { volume: .4 }); oteBulle(); caresse(moi) }))
}

// ---------- 5. La caresse ----------
let caressable = null
function caresse(moi) {
  const m = el('div'); m.style.cssText = 'display:grid;justify-items:center'; m.innerHTML = MAIN; bas(m, dit('Il vient de manger. Caresse-le.'))
  let total = 0, dernier = 0, pris = 0, fini = false, bruit = 0
  const horloge = setInterval(() => { if (moi !== partie || fini) return clearInterval(horloge); if (pris && Date.now() - dernier > 1100) { pris = 0; renard.joue('fincalin') } }, 200)
  caressable = async (x, y, d) => {
    const T = renard.tete('attend'); if (fini || Math.hypot(x - T.x, y - T.y - 90) > 165) return
    dernier = Date.now(); total += d; if (!pris) { pris = 1; renard.joue('vacalin') } if (dernier - bruit > 1500) { bruit = dernier; son.joue('pet_renard', { volume: .6 }) }
    if (Math.random() < d / 60) { fx.eclate(x, y - 10, { n: 1, couleurs: CORAIL, haut: 1, ouvre: .9, force: 130, g: -40, taille: [13, 20], vie: 1.3 }) }
    if (total > 900) { fini = true; caressable = null; clearInterval(horloge); son.vibre(15); bas(); await attends(700); if (moi !== partie) return; await renard.joue('fincalin'); if (moi === partie) bien(moi) }
  }
}
async function bien(moi) {
  renard.joue('parle'); const u = await bulle('bien', { sens: true }); await u.dis(); await attends(350); if (moi !== partie) return
  const suite = () => { if (sol.inert) return; sol.inert = true; son.joue('tap', { volume: .4 }); oteBulle(); quelNom(moi) }
  const b = bouton('btn', "J'ai compris", suite); u.onsens = () => { b.textContent = 'Continuer' }
  bas(dit('Et là ?', 'Si tu ne comprends pas, touche sa bulle.'), b)
}

// ---------- 6. Son nom, puis le nôtre : c'est lui qui demande ----------
const fete = (n = 46) => { const T = renard.tete(); fx.anneau(T.x, T.y + 60, '#ffcf70', { r0: 40, r1: 300, s: 16, vie: .9 }); fx.eclate(T.x, T.y + 40, { n, couleurs: OR, force: 560, g: 280, taille: [8, 17], vie: 1.8 }) }
async function quelNom(moi) {
  await attends(250); if (moi !== partie) return; bas(); renard.joue('doute')
  const u = await bulle('quelnom', { sens: true, champ: { id: 'nom', vide: 'Son nom', recu: x => { if (moi === partie) { nom = x; monNom(moi) } } } }); await u.dis(); await attends(300); if (moi !== partie || nom) return
  bas(dit("Il n'a pas encore de nom.", 'Il t’en demande un. Écris-le dans sa bulle.'))
}
async function monNom(moi) {
  bas(); son.joue('lesson_win', { volume: .5 }); fete(); const f = renard.joue('danse'), u = await bulle('monnom', { qui: nom, ou: 'danse' }); await u.dis(); u.montre(); await f; await attends(500); if (moi === partie) tonNom(moi)
}
async function tonNom(moi) {
  renard.joue('doute')
  const u = await bulle('tonnom', { sens: true, champ: { id: 'prenom', vide: 'Ton prénom', recu: x => { if (moi === partie) { prenom = x; enchante(moi) } } } }); await u.dis(); await attends(300); if (moi !== partie || prenom) return
  bas(dit('Et toi ?', `${nom} aimerait savoir ton prénom.`))
}
async function enchante(moi) {
  bas(); fete(30); carillon(5); const f = renard.joue('joie'), u = await bulle('salut', { qui: prenom, ou: 'joie', texte: { lingala: 'Mbote,… !', espagnol: '¡Hola,…!', anglais: 'Hi,…!' }[langue] }); await u.dis(); bas(dit('Vous vous connaissez, maintenant.')); await f; await attends(1300); if (moi !== partie) return
  oteBulle(); bas(); secret(moi)
}

// ---------- 7. La phrase qu'on ne comprend pas encore ----------
async function secret(moi) {
  await attends(300); if (moi !== partie) return
  renard.joue('tendre'); await attends(850); if (moi !== partie) return
  const u = await bulle('secret'); await u.dis(); await attends(900); if (moi !== partie) return
  bas(dit('Celle-là, tu ne la comprends pas encore.', `Après ta leçon ${L().secret.lecon}, si. Il te la redira.`), bouton('btn', 'Et demain ?', () => { if (sol.inert) return; sol.inert = true; son.joue('tap', { volume: .4 }); demain(moi) }))
}

// ---------- 8. Le lendemain, hors de l'app ----------
async function demain(moi) {
  const v = el('section', 'verrou'), n = el('div', 'notif'); v.append(el('p', 'quand', 'Le lendemain soir'), el('p', 'heure', '19:42')); ecran.append(v); const F = L().faim
  await anime(v, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 }); if (moi !== partie) return; renard.pause(); bas(); oteBulle(); await attends(700); if (moi !== partie) return
  n.innerHTML = `<i><svg viewBox="455 441 1141 449" aria-hidden="true"><path fill-rule="evenodd" d="${LOGO}"/></svg></i><b></b><time>maintenant</time><p></p>`; n.querySelector('b').textContent = nom || 'Ton renard'; n.querySelector('p').textContent = `${F.t}, ${prenom}…`
  v.append(n); son.joue('envelope', { volume: .5 }); son.vibre([30, 60, 30]); await anime(n, [{ opacity: 0, transform: 'translateY(-26px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: RESSORT }); await attends(900); if (moi !== partie) return
  const s = el('div', 'suite'), d = dit('Il te dit quoi ?'), c = el('div', 'deux'), juste = { espagnol: 'Il a faim', lingala: 'Il a faim', anglais: 'Il veut manger' }[langue]
  for (const t of ['Il a sommeil', juste]) { const b = bouton('btn', t, async () => {
    if (c.inert) return; if (t !== juste) { b.disabled = true; son.joue('bad', { volume: .35 }); dire('faim'); return }
    c.inert = true; carillon(5); const f = dit('Hier, tu ne connaissais pas ces mots.'), g = bouton('btn', 'Voir la suite', () => { son.joue('tap', { volume: .4 }); fin(moi) }); s.replaceChildren(f, g); arrive(f); arrive(g, 700)
  }); c.append(b) }
  s.append(d, c); v.append(s); arrive(d); arrive(c, 90)
}

// ---------- 9. La fin de la démo : ce qu'il a dit ----------
function fin(moi) {
  if (moi !== partie) return; const f = el('section', 'fin'), image = new Image(), l = el('div', 'liste'), pied = el('div'); pied.style.cssText = 'display:grid;gap:8px'
  for (const n of ['salut', 'faim', 'bien', 'tonnom', 'secret']) { const b = bouton('', undefined, () => dire(n)), x = L()[n]; b.append(el('b', '', n === 'salut' ? SALUT[langue] : x.t), el('small', '', n === 'secret' ? `Tu le sauras à la leçon ${x.lecon}` : x.tr.replace(/ \(.*\)/, ''))); b.insertAdjacentHTML('beforeend', n === 'secret' ? CADENAS : HP); if (n === 'secret') b.dataset.secret = 1; l.append(b) }
  pied.append(bouton('btn fort', 'Revivre la rencontre', () => { son.joue('tap', { volume: .4 }); ouverture() }), el('p', 'petit', "Démo : rien n'est enregistré, ni envoyé."))
  image.src = 'film/rencontre.webp'; image.alt = ''; f.append(image, el('h1', '', `Ce que ${nom} t'a dit`), l, pied); ecran.append(f); arrive(f).then(() => ecran.querySelector('.verrou')?.remove())
}

// ---------- Le doigt sur la scène ----------
const point = e => { const r = ecran.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
let avant = null
ecran.addEventListener('pointerdown', e => { const [x, y] = point(e); avant = [x, y]; if (ecran.dataset.dort) reveil(x, y); else if (caressable) caressable(x, y, 45) })
ecran.addEventListener('pointermove', e => { if (!avant || !caressable) return; const p = point(e), d = Math.hypot(p[0] - avant[0], p[1] - avant[1]); if (d > 5) { avant = p; caressable(...p, d) } })
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { avant = null })
addEventListener('resize', () => { if (bulles.firstChild) place() })
document.addEventListener('visibilitychange', () => { const c = son.contexte(); if (document.hidden) { son.taisToi(); c?.suspend() } else c?.resume() })
window.demo = { renard, LANGUES, etat: () => ({ partie, langue, nom, prenom, quoi: renard.quoi }) }
const charge = renard.charge().then(() => { pret = true; return renard.joue('dort', false) }); ouverture()
