// Ce qui vole : éclats, pluie, ronds, pièces. Un seul canvas par-dessus l'écran, arrêté quand rien ne bouge
import { doux } from './sons.js'
export function creeFx(canvas) {
  const x = canvas.getContext('2d'); let L = 0, H = 0, d = 1, P = [], tourne = 0, avant = 0
  const taille = () => { d = Math.min(2, devicePixelRatio || 1); L = canvas.clientWidth; H = canvas.clientHeight; canvas.width = L * d; canvas.height = H * d }
  const ro = new ResizeObserver(taille); ro.observe(canvas); taille()
  const R = (a, b) => a + Math.random() * (b - a)
  const formes = {
    rond: (s) => { x.beginPath(); x.arc(0, 0, s / 2, 0, 7); x.fill() },
    carre: (s, p) => { x.scale(1, Math.cos(p.a * 2.2)); x.fillRect(-s / 2, -s / 3, s, s / 1.5) },
    petale: (s, p) => { x.scale(1, .55 + .45 * Math.cos(p.a * 1.7)); x.beginPath(); x.moveTo(0, -s / 2); x.bezierCurveTo(s * .55, -s * .2, s * .4, s * .4, 0, s / 2); x.bezierCurveTo(-s * .4, s * .4, -s * .55, -s * .2, 0, -s / 2); x.fill() },
    ruban: (s, p) => { x.scale(1, Math.cos(p.a * 3)); x.fillRect(-s * .18, -s, s * .36, s * 2) },
    trait: (s) => { x.fillRect(-s, -1.5, s * 2, 3) },
    piece: (s, p) => { x.scale(Math.cos(p.a * 1.6), 1); x.fillStyle = '#c9762f'; x.beginPath(); x.arc(0, 1.5, s / 2, 0, 7); x.fill(); x.fillStyle = '#ffc97a'; x.beginPath(); x.arc(0, 0, s / 2, 0, 7); x.fill(); x.fillStyle = '#e8944a'; x.beginPath(); x.arc(0, 0, s * .29, 0, 7); x.fill() },
  }
  function image(t) {
    const dt = Math.min(.034, (t - avant) / 1000 || .016); avant = t
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, L, H)
    P = P.filter(p => (p.age += dt) < p.vie && !p.fini)
    for (const p of P) {
      if (p.age < 0) continue
      if (p.vers) { // une pièce qui rejoint la bourse, en courbe
        const k = Math.min(1, p.age / p.duree), e = k * k * (3 - 2 * k), u = 1 - e
        p.x = u * u * p.x0 + 2 * u * e * p.cx + e * e * p.vers.x; p.y = u * u * p.y0 + 2 * u * e * p.cy + e * e * p.vers.y
        if (k >= 1) { p.fini = true; p.arrive?.() }
      } else if (p.forme !== 'anneau') { p.vy += p.g * dt; const f = Math.exp(-p.frein * dt); p.vx *= f; p.vy *= f; p.x += (p.vx + Math.sin(p.age * 4 + p.a0) * p.flotte) * dt; p.y += p.vy * dt }
      p.a += p.va * dt
      const reste = p.vie - p.age
      x.save(); x.translate(p.x, p.y); x.globalAlpha = Math.min(1, reste / .35) * (p.alpha ?? 1)
      if (p.forme === 'anneau') { const k = 1 - (1 - p.age / p.vie) ** 3; x.strokeStyle = p.c; x.lineWidth = p.s * (1 - k) + .5; x.beginPath(); x.arc(0, 0, p.r0 + (p.r1 - p.r0) * k, 0, 7); x.stroke() }
      else { x.rotate(p.a); x.fillStyle = p.c; formes[p.forme](p.s * Math.min(1, .3 + p.age * 9), p) }
      x.restore()
    }
    if (P.length) tourne = requestAnimationFrame(image); else { tourne = 0; x.clearRect(0, 0, L, H) }
  }
  const pars = () => { if (!tourne) { avant = performance.now(); tourne = requestAnimationFrame(image) } }
  const ajoute = p => { P.push({ age: 0, a: R(0, 6), a0: R(0, 6), va: R(-6, 6), g: 0, frein: 0, flotte: 0, vx: 0, vy: 0, vie: 1, ...p }); pars() }
  return {
    eclate(X, Y, { n = 20, couleurs, forme = 'petale', force = 320, g = 520, taille: [a, b] = [7, 14], vie = 1.1, haut = 0, ouvre = 7 } = {}) {
      if (doux) n = Math.min(n, 6)
      for (let i = 0; i < n; i++) { const an = haut ? -Math.PI / 2 + R(-ouvre / 2, ouvre / 2) : R(0, 6.28), v = force * R(.35, 1); ajoute({ x: X, y: Y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, g, frein: 1.6, s: R(a, b), c: couleurs[i % couleurs.length], forme: Array.isArray(forme) ? forme[i % forme.length] : forme, vie: vie * R(.75, 1.15), flotte: 18 }) }
    },
    pluie({ n = 80, couleurs, forme = ['petale', 'carre'], duree = 2, taille: [a, b] = [8, 15], g = 170 } = {}) {
      if (doux) n = Math.min(n, 12)
      for (let i = 0; i < n; i++) ajoute({ x: R(0, L), y: R(-50, -14), age: -R(0, duree), vy: R(60, 200), g, frein: .7, s: R(a, b), c: couleurs[i % couleurs.length], forme: Array.isArray(forme) ? forme[i % forme.length] : forme, vie: 4.5, flotte: 34 })
    },
    anneau(X, Y, c, { r0 = 10, r1 = 120, s = 12, vie = .55, delai = 0 } = {}) { ajoute({ x: X, y: Y, forme: 'anneau', c, r0, r1, s, vie, age: -delai }) },
    vole(de, vers, n, { ecart = 90, chacune, forme = 'piece', s = 20 } = {}) {
      for (let i = 0; i < n; i++) { const x0 = de.x + R(-26, 26), y0 = de.y + R(-14, 14); ajoute({ x: x0, y: y0, x0, y0, cx: (x0 + vers.x) / 2 + R(-90, 50), cy: Math.min(y0, vers.y) + R(-20, 90), vers, duree: .62, vie: 2, age: -i * ecart / 1000, forme, s, c: '#ffc97a', arrive: () => chacune?.(i) }) }
    },
    calme() { for (const p of P) p.vie = Math.min(p.vie, Math.max(0, p.age) + .5) },
    vide() { P = [] }, fin() { ro.disconnect(); cancelAnimationFrame(tourne); P = [] },
    get l() { return L }, get h() { return H },
  }
}
