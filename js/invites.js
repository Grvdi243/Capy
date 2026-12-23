// ============================================================
//  Les invités légendaires : Monsieur Racine, Madame Plume et ses cinq, Ananard, Trompinou, Madame Crochet et son fils Câlinou.
//  Choisis par Glady (design/invites/), fabriqués par tools/invites/fabrique.py (Blender) : public/models/invites/<nom>.glb,
//  hauteur 1, pieds au sol, face vers +z, os parallèles aux axes (rotation nulle = pose de départ).
//  invite(nom) → un groupe vide, tout de suite ; charge() le remplit (une fois) ; pret : on peut le montrer.
//  Leur caractère est ici (JEU) ; ce qu'ils font dans la pièce, dans js/folies.js et js/visiteurs.js.
// ============================================================
import * as THREE from "three";

export const FAMILLE = ["plume", "casserole", "bouee", "dodo", "bottes", "touffe", "ananard"]; // dans l'ordre de la file
/** Leur taille dans la pièce. */
export const TAILLES = { racine: 1.95, plume: 1.12, casserole: .7, bouee: .62, dodo: .62, bottes: .66, touffe: .74, ananard: .82 };
const sin = Math.sin, abs = Math.abs;

// Leurs textures gardent la lumière douce des images de départ : celle de la pièce ne fait que la compléter, sinon tout durcit
function matiere(m) {
  m.color.setScalar(.44); m.roughness = 1; m.metalness = 0; m.envMapIntensity = 0;
  m.emissive.setRGB(1, 1, 1); m.emissiveMap = m.map; m.emissiveIntensity = JOUR;
}
const JOUR = .5;
/** Le jour ou la nuit de la pièce, avant qu'il n'entre. */
export function eclaire(g, nuit) {
  g.traverse(o => { if (o.isSkinnedMesh) { o.material.emissive.setRGB(...(nuit ? [.62, .66, .92] : [1, 1, 1])); o.material.emissiveIntensity = nuit ? .3 : JOUR; } });
}

export function invite(nom) {
  const g = new THREE.Group(), os = {};
  g.visible = false;
  let demande = null;
  g.userData = {
    nom, os, pret: false,
    charge(prepare) {
      return demande ??= import("./models3d.js").then(({ cloneModel }) => cloneModel(`invites/${nom}.glb`)).then(async m => {
        m.traverse(o => {
          if (o.isBone) { os[o.name] = o; o.rotation.order = "YXZ"; o.userData.repos = o.position.clone(); }
          if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; matiere(o.material); }
        });
        g.scale.setScalar(TAILLES[nom] ?? 1);
        g.add(m);
        await prepare?.(g);
        g.userData.pret = true;
      }).catch(() => { demande = null; }); // hors ligne : on réessaiera, un autre coup de folie sera tiré
    },
  };
  return g;
}

/** Remet tous ses os à la pose de départ, puis applique { os: [x, y, z] } (radians). */
export function pose(g, angles) {
  const { os } = g.userData;
  for (const k in os) { const a = angles[k]; if (a) os[k].rotation.set(a[0], a[1], a[2]); else os[k].rotation.set(0, 0, 0); os[k].scale.setScalar(1); os[k].position.copy(os[k].userData.repos); }
}

