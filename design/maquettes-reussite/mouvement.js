// Le mouvement des animaux dans la fleur : des ressorts, jamais une pose posée d'un coup. Pur calcul, partagé par le film
// (filmer-fluide.html) et la page (lecon.js) ; à reprendre tel quel dans l'app, où l'animal est en vraie 3D.
const TAU = 2 * Math.PI, { sin, cos, min, abs, PI } = Math
// canaux : { nom: [départ, vivacité, amorti] } ; cles : [instant, { nom: cible }]. Chaque partie du corps a sa vivacité : la tête part, le corps suit.
export function ressorts(canaux, cles, duree, pas = 1 / 240) {
  const n = Math.ceil(duree / pas) + 2, noms = Object.keys(canaux), T = {}, e = {}; let k = 0
  for (const c of noms) { T[c] = new Float32Array(n); e[c] = { x: canaux[c][0], v: 0, but: canaux[c][0], doux: canaux[c][0] } }
  for (let i = 0; i < n; i++) {
    while (cles[k]?.[0] <= i * pas) { for (const c in cles[k][1]) e[c].but = cles[k][1][c]; k++ }
    for (const c of noms) { const o = e[c], [, w, z] = canaux[c]; T[c][i] = o.x; o.doux += (o.but - o.doux) * min(1, 16 * pas); o.v += (w * w * (o.doux - o.x) - 2 * z * w * o.v) * pas; o.x += o.v * pas } // but adouci : le départ non plus n'est pas sec
  }
  return t => { const p = min(n - 2, Math.max(0, t / pas)), i = p | 0, f = p - i; return Object.fromEntries(noms.map(c => [c, T[c][i] + (T[c][i + 1] - T[c][i]) * f])) }
}
const NEUTRE = { cap: .3, yaw: 0, pitch: -.06, roll: 0, paupiere: 0, fache: 0, choc: 0, souffle: 0, e: 1, queue: .35, gros: 1 }

// Vexé : surpris, il regarde le moqueur ; se tourne vers nous, l'œil noir, et se gonfle ; prend son élan et se détourne ; rouvre un œil ; se calme
export const VEXE = 3.9
export const vexe = ferme => ressorts(
  { cap: [.3, 7, .9], yaw: [0, 9.5, .78], pitch: [-.06, 9.5, .72], roll: [0, 7, .6], paupiere: [0, 13, 1], fache: [0, 9, 1], choc: [0, 13, 1], souffle: [0, 5, 1], e: [1, 9, .5], queue: [.35, 5, 1], gros: [1, 7.5, .68] },
  [[.04, { yaw: .6, roll: .1, choc: .7, cap: .42, e: 1.05, queue: .1 }], [.8, { cap: .04, yaw: 0, roll: 0, pitch: .16, choc: 0, paupiere: ferme, fache: 1, e: 1, gros: 1.42, queue: .7 }], [.98, { souffle: .08, e: 1.05 }],
    [1.72, { pitch: .25, e: .965 }], [1.94, { cap: -.5, yaw: -.42, pitch: -.36, roll: -.07, paupiere: 1, fache: .6, souffle: 0, e: 1.03 }], [2.8, { paupiere: ferme * .7, yaw: -.1, pitch: -.2, roll: .06, e: 1, gros: 1.3 }], [3.2, NEUTRE]], VEXE)

// Celui qui se moque : x = 1 hors de l'écran, 0 à sa place. Il freine, s'assoit, éclate de rire (ou remue le derrière), se relève et repart
export const PASSAGE = 3.5
const MOQUE = { x: [1, 8.5, 1], cap: [1.3, 8, .85], sit: [0, 9, 1], rire: [0, 6, 1], joie: [0, 8, 1], remue: [0, 5.5, 1], yaw: [0, 8, .8] }
const RIRE = ressorts(MOQUE, [[0, { x: 0 }], [.2, { cap: .3 }], [.3, { sit: 1 }], [.42, { rire: 1, joie: .9 }], [2.15, { rire: 0, joie: 0 }], [2.3, { sit: 0 }], [2.4, { cap: -1.3 }], [2.5, { x: 1.35 }]], PASSAGE)
const DOS = ressorts(MOQUE, [[0, { x: 0 }], [.2, { cap: PI * .98 }], [.5, { remue: 1, yaw: .8 }], [2.15, { remue: 0, yaw: 0 }], [2.35, { cap: TAU - 1.3 }], [2.5, { x: 1.35 }]], PASSAGE)
export const passage = dos => dos ? DOS : RIRE

