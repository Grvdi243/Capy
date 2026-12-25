// ============================================================
//  Le mouvement des animaux dans la fleur : des ressorts, jamais une pose posée d'un coup. Pur calcul (tests/mouvement.test.mjs),
//  joué en 3D par js/scene-fleur.js ; la démo validée par Glady (design/maquettes-reussite/) et ses films s'en servent aussi.
// ============================================================
const TAU = 2 * Math.PI, { sin, cos, min, abs, PI } = Math
// LE réglage : 1 = très doux (trop, dit Glady le 25/12/2026) ; plus haut = plus vif et plus court. Avant les ressorts, c'était « trop sec ».
export const NERF = 1.32
// canaux : { nom: [départ, vivacité, amorti] } ; cles : [instant, { nom: cible }]. Chaque partie du corps a sa vivacité : la tête part, le corps suit.
export function ressorts(canaux, cles, duree, pas = 1 / 240) { // les instants et la durée sont écrits pour NERF = 1
  duree /= NERF
  const n = Math.ceil(duree / pas) + 2, noms = Object.keys(canaux), T = {}, e = {}; let k = 0
  for (const c of noms) { T[c] = new Float32Array(n); e[c] = { x: canaux[c][0], v: 0, but: canaux[c][0], doux: canaux[c][0] } }
  for (let i = 0; i < n; i++) {
    while (cles[k]?.[0] / NERF <= i * pas) { for (const c in cles[k][1]) e[c].but = cles[k][1][c]; k++ }
    for (const c of noms) { const o = e[c], z = canaux[c][2], w = canaux[c][1] * NERF * 1.06; T[c][i] = o.x; o.doux += (o.but - o.doux) * min(1, 16 * NERF * NERF * pas); o.v += (w * w * (o.doux - o.x) - 2 * z * w * o.v) * pas; o.x += o.v * pas } // but adouci : le départ non plus n'est pas sec
  }
  return t => { const p = min(n - 2, Math.max(0, t / pas)), i = p | 0, f = p - i; return Object.fromEntries(noms.map(c => [c, T[c][i] + (T[c][i + 1] - T[c][i]) * f])) }
}
const NEUTRE = { cap: .3, yaw: 0, pitch: -.06, roll: 0, paupiere: 0, fache: 0, choc: 0, souffle: 0, e: 1, queue: .35, gros: 1 }

// Vexé : surpris, il regarde le moqueur ; se tourne vers nous, l'œil noir, et se gonfle ; prend son élan et se détourne ; rouvre un œil ; se calme
const VEXE1 = 3.9, PASSAGE1 = 3.5, SAUT1 = 1.5
export const VEXE = VEXE1 / NERF
export const vexe = ferme => ressorts(
  { cap: [.3, 7, .9], yaw: [0, 9.5, .78], pitch: [-.06, 9.5, .72], roll: [0, 7, .6], paupiere: [0, 13, 1], fache: [0, 9, 1], choc: [0, 13, 1], souffle: [0, 5, 1], e: [1, 9, .5], queue: [.35, 5, 1], gros: [1, 7.5, .68] },
  [[.04, { yaw: .6, roll: .1, choc: .7, cap: .42, e: 1.05, queue: .1 }], [.8, { cap: .04, yaw: 0, roll: 0, pitch: .16, choc: 0, paupiere: ferme, fache: 1, e: 1, gros: 1.45, queue: .7 }], [.98, { souffle: .09, e: 1.07 }],
    [1.72, { pitch: .28, e: .945 }], [1.94, { cap: -.5, yaw: -.42, pitch: -.36, roll: -.07, paupiere: 1, fache: .6, souffle: 0, e: 1.03 }], [2.8, { paupiere: ferme * .7, yaw: -.1, pitch: -.2, roll: .06, e: 1, gros: 1.3 }], [3.2, NEUTRE]], VEXE1)

// Celui qui se moque : x = 1 hors de l'écran, 0 à sa place. Il freine, s'assoit, éclate de rire (ou remue le derrière), se relève et repart
export const PASSAGE = PASSAGE1 / NERF
const MOQUE = { x: [1, 8.5, 1], cap: [1.3, 8, .85], sit: [0, 9, 1], rire: [0, 6, 1], joie: [0, 8, 1], remue: [0, 5.5, 1], yaw: [0, 8, .8] }
const RIRE = ressorts(MOQUE, [[0, { x: 0 }], [.2, { cap: .3 }], [.3, { sit: 1 }], [.42, { rire: 1, joie: .9 }], [2.15, { rire: 0, joie: 0 }], [2.3, { sit: 0 }], [2.4, { cap: -1.3 }], [2.5, { x: 1.35 }]], PASSAGE1)
const DOS = ressorts(MOQUE, [[0, { x: 0 }], [.2, { cap: PI * .98 }], [.5, { remue: 1, yaw: .8 }], [2.15, { remue: 0, yaw: 0 }], [2.35, { cap: TAU - 1.3 }], [2.5, { x: 1.35 }]], PASSAGE1)
export const passage = dos => dos ? DOS : RIRE

