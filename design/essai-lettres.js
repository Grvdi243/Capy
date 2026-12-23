// ESSAI (à jeter ou à refaire proprement) : la lettre qui devient un avion en papier.
//   creerFeuille(texte, signature) : une vraie feuille, coupée le long de ses plis, qui se plie et se déplie (plie: 0 → 1).
//   creerCiel(hôte) : les avions d'une scène (partir, arriver, se poser, être touchés) par-dessus js/animals.js, sans le modifier.
import * as THREE from 'three'

// ---------- Le papier (mêmes mesures à l'écran et sur la texture : le passage de l'un à l'autre ne se voit pas) ----------
export const PAPIER = { w: 280, h: 364, gauche: 34, droite: 16, haut: 22, ligne: 32 }
const W = .92, H = W * PAPIER.h / PAPIER.w
export const tailleTexte = texte => texte.length <= 70 ? 30 : texte.length <= 150 ? 26 : 22

function dessine(texte, signature) {
  const k = 3, c = document.createElement('canvas')
  c.width = PAPIER.w * k; c.height = PAPIER.h * k
  const x = c.getContext('2d')
  x.scale(k, k)
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, PAPIER.w, PAPIER.h)
  x.fillStyle = '#ddceb3'
  for (let y = PAPIER.haut + PAPIER.ligne; y < PAPIER.h - 6; y += PAPIER.ligne) x.fillRect(0, y - 1, PAPIER.w, 1)
  x.fillStyle = '#f3b3a4'; x.fillRect(22, 0, 1.5, PAPIER.h)
  if (texte) {
    const t = tailleTexte(texte), large = PAPIER.w - PAPIER.gauche - PAPIER.droite
    x.fillStyle = '#17261f'; x.font = `500 ${t}px "Caveat Variable"`; x.textBaseline = 'alphabetic'
    let y = PAPIER.haut + PAPIER.ligne * .78
    for (const bloc of texte.split('\n')) {
      let l = ''
      for (const mot of bloc.split(' ')) {
        const essai = l ? `${l} ${mot}` : mot
        if (l && x.measureText(essai).width > large) { x.fillText(l, PAPIER.gauche, y); y += PAPIER.ligne; l = mot } else l = essai
      }
      x.fillText(l, PAPIER.gauche, y); y += PAPIER.ligne
    }
    x.fillStyle = '#17694f'; x.font = '600 28px "Caveat Variable"'; x.textAlign = 'right'
    x.fillText(signature, PAPIER.w - PAPIER.droite, PAPIER.h - 22)
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  return map
}
let dosCommun = null

// ---------- Les plis : on coupe la moitié droite de la feuille le long de chaque pli, comme en origami ----------
// Un point garde sa place sur la feuille (u) et sa place une fois plié à plat (p).
const NEZ = [0, H / 2]
const pli = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { a, d: [dx / l, dy / l] } }
const cote = (l, p) => l.d[0] * (p[1] - l.a[1]) - l.d[1] * (p[0] - l.a[0]) // > 0 : vers l'extérieur (à droite, on descend du nez)
const miroir = (l, p) => { const s = cote(l, p); return [p[0] + 2 * s * l.d[1], p[1] - 2 * s * l.d[0]] }
const bas = a => [Math.sin(a), H / 2 - Math.cos(a)]
const PLIS = [pli(NEZ, bas(Math.PI / 4)), pli(NEZ, bas(Math.PI / 8)), pli([W * .0065, H / 2], [W * .137, -H / 2])]

function coupe(poly, l) { // → [côté qui reste, côté qui tourne]
  const dedans = [], dehors = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], s = cote(l, p.p), r = cote(l, q.p)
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

const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
const v = new THREE.Vector3(), axe = new THREE.Vector3(), pivot = new THREE.Vector3()
const autour = (l, angle) => { axe.set(l.d[0], l.d[1], 0); pivot.set(l.a[0], l.a[1], 0); v.sub(pivot).applyAxisAngle(axe, angle).add(pivot) }

