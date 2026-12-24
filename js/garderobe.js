// ============================================================
//  Habiller un compagnon : vêtements et bijoux taillés dans Blender (tools/garderobe/), attachés à ses os.
//  penderie(group, rig, look) → { porte(ids), dispose } ; ids : js/catalog.js, un objet par emplacement (slot).
//   - chaque point du tissu suit les mêmes os que la peau dessous : il marche, s'assoit, dort habillé ;
//   - le chat et le lémur ont deux corps : les matières TenueAssis / TenueDebout suivent celui qu'on voit (rig.vetir) ;
//   - sous le tissu, le corps s'amincit (sauf au bord) et la fourrure se couche : rien ne repasse devant quand il bouge ; son collier, sa fleur ou sa couverture d'origine laissent la place ;
//   - par-dessus un vêtement, colliers et broches avancent de l'épaisseur du tissu.
// ============================================================
import * as THREE from "three";
import { CATALOG } from "./catalog.js";
import { COMPAGNONS } from "./compagnons.js";
import { reflets } from "./matieres.js";
import { cloneModel, robePath } from "./models3d.js";

const MINCE = .034;     // de combien la peau rentre sous un vêtement, en hauteurs de l'animal
const OURLET = .09;     // sur quelle largeur, au bord du vêtement, elle rejoint sa place
const PROCHE = .045;    // un tissu plus loin que cela de la peau ne peut pas être traversé
const TISSU = .024;     // épaisseur d'un vêtement, en hauteurs de l'animal
const V = () => new THREE.Vector3();

/** Les matières cuites dans Blender reflètent le lieu (sans cela, l'or et l'argent seraient noirs). */
export function accorde(obj, species, force = .75) {
  obj.traverse(o => {
    for (const m of o.isMesh ? [o.material].flat() : []) {
      if (m.envMap || !m.isMeshStandardMaterial) continue;
      m.envMap = reflets(species, false); m.envMapIntensity = force; m.needsUpdate = true;
      if (m.transparent) m.depthWrite = false;
    }
  });
  return obj;
}

// Ce que l'animal porte d'origine (matière Accessoires) et l'emplacement qui le remplace
function origine(c, os, y, H) {
  if (c.famille === "chat") return os === "poitrine" ? ["cou", "corps"] : null;
  if (c.famille !== "alpaga") return null;
  // La fleur : celle de l'alpaga beige est au pied de l'oreille, là où pendent ses pompons
  if (os === "tete" || os.startsWith("oreille")) return y > .76 * H ? (c.look === "alpaga-beige" ? ["tete", "oreilles"] : ["tete"]) : null;
  return os === "bassin" || os === "poitrine" ? ["cou", "corps", "dos"] : null; // collier ou couverture (la couverture brodée se pose au même endroit)
}
function retire(peau, c, slots, H) {
  const g = peau.geometry, { position: P, skinIndex: I, skinWeight: W } = g.attributes, os = peau.skeleton.bones, cache = [];
  for (let i = 0; i < P.count; i++) {
    let k = 0; for (let e = 1; e < 4; e++) if (W.getComponent(i, e) > W.getComponent(i, k)) k = e;
    cache.push(origine(c, os[I.getComponent(i, k)].name, P.getY(i), H)?.some(s => slots.has(s)) ?? false);
  }
  // Un accessoire part en entier : dès qu'un quart de ses points est concerné, toute la pièce (les points qui se touchent) disparaît.
  // Sans cela, le bas de la fleur de l'alpaga noir restait sur son front sous un chapeau.
  const ix = g.index, chef = new Map(), de = new Uint32Array(P.count), parent = [];
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
    if (!chef.has(k)) { chef.set(k, parent.length); parent.push(parent.length); }
    de[i] = chef.get(k);
  }
  const racine = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let t = 0; t < ix.count; t += 3) { const a = racine(de[ix.getX(t)]); parent[racine(de[ix.getX(t + 1)])] = a; parent[racine(de[ix.getX(t + 2)])] = a; }
  const total = new Map(), touches = new Map();
  for (let i = 0; i < P.count; i++) { const r = racine(de[i]); total.set(r, (total.get(r) ?? 0) + 1); if (cache[i]) touches.set(r, (touches.get(r) ?? 0) + 1); }
  const garde = [];
  for (let t = 0; t < ix.count; t += 3) { const r = racine(de[ix.getX(t)]); if ((touches.get(r) ?? 0) < .25 * total.get(r)) garde.push(ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)); }
  const n = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, a);
  n.setIndex(garde);
  return n;
}

