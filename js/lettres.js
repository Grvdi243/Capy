// ============================================================
//  Les lettres en avion : une lettre écrite se plie, sort de chez soi, traverse le ciel et se pose par terre chez l'autre.
//    creerCalque(hôte) : la feuille devant nous, en plein écran, sur son propre calque (contexte WebGL créé à l'ouverture,
//      à libérer) ; elle se plie, se déplie, et on la suit dans le ciel.
//    creerCiel(moteur) : les avions d'une scène de js/animals.js (`moteur()`) : lancés, arrivés, posés, touchés.
//  Côté React : src/components/Courrier.tsx.
// ============================================================
import * as THREE from 'three'
import { moodOf } from './ambiances.js'
import { prepareProgrammes } from './models3d.js'
import { auDessus, largeurLibre, margesDe } from './marges.js'

// ---------- Le papier : l'écran et la 3D le dessinent avec les mêmes mesures, le passage de l'un à l'autre ne se voit pas ----------
export const PAPIER = { w: 300, h: 400, gauche: 40, droite: 16, base: 47, ligne: 30, lignes: 10 }
export const POLICE = { nom: 'Caveat Variable', tailles: [30, 26, 23], signe: 30 }
const W = .92, H = W * PAPIER.h / PAPIER.w
export const taille = texte => POLICE.tailles[texte.length <= 60 ? 0 : texte.length <= 130 ? 1 : 2]
export const fonte = px => `500 ${px}px/${PAPIER.ligne}px "${POLICE.nom}"`
const mesure = document.createElement('canvas').getContext('2d')
/** Du haut d'une ligne de texte (CSS, line-height: PAPIER.ligne) à sa ligne d'écriture. */
export function ligneDeBase(px) {
  mesure.font = fonte(px)
  const m = mesure.measureText('x')
  return (PAPIER.ligne - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent
}

// Les lignes du texte, coupées par le navigateur lui-même (tirets, mots trop longs…) : écrit, plié et lu, il ne bouge pas.
let miroirTexte = null, derniere = {}
function lignesDe(texte) {
  if (derniere.texte === texte) return derniere.lignes
  if (!miroirTexte) {
    miroirTexte = document.createElement('div'); miroirTexte.setAttribute('aria-hidden', 'true')
    Object.assign(miroirTexte.style, { position: 'fixed', left: 0, top: 0, width: `${PAPIER.w - PAPIER.gauche - PAPIER.droite}px`, visibility: 'hidden', pointerEvents: 'none', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' })
    document.body.append(miroirTexte)
  }
  miroirTexte.style.font = fonte(taille(texte)); miroirTexte.textContent = texte
  const lignes = [], noeud = miroirTexte.firstChild, portee = document.createRange(), haut0 = miroirTexte.getBoundingClientRect().top
  for (let i = 0; noeud && i < texte.length; i++) {
    portee.setStart(noeud, i); portee.setEnd(noeud, i + 1)
    const c = [...portee.getClientRects()].at(-1), rang = c && texte[i] !== '\n' ? Math.floor(((c.top + c.bottom) / 2 - haut0) / PAPIER.ligne) : -1 // son milieu : une lettre est plus haute que sa ligne
    if (rang >= 0) lignes[rang] = (lignes[rang] ?? '') + texte[i]
  }
  derniere = { texte, lignes: Array.from(lignes, l => l ?? '') }
  return derniere.lignes
}

// Les plis, en pixels du papier : [de, à]
const MARQUES = (() => {
  const { w, h } = PAPIER, m = w / 2, tan = Math.tan(Math.PI / 8)
  return [[[m, 0], [m, h]], ...[-1, 1].flatMap(s => [[[m, 0], [m + s * m, m]], [[m, 0], [m + s * m, m / tan]], [[m + s * 2, 0], [m + s * w * .137, h]]])]
})()
function marquePlis(x) { // le papier a gardé le pli, et l'encre s'est écaillée dessus
  let n = 4321; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647
  x.lineCap = 'round'
  for (const [a, b] of MARQUES) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l
    const trait = (d, coul, e) => { x.strokeStyle = coul; x.lineWidth = e; x.beginPath(); x.moveTo(a[0] - uy * d, a[1] + ux * d); x.lineTo(b[0] - uy * d, b[1] + ux * d); x.stroke() }
    trait(-.7, '#6d5c3c26', 1.3); trait(.5, '#fffffb70', 1)
    for (let s = 0; s < l; s += 1.7) {
      if (rnd() < .3) continue
      const d = (rnd() - .5) * 1.7, c = 1 + 2.6 * rnd(), px = a[0] + ux * s - uy * d, py = a[1] + uy * s + ux * d
      x.strokeStyle = `rgba(252,248,238,${.45 + .5 * rnd()})`; x.lineWidth = .5 + 1.1 * rnd()
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + ux * c, py + uy * c); x.stroke()
    }
  }
}

/** La feuille dessinée. plis : elle a déjà voyagé, ses marques de pli restent. */
export function dessine({ texte = '', de = '' } = {}, k = 2, plis = false) {
  const { w, h, gauche, droite, base, ligne } = PAPIER, c = document.createElement('canvas')
  c.width = Math.round(w * k); c.height = Math.round(h * k)
  const x = c.getContext('2d')
  x.scale(k, k)
  const fond = x.createLinearGradient(0, 0, w, h)
  fond.addColorStop(0, '#fffefa'); fond.addColorStop(1, '#faf4e6')
  x.fillStyle = fond; x.fillRect(0, 0, w, h)
  x.fillStyle = '#d9cbb0'
  for (let y = base + 4; y < h - 8; y += ligne) x.fillRect(0, y, w, .8)
  x.fillStyle = '#eda795'; x.fillRect(28, 0, 1.2, h)
  if (texte) {
    x.fillStyle = '#1b2f4b'; x.font = fonte(taille(texte)); x.textBaseline = 'alphabetic'
    lignesDe(texte).forEach((l, i) => x.fillText(l, gauche, base + i * ligne))
    x.font = fonte(POLICE.signe); x.textAlign = 'right'
    x.fillText(de, w - droite, h - 24)
  }
  if (plis) marquePlis(x)
  return c
}

// ---------- Les plis : on coupe la moitié droite de la feuille le long de chaque pli, comme en origami ----------
// Un point garde sa place sur la feuille (u) et sa place une fois plié à plat (p).
const NEZ = [0, H / 2]
const pli = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { a, d: [dx / l, dy / l] } }
const cote = (l, x, y) => l.d[0] * (y - l.a[1]) - l.d[1] * (x - l.a[0]) // > 0 : le côté qui tourne
const miroir = (l, p) => { const s = cote(l, p[0], p[1]); return [p[0] + 2 * s * l.d[1], p[1] - 2 * s * l.d[0]] }
const bas = a => [Math.sin(a), H / 2 - Math.cos(a)]
const PLIS = [pli(NEZ, bas(Math.PI / 4)), pli(NEZ, bas(Math.PI / 8)), pli([W * .0065, H / 2], [W * .137, -H / 2])]

