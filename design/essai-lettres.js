// ESSAI (à refaire proprement dans l'app) : la lettre qui devient un avion en papier.
//   creerCalque(hôte) : la feuille devant nous, sur son propre calque, aussi nette que l'écran ; elle se plie et se déplie.
//   creerCiel(moteur, calque) : les avions d'une scène (partir, arriver, se poser, être touchés), par-dessus js/animals.js.
import * as THREE from 'three'

// ---------- Le papier : l'écran et la 3D le dessinent avec les mêmes mesures, le passage de l'un à l'autre ne se voit pas ----------
export const PAPIER = { w: 300, h: 400, gauche: 40, droite: 16, base: 47, ligne: 30, lignes: 10 }
export const POLICES = {
  aurore: { nom: 'La Belle Aurore', tailles: [29, 25, 22], signe: 31 },
  pomme: { nom: 'Homemade Apple', tailles: [20, 18, 16], signe: 21 },
  sacramento: { nom: 'Sacramento', tailles: [32, 28, 25], signe: 34 },
}
const W = .92, H = W * PAPIER.h / PAPIER.w
export const taille = (texte, police) => POLICES[police].tailles[texte.length <= 60 ? 0 : texte.length <= 130 ? 1 : 2]
const fonte = (police, px) => `400 ${px}px "${POLICES[police].nom}", "Caveat Variable"`
const mesure = document.createElement('canvas').getContext('2d')
/** Du haut d'une ligne de texte (CSS, line-height: PAPIER.ligne) à sa ligne d'écriture. */
export function ligneDeBase(police, px) {
  mesure.font = fonte(police, px)
  const m = mesure.measureText('x')
  return (PAPIER.ligne - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent
}

/** La feuille dessinée. plis : elle a déjà voyagé, ses marques de pli restent. */
export function dessine({ texte = '', de = '', police = 'aurore' } = {}, k = 2, plis = false) {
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
  if (plis) {
    const trait = (x1, y1, x2, y2) => { for (const [d, coul] of [[0, '#7a6a4a30'], [1.1, '#ffffffc0']]) { x.strokeStyle = coul; x.lineWidth = 1.1; x.beginPath(); x.moveTo(x1 + d, y1); x.lineTo(x2 + d, y2); x.stroke() } }
    const m = w / 2, tan = Math.tan(Math.PI / 8)
    trait(m, 0, m, h)
    for (const s of [-1, 1]) { trait(m, 0, m + s * m, m); trait(m, 0, m + s * m, m / tan); trait(m + s * 2, 0, m + s * w * .137, h) }
  }
  if (texte) {
    const t = taille(texte, police), large = w - gauche - droite
    x.fillStyle = '#1b2f4b'; x.font = fonte(police, t); x.textBaseline = 'alphabetic'
    let y = base
    const ecris = l => { x.fillText(l, gauche, y); y += ligne }
    for (const bloc of texte.split('\n')) {
      let l = ''
      for (let mot of bloc.split(' ')) {
        const essai = l ? `${l} ${mot}` : mot
        if (x.measureText(essai).width <= large) { l = essai; continue }
        if (l) ecris(l)
        while (x.measureText(mot).width > large) { let n = mot.length; while (x.measureText(mot.slice(0, n)).width > large) n--; ecris(mot.slice(0, n)); mot = mot.slice(n) }
        l = mot
      }
      ecris(l)
    }
    x.font = fonte(police, POLICES[police].signe); x.textAlign = 'right'
    x.fillText(de, w - droite, h - 24)
  }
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
function pose3(tourne, m) { // un point de la moitié droite, pour l'état m : { a, b, corps, aile } de 0 à 1
  if (tourne[0]) enroule(PLIS[0], Math.PI * m.a, .0022 + .2 * (1 - m.a) ** 1.5)
  if (tourne[1]) enroule(PLIS[1], Math.PI * m.b, .0052 + .17 * (1 - m.b) ** 1.5)
  if (tourne[2] && m.aile) { const l = PLIS[2]; axe.set(l.d[0], l.d[1], 0); pivot.set(l.a[0], l.a[1], 0); v.sub(pivot).applyAxisAngle(axe, -1.3 * m.aile).add(pivot) }
  if (m.corps) v.applyAxisAngle(axe.set(0, 1, 0), -1.42 * m.corps)
}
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
    points.forEach((p, i) => { v.set(p.u[0], p.u[1], 0); pose3(p.tourne, p.s > 0 ? droite : gauche); place.setXYZ(i, p.s * v.x, v.y, v.z) })
    place.needsUpdate = true; geo.computeVertexNormals()
  } }
}

