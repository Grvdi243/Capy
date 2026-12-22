// ============================================================
//  Habiller un compagnon : vêtements et bijoux taillés dans Blender (tools/garderobe/), attachés à ses os.
//  penderie(group, rig, look) → { porte(ids), dispose } ; ids : js/catalog.js, un objet par emplacement (slot).
//   - chaque point du tissu suit les mêmes os que la peau dessous : il marche, s'assoit, dort habillé ;
//   - le chat et le lémur ont deux corps : les matières TenueAssis / TenueDebout suivent celui qu'on voit (rig.vetir) ;
//   - sous le tissu, la fourrure se couche ; son collier, sa fleur ou sa couverture d'origine laissent la place ;
//   - par-dessus un vêtement, colliers et broches avancent de l'épaisseur du tissu.
// ============================================================
import * as THREE from "three";
import { CATALOG } from "./catalog.js";
import { COMPAGNONS } from "./compagnons.js";
import { reflets } from "./matieres.js";
import { cloneModel, robePath } from "./models3d.js";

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
function origine(famille, os, y, H) {
  if (famille === "chat") return os === "poitrine" ? ["cou", "corps"] : null;
  if (famille !== "alpaga") return null;
  if (os === "tete" || os.startsWith("oreille")) return y > .76 * H ? ["tete"] : null; // la fleur
  return os === "bassin" || os === "poitrine" ? ["cou", "corps"] : null;
}
function retire(peau, famille, slots, H) {
  const g = peau.geometry, { position: P, skinIndex: I, skinWeight: W } = g.attributes, os = peau.skeleton.bones, cache = [];
  for (let i = 0; i < P.count; i++) {
    let k = 0; for (let e = 1; e < 4; e++) if (W.getComponent(i, e) > W.getComponent(i, k)) k = e;
    cache.push(origine(famille, os[I.getComponent(i, k)].name, P.getY(i), H)?.some(s => slots.has(s)) ?? false);
  }
  const garde = [], ix = g.index;
  for (let t = 0; t < ix.count; t += 3) if (!cache[ix.getX(t)]) garde.push(ix.getX(t), ix.getX(t + 1), ix.getX(t + 2));
  const n = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, a);
  n.setIndex(garde);
  return n;
}

// Où est le tissu : ses points rangés dans une grille, pour savoir vite ce qui passe au-dessus d'un poil
function grille(meshes, pas) {
  const cases = new Map(), cle = (x, y, z) => `${Math.floor(x / pas)},${Math.floor(y / pas)},${Math.floor(z / pas)}`;
  for (const m of meshes) {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { const p = V().fromBufferAttribute(P, i), k = cle(p.x, p.y, p.z); (cases.get(k) ?? cases.set(k, []).get(k)).push(p); }
  }
  const d = V();
  /** Hauteur libre sous le tissu au-dessus de p (normale n), Infinity à l'air libre. */
  return (p, n) => {
    let libre = Infinity;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++)
      for (const q of cases.get(cle(p.x + a * pas, p.y + b * pas, p.z + c * pas)) ?? []) {
        const h = d.subVectors(q, p).dot(n);
        if (h > -.15 * pas && d.lengthSq() - h * h < .3 * pas * pas) libre = Math.min(libre, Math.max(0, h));
      }
    return libre;
  };
}
// La même fourrure, couchée sous le tissu. Seul l'attribut des poils est recalculé, le reste est partagé.
function peigne(poil, libre) {
  const g = poil.geometry, instances = Boolean(g.attributes.racine), nom = instances ? "pointe" : "_poil";
  const P = instances ? g.attributes.racine : g.attributes.position, N = g.attributes.normal, Q = g.attributes[nom], out = new Float32Array(Q.count * 3), p = V(), n = V(), q = V();
  for (let i = 0; i < Q.count; i++) {
    q.fromBufferAttribute(Q, i); const l = q.length();
    if (l > 1e-5) { const h = libre(p.fromBufferAttribute(P, i), n.fromBufferAttribute(N, i).normalize()); if (h < l) q.multiplyScalar(Math.max(.02, .8 * h / l)); }
    q.toArray(out, i * 3);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = g.index; geo.instanceCount = g.instanceCount;
  for (const [k, a] of Object.entries(g.attributes)) if (k !== nom) geo.setAttribute(k, a);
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
  const H = c.tall / group.children[0].scale.y;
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
    const liste = ids.filter(id => CATALOG[id]?.look === look && CATALOG[id].slot);
    if (liste.join() === voulu) return;
    voulu = liste.join();
    const n = ++tour, modeles = await Promise.all(liste.map(id => cloneModel(robePath(id))));
    if (n !== tour) return;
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
      if (p.material.name === "Accessoires") { p.geometry = retire(p, c.famille, slots, H); aMoi.push(p.geometry); }
      const poils = p.userData.poils ?? [], silhouette = p.material.name;
      if (!poils.length || !tissu.length) continue;
      // Un corps assis ne se peigne que sous la version assise du vêtement
      const dessus = tissu.filter(m => !/Assis|Debout/.test(m.material.name) || silhouette === "Corps" || m.material.name.includes(silhouette));
      const libre = grille(dessus, .05 * H);
      for (const f of poils) { f.geometry = peigne(f, libre); aMoi.push(f.geometry); }
    }
    rig?.vetir(mis);
  }
  return { porte, dispose() { tour++; deshabille(); } };
}