function coupe(poly, l) { // → [côté qui reste, côté qui tourne]
  const dedans = [], dehors = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], s = cote(l, ...p.p), r = cote(l, ...q.p)
    if (s <= 1e-7) dedans.push(p)
    if (s >= -1e-7) dehors.push(p)
    if ((s > 1e-7 && r < -1e-7) || (s < -1e-7 && r > 1e-7)) {
      const k = s / (s - r), m = (a, b) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], n = { u: m(p.u, q.u), p: m(p.p, q.p) }
      dedans.push(n); dehors.push(n)
    }
  })
  return [dedans, dehors]
}
const FACETTES = (() => {
  const pt = (x, y) => ({ u: [x, y], p: [x, y] })
  let faces = [{ poly: [pt(0, H / 2), pt(0, -H / 2), pt(W / 2, -H / 2), pt(W / 2, H / 2)], tourne: [] }]
  PLIS.forEach((l, i) => {
    faces = faces.flatMap(f => coupe(f.poly, l).map((poly, dehors) => ({ poly, dehors })).filter(x => x.poly.length > 2).map(({ poly, dehors }) => ({
      poly: dehors && i < 2 ? poly.map(v => ({ u: v.u, p: miroir(l, v.p) })) : poly,
      tourne: [...f.tourne, Boolean(dehors)],
    })))
  })
  return faces
})()

const borne = x => Math.min(1, Math.max(0, x)), lisse = x => { x = borne(x); return x * x * (3 - 2 * x) }, entre = (t, a, b) => lisse((t - a) / (b - a))
const v = new THREE.Vector3(), axe = new THREE.Vector3(), pivot = new THREE.Vector3()

// Le papier ne casse pas net : il s'enroule autour du pli (rayon R), puis s'aplatit dessus.
function enroule(l, theta, R) {
  const s = cote(l, v.x, v.y)
  if (s <= 0 || theta <= 0) return
  const nx = -l.d[1], ny = l.d[0], phi = Math.min(s / R, theta), reste = Math.max(0, s - R * phi), z = v.z, sin = Math.sin(phi), cos = Math.cos(phi)
  const long = R * sin + reste * cos - z * sin, haut = R * (1 - cos) + reste * sin + z * cos
  v.x += nx * (long - s); v.y += ny * (long - s); v.z = haut
}
function pose3(tourne, m) { // un point de la moitié droite, pour l'état m : { a, b, corps, aile } de 0 à 1 ; vieux : le relief laissé par les plis
  if (tourne[0]) enroule(PLIS[0], Math.PI * m.a, .0022 + (m.vieux === undefined ? .2 : .06) * (1 - m.a) ** 1.5)
  if (tourne[1]) enroule(PLIS[1], Math.PI * m.b, .0052 + (m.vieux === undefined ? .17 : .06) * (1 - m.b) ** 1.5)
  if (tourne[2] && m.aile) { const l = PLIS[2]; axe.set(l.d[0], l.d[1], 0); pivot.set(l.a[0], l.a[1], 0); v.sub(pivot).applyAxisAngle(axe, -1.3 * m.aile).add(pivot) }
  if (m.corps) v.applyAxisAngle(axe.set(0, 1, 0), -1.42 * m.corps)
}
// Le relief d'une feuille qui a été pliée : une seule surface, cassée le long de chaque pli (vers nous : +, vers l'arrière : −).
// L'écriture est posée dessus : elle se casse avec le papier. [pli, pente ajoutée au-delà]
const RELIEF = [[PLIS[2], -.26], [PLIS[1], .27], [PLIS[0], .13], [pli(NEZ, bas(3 * Math.PI / 8)), -.28]]
const relief = (x, y) => RELIEF.reduce((z, [l, pente]) => z + pente * Math.max(0, cote(l, x, y)), .15 * x) // nul au milieu : les deux moitiés restent jointes
const PLIE = { a: 1, b: 1, corps: 1, aile: 1 }

/** Le maillage : nez vers +y, dessus vers +z. n : finesse du découpage (il faut des points pour courber le papier). */
function maillage(n) {
  const points = [], index = []
  for (const s of [1, -1]) for (const f of FACETTES) for (let i = 1; i < f.poly.length - 1; i++) {
    const [A, B, C] = [f.poly[0], f.poly[i], f.poly[i + 1]].map(c => c.u), debut = points.length, rang = r => debut + r * (r + 1) / 2
    for (let r = 0; r <= n; r++) for (let c = 0; c <= r; c++) {
      const b = (r - c) / n, d = c / n, a = 1 - r / n
      points.push({ s, u: [a * A[0] + b * B[0] + d * C[0], a * A[1] + b * B[1] + d * C[1]], tourne: f.tourne })
    }
    const tri = (a, b, c) => s > 0 ? index.push(a, b, c) : index.push(a, c, b)
    for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) { tri(rang(r) + c, rang(r + 1) + c, rang(r + 1) + c + 1); if (c < r) tri(rang(r) + c, rang(r + 1) + c + 1, rang(r) + c + 1) }
  }
  const geo = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(points.length * 3), 3)
  geo.setAttribute('position', place)
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap(p => [p.s * p.u[0] / W + .5, p.u[1] / H + .5]), 2))
  geo.setAttribute('pli', new THREE.Float32BufferAttribute(points.flatMap(p => [p.tourne[0] ? 9 : -cote(PLIS[0], ...p.u), p.tourne[0] || p.tourne[1] ? 9 : -cote(PLIS[1], ...p.u), p.s]), 3))
  geo.setIndex(index)
  return { geo, plie(droite, gauche = droite) {
    points.forEach((p, i) => { const m = p.s > 0 ? droite : gauche; v.set(p.u[0], p.u[1], m.vieux ? m.vieux * relief(p.u[0], p.u[1]) : 0); pose3(p.tourne, m); place.setXYZ(i, p.s * v.x, v.y, v.z) })
    place.needsUpdate = true; geo.computeVertexNormals()
  } }
}

