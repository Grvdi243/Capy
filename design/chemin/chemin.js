// Le chemin des leçons, deux versions jouables. Une seule horloge (`va`) mène tout ce qui bouge : places, trait, chat, défilement.
import { LECONS } from './donnees.js'
import { chargeAnimal, creeRenard } from './animal.js'
import { doux, joue, prepare, reveille } from './sons.js'

const $ = id => document.getElementById(id), ecran = $('ecran'), defile = $('defile'), contenu = $('contenu')
const { sin, min, max, PI } = Math, mele = (a, b, k) => a + (b - a) * k, adouci = k => k * k * (3 - 2 * k)
const fr = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const EXEMPLE = [15, 14, 13, 15, 11, 14, 12, 15, 13, 9, 14, 15, 8, 11, 14, 12, 15, 13, 14, 10, 15, 13, 14, 12, 15] // des notes d'exemple
const NOMS = { 1: 'Les bases', 2: 'Tous les jours' }, CHAPITRES = [...new Set(LECONS.map(l => l.chapitre))], N = LECONS.length
const leconsDe = c => LECONS.map((l, i) => i).filter(i => LECONS[i].chapitre === c)
const etat = n => (n >= 12 ? 'solide' : n >= 10 ? 'fragile' : 'à revoir')
const OUBLI = [0, 4, 3, 5, 0, 2, 2, 4, 1, 0, 3, 5, 2, 4] // après un mois : ce que le temps efface (5 au plus, jamais sous 10)
let version = 'carnet', n = 14, ouvert = 2, NOTES = [], fane = new Set(), occupe = false, dispo = null, els = null, chat = null

// ---------- La fleur : 5 pétales au centre, 10 autour, remplis du centre au bord ----------
const petale = (b, l, w) => `M0 ${-b}C${w} ${-b - l * .2} ${w} ${-b - l * .85} 0 ${-b - l}C${-w} ${-b - l * .85} ${-w} ${-b - l * .2} 0 ${-b}Z`
const GRAND = petale(17, 27, 10.5), PETIT = petale(5, 18, 8.5)
// depuis : les pétales gagnés depuis cette note s'ouvrent un à un ; avant : ceux perdus depuis cette note tombent
function fleur(sorte, note, { depuis = 99, avant = 0 } = {}) {
  const p = (i, a, d, c) => { const on = i < note, un = (classe, k) => `<g transform="rotate(${a})"><path d="${d}" style="--d:${k};--c:${c};--a:${-a}deg" class="${classe}"/></g>`
    return un(note == null ? 'bouton' : on ? `on${i >= depuis ? ' gagne' : ''}` : 'manque', i - depuis) + (note != null && !on && i < avant ? un('on perdu', avant - i) : '') }
  const dehors = Array.from({ length: 10 }, (_, i) => p(i + 5, i * 36 + 18, GRAND, i % 2 ? '#8ccaf8' : '#f8bda0')).join('')
  const dedans = Array.from({ length: 5 }, (_, i) => p(i, i * 72, PETIT, '#ffcf70')).join('')
  return `<svg viewBox="-50 -50 100 100" class="f-${sorte}" aria-hidden="true"><circle class="disque" r="48"/><circle class="anneau" r="50"/><g class="fleur">${dehors}${dedans}</g><circle class="coeur" r="5"/></svg>`
}
// Le verrou d'un chapitre pas encore ouvert : l'anse se lève, il s'en va, le numéro du chapitre prend sa place
const CADENAS = '<svg class="cadenas" viewBox="0 0 40 40" aria-hidden="true"><circle class="fond" r="20" cx="20" cy="20"/><path class="anse" d="M14.2 19v-4.2a5.8 5.8 0 0 1 11.6 0V19"/><rect class="corps" x="10.5" y="18" width="19" height="14" rx="4.2"/><path class="serrure" d="M20 23.4a1.9 1.9 0 0 1 1 3.5v1.9h-2v-1.9a1.9 1.9 0 0 1 1-3.5Z"/></svg>'
const ferme = c => leconsDe(c)[0] > n
const sorteDe = i => (i < n ? 'faite' : i === n ? 'encours' : 'avenir')