/** La feuille : nez vers +y, dessus vers +z. plie(0) : à plat, plie(1) : un avion. */
export function creerFeuille(texte, signature) {
  const coins = []
  for (const s of [1, -1]) for (const f of FACETTES) for (let i = 1; i < f.poly.length - 1; i++) {
    const t = [f.poly[0], f.poly[i], f.poly[i + 1]]
    for (const c of s > 0 ? t : t.reverse()) coins.push({ s, u: c.u, tourne: f.tourne })
  }
  const geo = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(coins.length * 3), 3)
  geo.setAttribute('position', place)
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(coins.flatMap(c => [c.s * c.u[0] / W + .5, c.u[1] / H + .5]), 2))
  const map = dessine(texte, signature)
  dosCommun ??= dessine('', '')
  const matiere = (m, side) => new THREE.MeshLambertMaterial({ map: m, side, shadowSide: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .16 })
  const face = new THREE.Mesh(geo, matiere(map, THREE.FrontSide)), dos = new THREE.Mesh(geo, matiere(dosCommun, THREE.BackSide))
  face.castShadow = true
  face.frustumCulled = dos.frustumCulled = false
  const obj = new THREE.Group()
  obj.add(face, dos)
  let etat = -1
  function plie(k) {
    if (k === etat) return
    etat = k
    const a1 = lisse(k / .3), a2 = lisse((k - .26) / .3), corps = lisse((k - .52) / .3) * 1.42, aile = lisse((k - .72) / .28) * 1.3
    coins.forEach((c, i) => {
      v.set(c.u[0], c.u[1], 0)
      if (c.tourne[0]) { autour(PLIS[0], a1 * 3.1); v.z += .0012 * a1 }
      if (c.tourne[1]) { autour(PLIS[1], a2 * 3.08); v.z += .0036 * a2 }
      if (c.tourne[2]) autour(PLIS[2], -aile)
      v.applyAxisAngle(axe.set(0, 1, 0), -corps) // les deux moitiés se referment vers le haut
      place.setXYZ(i, c.s * v.x, v.y, v.z)
    })
    place.needsUpdate = true
    geo.computeVertexNormals()
  }
  plie(0)
  return {
    obj, plie,
    /** Tout près de nous : par-dessus le décor, et plus claire pour être lue. */
    devant(oui) {
      for (const m of [face, dos]) { m.renderOrder = oui ? 999 : 0; m.material.transparent = oui; m.material.emissiveIntensity = oui ? .5 : .16; m.material.color.setScalar(oui ? .62 : 1); m.material.needsUpdate = true }
      face.onBeforeRender = oui ? r => r.clearDepth() : () => {}
    },
    /** Hauteur à laquelle poser l'objet pour que son point le plus bas touche le sol. */
    garde(q) { let y = Infinity; for (let i = 0; i < place.count; i++) y = Math.min(y, v.fromBufferAttribute(place, i).applyQuaternion(q).y); return -y },
    libere() { obj.removeFromParent(); geo.dispose(); map.dispose(); face.material.dispose(); dos.material.dispose() },
  }
}

// ---------- Le ciel d'une scène ----------
const HAUT = new THREE.Vector3(0, 1, 0)
function cap(dir, roulis = 0) { // nez vers dir, dessus vers le haut, penché de roulis
  const f = dir.clone().normalize(), r = new THREE.Vector3().crossVectors(f, HAUT).normalize()
  if (r.lengthSq() < .5) r.set(1, 0, 0)
  const u = new THREE.Vector3().crossVectors(r, f)
  return new THREE.Quaternion().setFromAxisAngle(f, roulis).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, f, u)))
}
const P = (x, y, z) => new THREE.Vector3(x, y, z)
// Par où l'on sort et l'on entre : la baie du salon la mieux en vue (s : gauche ou droite) ; dehors, le ciel
const ROUTES = {
  chat: { sort: s => [P(s * 1.7, 2.35, -3), P(s * 2.1, 2.6, -6.7), P(s * 2.1, 3, -11), P(s * 1.2, 4.6, -20), P(-s * 2, 9, -32)], entre: s => [P(-s * 1, 6.5, -24), P(s * 1.6, 3.6, -13), P(s * 2.1, 2.7, -6.7), P(s * 1.3, 2.6, -3)] },
  dehors: { sort: s => [P(s * 1.5, 2.7, -4), P(s * .8, 4.4, -11), P(-s * 2.2, 8, -22), P(-s * 4, 13, -36)], entre: s => [P(-s * 3, 11, -26), P(s * 1.2, 6.4, -13), P(s * 1.8, 3.8, -5.5)] },
}