// ---------- Le calque : la feuille devant nous ----------
const image = (canvas, brut) => { const t = new THREE.CanvasTexture(canvas); if (brut) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter } else { t.colorSpace = THREE.SRGBColorSpace } t.anisotropy = 8; return t }

// ---------- Le voyage : on suit l'avion dans le ciel, de nuage en nuage ----------
let nuages = null
function peinsNuage(graine) { // un cumulus peint : des touches rondes et floues, claires en haut, bleutées dessous
  let n = graine; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647
  const w = 640, h = 400, c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')
  const touche = (px, py, r, coul, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${coul},${a})`); g.addColorStop(.62, `rgba(${coul},${a * .82})`); g.addColorStop(1, `rgba(${coul},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r) }
  const bosses = [[.3, .55], [.52, 1], [.74, .62]].map(([a, b]) => [a + .08 * (rnd() - .5), b * (.85 + .3 * rnd())])
  const contour = u => Math.max(...bosses.map(([a, b]) => b * Math.exp(-(((u - a) / .13) ** 2))), .22 * Math.sin(Math.PI * u))
  for (let i = 0; i < 150; i++) { const u = .12 + .76 * rnd(), k = contour(u), v = rnd(); touche(u * w, h * (.76 - .5 * k * v), h * (.07 + .1 * k * (1 - .5 * v)), '255,255,255', .9) }
  x.globalCompositeOperation = 'source-atop'
  const ombre = x.createLinearGradient(0, h * .2, 0, h * .84); ombre.addColorStop(0, 'rgba(126,166,214,0)'); ombre.addColorStop(1, 'rgba(126,166,214,.62)')
  x.fillStyle = ombre; x.fillRect(0, 0, w, h)
  for (let i = 0; i < 46; i++) { const u = .16 + .68 * rnd(), k = contour(u), v = .3 + .7 * rnd(); touche(u * w - 8, h * (.73 - .5 * k * v), h * (.04 + .06 * k), '255,255,255', .5) }
  return image(c)
}