// ---------- Où va chaque chose, pour une leçon en cours donnée ----------
function dispose() {
  const L = contenu.clientWidth, page = version === 'page', r = []
  const S = CHAPITRES.map(c => {
    const ids = leconsDe(c), o = page || c === ouvert ? 1 : 0, noeuds = {}
    let y = page ? 34 : 58
    const rang = i => (page ? (i === n ? 158 : 112) : (i === n ? 122 : 68))
    const somme = ids.reduce((s, i) => s + rang(i), 0)
    for (const [k, i] of ids.entries()) {
      const h = rang(i), rayon = page ? (i === n ? 58 : 38) : (i === n ? 50 : 26), v = sin((k + (c - 1) * 2) * PI / 3.1)
      noeuds[i] = { y, h, rayon, x: page ? L / 2 + v * L * .27 : 66 + v * (i === n ? 6 : 28) }; y += h
    }
    if (page) for (const i of ids) noeuds[i].y = somme + 34 - (noeuds[i].y - 34) - noeuds[i].h // on monte : la première leçon est en bas
    return { c, o, noeuds, h: page ? somme + 34 + 84 : 54 + (1 - o) * 34 + o * (somme + 12), top: 0 }
  })
  let y = page ? 300 : 4
  for (const s of page ? [...S].reverse() : S) { s.top = y; y += s.h + (page ? 14 : 12) }
  return { S, H: y + (page ? 24 : 70), L, n, r }
}
function entre(a, b, k) { // d'une disposition à l'autre
  const m = (p, q) => mele(p, q, k)
  return { L: b.L, H: m(a.H, b.H), S: b.S.map((s, j) => ({ ...s, top: m(a.S[j].top, s.top), h: m(a.S[j].h, s.h), o: m(a.S[j].o, s.o),
    noeuds: Object.fromEntries(Object.entries(s.noeuds).map(([i, q]) => { const p = a.S[j].noeuds[i]; return [i, { x: m(p.x, q.x), y: m(p.y, q.y), h: m(p.h, q.h), rayon: m(p.rayon, q.rayon) }] })) })) }
}
const centre = (d, i) => { const s = d.S.find(q => q.noeuds[i]), q = s.noeuds[i]; return { x: q.x + (version === 'page' ? 0 : 18), y: s.top + q.y + q.h / 2, r: q.rayon, o: s.o } }