export function creerCiel({ scene, camera, renderer, animal, species, onPose, son }) {
  const route = ROUTES[species] ?? ROUTES.dehors, avions = [], corps = new THREE.Vector3()
  const salle = scene.getObjectByProperty('type', 'Scene') && (() => { let g = null; scene.traverse(o => { if (o.userData.room) g ??= o }); return g })()
  if (salle) { // l'animal suit l'avion des yeux
    const tick = salle.userData.tick
    salle.userData.tick = t => { tick(t); const a = avions.find(o => o.etat === 'vole'); if (a) salle.userData.interest = a.f.obj.position }
  }
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Devant nous : à la distance où la feuille a exactement la taille du papier de l'écran (rect, en px)
  const q0 = new THREE.Quaternion(), p0 = new THREE.Vector3()
  function devantNous(rect) {
    const r = renderer.domElement.getBoundingClientRect(), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const d = W * r.height / (2 * tan * rect.width)
    p0.set(((rect.left + rect.width / 2 - r.left) / r.width * 2 - 1) * tan * d * camera.aspect, -((rect.top + rect.height / 2 - r.top) / r.height * 2 - 1) * tan * d, -d)
    camera.updateMatrixWorld()
    camera.localToWorld(p0); camera.getWorldQuaternion(q0)
  }
  const ecran = p => { const r = renderer.domElement.getBoundingClientRect(); corps.copy(p).project(camera); return { x: r.left + (corps.x + 1) / 2 * r.width, y: r.top + (1 - corps.y) / 2 * r.height } }

  const coteEnVue = () => camera.position.x > .05 ? 1 : camera.position.x < -.05 ? -1 : Math.random() < .5 ? 1 : -1

  // Une place au sol : visible, loin de l'animal et des autres avions
  function placeLibre() {
    const pet = animal()?.position ?? P(0, 0, 0)
    let mieux = null
    for (let i = 0; i < 160; i++) {
      const x = camera.position.x - 2.2 + 4.4 * Math.random(), z = -.4 + 5.8 * Math.random()
      corps.set(x, 0, z).project(camera)
      if (Math.abs(corps.x) > .72 || corps.y < -.6) continue
      const seul = Math.hypot(x - pet.x, z - pet.z) - .7 - (z < pet.z + .3 && Math.abs(x - pet.x) < 1.2 ? 1 : 0) // pas caché derrière lui
      const note = Math.min(seul, 1.6, ...avions.filter(a => a.but).map(a => Math.hypot(x - a.but.x, (z - a.but.z) * .8)))
      if (!mieux || note > mieux.note) mieux = { note, x, z }
    }
    return mieux ?? { x: 1, z: 1.5 }
  }

  function voler(a, points, duree, fin, { atterrit = false, depuis = null } = {}) {
    Object.assign(a, { etat: 'vole', courbe: new THREE.CatmullRomCurve3(points, false, 'centripetal'), t0: null, duree, fin, atterrit, depuis, roulis: 0 })
    a.courbe.arcLengthDivisions = 300
  }
  function pose(a) {
    const o = a.f.obj
    a.etat = 'sol'; a.t0 = null
    o.position.set(a.but.x, a.but.y, a.but.z); o.quaternion.copy(a.repos)
    son?.('tile', { volume: .7 }); onPose?.(a)
  }

  let image = 0, avant = performance.now()
  function tick(ms) {
    image = requestAnimationFrame(tick)
    const dt = Math.min(.05, (ms - avant) / 1000), t = ms / 1000, pet = animal()
    avant = ms
    let bouge = false
    for (const a of [...avions]) {
      const o = a.f.obj
      a.t0 ??= t
      const k = Math.min(1, (t - a.t0) / (a.duree || 1))
      if (a.etat === 'plie') { // la feuille devant nous se plie
        devantNous(a.rect())
        o.position.copy(p0); o.quaternion.copy(q0)
        a.f.plie(k)
        // une fois pliée, elle prend son élan : un petit recul
        const elan = lisse((k - .86) / .14)
        o.translateY(-.16 * elan)
        if (k === 1) { const fin = a.fin; a.fin = null; fin?.() }
      } else if (a.etat === 'vole') {
        bouge = true
        const s = a.atterrit ? 1 - (1 - k) ** 1.7 : k * k * .4 + k * .6 // il part vite, il se pose doucement
        a.courbe.getPointAt(s, o.position)
        const dir = a.courbe.getTangentAt(Math.min(.999, s)), loin = a.courbe.getTangentAt(Math.min(1, s + .04))
        const vire = THREE.MathUtils.clamp((dir.x * loin.z - dir.z * loin.x) * 5, -.9, .9)
        a.roulis += (vire + .1 * Math.sin(t * 3.1 + a.n) - a.roulis) * Math.min(1, dt * 4)
        const q = cap(dir, a.roulis)
        if (a.depuis) q.slerpQuaternions(a.depuis, q, lisse(k / .24))
        if (a.atterrit) q.slerp(a.repos, lisse((s - .93) / .07))
        o.quaternion.copy(q)
        if (a.devant && k > .3) { a.devant = false; a.f.devant(false) }
        if (k === 1) { const fin = a.fin; a.fin = null; fin?.() }
      } else if (a.etat === 'sol') {
        const saut = t - a.t0 // il rebondit un peu en touchant le sol
        o.position.y = a.but.y + (saut < .5 ? .07 * Math.abs(Math.sin(saut * 12)) * (1 - saut * 2) : 0)
        bouge ||= saut < .6
        // la vue suit l'animal : un courant d'air ramène l'avion qui sortirait de l'écran
        corps.copy(o.position).project(camera)
        if (Math.abs(corps.x) > .8) { a.but.x -= Math.sign(corps.x) * Math.min(1, (Math.abs(corps.x) - .8) * 5) * 1.6 * dt; bouge = true }
        if (pet) { // l'animal le pousse en passant
          const dx = a.but.x - pet.position.x, dz = a.but.z - pet.position.z, d = Math.hypot(dx, dz) || 1
          if (d < .95) { a.but.x += dx / d * (.95 - d) * Math.min(1, dt * 9); a.but.z += dz / d * (.95 - d) * Math.min(1, dt * 9); a.repos.premultiply(new THREE.Quaternion().setFromAxisAngle(HAUT, dt * .9)); bouge = true }
          o.position.x = a.but.x; o.position.z = a.but.z; o.quaternion.copy(a.repos)
        }
      } else if (a.etat === 'vient') { // touché : il s'envole vers nous et se déplie
        bouge = k < .5
        devantNous(a.rect())
        const e = lisse(k / .48)
        o.position.lerpVectors(a.d0, p0, e); o.position.y += .5 * Math.sin(Math.PI * e)
        o.quaternion.slerpQuaternions(a.q0, q0, e)
        if (!a.devant && k > .3) { a.devant = true; a.f.devant(true) }
        a.f.plie(1 - lisse((k - .42) / .56))
        if (!a.crisse && k > .42) { a.crisse = true; son?.('envelope') }
        if (k === 1) { const fin = a.fin; a.fin = null; fin?.() }
      }
    }
    if (bouge) renderer.shadowMap.needsUpdate = true
  }
  image = requestAnimationFrame(tick)

  let n = 0
  const nouvel = (texte, de, suite) => { const a = { f: creerFeuille(texte, de), texte, de, n: n++, ...suite }; avions.push(a); scene.add(a.f.obj); return a }
  const retire = a => { a.f.libere(); avions.splice(avions.indexOf(a), 1) }

  return {
    avions,
    /** La lettre écrite (rect : où est le papier à l'écran) se plie, puis s'en va par la fenêtre ou dans le ciel. */
    partir({ texte, de, rect, pret, envol, parti }) {
      const a = nouvel(texte, de, { etat: 'plie', rect, duree: calme ? .1 : 2.1, devant: true })
      a.f.devant(true)
      son?.('envelope', { delay: .1 })
      requestAnimationFrame(() => requestAnimationFrame(() => pret?.()))
      a.fin = () => {
        son?.('throw'); envol?.()
        const s = coteEnVue(), d = a.f.obj.position.clone(), h = P(0, 1, 0).applyQuaternion(q0)
        voler(a, [d, d.clone().addScaledVector(h, .5).add(P(-.12, 0, -.5)), P(-s * 1.2, 2.6, 1), P(-s * .6, 2.4, -1), ...route.sort(s)], calme ? .4 : 4.2, () => { retire(a); parti?.() }, { depuis: a.f.obj.quaternion.clone() })
      }
    },
    /** Une lettre arrive : du ciel jusqu'au sol. deja : elle attendait là avant qu'on ouvre l'app. */
    arriver({ texte, de, deja = false }) {
      const a = nouvel(texte, de, {}), { x, z } = placeLibre(), g = a.n % 2 ? 1 : -1
      a.f.plie(1)
      const dir = P(x * .4 - g * .9, 0, .8).normalize()
      a.repos = cap(dir, g * (.32 + .3 * Math.random()))
      a.but = P(x, a.f.garde(a.repos) + .004, z)
      if (deja || calme) { pose(a); return a }
      const b = a.but, large = 1.3 + .35 * Math.random()
      voler(a, [...route.entre(coteEnVue()), P(-g * large * .3, 2.35, -.9), P(g * large, 1.95, .5), P(g * large * .55, 1.45, 2), P(b.x - dir.x * 1.5, .85, b.z - dir.z * 1.5 + .2), P(b.x - dir.x * .55, b.y + .07, b.z - dir.z * .55), b.clone()], 5.4, () => pose(a), { atterrit: true })
      return a
    },
    /** L'avion au sol sous le doigt (grande zone : 44 px autour). */
    sous(x, y) {
      let mieux = null
      for (const a of avions) if (a.etat === 'sol') { const p = ecran(a.f.obj.position), d = Math.hypot(p.x - x, p.y - y); if (d < 44 && (!mieux || d < mieux.d)) mieux = { a, d } }
      return mieux?.a ?? null
    },
    ouvrir(a, rect, fini) {
      son?.('throw', { volume: .6 })
      Object.assign(a, { etat: 'vient', t0: null, duree: calme ? .1 : 2.5, rect, d0: a.f.obj.position.clone(), q0: a.f.obj.quaternion.clone(), crisse: false, fin: fini, but: null })
    },
    retire,
    ecran: a => ecran(a.f.obj.position),
    arrete() { cancelAnimationFrame(image) },
  }
}