/** La marche de chacun : f, la phase du pas ; k, son ampleur (0 : à l'arrêt) ; t, le temps qui passe (ce qui bouge même arrêté). */
const JEU = {
  plume: (f, k, t) => ({ a: { corps: [0, 0, .06 * k * sin(f)], cou: [.12 * k * sin(2 * f), 0, 0], tete: [-.1 - .12 * k * sin(2 * f), .5, .05 * sin(t * 1.3)], queue: [0, .25 * k * sin(f), 0], aile_g: [0, 0, .07 * k * sin(2 * f)], aile_d: [0, 0, -.07 * k * sin(2 * f)] }, pas: .55 }), // la tête haute, tournée vers nous : elle nous juge
  casserole: (f, k) => ({ a: { corps: [0, 0, .12 * k * sin(f)], tete: [.1, 0, -.1 * k * sin(f)], casserole: [.12 * k * sin(2 * f + .6), 0, .16 * k * sin(f + .8)], aile_g: [0, 0, .5 * k], aile_d: [0, 0, -.5 * k] }, pas: .75, pan: .035 * k * abs(sin(f + .5)) }),
  bouee: (f, k, t) => ({ a: { corps: [0, 0, .1 * k * sin(f)], tete: [0, .12 * sin(t * 1.1), -.08 * k * sin(f)], bouee: [.16 * k * sin(f * .5), 0, .16 * k * Math.cos(f * .5)] }, pas: .7 }),
  dodo: (f, k, t) => ({ a: { corps: [.05, 0, .2 * sin(t * 1.9)], tete: [.28 + .12 * sin(t * 1.9), 0, .24 * sin(t * 1.9 - .7)], couverture: [-.05 + .05 * sin(f), .1 * k * sin(f - 1), 0], aile_g: [0, 0, -.15], aile_d: [0, 0, .15] }, pas: .4, bulle: 1 + .38 * sin(t * 1.9 - .5) }),
  bottes: (f, k) => ({ a: { corps: [-.08 * k, 0, .15 * k * sin(f)], tete: [.05, 0, -.13 * k * sin(f)], aile_g: [0, 0, .75 * k + .15 * k * sin(2 * f)], aile_d: [0, 0, -.75 * k - .15 * k * sin(2 * f)] }, pas: 1 }), // chaque pas est une expédition
  touffe: (f, k, t) => ({ a: { corps: [-.06, 0, .08 * k * sin(f)], tete: [-.14, .3 * sin(t * .8), 0], huppe: [.09 * k * sin(2 * f - .9), 0, .13 * k * sin(f - .8)], queue: [0, .3 * k * sin(f), 0] }, pas: .7 }),                  // une star
  ananard: (f, k, t) => ({ a: { corps: [0, 0, .09 * k * sin(f)], tete: [0, 0, 0], feuilles: [.04 * sin(t * 21), 0, .06 * k * sin(f - .7) + .03 * sin(t * 17)] }, pas: .6 }),                                                            // raide, et ça tremble dans les feuilles
  racine: (f, k) => ({ a: { corps: [.07 * k, 0, .05 * k * sin(f)], tete: [.05 * k, 0, -.05 * k * sin(f)], bras_d: [.35 * k * sin(f), 0, 0], bras_g: [-.1 * k * sin(f), 0, 0] }, pas: .75 }),
};
/** Fait marcher (ou attendre) un invité ; plus : des angles à ajouter ({ os: [x, y, z] }). */
export function marche(g, f, k, t, plus = {}) {
  const { nom, os, pret } = g.userData;
  if (!pret) return;
  const j = JEU[nom](f, k, t), a = { ...j.a, jambe_d: [j.pas * k * sin(f), 0, 0], jambe_g: [-j.pas * k * sin(f), 0, 0] };
  for (const o in plus) a[o] = (a[o] ?? [0, 0, 0]).map((x, i) => x + plus[o][i]);
  pose(g, a);
  if (j.pan) os.casserole.position.y += j.pan;       // la casserole saute à chaque pas
  if (j.bulle) os.bulle.scale.setScalar(j.bulle);    // la bulle gonfle quand il ronfle
}

/** Les doigts de Madame Crochet : 0 fermés sur lui, 1 grands ouverts. */
const DOIGTS = [0, 1, 2, 3].map(i => { const a = Math.PI / 4 + i * Math.PI / 2; return new THREE.Vector3(sin(a), 0, Math.cos(a)); }); // axe de chaque charnière
export function ouvreDoigts(g, k) {
  const { os, pret } = g.userData;
  if (pret) DOIGTS.forEach((axe, i) => { os[`doigt_${i}`].quaternion.setFromAxisAngle(axe, -.16 + .62 * k); os[`bout_${i}`].quaternion.setFromAxisAngle(axe, -.22 + .3 * k); });
}
/** Les bras de Câlinou : serre de 0 (grands ouverts) à 1 (autour de lui) ; agite : il gigote. */
export function brasCalinou(g, serre, agite, t) {
  const a = {};
  for (const [c, s] of [["g", 1], ["d", -1]]) {
    const v = agite * sin(t * 13 + (s > 0 ? 0 : 1.4));
    a[`bras_haut_${c}`] = [0, -s * 1.05 * serre, s * (-.75 * serre + .28 * v)];
    a[`main_haut_${c}`] = [0, -s * .55 * serre, s * (-.25 * serre + .3 * v)];
    a[`bras_bas_${c}`] = [0, -s * 1.0 * serre, s * (.05 * serre + .22 * v)];
    a[`main_bas_${c}`] = [0, -s * .8 * serre, s * (.2 * serre - .25 * v)];
  }
  return a;
}