// ---------- Construire, puis poser ----------
function construis() {
  chat?.el.remove()
  ecran.dataset.v = version
  $('titre').textContent = version === 'page' ? 'Chemin' : 'Carnet'
  contenu.innerHTML = (version === 'page' ? '<svg class="pays" aria-hidden="true"></svg>' : '') + CHAPITRES.map(c => `<section class="chapitre" data-c="${c}">
    <svg class="trace" aria-hidden="true"><path class="t-base"/><path class="t-fait"/><path class="t-fait t-bout" pathLength="1"/></svg>
    <${version === 'page' ? 'div' : 'button type="button"'} class="entete"><span class="no"><i>${c}</i>${CADENAS}</span><h2>${NOMS[c]}<small></small></h2><b></b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></${version === 'page' ? 'div' : 'button'}>
    <div class="bouquet"></div>${leconsDe(c).map(i => `<button type="button" class="lecon" data-i="${i}"><span class="med"></span><span class="txt"></span></button>`).join('')}</section>`).join('') + '<p class="arrivee"></p>'
  els = { S: [...contenu.querySelectorAll('.chapitre')], L: [...contenu.querySelectorAll('.lecon')], fin: contenu.querySelector('.arrivee') }
  if (chat) contenu.append(chat.el)
  LECONS.forEach((_, i) => habille(i)); entetes()
  dispo = dispose(); if (version === 'page') paysage(dispo); pose(dispo); poseChat(dispo)
}
const petit = i => (NOTES[i] == null || NOTES[i] >= 12 ? '' : `<small class="${NOTES[i] < 10 ? 'revoir' : 'fragile'}">${etat(NOTES[i])}</small>`)
function habille(i, effet) {
  const b = els.L[i], s = sorteDe(i), note = NOTES[i]
  b.className = `lecon ${s}`; b.firstElementChild.innerHTML = fleur(s, note, effet)
  b.lastElementChild.innerHTML = `${fr(LECONS[i].titre)}${petit(i) || (s === 'encours' ? '<small>Commencer</small>' : '')}`
  b.setAttribute('aria-label', `${LECONS[i].titre}, ${ferme(LECONS[i].chapitre) ? 'chapitre fermé' : s === 'faite' ? `${etat(note)}, ${note} sur 15` : note != null ? `${etat(note)}, ${note} sur 15` : s === 'encours' ? 'leçon en cours' : 'nouvelle'}`)
}
function entetes() {
  els.S.forEach((e, j) => {
    const c = CHAPITRES[j], ids = leconsDe(c), faites = ids.filter(i => i < n).length
    e.classList.toggle('verrou', ferme(c)); const revoir = ids.filter(i => NOTES[i] < 10 && NOTES[i] != null).length, fragiles = ids.filter(i => NOTES[i] >= 10 && NOTES[i] < 12).length, h = e.querySelector('h2 small')
    h.textContent = ferme(c) ? fr(`S’ouvre après « ${NOMS[c - 1]} »`) : revoir ? `${revoir} à revoir` : fragiles ? `${fragiles} fragile${fragiles > 1 ? 's' : ''}` : ''; h.className = revoir ? 'revoir' : fragiles ? 'fragile' : ''
    e.querySelector('.entete b').textContent = ferme(c) ? '' : `${faites}\u00a0/\u00a0${ids.length}`
    e.querySelector('.bouquet').innerHTML = ids.map(i => fleur(NOTES[i] != null ? 'faite' : 'avenir', NOTES[i])).join('')
    if (version !== 'page') e.querySelector('.entete').setAttribute('aria-expanded', c === ouvert)
  })
  $('compte').textContent = `${min(n, N)} sur ${N}`
  els.fin.textContent = n >= N ? 'Tu as tout parcouru. Bravo !' : ''
}
const trait = (a, b) => `M${a.x} ${a.y}C${a.x} ${mele(a.y, b.y, .5)} ${b.x} ${mele(a.y, b.y, .5)} ${b.x} ${b.y}`
// bout : la part déjà tracée du dernier morceau, de la leçon qu'on vient de réussir à la suivante
function pose(d, bout = 1) {
  const page = version === 'page'
  contenu.style.height = `${d.H}px`
  d.S.forEach((s, j) => {
    const e = els.S[j], ids = leconsDe(s.c), t = e.querySelector('.trace')
    e.style.height = `${s.h}px`; e.style.transform = `translateY(${s.top}px)`
    if (!page) { e.querySelector('.bouquet').style.opacity = 1 - s.o; e.querySelector('.entete > svg').style.transform = `rotate(${180 * s.o}deg)`; t.style.opacity = s.o }
    const P = ids.map(i => { const q = s.noeuds[i]; return { i, x: q.x, y: q.y + q.h / 2 } })
    if (page) { P.unshift({ i: ids[0] - .5, x: d.L / 2, y: s.h - 40 }); if (j < d.S.length - 1) P.push({ i: ids.at(-1) + .5, x: d.L / 2, y: -40 }) }
    const seg = P.slice(1).map((p, k) => ({ d: trait(P[k], p), but: p.i })), dernier = seg.filter(q => q.but <= n + .01)
    const [base, fait, fin] = t.children
    base.setAttribute('d', seg.map(q => q.d).join('')); fait.setAttribute('d', dernier.filter(q => bout >= 1 || q.but <= n - .6).map(q => q.d).join(''))
    const neuf = bout < 1 && dernier.find(q => q.but > n - .6 && q.but <= n + .01)
    fin.setAttribute('d', neuf ? neuf.d : ''); fin.style.strokeDasharray = `${bout} 2`; fin.style.opacity = bout > .01 ? 1 : 0
    for (const i of ids) {
      const q = s.noeuds[i], b = els.L[i], [med, txt] = b.children
      b.style.height = `${q.h}px`; b.style.transform = `translateY(${q.y}px)`; if (!page) { b.style.opacity = s.o; b.style.visibility = s.o < .05 ? 'hidden' : '' }
      med.style.transform = `translate(${q.x - q.rayon}px, ${q.h / 2 - q.rayon}px) scale(${q.rayon / 50})`
      const st = txt.style; st.top = `${q.h / 2}px`
      if (!page) { st.left = '132px'; st.right = '14px' }
      else if (q.x < d.L / 2 + 2) { st.left = `${q.x + q.rayon + 9}px`; st.right = ''; st.maxWidth = `${d.L - q.x - q.rayon - 21}px` }
      else { st.left = ''; st.right = `${d.L - q.x + q.rayon + 9}px`; st.maxWidth = `${q.x - q.rayon - 21}px` }
    }
  })
  els.fin.style.top = page ? '196px' : `${d.H - 48}px`
}
const place = (d, i) => { const c = centre(d, min(i, N - 1)); return { x: c.x, y: c.y + c.r * .74, l: c.r * (version === 'page' ? 1.72 : 1.66), o: c.o } }
function poseChat(d) { if (!chat) return; const p = place(d, n); chat.place(p); chat.el.style.opacity = p.o }