// ---------- Le calque : la feuille devant nous ----------
const image = (canvas, brut) => { const t = new THREE.CanvasTexture(canvas); if (brut) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter } else { t.colorSpace = THREE.SRGBColorSpace } t.anisotropy = 8; return t }

export function creerCalque(hote) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }), scene = new THREE.Scene(), ratio = Math.min(3, Math.max(2, devicePixelRatio))
  renderer.setPixelRatio(ratio); renderer.setClearAlpha(0)
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: 0, pointerEvents: 'none', display: 'none' })
  hote.append(renderer.domElement)
  const feuille = maillage(12), dos = image(dessine({}, 1.5), true)
  // Mêmes couleurs que l'écran quand la feuille est à plat ; en se courbant, elle prend l'ombre.
  const matiere = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { face: { value: null }, dos: { value: dos }, ombre: { value: new THREE.Vector4() } },
    vertexShader: 'attribute vec3 pli; varying vec2 p; varying vec3 n, d; void main() { p = uv; d = pli; n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D face, dos; uniform vec4 ombre; varying vec2 p; varying vec3 n, d;
      void main() {
        vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.), encre = texture2D(face, p).rgb;
        vec3 papier = gl_FrontFacing ? encre : texture2D(dos, vec2(1. - p.x, p.y)).rgb * mix(vec3(1.), encre, .09); // l'encre se devine au dos
        float jour = dot(N, normalize(vec3(-.42, .5, .76))), nuit = .62 * max(0., .757 - jour);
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
  let camera = null, actif = false
  return {
    obj, ratio,
    regarde(c) { camera = c },
    montre(lettre, plis) {
      matiere.uniforms.face.value?.dispose()
      matiere.uniforms.face.value = image(dessine(lettre, ratio, plis), true)
      renderer.setSize(hote.clientWidth, hote.clientHeight)
      actif = true
      renderer.domElement.style.display = 'block'
    },
    plie(droite, gauche) {
      feuille.plie(droite, gauche)
      const o = k => Math.sin(Math.PI * k) * .9 + .1 * k
      matiere.uniforms.ombre.value.set(o(droite.a), o(droite.b), o(gauche.a), o(gauche.b))
    },
    rend() { if (actif && camera) renderer.render(scene, camera) },
    cache() { actif = false; renderer.domElement.style.display = 'none' },
  }
}

// Les mains : la droite plie un peu avant la gauche. t en secondes, de 0 (à plat) à MAINS (un avion).
const MAINS = 2.15
const main = (t, retard) => ({ a: entre(t, .12 + retard, .68 + retard), b: entre(t, .8 + retard, 1.3 + retard), corps: entre(t, 1.42, 1.86), aile: entre(t, 1.74, MAINS) })
const euler = new THREE.Euler(), tour = new THREE.Quaternion()
// La feuille se penche pour qu'on voie le papier se courber ; à la fin l'avion est tenu en main, le nez vers le décor.
function tenue(obj, t, p0, q0, d) {
  const penche = entre(t, 0, .6), pret = entre(t, 1.5, MAINS + .1)
  euler.set(-.34 * penche - .78 * pret, .3 * Math.sin(Math.PI * borne(t / 1.5)) * (1 - pret) - .16 * pret, .1 * Math.sin(2 * Math.PI * borne(t / 1.6)) - .1 * pret)
  obj.position.copy(p0); obj.quaternion.copy(q0).multiply(tour.setFromEuler(euler))
  obj.position.addScaledVector(v.set(0, 1, 0).applyQuaternion(q0), -.045 * d * pret)
}