// Où est le tissu : ses points rangés dans une grille, pour savoir vite ce qui passe au-dessus d'un poil.
// Tout en tableaux de nombres : la fourrure pose ~100 000 fois la question, à chaque habit essayé.
function grille(meshes, pas) {
  const pts = [], A = V(), B = V(), C = V(), vus = new Set(), fin = .15 * pas;
  // Les points presque confondus (coutures, petits triangles) n'apprennent rien : un seul par dé de .15 pas
  const pose = (x, y, z) => { const k = (Math.floor(x / fin) + 4096) + 8192 * ((Math.floor(y / fin) + 4096) + 8192 * (Math.floor(z / fin) + 4096)); if (!vus.has(k)) { vus.add(k); pts.push(x, y, z); } };
  for (const m of meshes) {
    const P = m.geometry.attributes.position, ix = m.geometry.index;
    for (let i = 0; i < P.count; i++) pose(P.getX(i), P.getY(i), P.getZ(i));
    // Un grand triangle n'a rien entre ses coins : on y ajoute des points, sinon la fourrure le croit absent et le perce
    for (let t = 0; t < ix.count; t += 3) {
      A.fromBufferAttribute(P, ix.getX(t)); B.fromBufferAttribute(P, ix.getX(t + 1)); C.fromBufferAttribute(P, ix.getX(t + 2));
      const n = Math.min(12, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / (.4 * pas)));
      if (n > 1) for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
        const k = n - i - j; if (i === n || j === n || k === n) continue;
        pose((A.x * i + B.x * j + C.x * k) / n, (A.y * i + B.y * j + C.y * k) / n, (A.z * i + B.z * j + C.z * k) / n);
      }
    }
  }
  const bas = [Infinity, Infinity, Infinity], haut = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pts.length; i++) { const e = i % 3; if (pts[i] < bas[e]) bas[e] = pts[i]; if (pts[i] > haut[e]) haut[e] = pts[i]; }
  // Une case vide de marge de chaque côté : les voisines d'une case occupée existent toujours
  const [nx, ny, nz] = bas.map((b, e) => Math.floor((haut[e] - b) / pas) + 3), n = pts.length / 3;
  const cle = (x, y, z) => Math.floor((x - bas[0]) / pas) + 1 + nx * (Math.floor((y - bas[1]) / pas) + 1 + ny * (Math.floor((z - bas[2]) / pas) + 1));
  const debut = new Uint32Array(nx * ny * nz + 1), rang = new Float32Array(pts.length), ou = new Uint32Array(n);
  for (let i = 0; i < n; i++) debut[(ou[i] = cle(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2])) + 1]++;
  for (let i = 1; i < debut.length; i++) debut[i] += debut[i - 1];
  const libreA = debut.slice();
  for (let i = 0; i < n; i++) { const r = libreA[ou[i]]++ * 3; rang[r] = pts[i * 3]; rang[r + 1] = pts[i * 3 + 1]; rang[r + 2] = pts[i * 3 + 2]; }
  const fond = -.6 * pas, cote = .3 * pas * pas;
  /** Hauteur libre sous le tissu au-dessus de p (normale n), Infinity à l'air libre. */
  return (p, v) => {
    const X = Math.floor((p.x - bas[0]) / pas) + 1, Y = Math.floor((p.y - bas[1]) / pas) + 1, Z = Math.floor((p.z - bas[2]) / pas) + 1;
    if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) return Infinity;
    let libre = Infinity;
    const x0 = Math.max(0, X - 1), x1 = Math.min(nx - 1, X + 1);
    for (let z = Math.max(0, Z - 1); z <= Math.min(nz - 1, Z + 1); z++) for (let y = Math.max(0, Y - 1); y <= Math.min(ny - 1, Y + 1); y++) {
      const ligne = nx * (y + ny * z);  // les cases d'une ligne se suivent : un seul parcours
      for (let r = debut[ligne + x0] * 3, bout = debut[ligne + x1 + 1] * 3; r < bout; r += 3) {
        const dx = rang[r] - p.x, dy = rang[r + 1] - p.y, dz = rang[r + 2] - p.z, h = dx * v.x + dy * v.y + dz * v.z;
        if (h <= fond) continue;
        if (dx * dx + dy * dy + dz * dz - h * h < cote) libre = Math.min(libre, Math.max(0, h));
      }
    }
    return libre;
  };
}
// Ce qui est bien sous le tissu : 1, puis de moins en moins vers l'ourlet (0 au bord et à l'air libre).
// La distance à l'ourlet se mesure le long de la peau : le col reste au contact du cou.
// proche : au-delà, le tissu flotte (cape, col évasé) et rien ne peut le traverser.
function couverture(peau, libre, ourlet, proche) {
  const { position: P, normal: N } = peau.geometry.attributes, ix = peau.geometry.index, p = V(), n = V(), ids = new Map(), de = new Uint32Array(P.count), sous = [], lieu = [];
  for (let i = 0; i < P.count; i++) {   // les points dédoublés par les coutures de la texture ne font qu'un
    p.fromBufferAttribute(P, i); const k = `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)},${Math.round(p.z * 1e5)}`;
    if (!ids.has(k)) { ids.set(k, sous.length); lieu.push(p.clone()); sous.push(libre(p, n.fromBufferAttribute(N, i).normalize()) < proche ? 1 : 0); }
    de[i] = ids.get(k);
  }
  const voisins = sous.map(() => new Set());
  for (let t = 0; t < ix.count; t += 3) { const [a, b, c] = [de[ix.getX(t)], de[ix.getX(t + 1)], de[ix.getX(t + 2)]]; voisins[a].add(b).add(c); voisins[b].add(a).add(c); voisins[c].add(a).add(b); }
  // Un point voisin d'une zone visible ne bouge pas : il tirerait avec lui un triangle qu'on voit
  const loin = sous.map((v, i) => (v && [...voisins[i]].every(j => sous[j]) ? Infinity : 0));
  let file = loin.flatMap((d, i) => (d ? [] : [i]));
  while (file.length) {
    const suite = new Set();
    for (const i of file) for (const j of voisins[i]) { const d = loin[i] + lieu[i].distanceTo(lieu[j]); if (d < loin[j] - 1e-6 && d < 2 * ourlet) { loin[j] = d; suite.add(j); } }
    file = [...suite];
  }
  const c = loin.map(d => { const t = Math.min(1, d / ourlet); return t * t * (3 - 2 * t); });
  return Float32Array.from(de, k => c[k]);
}
// La peau rentre sous le vêtement : quand une patte se plie, elle ne repasse pas devant le tissu
function amincit(peau, couvert, d) {
  const g = peau.geometry, P = g.attributes.position.clone(), N = g.attributes.normal, p = V(), n = V();
  for (let i = 0; i < P.count; i++) if (couvert[i]) { p.fromBufferAttribute(P, i).addScaledVector(n.fromBufferAttribute(N, i).normalize(), -d * couvert[i]); P.setXYZ(i, p.x, p.y, p.z); }
  const geo = new THREE.BufferGeometry(); geo.index = g.index;
  for (const [k, a] of Object.entries(g.attributes)) geo.setAttribute(k, k === "position" ? P : a);
  return geo;
}
// La même fourrure, couchée sous le tissu. Seul l'attribut des poils est recalculé, le reste est partagé.
function peigne(poil, libre, peau) {
  const g = poil.geometry, instances = Boolean(g.attributes.racine), nom = instances ? "pointe" : "_poil";
  const P = instances ? g.attributes.racine : g.attributes.position, N = g.attributes.normal, Q = g.attributes[nom], out = new Float32Array(Q.count * 3), p = V(), n = V(), q = V();
  for (let i = 0; i < Q.count; i++) {
    q.fromBufferAttribute(Q, i); const l = q.length();
    if (l > 1e-5) { const h = libre(p.fromBufferAttribute(P, i), n.fromBufferAttribute(N, i).normalize()); if (h < l) q.multiplyScalar(Math.max(.02, .8 * h / l)); }
    q.toArray(out, i * 3);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = g.index; geo.instanceCount = g.instanceCount;
  geo.userData.total = g.userData.total;      // js/pelage.js dose le pelage d'après ce total : sans lui, plus un poil dès qu'il s'habille
  for (const [k, a] of Object.entries(g.attributes)) if (k !== nom) geo.setAttribute(k, a);
  if (!instances) geo.setAttribute("position", peau); // les couches de poils suivent la peau amincie
  geo.setAttribute(nom, instances ? new THREE.InstancedBufferAttribute(out, 3) : new THREE.BufferAttribute(out, 3));
  return geo;
}
// Un bijou passe par-dessus le vêtement : ses points s'écartent du corps
function avance(geo, d) {
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(V()), P = geo.attributes.position, out = P.clone(), p = V(), arriere = Math.min(c.z, geo.boundingBox.max.z - .12 * d / TISSU);
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const x = p.x, z = p.z - arriere, l = Math.hypot(x, z) || 1; out.setXYZ(i, p.x + d * x / l, p.y, p.z + d * z / l); }
  const g = new THREE.BufferGeometry(); g.index = geo.index;
  for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, k === "position" ? out : a);
  return g;
}

