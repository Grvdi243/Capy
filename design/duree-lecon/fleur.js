// Copie de ../maquettes-reussite/cinetic-fleur.js, plus deux choses : un nombre de parts variable (decoupe) et la demi-part.
// La fleur de la démo « cinetic » : de vrais pétales qui se chevauchent, fermés en boutons, qui s'ouvrent en éventail.
// Un seul canvas, des images de pétales préparées une fois (ombre, pli, nervure), des ressorts partout : rien ne s'arrête net.
// Courbes reprises de cinetic (settle : part de zéro, longue traîne, sans rebond) ; un rebond seulement pour l'ouverture.
import { doux } from './sons.js'
const TAU = 2 * Math.PI, { sin, cos, min, max, exp, hypot, PI } = Math
export let PARTS = [], PLACE = []
/** n parts sur six couronnes, comme js/fleur.js ; à appeler avant fleur.vide(). */
export function decoupe(n) { PARTS = Array.from({ length: 6 }, (_, c) => Math.floor(n / 6) + (c < n % 6 ? 1 : 0)); PLACE = PARTS.flatMap((k, c) => Array.from({ length: k }, (_, p) => ({ c, p }))) }
decoupe(15)
export const C = ['#ffcf70', '#ffe39b', '#8ccaf8', '#f8bda0', '#ffd98a', '#b5defd'] // les couleurs d'une aube : or, pêche, ciel
const COURONNES = [ // nb pétales, rayon de la base, longueur, largeur, forme, secondes par tour
  { nb: 12, r: 78, long: 82, large: 54, tour: 46 }, { nb: 24, r: 158, long: 17, large: 17, perle: 1, tour: 58 },
  { nb: 18, r: 134, long: 96, large: 46, tour: 66, pointe: 1 }, { nb: 16, r: 176, long: 100, large: 72, tour: 78 },
  { nb: 32, r: 276, long: 15, large: 15, perle: 1, tour: 88 }, { nb: 20, r: 226, long: 116, large: 74, tour: 98 },
]
const ORDRE = [5, 3, 4, 2, 1, 0], COEUR = 90
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
export const mele = (a, b, k) => { const x = rvb(a), y = rvb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}` }

function trace(x, o) { // un pétale, base en (0,0), pointe en haut
  x.beginPath()
  if (o.perle) { x.arc(0, -o.long / 2, o.long / 2, 0, TAU); return }
  const l = o.large * .667, h = o.long, b = o.pointe ? .3 : .16, t = o.pointe ? .62 : .86
  x.moveTo(0, 0); x.bezierCurveTo(l, -h * b, l, -h * t, 0, -h); x.bezierCurveTo(-l, -h * t, -l, -h * b, 0, 0); x.closePath()
}
function image(o, sorte, coul, res) { // l'image d'un pétale : 'on' coloré, 'vide' bouton fermé, 'rate' contour, 'clair' pour la lumière
  const m = 16, c = document.createElement('canvas'); c.width = Math.ceil((o.large + 2 * m) * res); c.height = Math.ceil((o.long + 2 * m) * res)
  const x = c.getContext('2d'); x.scale(res, res); x.translate(o.large / 2 + m, o.long + m); trace(x, o)
  if (sorte === 'rate') { x.fillStyle = '#ffffff14'; x.fill(); x.strokeStyle = '#ffffffd9'; x.lineWidth = o.perle ? 2.4 : 2.8; x.setLineDash(o.perle ? [] : [9, 7]); x.lineCap = 'round'; x.stroke(); return { c, m } }
  if (sorte === 'clair') { x.fillStyle = '#fff'; x.fill(); return { c, m } }
  const on = sorte === 'on', base = on ? coul : '#4f86bd', g = x.createLinearGradient(0, 0, 0, -o.long)
  if (on) { g.addColorStop(0, mele(base, '#1c3c66', .3)); g.addColorStop(.42, base); g.addColorStop(1, mele(base, '#ffffff', .42)) }
  else { g.addColorStop(0, '#2b5687'); g.addColorStop(1, base) }
  x.save(); x.shadowColor = '#07182ea6'; x.shadowBlur = 9 * res; x.fillStyle = g; x.fill(); x.restore()
  if (o.perle) return { c, m }
  x.save(); x.clip() // le pli : une moitié dans l'ombre, et une nervure claire
  x.fillStyle = on ? '#1c3c661c' : '#0f29471f'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(o.large * .07, -o.long * .5, 0, -o.long); x.lineTo(o.large, -o.long); x.lineTo(o.large, 0); x.fill()
  if (on) { x.strokeStyle = '#ffffff8c'; x.lineWidth = 1.7; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -o.long * .2); x.quadraticCurveTo(o.large * .06, -o.long * .5, 0, -o.long * .8); x.stroke() }
  x.restore(); return { c, m }
}

export function creeFleur(canvas, place) {
  const x = canvas.getContext('2d')
  let L = 0, H = 0, d = 1, res = 1, images = [], avant = 0, temps = 0, vite = 1, ondes = [], agite = 0, raf = 0
  // La caméra : trois valeurs qui rejoignent leur but sans rebond, même si le but change en route
  const cam = { x: { v: 0, d: 0, but: 0 }, y: { v: 0, d: 0, but: 0 }, t: { v: 1, d: 0, but: 1 } }; let raide = 9
  const serre = { v: 1, d: 0, but: 1 } // la fleur se ramasse avant d'éclore
  const P = COURONNES.map((o, c) => Array.from({ length: o.nb }, (_, i) => ({ c, i, a: TAU * (i + (c % 2 ? .5 : 0)) / o.nb, get p() { return Math.floor(i / o.nb * PARTS[c]) }, etat: 'vide', o: 0, vo: 0, an: 0, va: 0, att: 0, col: 0, trou: 0, trouBut: 0 })))
  const tours = COURONNES.map(() => 0)
  const prepare = () => { res = min(3, max(1, d * cam.t.but / 660 * 1.3)); images = COURONNES.map((o, c) => ({ on: image(o, 'on', C[c], res), vide: image(o, 'vide', '', res), rate: image(o, 'rate', '', res), clair: image(o, 'clair', '', res) })) }
  const taille = () => { d = min(2.5, devicePixelRatio || 1); L = canvas.clientWidth; H = canvas.clientHeight; canvas.width = L * d; canvas.height = H * d; if (cam.t.but > 1) prepare() }
  new ResizeObserver(taille).observe(canvas); taille()
  const reveille = (s = 1.6) => { agite = max(agite, temps + s) }
  const ressort = (s, w, z, h) => { s.d += (w * w * (s.but - s.v) - 2 * z * w * s.d) * h; s.v += s.d * h }

  function avance(dt) {
    temps += dt; const n = Math.ceil(dt * 120), h = dt / n
    for (let k = 0; k < n; k++) {
      for (const s of [cam.x, cam.y, cam.t]) ressort(s, raide, 1, h)
      ressort(serre, serre.but < 1 ? 15 : 11, serre.but < 1 ? 1 : .42, h)
      for (const couronne of P) for (const q of couronne) {
        if (q.att > 0) { q.att -= h; continue }
        const but = q.etat === 'on' ? 1 : 0
        if (but !== q.o || q.vo) { q.vo += (170 * (but - q.o) - 2 * .5 * 13 * q.vo) * h; q.o += q.vo * h; if (Math.abs(q.vo) < .002 && Math.abs(but - q.o) < .002) { q.o = but; q.vo = 0 } }
        if (q.an) { q.va += (110 * -q.an - 2 * .78 * 10.5 * q.va) * h; q.an += q.va * h; if (Math.abs(q.an) < .0006 && Math.abs(q.va) < .004) q.an = q.va = 0 }
        q.col += (but - q.col) * min(1, (but ? 26 : 9) * h); q.trou += (q.trouBut - q.trou) * min(1, 8 * h)
      }
    }
    vite = 1 + (vite - 1) * exp(-dt * 1.25)
    if (!doux) COURONNES.forEach((o, c) => { tours[c] = (tours[c] + dt * vite * TAU / o.tour * (c % 2 ? -1 : 1)) % TAU })
    ondes = ondes.filter(w => (w.t += dt) < 1.6)
  }
  const bosse = (px, py) => { let s = 0; for (const w of ondes) { const q = (w.t - hypot(px - w.x, py - w.y) / w.v) / .085; if (q > -3 && q < 3) s += w.f * exp(-q * q) * exp(-w.t * 1.1) } return s }

  function dessine() {
    const k = cam.t.v / 660 * d, X = cam.x.v * d, Y = cam.y.v * d
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height)
    // Au loin, d'immenses pétales tournent à peine : la fleur continue hors de l'écran
    x.fillStyle = '#ffffff08'
    for (const [r, n, long, large, s] of [[330, 14, 250, 150, .05], [500, 18, 330, 190, -.034]]) for (let i = 0; i < n; i++) { const a = TAU * i / n + (doux ? 0 : temps * s), ca = cos(a) * k, sa = sin(a) * k; x.setTransform(ca, sa, -sa, ca, X + sa * r, Y - ca * r); trace(x, { long, large }); x.fill() }
    for (const c of ORDRE) {
      const o = COURONNES[c], im = images[c], souffle = doux ? 0 : 3.2 * sin(temps * 1.15 - c * .75)
      const pose = (q, img, a, sx, sy, alpha, plus) => {
        if (alpha < .01) return
        const r = (o.r + souffle) * serre.v + plus, ca = cos(a) * k, sa = sin(a) * k
        x.globalAlpha = min(1, alpha)
        if (o.perle) { const m = r + o.long / 2; x.setTransform(ca * sx, sa * sx, -sa * sx, ca * sx, X + sa * m, Y - ca * m); x.translate(0, o.long / 2) } else x.setTransform(ca * sx, sa * sx, -sa * sy, ca * sy, X + sa * r, Y - ca * r)
        x.drawImage(img.c, -(o.large / 2 + img.m), -(o.long + img.m), o.large + 2 * img.m, o.long + 2 * img.m)
      }
      for (const q of P[c]) { // les boutons fermés, ou les trous
        const a = q.a + tours[c]; if (q.col > .985 && !q.an) continue
        const b = doux ? 0 : bosse(sin(a) * o.r, -cos(a) * o.r)
        const f = q.etat === 'on' ? 0 : max(0, q.o) * .9 // il essaie de s'ouvrir
        pose(q, im.vide, a, (o.perle ? .62 : .36) + .1 * b + f, (o.perle ? .62 : .66) + .06 * b, (1 - q.trou) * (.8 + b * .5), b * 7)
        if (q.trou > .01) pose(q, im.rate, a, .3 + .56 * q.trou, .6 + .32 * q.trou, q.trou * (1 - q.col), b * 7)
      }
      for (const q of P[c]) { // les pétales ouverts, par-dessus
        if (q.col < .01) continue
        const a = q.a + tours[c] + q.an, b = doux ? 0 : bosse(sin(a) * o.r, -cos(a) * o.r), s = max(0, q.o)
        const sx = (o.perle ? .3 + .7 * s : .34 + .66 * s) * (1 + .05 * b), sy = o.perle ? sx : .55 + .45 * s + .07 * b
        pose(q, im.on, a, sx, sy, q.col, b * 13); if (b > .03) pose(q, im.clair, a, sx, sy, min(.32, b * .3), b * 13)
      }
    }
    // Le cœur, où vit l'animal
    x.setTransform(k, 0, 0, k, X, Y); x.globalAlpha = 1; const R = COEUR * (1 + (serre.v - 1) * .35)
    x.save(); x.shadowColor = '#07182e99'; x.shadowBlur = 16 * k; x.fillStyle = '#fff3dd'; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore()
    const g = x.createRadialGradient(0, -R * .25, R * .2, 0, 0, R); g.addColorStop(0, '#ffffff'); g.addColorStop(.72, '#fff6e6'); g.addColorStop(1, '#f9dfb6'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill()
    x.fillStyle = '#1c3c6626'; x.beginPath(); x.ellipse(0, R * .76, R * .46, R * .1, 0, 0, TAU); x.fill()
  }
  let saute = false
  function boucle(t) {
    raf = requestAnimationFrame(boucle)
    if (temps > agite && (saute = !saute)) return // au repos : une image sur deux
    const dt = min(.05, (t - avant) / 1000 || .016); avant = t; avance(dt)
    if (images.length) { dessine(); place({ x: cam.x.v, y: cam.y.v, r: COEUR * cam.t.v / 660 }) }
  }
  raf = requestAnimationFrame(boucle)
  const de = part => { const { c, p } = PLACE[part]; return P[c].filter(q => q.p === p) }

  return {
    camera({ x: X, y: Y, t }, { net = false, w = 9 } = {}) { raide = w; const neuf = cam.t.but !== t; cam.x.but = X; cam.y.but = Y; cam.t.but = t; if (net || doux) for (const s of [cam.x, cam.y, cam.t]) { s.v = s.but; s.d = 0 } if (!images.length || (neuf && d * t / 660 * 1.3 > res * 1.25)) prepare(); reveille() },
    /** Le pétale de cette part où la couleur va se poser : le plus bas parmi ceux qu'on voit, du côté du doigt. ou() suit la rotation. */
    cible(part, cote, bas, tot = 62) {
      const { c } = PLACE[part], o = COURONNES[c], ou = q => { const k = cam.t.v / 660, a = q.a + tours[c], r = o.r + o.long * .5; return { x: cam.x.v + sin(a) * r * k, y: cam.y.v - cos(a) * r * k, a: Math.atan2(sin(a), cos(a)), l: o.large * k, h: o.long * k, perle: o.perle } }
      const cache = q => { const z = ou(q); return (z.x < 26 || z.x > L - 26 ? 400 : 0) + (z.y < tot ? 400 : 0) + (z.y > bas - 14 ? 400 : 0) - z.y * .6 - cote * z.x * .5 }
      const q = de(part).reduce((a, b) => (cache(b) < cache(a) ? b : a)); return { i: q.i, ou: () => ou(q) }
    },
    /** La part s'ouvre ; depuis = le pétale touché : les autres se déplient à partir de lui, comme un éventail. */
    ouvre(part, depuis = null, demi = false) { // demi : un pétale sur deux, les autres restent des contours
      const qs = de(part), z = qs.find(q => q.i === depuis) ?? qs[qs.length >> 1]
      for (const q of qs) { if (demi && Math.abs(q.i - z.i) % 2) { q.etat = 'rate'; q.trouBut = 1; continue } const ecart = Math.abs(q.i - z.i); q.etat = 'on'; q.trouBut = 0; q.o = q === z ? .55 : .1; q.vo = 0; q.att = doux ? 0 : ecart * (q.c === 4 ? .014 : .03); if (!doux) { q.an = z.a - q.a; q.va = 0 } else q.o = 1 }
      reveille(2)
    },
    rate(part) { for (const q of de(part)) { q.etat = 'rate'; q.trouBut = 1; if (!doux) q.vo = 2.2 } reveille() }, // il essaie de s'ouvrir, et reste vide
    vide() { for (const q of P.flat()) { q.etat = 'vide'; q.trouBut = 0; q.att = doux ? 0 : (5 - q.c) * .03 } reveille() },
    onde(X, Y, f = 1, v = 760) { if (doux) return; const k = cam.t.v / 660; ondes.push({ x: (X - cam.x.v) / k, y: (Y - cam.y.v) / k, f, v, t: 0 }); reveille() },
    /** Elle se ramasse, puis éclot d'un coup en tournant. */
    async eclot(force = 1) { if (doux) return; reveille(4); serre.but = 1 - .2 * force; await new Promise(r => setTimeout(r, 210)); serre.but = 1; vite = 5 + 9 * force; ondes.push({ x: 0, y: 0, f: 1.1 * force, v: 620, t: 0 }) },
    get x() { return cam.x.v }, get y() { return cam.y.v }, get r() { return COEUR * cam.t.v / 660 },
    fin() { cancelAnimationFrame(raf) },
  }
}

// La couleur qui se décolle du bouton, devient pétale et vole jusqu'à sa place, avec une traîne. Rend une promesse tenue au contact.
const N = 64, PETALE = Array.from({ length: N }, (_, i) => { const g = i >= N / 2, t = (i % (N / 2)) / (N / 2), u = 1 - t, y = g ? [.5, .34, -.36, -.5] : [-.5, -.36, .34, .5], f = 3 * u * t * (u + t) * .667; return [(g ? -1 : 1) * f, u ** 3 * y[0] + 3 * u * u * t * y[1] + 3 * u * t * t * y[2] + t ** 3 * y[3]] })
const sup = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n), BOITE = PETALE.map((_, i) => { const a = -PI / 2 + TAU * i / N; return [sup(cos(a), 5.5) / 2, sup(sin(a), 5.5) / 2] }), ROND = PETALE.map((_, i) => { const a = -PI / 2 + TAU * i / N; return [cos(a) / 2, sin(a) / 2] })
export function creeVol(canvas) {
  const x = canvas.getContext('2d')
  return function vole({ de, ou, couleur, cote, duree = 560 }) {
    if (doux) return Promise.resolve()
    const d = min(2.5, devicePixelRatio || 1), L = canvas.clientWidth; canvas.width = L * d; canvas.height = canvas.clientHeight * d
    const lisse = k => k * k * (3 - 2 * k), A = { x: de.x + de.l / 2, y: de.y + de.h / 2 }
    const forme = (t, fin) => { // t de 0 à 1 ; il part de l'arrêt et arrive encore lancé : c'est l'éventail qui reprend sa vitesse
      const e = t * t * (2.1 - 1.1 * t), u = 1 - e, B = { x: L * (cote > 0 ? 1.2 : -.2), y: A.y * .5 + fin.y * .5 }, m = lisse(min(1, t / .5)), g = min(1, m), l = de.h * (fin.l * 1.2 / de.h) ** g, h = de.l * (fin.h * 1.2 / de.l) ** g // couché : la longueur du bouton devient celle du pétale
      const px = u * u * A.x + 2 * u * e * B.x + e * e * fin.x, py = u * u * A.y + 2 * u * e * B.y + e * e * fin.y
      const a0 = cote * PI / 2, da = Math.atan2(sin(fin.a - a0), cos(fin.a - a0)), s = 1 - .17 * lisse(max(0, (t - .55) / .45)) // un seul tour, sans à-coup
      return { px, py, m, l: l * s, h: h * s * (1 + .22 * sin(PI * min(1, max(0, (t - .35) / .65)))), a: a0 + da * lisse(t) }
    }
    const peint = (f, fin, alpha, gros) => { const but = fin.perle ? ROND : PETALE; x.setTransform(d, 0, 0, d, 0, 0); x.translate(f.px, f.py); x.rotate(f.a); x.globalAlpha = alpha; x.beginPath(); for (let i = 0; i < N; i++) { const X = (BOITE[i][0] + (but[i][0] - BOITE[i][0]) * f.m) * f.l * gros, Y = (BOITE[i][1] + (but[i][1] - BOITE[i][1]) * f.m) * f.h * gros; i ? x.lineTo(X, Y) : x.moveTo(X, Y) } x.closePath(); x.fill() }
    return new Promise(ok => { const debut = performance.now(); requestAnimationFrame(function pas(n) {
      const t = min(1, max(0, (n - debut) / duree)), fin = ou(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); if (t >= 1) { ok(); return }
      x.fillStyle = couleur; for (let i = 7; i > 0; i--) { const q = t - i * .022; if (q > .24) peint(forme(q, fin), fin, .16 * (1 - i / 8), 1 - i * .085) }
      x.shadowColor = '#07182e80'; x.shadowBlur = 14 * d; const f = forme(t, fin); peint(f, fin, 1, 1); x.shadowBlur = 0; if (!fin.perle) { x.globalAlpha = .6 * f.m; x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, f.h * .3); x.quadraticCurveTo(f.l * .06, 0, 0, -f.h * .3); x.stroke() } requestAnimationFrame(pas)
    }) })
  }
}