// ---------- Le pays de la page à part : des collines de la nuit (en bas) au matin (en haut) ----------
const CIEL = [[0, '#18365a'], [.28, '#2a5b90'], [.52, '#5fa6de'], [.72, '#a9d4f1'], [.84, '#eef3f3'], [.93, '#fbdcc4'], [1, '#fbc6a6']]
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), melange = (a, b, k) => `rgb(${rvb(a).map((v, i) => Math.round(mele(v, rvb(b)[i], k)))})`
const teinte = a => { let j = 1; while (j < CIEL.length - 1 && CIEL[j][0] < a) j++; const [p, q] = [CIEL[j - 1], CIEL[j]]; return melange(p[1], q[1], max(0, min(1, (a - p[0]) / (q[0] - p[0])))) }
function paysage({ L, H }) {
  const svg = contenu.querySelector('.pays'); svg.setAttribute('viewBox', `0 0 ${L} ${H}`); svg.style.height = `${H}px`
  let s = `<defs><linearGradient id="ciel" x2="0" y2="1"><stop stop-color="#ffe3bf"/><stop offset="1" stop-color="#fbc6a6"/></linearGradient></defs><rect width="${L}" height="420" fill="url(#ciel)"/><circle cx="${L / 2}" cy="258" r="${L * .21}" fill="#fff4e2"/><circle cx="${L / 2}" cy="258" r="${L * .3}" fill="#fff4e2" opacity=".4"/>`
  const pas = 170
  for (let y = 262, k = 0; y < H; y += pas, k++) {
    const a = 1 - (y - 262) / (H - 262), h = 34 + 16 * sin(k * 2.1), g = k % 2 ? 1 : -1, c = teinte(a * .93)
    const bord = `M0 ${y + h * g * .5}C${L * .28} ${y - h * 1.3 * g} ${L * .62} ${y + h * 1.5 * g} ${L} ${y - h * .4 * g}`
    s += `<path d="${bord}V${H}H0Z" fill="${c}"/><path d="${bord}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.5"/>`
    if (k % 2) s += `<g opacity=".16"><image href="palmes.svg" x="${k % 4 === 1 ? -34 : L - 92}" y="${y + 24}" width="126" height="168"/></g>`
  }
  svg.innerHTML = s
}

// ---------- Bouger ----------
function va(duree, fais) { // k de 0 à 1
  if (doux) { fais(1); return Promise.resolve() }
  return new Promise(ok => { const t0 = performance.now(); (function pas(t) { const k = max(0, min(1, (t - t0) / duree)); fais(k); k < 1 ? requestAnimationFrame(pas) : ok() })(t0) })
}
const attends = ms => new Promise(ok => setTimeout(ok, doux ? 0 : ms))
function vise(d, i) {
  let y = centre(d, min(i, N - 1)).y - defile.clientHeight * (version === 'page' ? .56 : .42)
  if (version !== 'page') for (const s of d.S) if (y > s.top - 4 && y < s.top + 92) y = s.top - 4 // jamais un titre de chapitre coupé en deux
  return max(0, min(d.H - defile.clientHeight, y))
}
async function glisse(d, ms = 520, i = n) { const a = defile.scrollTop, b = vise(d, i); await va(ms, k => { defile.scrollTop = mele(a, b, 1 - (1 - k) ** 3) }) }