// Ce que le squelette reçoit : { p : commande de js/squelette.js, y, cap, z, e, fache }
const onde = (f, t, d = 0) => sin(TAU * (f * t + d)), bosse = u => (1 - cos(u)) / 2
export function vexePose(m, t) { return { p: { sit: 1, choc: m.choc, headYaw: m.yaw, headPitch: m.pitch, headRoll: m.roll, breath: m.souffle + .012 * onde(.6, t), tail: m.queue * onde(1.1, t), cligne: m.paupiere }, fache: m.fache, cap: m.cap, e: m.e } }
export function moquePose(dos) {
  const f = passage(dos); let pas = 0, avant = 1
  return t => {
    const m = f(t), d = abs(m.x - avant); avant = m.x; pas += d; const marche = min(1, d * 25 / 1.5), r = m.rire, w = m.remue
    return { p: { sit: Math.max(0, m.sit), walk: marche, phase: TAU * 2.6 * pas, joie: m.joie, headPitch: -.26 * r + .09 * r * onde(3.3, t, -.1), headRoll: .05 * r * onde(1.65, t), headYaw: m.yaw, tail: .5 * r * onde(1.65, t) + .9 * w * onde(1.6, t, -.12) + .2 * onde(1, t) },
      y: .05 * r * bosse(TAU * 3.3 * t) + .05 * marche * bosse(TAU * 5.2 * pas), z: .05 * r * onde(1.65, t, .1) + .12 * w * onde(1.6, t), cap: m.cap, e: 1 + .025 * r * onde(3.3, t, .2) }
  }
}
export const SAUT = 1.5
const BOND = ressorts({ e: [1, 13, .5], y: [0, 15, .95], joie: [0, 9, 1], roll: [0, 7, .5], pitch: [-.06, 9, .7], cap: [.3, 6, .8] }, [[0, { e: .84, pitch: .1 }], [.17, { e: 1.08, y: .19, joie: 1, pitch: -.26, roll: .12, cap: .1 }], [.42, { y: 0 }], [.55, { e: .92, roll: -.06 }], [.68, { e: 1, roll: 0, pitch: -.1, cap: .3 }], [1.05, { joie: 0, pitch: -.06 }]], SAUT)
export const sautPose = t => { const m = BOND(t); return { p: { sit: 1, joie: m.joie, headPitch: m.pitch, headRoll: m.roll, tail: .35 * onde(1.7, t) + .5 * m.joie * onde(3.4, t) }, y: Math.max(0, m.y), cap: m.cap, z: m.roll * .5, e: m.e } }
// Les boucles : k va de 0 à 1, plusieurs ondes mêlées pour ne pas balancer comme un métronome
export const BOUCLES = {
  repos: [44, 12, k => ({ p: { sit: 1, breath: .022 * onde(2, k), tail: .3 * onde(2, k) + .12 * onde(3, k), headYaw: .09 * onde(1, k) + .03 * onde(2, k, .2) - .03 * sin(TAU * .2), headPitch: -.06 + .02 * onde(2, k, -.1) - .02 * sin(-TAU * .1), headRoll: .045 * onde(1, k) }, cap: .3 })],
  ecoute: [36, 12, k => ({ p: { sit: 1, breath: .02 * onde(2, k), headRoll: .24 + .035 * onde(1, k), headPitch: -.12 + .02 * onde(2, k), headYaw: .12, tail: .3 * onde(2, k) }, cap: .15 })],
  fier: [30, 15, k => ({ p: { sit: 1, breath: .03 * onde(1, k), headPitch: -.17 + .03 * onde(1, k, .2), headYaw: .08 * onde(1, k), headRoll: .05 * onde(1, k, .25), tail: .75 * onde(3, k) }, cap: .3 })],
  danse: [44, 22, k => ({ p: { sit: 0, joie: .5 + .5 * onde(1, k), headRoll: .2 * onde(2, k, -.08), headPitch: -.1 + .05 * onde(4, k), tail: .8 * onde(2, k, -.12), walk: .5, phase: 2 * TAU * k }, y: .1 * bosse(2 * TAU * 2 * k), cap: .6 * onde(1, k), z: .1 * onde(2, k), e: 1 - .035 * cos(2 * TAU * 2 * k) })],
}
export const FILMS = { // nom : [durée, images par seconde, fabrique de (t) => pose]
  vexe: [VEXE, 25, ferme => { const f = vexe(ferme); return t => vexePose(f(t), t) }], saut: [SAUT, 25, () => sautPose], rire: [PASSAGE, 25, () => moquePose(false)], dos: [PASSAGE, 25, () => moquePose(true)],
}