const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function creerCalque(hote) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), ratio = 2 // jamais plus : il s'ajoute à la scène, la mémoire de l'iPhone est comptée
  renderer.setPixelRatio(ratio); renderer.setClearAlpha(0)
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: 0, pointerEvents: 'none', display: 'none' })
  hote.append(renderer.domElement)
  const feuille = maillage(12), dos = image(dessine({}, 1.5), true)
  // Mêmes couleurs que l'écran quand la feuille est à plat ; en se courbant, elle prend l'ombre.
  const matiere = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { face: { value: null }, dos: { value: dos }, ombre: { value: new THREE.Vector4() }, relief: { value: 0 } },
    vertexShader: 'attribute vec3 pli; varying vec2 p; varying vec3 n, d; void main() { p = uv; d = pli; n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D face, dos; uniform vec4 ombre; uniform float relief; varying vec2 p; varying vec3 n, d;
      void main() {
        vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.), encre = texture2D(face, p).rgb;
        vec3 papier = gl_FrontFacing ? encre : texture2D(dos, vec2(1. - p.x, p.y)).rgb * mix(vec3(1.), encre, .22); // l'encre se devine au dos
        float jour = dot(N, normalize(vec3(-.42, .5, .76))), nuit = mix(.62 * max(0., .757 - jour), 1.02 * max(0., .87 - jour), relief);
        if (gl_FrontFacing) { // sous le coin qui se rabat
          vec2 o = d.z > 0. ? ombre.xy : ombre.zw;
          nuit += .26 * o.x * exp(-d.x / .13) + .26 * o.y * exp(-d.y / .13);
        }
        gl_FragColor = vec4(papier * mix(vec3(1.), vec3(.50, .47, .56), min(1., nuit)), 1.);
      }`,
  })
  const obj = new THREE.Mesh(feuille.geo, matiere)
  obj.frustumCulled = false
  scene.add(obj)
  renderer.compile(scene, new THREE.PerspectiveCamera()) // prête avant le premier pli
  let actif = false, libere = false, boucle = 0
  // La caméra de la scène, élargie à tout l'écran : la feuille et l'avion sont exactement au même endroit dans les deux.
  // Sans scène (la boîte à lettres) : une caméra à nous.
  const large = new THREE.PerspectiveCamera(), seule = new THREE.PerspectiveCamera(36, 1, .1, 50), S = new THREE.Matrix4()
  large.matrixAutoUpdate = large.matrixWorldAutoUpdate = false
  let vue = null // { camera, renderer } de la scène
  function vise() {
    const h = hote.getBoundingClientRect(), r = (vue?.renderer.domElement ?? hote).getBoundingClientRect(), c = vue?.camera ?? seule
    if (!vue) { seule.aspect = h.width / h.height; seule.updateProjectionMatrix() }
    c.updateMatrixWorld()
    S.set(r.width / h.width, 0, 0, (2 * (r.left - h.left) + r.width) / h.width - 1, 0, r.height / h.height, 0, 1 - (2 * (r.top - h.top) + r.height) / h.height, 0, 0, 1, 0, 0, 0, 0, 1)
    large.projectionMatrix.multiplyMatrices(S, c.projectionMatrix); large.projectionMatrixInverse.copy(large.projectionMatrix).invert()
    large.matrixWorld.copy(c.matrixWorld); large.matrixWorldInverse.copy(c.matrixWorldInverse)
  }
  const q0 = new THREE.Quaternion(), p0 = new THREE.Vector3()
  let distance = 1
  function devantNous(rect) { // là où la feuille a exactement la taille et la place du papier de l'écran
    vise()
    const h = hote.getBoundingClientRect()
    distance = W * h.height * large.projectionMatrix.elements[5] / (2 * rect.width)
    p0.set((rect.left + rect.width / 2 - h.left) / h.width * 2 - 1, 1 - (rect.top + rect.height / 2 - h.top) / h.height * 2, .5).applyMatrix4(large.projectionMatrixInverse)
    p0.multiplyScalar(-distance / p0.z).applyMatrix4(large.matrixWorld); q0.setFromRotationMatrix(large.matrixWorld)
  }
  function anime(image) { // une seule animation à la fois ; image(secondes) rend vrai quand elle est finie
    cancelAnimationFrame(boucle)
    return new Promise(fini => {
      let t0 = null
      const suite = ms => {
        if (libere) return
        t0 ??= ms
        if (image((ms - t0) / 1000)) fini(); else boucle = requestAnimationFrame(suite)
      }
      boucle = requestAnimationFrame(suite)
    })
  }
  const rend = () => renderer.render(scene, large)
  function montre(lettre, plis) {
    Object.assign(renderer.domElement.style, { transition: '', transform: '', opacity: 1 })
    matiere.uniforms.relief.value = 0
    matiere.uniforms.face.value?.dispose()
    matiere.uniforms.face.value = image(dessine(lettre, 3, plis), true)
    renderer.setSize(hote.clientWidth, hote.clientHeight)
    actif = true
    renderer.domElement.style.display = 'block'
  }
  function plie(droite, gauche) {
    feuille.plie(droite, gauche)
    const o = k => Math.sin(Math.PI * k) * .9 + .1 * k
    matiere.uniforms.ombre.value.set(o(droite.a), o(droite.b), o(gauche.a), o(gauche.b))
  }
  const cache = () => { actif = false; cancelAnimationFrame(boucle); renderer.domElement.style.display = 'none' }
  // Le ciel du voyage, préparé au premier envoi
  let ciel = null
  function prepareCiel() {
    nuages ??= []
    for (const [i, graine] of [7, 77, 777, 7777].entries()) nuages[i] ??= peinsNuage(graine)
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, .1, 200), avion = new THREE.Group()
    const fond = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } },
      vertexShader: 'varying float y; void main() { y = uv.y; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: 'uniform vec3 a, b, c; varying float y; void main() { gl_FragColor = vec4(y > .5 ? mix(b, a, smoothstep(.5, 1., y)) : mix(c, b, smoothstep(.12, .5, y)), 1.);\n#include <colorspace_fragment>\n}' }))
    fond.renderOrder = -10; fond.frustumCulled = false
    const blanc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true,
      uniforms: { c: { value: new THREE.Color() }, o: { value: 1 } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform vec3 c; uniform float o; void main() { gl_FragColor = vec4(c, o);\n#include <colorspace_fragment>\n}' }))
    blanc.renderOrder = 99; blanc.frustumCulled = false
    const forme = new THREE.PlaneGeometry(1.6, 1), liste = Array.from({ length: 52 }, (_, i) => {
      const m = new THREE.Mesh(forme, new THREE.MeshBasicMaterial({ map: nuages[i % 4], transparent: true, depthWrite: false })), a = (i * .618) % 1, mer = i % 5 < 3
      // Une mer de nuages dessous, quelques-uns sur les côtés ; le milieu reste libre pour l'avion
      m.userData = { x: mer ? -17 + 34 * a : (i % 2 ? 1 : -1) * (4.2 + 8 * a), y: mer ? -4.6 - 3.2 * ((i * .37) % 1) : -1.5 + 6 * ((i * .73) % 1), z: -((i * .381) % 1) * 84, t: mer ? 8 + 5 * a : 4 + 3.5 * a }
      if (i % 3 === 0) m.scale.x = -1
      s.add(m)
      return m
    })
    const filets = [-1, 1].map(cote => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([0, -H / 2, 0, 0, -H / 2 + .02, .014, 0, -H / 2 - 3.4, 0, 0, -H / 2 - 3.4, .014].map((v, i) => i % 3 ? v : cote * W * .33), 3))
      g.setAttribute('a', new THREE.Float32BufferAttribute([1, 1, 0, 0], 1)); g.setIndex([0, 1, 2, 1, 3, 2])
      const m = new THREE.Mesh(g, vent()); m.material.uniforms.force.value = .75; m.position.z = W * .13; avion.add(m)
      return m
    })
    s.add(fond, blanc, avion)
    return { s, cam, avion, fond, blanc, liste, filets }
  }
  return {
    /** La scène devant laquelle on se trouve ({ camera, renderer }), ou null. */
    regarde(m) { vue = m },
    /** Pendant qu'on écrit : les nuages se peignent un par un, puis tout part à la carte graphique (sinon l'image se fige au décollage). */
    async prepare() {
      if (ciel || libere) return
      const souffle = () => new Promise(r => setTimeout(r, 90))
      nuages ??= []
      for (const [i, graine] of [7, 77, 777, 7777].entries()) { nuages[i] ??= peinsNuage(graine); renderer.initTexture(nuages[i]); await souffle(); if (libere) return }
      ciel ??= prepareCiel()
      await prepareProgrammes(renderer, ciel.s, ciel.cam)
      if (!actif && !libere) { renderer.setSize(hote.clientWidth, hote.clientHeight); renderer.render(ciel.s, ciel.cam) } // une première image, cachée
    },
    /** La feuille écrite se plie devant nous. pret() : elle est dessinée, celle de l'écran peut s'effacer. Fini : un avion, en main. */
    plier({ lettre, rect, pret, son }) {
      montre(lettre, false)
      son?.('envelope', { delay: .05 })
      const vite = calme() ? 20 : 1, sons = [.6, 1.25, 1.8]
      let vues = 0
      return anime(s => {
        const u = s * vite
        devantNous(rect); tenue(obj, u, p0, q0, distance); plie(main(u, 0), main(u, .13)); rend()
        if (++vues === 3) pret?.()
        while (u > sons[0]) { sons.shift(); son?.('tile', { volume: .45, rate: 1.06 - .12 * sons.length }) }
        return u > MAINS + .22 && vues > 3
      })
    },
    /** L'avion en main : sa place dans la scène, pour la lui rendre. */
    enMain: () => ({ position: obj.position.clone(), quaternion: obj.quaternion.clone() }),
    /** La lettre s'ouvre et reste là, dépliée, le temps de la lire. rect() : la place de la feuille ; depuis : l'avion touché
     *  ({ position, quaternion, sens }), sinon elle monte du bas, déjà ouverte. pris() : la scène peut retirer le sien. */
    deplier({ lettre, rect, depuis, pris, son }) {
      montre(lettre, true)
      const doux = !calme(), VIENT = depuis && doux ? .85 : 0, sons = [1.8, 1.25, .6]
      let vues = 0, lue = null
      if (depuis) plie(PLIE, PLIE); else plie(rouvre(-1, 0), rouvre(-1, 0))
      return new Promise(fini => {
        anime(s => {
          devantNous(rect())
          if (++vues === 3) pris?.()
          if (s < VIENT) { // il décolle, fait un tonneau et vient dans notre main
            const e = lisse(s / VIENT)
            tenue(obj, MAINS + .1, p0, q0, distance)
            const pf = obj.position.clone(), qf = obj.quaternion.clone()
            obj.position.lerpVectors(depuis.position, pf, e); obj.position.y += .55 * Math.sin(Math.PI * e)
            obj.quaternion.slerpQuaternions(depuis.quaternion, qf, e).multiply(tour.setFromAxisAngle(HAUT, depuis.sens * 2 * Math.PI * (1 - e)))
            rend()
            return false
          }
          const u = depuis && doux ? MAINS + .1 - (s - VIENT) * 1.12 : -1, lu = 1 - entre(u, -.35, .75) // le même geste que plier, à l'envers
          tenue(obj, u, p0, q0, distance, lu); matiere.uniforms.relief.value = lu
          if (lue !== null && doux) obj.quaternion.multiply(tour.setFromEuler(euler.set(.012 * Math.sin((s - lue) * 1.1), .016 * Math.sin((s - lue) * .8), 0))) // tenue en main
          if (u < 0 && u > -1) { // à plat : la feuille retombe doucement
            const w = -u
            obj.quaternion.multiply(tour.setFromEuler(euler.set(.13 * Math.sin(w * 9) * Math.exp(-w * 5), 0, .03 * Math.sin(w * 7) * Math.exp(-w * 5))))
          }
          if (lue === null) plie(rouvre(u, 0), rouvre(u, .13))
          while (u < sons[0] && depuis && doux) { sons.shift(); son?.('tile', { volume: .45, rate: .7 + .12 * sons.length }) }
          rend()
          if (lue === null && u < -.55) { lue = s; fini() }
          return false // elle reste jusqu'à ce qu'on la referme (ranger, liberer)
        })
        if (!depuis && doux) renderer.domElement.animate([{ transform: 'translateY(70%) rotate(5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' })
      })
    },
    /** La lettre lue s'en va vers le bas. */
    ranger() {
      Object.assign(renderer.domElement.style, { transition: 'transform .4s ease-in, opacity .35s', transform: 'translateY(60%) rotate(4deg)', opacity: 0 })
      return new Promise(r => setTimeout(r, 420))
    },
    cache,
    /** On suit l'avion dans le ciel. proche() : tout est blanc, on change de maison dessous ; prête (promesse), le nuage s'efface. */
    async voyage({ lettre, nuit, proche }) {
      ciel ??= prepareCiel()
      montre(lettre, false)
      feuille.plie(PLIE, PLIE); matiere.uniforms.ombre.value.set(0, 0, 0, 0)
      const { s, cam, avion, fond, blanc, liste } = ciel, mood = moodOf('chat', nuit), toile = renderer.domElement, DUREE = calme() ? .7 : 2.9
      ;['a', 'b', 'c'].forEach((k, i) => fond.material.uniforms[k].value.set(mood.sky[i]))
      blanc.material.uniforms.c.value.set(nuit ? '#6f7fb4' : '#f4fafd')
      avion.add(obj); obj.position.set(0, 0, 0); obj.quaternion.identity()
      cam.aspect = hote.clientWidth / hote.clientHeight; cam.updateProjectionMatrix()
      toile.style.opacity = 0
      const a = new THREE.Vector3(), b = new THREE.Vector3(), rouli = new THREE.Quaternion()
      const ou = (t, v) => { // il entre par en bas, plane devant nous, puis file vers l'autre maison
        const e = lisse(t / .95), f = lisse((t - 1.95) / .95)
        return v.set(-1.3 * (1 - e) + .34 * Math.sin(t * 2.3) * e + .4 * f, -1.7 + 1.45 * e + .1 * Math.sin(t * 3.1) + .5 * f, -1.8 - 1.5 * e - 24 * f * f)
      }
      let arrive = false, clair = Infinity // clair : l'autre maison est prête
      avion.visible = !calme()
      await anime(t => {
        ou(t, a); ou(t + .02, b)
        avion.position.copy(a)
        const vx = (b.x - a.x) / .02, vy = (b.y - a.y) / .02
        avion.quaternion.copy(repere(v.set(vx * .13, vy * .1 + .8, -1), HAUT)).premultiply(rouli.setFromAxisAngle(axe.set(0, 0, 1), -vx * .42))
        for (const m of liste) {
          const u = m.userData, z = ((u.z + t * 30 + 84) % 84) - 80, loin = lisse((z + 80) / 22), pres = lisse((3 - z) / 5)
          m.position.set(u.x, u.y, z); m.scale.set(Math.sign(m.scale.x) * u.t, u.t, 1)
          m.material.opacity = .96 * loin * pres; m.material.color.set(nuit ? '#8492cc' : '#ffffff')
        }
        blanc.material.uniforms.o.value = Math.max(1 - lisse(t / .55), lisse((t - DUREE + .5) / .42))
        toile.style.opacity = Math.min(1, t / .3, 1 - (t - clair) / .55)
        renderer.render(s, cam)
        if (t > DUREE && !arrive) { arrive = true; Promise.resolve(proche()).finally(() => { clair = -1 }) }
        if (clair === -1) clair = t + .05
        return t > clair + .55
      })
      scene.add(obj); toile.style.opacity = 1; cache()
    },
    liberer() {
      libere = true; cancelAnimationFrame(boucle)
      feuille.geo.dispose(); dos.dispose(); matiere.uniforms.face.value?.dispose(); matiere.dispose()
      if (ciel) for (const s of [ciel.s, ciel.avion]) s.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
      for (const n of nuages ?? []) n?.dispose()
      nuages = null
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}

// Les mains : la droite plie un peu avant la gauche. t en secondes, de 0 (à plat) à MAINS (un avion).
const MAINS = 2.15
const main = (t, retard) => ({ a: entre(t, .12 + retard, .68 + retard), b: entre(t, .8 + retard, 1.3 + retard), corps: entre(t, 1.42, 1.86), aile: entre(t, 1.74, MAINS) })
// Dépliée, la feuille ne redevient jamais plate : à mesure qu'elle s'ouvre, le relief de ses plis apparaît.
const rouvre = (t, retard) => { const m = main(t, retard); return { ...m, vieux: 1 - Math.max(m.a, m.b) } }
const euler = new THREE.Euler(), tour = new THREE.Quaternion()
// La feuille se penche pour qu'on voie le papier se courber ; à la fin l'avion est tenu en main, le nez vers le décor.
// lu : dépliée, on la tient un peu de biais pour lire (0 à 1), sinon ses plis ne se verraient pas.
function tenue(obj, t, p0, q0, d, lu = 0) {
  const penche = entre(t, 0, .6), pret = entre(t, 1.5, MAINS + .1)
  euler.set(-.34 * penche - .78 * pret, .3 * Math.sin(Math.PI * borne(t / 1.5)) * (1 - pret) - .16 * pret, .1 * Math.sin(2 * Math.PI * borne(t / 1.6)) - .1 * pret)
  euler.x -= .3 * lu; euler.y += .2 * lu; euler.z -= .012 * lu
  obj.position.copy(p0); obj.quaternion.copy(q0).multiply(tour.setFromEuler(euler))
  obj.position.addScaledVector(v.set(0, 1, 0).applyQuaternion(q0), -.045 * d * pret)
}

// ---------- Le ciel d'une scène ----------
const HAUT = new THREE.Vector3(0, 1, 0), P = (x, y, z) => new THREE.Vector3(x, y, z)
function repere(dir, haut) { // nez vers dir, dessus vers haut
  const f = dir.clone().normalize(), r = new THREE.Vector3().crossVectors(f, haut).normalize(), u = new THREE.Vector3().crossVectors(r, f)
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, f, u))
}
// Par où l'on part et par où l'on arrive : au salon, la fenêtre qui s'ouvre (s : gauche ou droite) ; dehors, le ciel
const SORTIES = {
  chat: s => [P(-s * .5, 2.5, -1.2), P(s * 1.3, 2.35, -4), P(s * 2.12, 2.16, -6.84), P(s * 2.1, 2.5, -10), P(s * 1.4, 3.9, -16), P(-s * 1.5, 8, -28)],
  dehors: s => [P(-s * .3, 2.6, -2), P(s * 1.3, 3.6, -6), P(s * .8, 6.2, -13), P(-s * 2.2, 10, -24), P(-s * 4, 15, -38)],
}
const ENTREES = {
  chat: s => [P(-s * 1, 6, -25), P(s * 1.7, 3.3, -14), P(s * 2.1, 2.35, -9), P(s * 2.12, 2.16, -6.84), P(s * 1.85, 2.2, -4.6)],
  dehors: s => [P(-s * 3, 11, -26), P(s * 1.2, 6.4, -13), P(s * 1.8, 3.8, -5.5)],
}
const vent = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { force: { value: 0 } },
  vertexShader: 'attribute float a; varying float k; void main() { k = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float force; varying float k; void main() { gl_FragColor = vec4(1., 1., 1., force * k * k); }' })

// Tiré de l'id de la lettre : toujours la même place, la même fenêtre et le même vol, d'un écran à l'autre
const PLACES = new Map() // id → { x, z }
function hasard(id, k) { let h = 2166136261 ^ k; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296 }

export function creerCiel({ scene, camera, renderer, animal, guetter = () => false, panne = () => false, species, onPose, son, milieu = () => camera.position.x }) {
  const entree = ENTREES[species] ?? ENTREES.dehors, sortie = SORTIES[species] ?? SORTIES.dehors, avions = [], proj = new THREE.Vector3(), forme = maillage(1), dosLoin = image(dessine({}, 1))
  forme.plie(PLIE)
  let salle = null
  scene.traverse(o => { if (o.userData.room) salle ??= o })
  const tick0 = salle?.userData.tick
  if (salle) salle.userData.tick = t => { // la fenêtre s'ouvre devant l'avion
    tick0(t)
    for (const s of [-1, 1]) salle.userData.fenetres?.ouvre(s, avions.some(o => o.etat === 'vole' && o.fenetre === s && (o.atterrit ? o.obj.position.z < -4.4 : o.obj.position.z > -9)))
  }
  let suivi = null // l'avion que l'animal regarde ; posé, il le regarde encore un peu, puis passe au suivant
  function regards() {
    if (suivi?.etat === 'vole') return
    const a = avions.findLast(o => o.etat === 'vole')
    if (a && guetter(a.obj.position)) suivi = a
    else if (!a && suivi) { suivi = null; guetter(null) }
  }

  const ecran = p => { const r = renderer.domElement.getBoundingClientRect(); proj.copy(p).project(camera); return { x: r.left + (proj.x + 1) / 2 * r.width, y: r.top + (1 - proj.y) / 2 * r.height } }

  // Rien entre nous et cette place du sol : ni meuble dessus, ni plante devant
  const rayon = new THREE.Raycaster()
  function degage(x, z) {
    const pet = animal(), solides = []
    // Le décor ne répond pas au toucher (scenery) : on l'interroge directement. Ni l'animal, ni la lumière, ni les ombres.
    for (const o of scene.children) if (o !== pet && o.visible) o.traverseVisible(m => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && m.material && !m.material.transparent) solides.push(m) })
    for (const [dx, dz] of [[0, 0], [-.5, 0], [.5, 0], [0, .5]]) {
      v.set(x + dx, .12, z + dz).sub(camera.position); const loin = v.length(), touches = []
      rayon.set(camera.position, v.clone().normalize()); rayon.far = loin - .1
      for (const m of solides) { THREE.Mesh.prototype.raycast.call(m, rayon, touches); if (touches.length) return false }
    }
    return true
  }
  function placeLibre(id) { // au sol : visible, dégagée, loin de l'animal et des autres avions
    const pet = animal()?.position ?? P(0, 0, 0), places = [], h = renderer.domElement.clientHeight, m = margesDe(camera)
    const bas = Math.max(m.cotes ? -1 : -.62, auDessus(m, 54, h)) // ni sous l'indice et les jauges, ni sous la leçon
    for (let i = 0; i < 160; i++) {
      const x = milieu() - 2.2 + 4.4 * hasard(id, 2 * i), z = -.4 + 5.6 * hasard(id, 2 * i + 1)
      proj.set(x, 0, z).project(camera)
      if (Math.abs(proj.x) > largeurLibre(m, proj.y, h, .72) || proj.y < bas || (!m.cotes && proj.x > .3 && proj.y < -.3)) continue // ni sous les boutons
      const seul = Math.hypot(x - pet.x, z - pet.z) - .7 - (z < pet.z + .3 && Math.abs(x - pet.x) < 1.2 ? 1 : 0)
      const note = Math.min(seul, 1.6, ...avions.filter(a => a.but).map(a => Math.hypot(x - a.but.x, (z - a.but.z) * .8)))
      places.push({ note, x, z })
    }
    places.sort((a, b) => b.note - a.note)
    return places.slice(0, 14).find(p => degage(p.x, p.z)) ?? places[0] ?? { x: .6, z: 1.8 }
  }
  const fenetreEnVue = id => milieu() > .05 ? 1 : milieu() < -.05 ? -1 : hasard(id, 7) < .5 ? 1 : -1

  // ---------- Un avion ----------
  let n = 0
  function nouvel(lettre, etat) {
    const map = image(dessine(lettre, .8)), mat = (m, side) => new THREE.MeshLambertMaterial({ map: m, side, shadowSide: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .34 })
    const obj = new THREE.Group(), face = new THREE.Mesh(forme.geo, mat(map, THREE.FrontSide)), dos = new THREE.Mesh(forme.geo, mat(dosLoin, THREE.BackSide))
    face.castShadow = true; face.frustumCulled = dos.frustumCulled = false
    obj.name = 'avion'; obj.add(face, dos); scene.add(obj)
    const a = { lettre, obj, etat, n: n++, t0: null, libere() { obj.removeFromParent(); map.dispose(); face.material.dispose(); dos.material.dispose(); a.vent?.libere() } }
    avions.push(a)
    return a
  }
  // Un premier avion jamais montré : ses matières sont prêtes quand arrive la première lettre (sinon l'image se fige)
  const modele = nouvel({ id: -1 }, 'modele'); avions.pop()
  modele.obj.add(...[trainee()].flatMap(t => t.mailles)); modele.obj.position.y = -40
  renderer.compile(modele.obj, camera, scene)
  requestAnimationFrame(() => requestAnimationFrame(() => { modele.obj.visible = false }))
  const retire = a => { a.libere(); avions.splice(avions.indexOf(a), 1) }
  function trainee() { // un filet de vent derrière chaque aile
    const N = 22, bouts = [-1, 1].map(s => {
      const geo = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(N * 6), 3), index = []
      geo.setAttribute('position', place); geo.setAttribute('a', new THREE.Float32BufferAttribute(Array.from({ length: N * 2 }, (_, i) => 1 - (i >> 1) / (N - 1)), 1))
      for (let i = 0; i < N - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
      geo.setIndex(index)
      const m = new THREE.Mesh(geo, vent()); m.frustumCulled = false; scene.add(m)
      return { s, m, place, suite: [] }
    })
    return {
      mailles: bouts.map(b => b.m),
      suis(obj, force) {
        for (const b of bouts) {
          b.suite.unshift(v.set(b.s * W * .3, -H / 2, W * .13).applyQuaternion(obj.quaternion).add(obj.position).clone())
          b.suite.length = Math.min(b.suite.length, N)
          for (let i = 0; i < N; i++) { const p = b.suite[Math.min(i, b.suite.length - 1)], e = .011 * (1 - i / N); b.place.setXYZ(2 * i, p.x, p.y + e, p.z); b.place.setXYZ(2 * i + 1, p.x, p.y - e, p.z) }
          b.place.needsUpdate = true; b.m.material.uniforms.force.value = force
        }
      },
      libere() { for (const b of bouts) { b.m.removeFromParent(); b.m.geometry.dispose(); b.m.material.dispose() } },
    }
  }
  function voler(a, points, duree, fin, suite = {}) {
    Object.assign(a, { etat: 'vole', courbe: new THREE.CatmullRomCurve3(points, false, 'centripetal'), t0: null, duree, fin, depuis: null, roulis: 0, haut: HAUT.clone(), fenetre: 0, atterrit: false, vent: trainee() }, suite)
    a.courbe.arcLengthDivisions = 300
  }
  function pose(a, sonne = true) {
    a.vent?.libere(); a.vent = null
    Object.assign(a, { etat: 'sol', t0: null })
    a.obj.position.copy(a.but); a.obj.quaternion.copy(a.repos)
    if (sonne) { son?.('tile', { volume: .7 }); onPose?.(a) }
  }
  function prepare(lettre) {
    const a = nouvel(lettre, 'attend'), place = PLACES.get(lettre.id) ?? placeLibre(lettre.id), { x, z } = place, g = hasard(lettre.id, 1) < .5 ? 1 : -1
    PLACES.set(lettre.id, place)
    a.sens = g; a.dir = P(x * .4 - g * .9, 0, .8).normalize()
    a.repos = new THREE.Quaternion().setFromAxisAngle(a.dir, g * (.34 + .28 * hasard(lettre.id, 3))).multiply(repere(a.dir, HAUT))
    let y = 0; const pts = forme.geo.attributes.position
    for (let i = 0; i < pts.count; i++) y = Math.min(y, v.fromBufferAttribute(pts, i).applyQuaternion(a.repos).y)
    a.but = P(x, .004 - y, z)
    return a
  }

  // ---------- Chaque image ----------
  let boucle = 0, avant = performance.now()
  function tick(ms) {
    boucle = requestAnimationFrame(tick)
    const dt = Math.min(.05, (ms - avant) / 1000), t = ms / 1000, pet = animal()
    avant = ms
    let bouge = false
    regards()
    for (const a of [...avions]) {
      const o = a.obj
      a.t0 ??= t
      const k = Math.min(1, (t - a.t0) / (a.duree || 1))
      if (a.etat === 'vole') {
        bouge = true
        const s = a.atterrit ? 1 - (1 - k) ** 1.6 : .62 * k + .38 * k * k
        a.courbe.getPointAt(s, o.position)
        const dir = a.courbe.getTangentAt(Math.min(.999, s)), loin = a.courbe.getTangentAt(Math.min(1, s + .04))
        // Le dessus de l'avion suit le mouvement (un looping reste un looping), et revient vers le haut quand il vole à plat.
        a.haut.addScaledVector(dir, -a.haut.dot(dir)).addScaledVector(HAUT, Math.max(0, .75 - Math.abs(dir.y)) * dt * 6).normalize()
        const cale = a.fenetre ? borne(Math.abs(o.position.z + 6.84) / 1.6) : 1 // bien droit pour passer la fenêtre
        const vire = THREE.MathUtils.clamp((dir.x * loin.z - dir.z * loin.x) * 5, -.95, .95)
        a.roulis += (vire * cale + .1 * Math.sin(t * 3.1 + a.n) - a.roulis) * Math.min(1, dt * 5)
        const q = tour.setFromAxisAngle(axe.copy(dir).normalize(), a.roulis).multiply(repere(dir, a.haut))
        if (a.depuis) { const p = lisse(k / .16); q.slerpQuaternions(a.depuis, q.clone(), p) }
        if (a.atterrit) q.slerp(a.repos, lisse((s - .93) / .07))
        o.quaternion.copy(q)
        a.vent.suis(o, .5 * borne(k * 8) * borne((1 - k) * 5))
        if (k > .74 && a.loin) { const loin = a.loin; a.loin = null; loin() }
        if (k === 1) { const fin = a.fin; a.fin = null; fin?.() }
      } else if (a.etat === 'sol') {
        const saut = t - a.t0
        o.position.y = a.but.y + (saut < .5 && !a.deja ? .07 * Math.abs(Math.sin(saut * 12)) * (1 - saut * 2) : 0)
        bouge ||= saut < .6
        proj.copy(o.position).project(camera) // la vue suit l'animal : un courant d'air ramène l'avion qui sortirait de l'écran ou passerait sous un bouton ou la leçon (pas quand c'est nous qui bougeons la vue)
        const m = margesDe(camera), h = renderer.domElement.clientHeight, trop = Math.abs(proj.x) - largeurLibre(m, proj.y, h, .8), dessous = auDessus(m, 34, h) - proj.y
        if (trop > .01 && !panne()) { a.but.x -= Math.sign(proj.x) * Math.min(1, trop * 5) * 1.6 * dt; bouge = true }
        if (dessous > .01 && !panne()) { a.but.z -= Math.min(1, dessous * 5) * 1.6 * dt; bouge = true } // passé derrière la leçon : il remonte
        if (pet) { // l'animal le pousse en passant
          const dx = a.but.x - pet.position.x, dz = a.but.z - pet.position.z, d = Math.hypot(dx, dz) || 1
          if (d < .95) { const f = (.95 - d) * Math.min(1, dt * 9) / d; a.but.x += dx * f; a.but.z += dz * f; a.repos.premultiply(new THREE.Quaternion().setFromAxisAngle(HAUT, dt * .9)); bouge = true }
        }
        o.position.x = a.but.x; o.position.z = a.but.z; o.quaternion.copy(a.repos)
      } else if (a.etat === 'fond') { // lue : elle s'efface chez celui qui espionne
        o.scale.setScalar(1 - lisse(k)); o.position.y += dt * .5; bouge = true
        if (k === 1) retire(a)
      }
    }
    if (bouge) renderer.shadowMap.needsUpdate = true
  }
  boucle = requestAnimationFrame(tick)

  return {
    avions,
    /** On lance l'avion qu'on a en main (depuis) : par la fenêtre ou dans le ciel. Fini : on ne le voit presque plus. */
    lancer(lettre, depuis) {
      const a = nouvel(lettre, 'vole'), d = depuis.position, nez = new THREE.Vector3(0, 1, 0).applyQuaternion(depuis.quaternion)
      const x = camera.position.x, s = fenetreEnVue(lettre.id)
      a.obj.position.copy(d); a.obj.quaternion.copy(depuis.quaternion)
      son?.('throw')
      return new Promise(loin => voler(a, [d, d.clone().addScaledVector(nez, 1.1), P(x - s * .85, 2.4, .7), ...sortie(s)], calme() ? .4 : 3.4, () => retire(a), { depuis: a.obj.quaternion.clone(), fenetre: species === 'chat' ? s : 0, loin }))
    },
    /** Une lettre arrive : par la fenêtre ou du ciel, jusqu'au sol. */
    arriver(lettre) {
      if (calme()) { const a = this.poser(lettre); son?.('tile', { volume: .7 }); onPose?.(a); return a }
      const a = prepare(lettre), b = a.but, g = a.sens, dir = a.dir, large = 1.3 + .3 * hasard(lettre.id, 5), f = fenetreEnVue(lettre.id)
      voler(a, [...entree(f), P(-g * large * .3, 2.3, -.9), P(g * large, 1.95, .5), P(g * large * .55, 1.45, 2), P(b.x - dir.x * 1.5, .85, b.z - dir.z * 1.5 + .2), P(b.x - dir.x * .55, b.y + .07, b.z - dir.z * .55), b.clone()], 5.6, () => pose(a), { atterrit: true, fenetre: species === 'chat' ? f : 0 })
      return a
    },
    /** Une lettre déjà là quand on ouvre l'app. */
    poser(lettre) { const a = prepare(lettre); a.deja = true; pose(a, false); return a },
    sous(x, y) { // l'avion au sol sous le doigt (44 px autour)
      let mieux = null
      for (const a of avions) if (a.etat === 'sol') { const p = ecran(a.obj.position), d = Math.hypot(p.x - x, p.y - y); if (d < 44 && (!mieux || d < mieux.d)) mieux = { a, d } }
      return mieux?.a ?? null
    },
    /** Où il est, pour que le calque le reprenne exactement là. */
    prise: a => ({ position: a.obj.position.clone(), quaternion: a.obj.quaternion.clone(), sens: a.sens }),
    enlever(id) { const a = avions.find(o => o.lettre.id === id); if (a) retire(a) },
    disparait(id) { const a = avions.find(o => o.lettre.id === id); if (a) { a.vent?.libere(); a.vent = null; Object.assign(a, { etat: 'fond', t0: null, duree: .6, but: null }) } },
    arrete() { cancelAnimationFrame(boucle); if (salle) salle.userData.tick = tick0; if (suivi) guetter(null); modele.libere(); for (const a of [...avions]) retire(a); forme.geo.dispose(); dosLoin.dispose() },
  }
}