// La leçon réussie : la fleur s'ouvre autour du chat, le trait avance, il saute sur la suivante
async function termine(i, note) {
  if (occupe) return
  occupe = true
  await glisse(dispo, 360, i)
  const avant = dispo, depuis = NOTES[i] ?? 0, passe = i === n && note >= 12
  NOTES[i] = note; fane.delete(i); if (passe) n = i + 1
  habille(i, { depuis }); for (let k = depuis; k < note; k++) joue('tile', { volume: .35, delai: (k - depuis) * .085, vitesse: 1 + k * .04 })
  if (i === n) chat?.joue('ecoute'); else if (passe) chat?.joue('fier')
  await attends(350 + (note - depuis) * 85); joue(note >= 12 ? 'good' : 'lesson_fail', { volume: .45 })
  if (!passe) { entetes(); if (i === n) dis('Presque ! À 12 pétales, la suite s’ouvre.'); await attends(900); if (i === n) chat?.joue('repos'); occupe = false; repere(); return }
  await attends(650)
  const suite = n < N && LECONS[n].chapitre !== LECONS[i].chapitre
  if (suite || n === N) { joue('lesson_win', { volume: .5 }); chat?.joue('danse'); if (n < N) dis(`Chapitre ${LECONS[i].chapitre} terminé : ${NOMS[LECONS[i].chapitre]}`); await attends(900); if (suite) { entetes(); els.S[CHAPITRES.indexOf(LECONS[n].chapitre)].classList.add('libere'); joue('tile', { volume: .8 }) } await attends(1500) }
  if (n < N) { ouvert = LECONS[n].chapitre; habille(n) }
  entetes()
  const apres = dispose(), p = place(avant, i), h0 = defile.scrollTop, h1 = vise(apres, n)
  if (n < N) {
    joue('zip', { volume: .25 }); chat?.joue('saut', 'repos'); chat?.regarde(place(apres, n).x < p.x ? -1 : 1)
    await va(suite ? 1000 : 820, k => {
      const e = adouci(k), d = entre(avant, apres, e), q = place(apres, n), y = mele(p.y, q.y, e)
      pose(d, e); chat?.place({ x: mele(p.x, q.x, e), y: y - 46 * 4 * e * (1 - e), l: mele(p.l, q.l, e) })
      defile.scrollTop = mele(h0, h1, e)
    })
    joue('tap', { volume: .5 })
  } else chat?.joue('repos')
  dispo = apres; pose(apres); poseChat(apres); $('moment').value = [...$('moment').options].some(o => +o.value === n) ? n : ''
  occupe = false; repere()
}
async function ouvreChapitre(c) {
  if (occupe) return
  occupe = true; joue('tap', { volume: .5 }); const avant = dispo; ouvert = c === ouvert ? 0 : c; entetes()
  const apres = dispose(), haut = apres.S.find(s => s.c === c).top - 4, h0 = defile.scrollTop, h1 = max(0, min(apres.H - defile.clientHeight, ouvert ? haut : h0))
  await va(300, k => { const e = 1 - (1 - k) ** 3, d = entre(avant, apres, e); pose(d); poseChat(d); defile.scrollTop = mele(h0, h1, e) })
  dispo = apres; occupe = false; repere()
}

// ---------- La fiche d'une leçon ----------
let origine = null
function ouvreFiche(i) {
  const l = LECONS[i], s = sorteDe(i), ids = leconsDe(l.chapitre), f = $('fiche'), note = NOTES[i], manque = 15 - note
  origine = els.L[i]
  f.innerHTML = `<header>${fleur(s, NOTES[i])}<div><h2 id="fiche-titre">${fr(l.titre)}</h2><p>${note != null ? `${note} sur 15, ${etat(note)}${fane.has(i) ? ', à rafraîchir' : ''}` : s === 'encours' ? `Leçon ${ids.indexOf(i) + 1} sur ${ids.length}` : 'Nouvelle'}</p></div></header>
    <h3>${s === 'faite' ? 'Tu sais dire' : 'Tu sauras dire'}</h3><ul>${l.phrases.map(([t, tr]) => `<li><b lang="es">${fr(t)}</b><span>${fr(tr)}</span></li>`).join('')}</ul>
    ${note != null ? `${manque ? `<button type="button" class="grand" data-note="15">${fane.has(i) ? 'Refaire la leçon' : `Refaire ${manque > 1 ? `mes ${manque} erreurs` : 'mon erreur'}`}</button>` : '<button type="button" class="grand discret">Sans faute</button>'}<p class="demo">${s === 'encours' ? 'À 12, la leçon suivante s\u2019ouvre.' : 'Dans l\u2019app, sa page du carnet s\u2019ouvre ici.'}</p>`
      : s === 'encours' ? '<button type="button" class="grand" id="oui">Commencer</button>'
      : `<button type="button" class="grand discret" id="non">Elle s\u2019ouvre après «\u00a0${fr(LECONS[i - 1].titre)}\u00a0»</button>`}`
  f.hidden = $('voile').hidden = false; f.getBoundingClientRect(); f.classList.add('vu'); $('voile').classList.add('vu')
  f.querySelector('button').focus({ preventScroll: true })
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return
    if (b.id === 'oui') { b.outerHTML = '<div class="fins"><p>Dans la démo, choisis la fin\u00a0:</p><button type="button" class="grand" data-note="15">Sans faute</button><button type="button" class="grand" data-note="13">Réussie, 13 sur 15</button><button type="button" class="grand discret" data-note="8">Ratée, 8 sur 15</button></div>'; f.scrollTop = 9e3; f.querySelector('.fins button').focus({ preventScroll: true }); return }
    fermeFiche(); if (b.dataset.note) setTimeout(() => termine(i, +b.dataset.note), doux ? 0 : 200)
  }
}
function fermeFiche() {
  const f = $('fiche'); if (f.hidden) return
  f.classList.remove('vu'); $('voile').classList.remove('vu'); origine?.focus({ preventScroll: true })
  setTimeout(() => { if (!f.classList.contains('vu')) f.hidden = $('voile').hidden = true }, doux ? 0 : 210)
}
let minuterie; function dis(t) { $('mot').textContent = t; $('mot').classList.add('vu'); clearTimeout(minuterie); minuterie = setTimeout(() => $('mot').classList.remove('vu'), 2400) }