// ---------- Le ciel d'une scène ----------
const HAUT = new THREE.Vector3(0, 1, 0), P = (x, y, z) => new THREE.Vector3(x, y, z)
function repere(dir, haut) { // nez vers dir, dessus vers haut
  const f = dir.clone().normalize(), r = new THREE.Vector3().crossVectors(f, haut).normalize(), u = new THREE.Vector3().crossVectors(r, f)
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, f, u))
}
// Par où l'on entre : au salon, la fenêtre qui s'ouvre (s : gauche ou droite) ; dehors, le ciel
const ENTREES = {
  chat: s => [P(-s * 1, 6, -25), P(s * 1.7, 3.3, -14), P(s * 2.1, 2.35, -9), P(s * 2.12, 2.16, -6.84), P(s * 1.85, 2.2, -4.6)],
  dehors: s => [P(-s * 3, 11, -26), P(s * 1.2, 6.4, -13), P(s * 1.8, 3.8, -5.5)],
}
const vent = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { force: { value: 0 } },
  vertexShader: 'attribute float a; varying float k; void main() { k = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float force; varying float k; void main() { gl_FragColor = vec4(1., 1., 1., force * k * k); }' })

export function creerCiel({ scene, camera, renderer, animal, species, calque, onPose, son }) {
  const entree = ENTREES[species] ?? ENTREES.dehors, avions = [], proj = new THREE.Vector3(), forme = maillage(1), dosLoin = image(dessine({}, 1))
  forme.plie(PLIE)
  calque.regarde(camera)
  let salle = null
  scene.traverse(o => { if (o.userData.room) salle ??= o })
  const tick0 = salle?.userData.tick
  if (salle) salle.userData.tick = t => { // l'animal suit l'avion des yeux, la fenêtre s'ouvre devant lui
    tick0(t)
    const a = avions.find(o => o.etat === 'vole')
    if (a) salle.userData.interest = a.obj.position
    for (const s of [-1, 1]) salle.userData.fenetres?.ouvre(s, avions.some(o => o.etat === 'vole' && o.fenetre === s && o.obj.position.z < -4.4))
  }
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches

  const q0 = new THREE.Quaternion(), p0 = new THREE.Vector3()
  let distance = 1
  function devantNous(rect) { // là où la feuille a exactement la taille et la place du papier de l'écran
    const r = renderer.domElement.getBoundingClientRect()
    distance = W * r.height * camera.projectionMatrix.elements[5] / (2 * rect.width)
    p0.set((rect.left + rect.width / 2 - r.left) / r.width * 2 - 1, 1 - (rect.top + rect.height / 2 - r.top) / r.height * 2, .5).applyMatrix4(camera.projectionMatrixInverse)
    p0.multiplyScalar(-distance / p0.z)
    camera.updateMatrixWorld(); camera.localToWorld(p0); camera.getWorldQuaternion(q0)
  }
  const ecran = p => { const r = renderer.domElement.getBoundingClientRect(); proj.copy(p).project(camera); return { x: r.left + (proj.x + 1) / 2 * r.width, y: r.top + (1 - proj.y) / 2 * r.height } }

  function placeLibre() { // au sol : visible, loin de l'animal et des autres avions
    const pet = animal()?.position ?? P(0, 0, 0)
    let mieux = null
    for (let i = 0; i < 160; i++) {
      const x = camera.position.x - 2.2 + 4.4 * Math.random(), z = -.4 + 5.6 * Math.random()
      proj.set(x, 0, z).project(camera)
      if (Math.abs(proj.x) > .72 || proj.y < -.62 || (proj.x > .3 && proj.y < -.3)) continue // ni sous les boutons
      const seul = Math.hypot(x - pet.x, z - pet.z) - .7 - (z < pet.z + .3 && Math.abs(x - pet.x) < 1.2 ? 1 : 0)
      const note = Math.min(seul, 1.6, ...avions.filter(a => a.but).map(a => Math.hypot(x - a.but.x, (z - a.but.z) * .8)))
      if (!mieux || note > mieux.note) mieux = { note, x, z }
    }
    return mieux ?? { x: .6, z: 1.8 }
  }
  const fenetreEnVue = () => camera.position.x > .05 ? 1 : camera.position.x < -.05 ? -1 : Math.random() < .5 ? 1 : -1

  // ---------- Un avion ----------
  let n = 0
  function nouvel(lettre, etat) {
    const map = image(dessine(lettre, 1.6)), mat = (m, side) => new THREE.MeshLambertMaterial({ map: m, side, shadowSide: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .16 })
    const obj = new THREE.Group(), face = new THREE.Mesh(forme.geo, mat(map, THREE.FrontSide)), dos = new THREE.Mesh(forme.geo, mat(dosLoin, THREE.BackSide))
    face.castShadow = true; face.frustumCulled = dos.frustumCulled = false
    obj.add(face, dos); scene.add(obj)
    const a = { lettre, obj, etat, n: n++, t0: null, libere() { obj.removeFromParent(); map.dispose(); face.material.dispose(); dos.material.dispose(); a.vent?.libere() } }
    avions.push(a)
    return a
  }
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
    const a = nouvel(lettre, 'attend'), { x, z } = lettre.place ??= placeLibre(), g = lettre.id % 2 ? 1 : -1
    a.sens = g; a.dir = P(x * .4 - g * .9, 0, .8).normalize()
    a.repos = new THREE.Quaternion().setFromAxisAngle(a.dir, g * (.34 + .28 * ((lettre.id * .37) % 1))).multiply(repere(a.dir, HAUT))
    let y = 0; const pts = forme.geo.attributes.position
    for (let i = 0; i < pts.count; i++) y = Math.min(y, v.fromBufferAttribute(pts, i).applyQuaternion(a.repos).y)
    a.but = P(x, .004 - y, z)
    return a
  }

  // ---------- Chaque image ----------
  let boucle = 0, avant = performance.now(), geste = null // geste : la feuille du calque { sens, lettre, rect, t0, … }
  function tick(ms) {
    boucle = requestAnimationFrame(tick)
    const dt = Math.min(.05, (ms - avant) / 1000), t = ms / 1000, pet = animal()
    avant = ms
    let bouge = false
    if (geste) {
      const g = geste
      g.t0 ??= t
      devantNous(g.rect())
      let u = (t - g.t0) * (calme ? 20 : 1)
      if (g.sens < 0) u = MAINS + .1 - u * 1.12 // on déplie : le même geste, à l'envers
      tenue(calque.obj, u, p0, q0, distance)
      if (g.sens < 0 && u < 0) { // à plat : la feuille retombe doucement
        const w = -u
        calque.obj.quaternion.multiply(tour.setFromEuler(euler.set(.13 * Math.sin(w * 9) * Math.exp(-w * 5), 0, .03 * Math.sin(w * 7) * Math.exp(-w * 5))))
      }
      calque.plie(main(u, 0), main(u, .13))
      for (const [i, quand] of [.6, 1.25, 1.8].entries()) if (!g.sons[i] && (g.sens > 0 ? u > quand : u < quand)) { g.sons[i] = true; son?.('tile', { volume: .45, rate: .7 + .12 * i }) }
      calque.rend()
      if (g.sens > 0 ? u > MAINS + .22 : u < (calme ? 0 : -.55)) { geste = null; g.fin() }
    }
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
        if (k === 1) { const fin = a.fin; a.fin = null; fin?.() }
      } else if (a.etat === 'sol') {
        const saut = t - a.t0
        o.position.y = a.but.y + (saut < .5 && !a.deja ? .07 * Math.abs(Math.sin(saut * 12)) * (1 - saut * 2) : 0)
        bouge ||= saut < .6
        proj.copy(o.position).project(camera) // la vue suit l'animal : un courant d'air ramène l'avion qui sortirait de l'écran
        if (Math.abs(proj.x) > .8) { a.but.x -= Math.sign(proj.x) * Math.min(1, (Math.abs(proj.x) - .8) * 5) * 1.6 * dt; bouge = true }
        if (pet) { // l'animal le pousse en passant
          const dx = a.but.x - pet.position.x, dz = a.but.z - pet.position.z, d = Math.hypot(dx, dz) || 1
          if (d < .95) { const f = (.95 - d) * Math.min(1, dt * 9) / d; a.but.x += dx * f; a.but.z += dz * f; a.repos.premultiply(new THREE.Quaternion().setFromAxisAngle(HAUT, dt * .9)); bouge = true }
        }
        o.position.x = a.but.x; o.position.z = a.but.z; o.quaternion.copy(a.repos)
      } else if (a.etat === 'vient') { // touché : il décolle, fait un tonneau et vient dans notre main
        bouge = true
        devantNous(a.rect())
        const e = lisse(k), d0 = a.d0, qa = a.q0
        tenue(o, MAINS + .1, p0, q0, distance)
        const pf = o.position.clone(), qf = o.quaternion.clone()
        o.position.lerpVectors(d0, pf, e); o.position.y += .55 * Math.sin(Math.PI * e)
        o.quaternion.slerpQuaternions(qa, qf, e).multiply(tour.setFromAxisAngle(HAUT, a.sens * 2 * Math.PI * (1 - e)))
        if (k === 1) { const fin = a.fin; a.fin = null; fin?.() }
      } else if (a.etat === 'fond') { // l'autre l'a ouverte : il s'efface
        o.scale.setScalar(1 - lisse(k)); o.position.y += dt * .5; bouge = true
        if (k === 1) retire(a)
      }
    }
    if (bouge) renderer.shadowMap.needsUpdate = true
  }
  boucle = requestAnimationFrame(tick)

  return {
    avions, salle: () => salle,
    /** La lettre écrite se plie devant nous, puis on la lance : elle remonte dans le ciel, par-dessus nous. */
    partir({ lettre, rect, pret, parti }) {
      calque.montre(lettre, false)
      son?.('envelope', { delay: .05 })
      geste = { sens: 1, rect, sons: [], fin() {
        const a = nouvel(lettre, 'vole'), d = calque.obj.position.clone(), nez = v.set(0, 1, 0).applyQuaternion(calque.obj.quaternion).clone(), x = camera.position.x
        a.obj.position.copy(d); a.obj.quaternion.copy(calque.obj.quaternion)
        son?.('throw')
        voler(a, [d, d.clone().addScaledVector(nez, 1.1), P(x - .85, 2.35, .6), P(x - .2, 2.55, -1.3), P(x + .9, 3.2, -1.5), P(x + .95, 4.4, .2), P(x + .3, 5.6, 3), P(x, 7, 8)], calme ? .4 : 2.6, () => { retire(a); parti?.() }, { depuis: a.obj.quaternion.clone() })
        requestAnimationFrame(() => calque.cache())
      } }
      // le papier de l'écran ne s'efface qu'une fois la feuille dessinée
      requestAnimationFrame(() => requestAnimationFrame(() => pret?.()))
    },
    /** Une lettre arrive : par la fenêtre ou du ciel, jusqu'au sol. */
    arriver(lettre) {
      if (calme) return this.poser(lettre)
      const a = prepare(lettre), b = a.but, g = a.sens, dir = a.dir, large = 1.3 + .3 * Math.random(), f = fenetreEnVue()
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
    ouvrir(a, rect, fini) {
      son?.('throw', { volume: .6 })
      Object.assign(a, { etat: 'vient', t0: null, duree: calme ? .1 : .85, rect, d0: a.obj.position.clone(), q0: a.obj.quaternion.clone(), but: null, fin() {
        calque.montre(a.lettre, true)
        son?.('envelope')
        geste = { sens: -1, rect, sons: [], fin: () => { fini(); requestAnimationFrame(() => requestAnimationFrame(() => calque.cache())) } }
        requestAnimationFrame(() => retire(a))
      } })
    },
    disparait(id) { const a = avions.find(o => o.lettre.id === id); if (a) { a.vent?.libere(); a.vent = null; Object.assign(a, { etat: 'fond', t0: null, duree: .6, but: null }) } },
    ecran: a => ecran(a.obj.position),
    arrete() { cancelAnimationFrame(boucle); calque.cache(); if (salle) salle.userData.tick = tick0; for (const a of [...avions]) retire(a); forme.geo.dispose(); dosLoin.dispose() },
  }
}