export function penderie(group, rig, look) {
  const c = COMPAGNONS[look], peaux = [];
  group.traverse(o => { if (o.isSkinnedMesh && !o.userData.pelage) peaux.push(o); });
  const corps = peaux[0], os = Object.fromEntries(corps.skeleton.bones.map(b => [b.name, b]));
  const H = (group.userData.box?.max.y ?? c.tall) / group.children[0].scale.y; // du modèle d'origine : l'habiller avant de lui donner son âge (rig.grandir)
  const nu = new Map();       // peau ou fourrure → sa géométrie d'origine
  for (const p of peaux) for (const m of [p, ...(p.userData.poils ?? [])]) nu.set(m, m.geometry);
  let mis = [], aMoi = [], tour = 0, voulu = "";

  function deshabille() {
    for (const m of mis) m.removeFromParent();
    for (const [m, g] of nu) m.geometry = g;
    for (const g of aMoi) g.dispose();
    mis = []; aMoi = [];
  }
  /** Porter exactement ces objets. Rien ne bouge à l'écran tant que tout n'est pas chargé. */
  async function porte(ids) {
    const demande = ids.filter(id => CATALOG[id]?.look === look && CATALOG[id].slot);
    if (demande.join() === voulu) return;
    voulu = demande.join();
    // Un habit qui ne se charge pas (réseau) n'empêche pas de mettre les autres ; il sera retenté la prochaine fois
    const n = ++tour, charges = await Promise.all(demande.map(id => cloneModel(robePath(id)).catch(() => null)));
    if (n !== tour) return;
    if (charges.includes(null)) voulu = null;
    const liste = demande.filter((_, i) => charges[i]), modeles = charges.filter(Boolean);
    deshabille();
    const slots = new Set(liste.map(id => CATALOG[id].slot)), tissu = [];
    modeles.forEach((modele, i) => {
      accorde(modele, c.species);
      const { slot } = CATALOG[liste[i]], pieces = [];
      modele.traverse(o => { if (o.isSkinnedMesh) pieces.push(o); });
      for (const s of pieces) {
        let geo = s.geometry;
        if (slots.has("corps") && ["cou", "broche"].includes(slot) && !CATALOG[liste[i]].cloth) { geo = avance(geo, TISSU * H); aMoi.push(geo); }
        const m = new THREE.SkinnedMesh(geo, s.material);
        m.bind(new THREE.Skeleton(s.skeleton.bones.map(b => os[b.name] ?? os.racine), s.skeleton.boneInverses), s.bindMatrix);
        m.frustumCulled = false; m.castShadow = !s.material.transparent; m.userData = { shared: true, poils: [], tenue: true };
        m.raycast = () => {};       // toucher le vêtement, c'est toucher l'animal dessous
        corps.parent.add(m); mis.push(m);
        if (CATALOG[liste[i]].cloth) tissu.push(m);
      }
    });
    for (const p of peaux) {
      if (p.material.name === "Accessoires") { p.geometry = retire(p, c, slots, H); aMoi.push(p.geometry); }
      // Pelage : le corps debout du chat ; yeux, museau et paupières ne bougent pas
      const poils = p.userData.poils ?? [], silhouette = p.material.name === "Pelage" ? "Debout" : p.material.name;
      if (!tissu.length || !/^(Corps|Assis|Debout)$/.test(silhouette)) continue;
      // Un corps assis ne se peigne que sous la version assise du vêtement
      const dessus = tissu.filter(m => !/Assis|Debout/.test(m.material.name) || silhouette === "Corps" || m.material.name.includes(silhouette));
      const libre = grille(dessus, .05 * H);
      const couvert = couverture(p, libre, OURLET * H, PROCHE * H);
      p.geometry = amincit(p, couvert, MINCE * H); aMoi.push(p.geometry);
      for (const f of poils) { f.geometry = peigne(f, libre, p.geometry.attributes.position); aMoi.push(f.geometry); }
      p.userData.couvert = couvert; // contrôle : design/apercu-compagnons.html?temoin=1
    }
    rig?.vetir(mis);
  }
  return { porte, dispose() { tour++; deshabille(); } };
}