// « Où j'en suis » : seulement quand le chat est hors de vue
function repere() {
  const b = $('ici'); if (occupe || !dispo) return
  const c = centre(dispo, min(n, N - 1)), y = c.y - defile.scrollTop, dehors = c.o > .5 && (y < 30 || y > defile.clientHeight - 20)
  b.hidden = !dehors; b.classList.toggle('haut', y < 30)
}
// Aller à un moment ; « un mois après » : on voit les pétales tomber
function moment(v) {
  n = +v || 14; NOTES = LECONS.map((_, i) => (i < n ? EXEMPLE[i] : null)); fane = new Set(); if (v === 'ratee') NOTES[n] = 8; if (v === 'mois') NOTES.splice(11, 3, 15, 15, 14)
  return montre().then(async () => {
    if (v !== 'mois') return
    occupe = true; await attends(500)
    OUBLI.forEach((p, i) => { const avant = NOTES[i], apres = avant < 10 ? avant : max(10, avant - p); if (apres === avant) return; NOTES[i] = apres; fane.add(i); habille(i, { avant }) })
    joue('lesson_fail', { volume: .3 }); await attends(700); entetes(); dis('Un mois passe\u00a0: des pétales tombent.'); await attends(500); occupe = false
  })
}
function montre() { ouvert = LECONS[min(n, N - 1)].chapitre; construis(); defile.scrollTop = vise(dispo, n) + (version === 'page' ? 240 : -160); occupe = true; return glisse(dispo, 900).then(() => { occupe = false; repere() }) }

document.addEventListener('pointerdown', reveille, { passive: true })
contenu.addEventListener('click', e => {
  if (occupe) return
  const l = e.target.closest('.lecon'), h = e.target.closest('button.entete')
  if (l) { joue('tap', { volume: .5 }); ouvreFiche(+l.dataset.i) } else if (h) ouvreChapitre(+h.parentElement.dataset.c)
})
for (const b of document.querySelectorAll('[data-v][aria-pressed]')) b.onclick = () => { if (occupe) return; version = b.dataset.v; document.querySelectorAll('[aria-pressed]').forEach(x => x.setAttribute('aria-pressed', x === b)); montre() }
$('moment').onchange = e => { if (occupe) return; moment(e.target.value) }
$('ici').onclick = () => { if (LECONS[min(n, N - 1)].chapitre !== ouvert && version !== 'page') return ouvreChapitre(LECONS[min(n, N - 1)].chapitre); $('ici').hidden = true; glisse(dispo) }
$('voile').onclick = fermeFiche; document.addEventListener('keydown', e => e.key === 'Escape' && fermeFiche())
$('retour').onclick = () => dis('Dans l\u2019app, on revient à l\u2019accueil.'); $('reviser').onclick = () => dis('Dans l\u2019app, la révision s\u2019ouvre ici.')
defile.addEventListener('scroll', repere, { passive: true })
let large = 0; new ResizeObserver(() => { if (contenu.clientWidth && contenu.clientWidth !== large) { large = contenu.clientWidth; if (dispo && !occupe) { const h = defile.scrollTop; construis(); defile.scrollTop = h } } }).observe(defile)

moment('14'); prepare(['tap', 'tile', 'lesson_fail', 'good', 'lesson_win', 'zip'])
chargeAnimal('chat-gris').then(() => { chat = creeRenard('chat-gris'); contenu.append(chat.el); poseChat(dispo) }).catch(() => {}) // sans lui, le chemin marche
window.__chemin = { etat: () => ({ n, occupe, version, ouvert }) }
