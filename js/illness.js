// ============================================================
//  Maladies : ce qu'on voit sur l'animal malade, et l'outil du soin (migration 024,
//  docs/superpowers/specs/2026-12-21-sante-maladies-design.md, « Comportement malade », « Soigner »).
//  createIllnessLook(kind, rig, species) → { group, tick(t) → { shiver }, dispose() }
//    Signes construits en code, accrochés à l'os de la tête (js/squelette.js : head, snout, headBox, cheek).
//    fever (fièvre) : joues rouges qui chauffent doucement, et de petits frissons (shiver de 0 à 1,
//    que js/animals.js applique au corps). Les autres sortes : un groupe vide pour l'instant.
//  createCureTool(kind) → THREE.Group : l'outil du soin, à glisser sur l'animal (pivot au pied).
//    Sirop (fièvre, et pour l'instant tout le reste) : flacon crème, bouchon tomate, étiquette forêt.
//  Le comportement (couché, gémit, le geste du soin, la guérison) est dans js/animals.js.
// ============================================================
import * as THREE from "three";

// Couleurs de global.css (la scène 3D ne lit pas le CSS)
const TOMATO = "#d9472f", ROSE = "#e2668d", CREAM = "#f6ead2", FOREST = "#1f5a44", SUN = "#f2b53c", INK = "#1c2a22";

// Petits frissons : une salve de 0,7 s toutes les 4 s environ (0 hors salve, jusqu'à 1 au milieu)
function shiverAt(t) {
  const p = (t % 4.3) / 0.7;
  return p < 1 ? Math.sin(p * Math.PI) : 0;
}

/**
 * @param {string} kind sorte de maladie (fever…)
 * @param {{ head: THREE.Object3D, snout: THREE.Vector3, cheek: THREE.Vector3, headBox: THREE.Box3 } | null} rig
 * @param {string} species
 */
export function createIllnessLook(kind, rig, species) {
  const group = new THREE.Group();
  group.name = `illness:${kind}:${species}`;
  const parts = [];
  if (kind === "fever" && rig) {
    // Joues : deux pastilles aplaties posées sur la surface du visage (rig.cheek), un peu enfoncées
    // (on voit une tache rose vif), tournées comme la joue (vers l'avant et le côté)
    const size = rig.headBox.getSize(new THREE.Vector3());
    const r = Math.min(size.x, size.y) * 0.13;
    const c = rig.cheek, mid = rig.headBox.getCenter(new THREE.Vector3());
    const mat = new THREE.MeshBasicMaterial({ color: ROSE, transparent: true, opacity: 0.9 });
    const geo = new THREE.SphereGeometry(r, 16, 12);
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(geo, mat);
      cheek.position.set(side * c.x, c.y, c.z);
      cheek.scale.set(1, 0.72, 0.45);
      cheek.rotation.y = side * Math.atan2(c.x, c.z - mid.z); // à plat sur la joue, tournée comme elle
      group.add(cheek);
    }
    parts.push({ mat, geo });
  }
  rig?.head.add(group);
  const glow = new THREE.Color(ROSE), hot = new THREE.Color(TOMATO);
  return {
    group,
    /** À chaque image : les joues chauffent et refroidissent ; renvoie l'intensité des frissons. */
    tick(t) {
      if (kind !== "fever") return { shiver: 0 };
      for (const { mat } of parts) mat.color.copy(glow).lerp(hot, 0.5 + 0.5 * Math.sin(t * 2.2));
      return { shiver: shiverAt(t) };
    },
    dispose() {
      group.removeFromParent();
      for (const { mat, geo } of parts) { mat.dispose(); geo.dispose(); }
    },
  };
}

/** L'outil du soin, pivot au pied, ~0,55 de haut. @param {string} kind */
export function createCureTool(kind) {
  const g = new THREE.Group();
  g.name = `cure:${kind}`;
  const lambert = color => new THREE.MeshLambertMaterial({ color });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.3, 24), lambert(CREAM));
  body.position.y = 0.15;
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert(CREAM));
  shoulder.position.y = 0.3;
  shoulder.scale.y = 0.55;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 16), lambert(CREAM));
  neck.position.y = 0.4;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 16), lambert(TOMATO));
  cap.position.y = 0.48;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.163, 0.15, 24, 1, true), lambert(FOREST));
  label.position.y = 0.15;
  // une croix moutarde sur l'étiquette, côté face
  const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.02), lambert(SUN));
  const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.02), lambert(SUN));
  crossA.position.set(0, 0.15, 0.165); crossB.position.set(0, 0.15, 0.165);
  // bord d'encre en bas et sous le bouchon (le style « autocollant » de l'app)
  const ring = (y, r) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 32), lambert(INK));
    m.rotation.x = Math.PI / 2; m.position.y = y; return m;
  };
  g.add(body, shoulder, neck, cap, label, crossA, crossB, ring(0.005, 0.16), ring(0.43, 0.08));
  return g;
}