// Ce que le squelette reçoit : { p : commande de js/squelette.js, y, cap, z, e, fache }
const onde = (f, t, d = 0) => sin(TAU * (f * t + d)), bosse = u => (1 - cos(u)) / 2
export function vexePose(m, t) { return { p: { sit: 1, choc: m.choc, headYaw: m.yaw, headPitch: m.pitch, headRoll: m.roll, breath: m.souffle + .012 * onde(.6, t), tail: m.queue * onde(1.1, t), cligne: m.paupiere }, fache: m.fache, cap: m.cap, e: m.e, gros: m.gros } }
export function moquePose(dos) {
  const f = passage(dos); let pas = 0, avant = 1
  return t => {
    const m = f(t), d = abs(m.x - avant); avant = m.x; pas += d; const marche = min(1, d * 25 / 1.9), r = m.rire, w = m.remue
    return { p: { sit: Math.max(0, m.sit), walk: marche, phase: TAU * 2.6 * pas, joie: m.joie, headPitch: -.26 * r + .09 * r * onde(3.8, t, -.1), headRoll: .06 * r * onde(1.9, t), headYaw: m.yaw, tail: .5 * r * onde(1.65, t) + .9 * w * onde(2, t, -.12) + .2 * onde(1, t) },
      y: .065 * r * bosse(TAU * 3.8 * t) + .05 * marche * bosse(TAU * 5.2 * pas), z: .06 * r * onde(1.9, t, .1) + .14 * w * onde(2, t), cap: m.cap, e: 1 + .025 * r * onde(3.8, t, .2) }
  }
}
export const SAUT = SAUT1 / NERF
const BOND = ressorts({ e: [1, 13, .5], y: [0, 15, .95], joie: [0, 9, 1], roll: [0, 7, .5], pitch: [-.06, 9, .7], cap: [.3, 6, .8] }, [[0, { e: .84, pitch: .1 }], [.17, { e: 1.08, y: .19, joie: 1, pitch: -.26, roll: .12, cap: .1 }], [.42, { y: 0 }], [.55, { e: .92, roll: -.06 }], [.68, { e: 1, roll: 0, pitch: -.1, cap: .3 }], [1.05, { joie: 0, pitch: -.06 }]], SAUT1)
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
// Ce qui n'était pas dans les films de la démo : simplement désolé (personne n'est venu se moquer), et malade, couché
BOUCLES.desole = [40, 12, k => ({ p: { sit: 1, triste: .55, breath: .02 * onde(2, k), headPitch: .2 + .02 * onde(2, k, .1), headRoll: .07 * onde(1, k), headYaw: .06 * onde(1, k, .2), tail: .08 * onde(1, k) }, cap: .22 })]
BOUCLES.couche = [48, 12, k => ({ p: { lie: 1, triste: .5, breath: .03 * onde(2, k), headPitch: .1 + .02 * onde(2, k), tail: .06 * onde(1, k) }, cap: .5 })]

/** Une attitude par son nom : { duree (secondes, Infinity pour une boucle), pose(t) }. ferme : jusqu'où ses paupières se baissent quand il se vexe. */
export function attitude(nom, { ferme = .38 } = {}) {
  const film = FILMS[nom]
  if (film) return { duree: film[0], pose: film[2](ferme) }
  const [n, fps, boucle] = BOUCLES[nom] ?? BOUCLES.repos
  return { duree: Infinity, pose: t => boucle((t * fps / n) % 1) }
}
/** Le fondu de l'attitude a vers b (k de 0 à 1) : jamais une pose posée d'un coup. */
export function melange(a, b, k) {
  const mi = (x, y) => x + (y - x) * k, p = {}
  for (const c of new Set([...Object.keys(a.p), ...Object.keys(b.p)])) p[c] = c === 'phase' ? (b.p.phase ?? a.p.phase) : mi(a.p[c] ?? 0, b.p[c] ?? 0) // la phase tourne : on ne la mélange pas
  const r = { p }
  for (const [c, d] of [['y', 0], ['z', 0], ['cap', 0], ['fache', 0], ['e', 1], ['gros', 1]]) r[c] = mi(a[c] ?? d, b[c] ?? d)
  return r
}
