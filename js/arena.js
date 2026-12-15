// ============================================================
//  Le terrain du duel : les deux animaux tirent à la corde (Three.js).
//  API : createArena(container, { mine, theirs }) → { setTug, pull, finish, dispose }
//  - mine / theirs : { species, growth } (mon animal à gauche, le sien à droite)
//  - setTug(r) : r entre -1 et 1, positif = je mène (tout glisse de mon côté)
//  - pull("me" | "them") : un coup de corde (l'autre trébuche)
//  - finish("win" | "lose" | "draw") : le gagnant saute de joie, le perdant s'assoit
//  Le spectacle seulement : les points sont comptés par le serveur.
// ============================================================
import * as THREE from "three";
import { animalPath, placeModel, disposeScene } from "./models3d.js";

const flat = color => new THREE.MeshLambertMaterial({ color });
const ANIMAL_HEIGHT = 1.35; // taille sur le terrain (× croissance)

const SPACING = 1.8;   // distance de chaque animal au ruban
const SHIFT = 1.1;     // glissement maximal de l'ensemble vers un côté
const HALF_WIDTH = 4.4; // demi-largeur à garder visible (animaux reculés au maximum + queues)
const YANK = 0.45;     // durée d'un coup de corde (s)
const lerp = (a, b, t) => a + (b - a) * t;

export function createArena(container, { mine, theirs }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 4.2, 12);
  camera.lookAt(0, 0.7, 0);
  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x8a6a4e, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(3, 6, 5);
  scene.add(sun);

  // ---------- Terrain : herbe, ligne du milieu ----------
  const ground = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 18), flat(0x4c9a52));
  ground.position.set(0, -0.15, 4); // s'étend vers la caméra : l'herbe remplit le bas de l'image
  scene.add(ground);
  const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  midLine.position.y = 0.01;
  scene.add(midLine);

  // ---------- Les deux équipes : tout glisse ensemble (animaux + corde + ruban) ----------
  const team = new THREE.Group();
  scene.add(team);

  function player(who, side) { // side : -1 à gauche (moi), +1 à droite (l'autre)
    const holder = new THREE.Group(); // pivot aux pattes : recul, penché, saut
    team.add(holder);
    const a = { holder, side, mouth: null, body: null, pullAt: -10, stumbleAt: -10 };
    // Les modèles regardent vers +z : on les tourne face au ruban. Chargés à part (cache partagé).
    placeModel(animalPath(who.species), { height: ANIMAL_HEIGHT * who.growth }).then(body => {
      if (disposed) return;
      const box = body.userData.box;
      a.mouth = new THREE.Vector3(0, box.max.y * 0.6, box.max.z * 0.92); // le museau, à l'avant
      body.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      holder.add(body);
      a.body = body;
    });
    return a;
  }
  let disposed = false;
  const me = player(mine, -1);
  const them = player(theirs, 1);

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), flat(0xd9b27c));
  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), flat(0xd9472f));
  rope.visible = ribbon.visible = false; // jusqu'à l'arrivée des deux animaux
  team.add(rope, ribbon);

  // ---------- Taille ----------
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Distance juste suffisante pour voir HALF_WIDTH de chaque côté, quel que soit le format
    const tanX = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    camera.position.z = Math.max(8, HALF_WIDTH / tanX);
    camera.position.y = 1 + camera.position.z * 0.27;
    camera.lookAt(0, 0.7, 0);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---------- Animation ----------
  const clock = new THREE.Clock();
  let tug = 0;          // cible (-1..1)
  let shown = 0;        // position affichée (suit la cible en douceur)
  let result = null;    // fin du duel
  const mouthA = new THREE.Vector3(), mouthB = new THREE.Vector3(), dir = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const bump = (start, t) => { const p = t - start; return p >= 0 && p < YANK ? Math.sin((p / YANK) * Math.PI) : 0; };

  function animate(a, lead, t) { // lead > 0 : cet animal mène
    const yank = bump(a.pullAt, t);        // coup de corde : recule et se cabre
    const stumble = bump(a.stumbleAt, t);  // l'autre a tiré : trébuche vers l'avant
    const won = result && ((result === "win") === (a === me)) && result !== "draw";
    const lost = result && result !== "draw" && !won;

    let lean = 0.12 * lead + 0.35 * yank - 0.3 * stumble;
    let y = 0;
    if (won) { y = Math.abs(Math.sin(t * 6)) * 0.45; lean = 0.2; }
    else if (lost) { lean = -0.35; }                                     // assis, tête basse
    else if (lead < -0.05) y = Math.abs(Math.sin(t * 14)) * 0.04;        // pattes qui glissent
    a.holder.position.set(a.side * (SPACING + 0.35 * yank - 0.3 * stumble), y, 0);
    a.holder.rotation.z = lerp(a.holder.rotation.z, -a.side * lean, 0.25); // se pencher en arrière = vers son camp
    // Le gagnant se dandine, le perdant se tasse
    if (a.body) {
      a.body.rotation.x = won ? Math.sin(t * 8) * 0.12 : 0;
      a.body.scale.y = lerp(a.body.scale.y, lost ? 0.85 : 1, 0.1);
    }
  }

  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    const target = result === "win" ? 1 : result === "lose" ? -1 : result === "draw" ? 0 : tug;
    shown = lerp(shown, target, 0.06);
    team.position.x = -shown * SHIFT; // je mène → tout glisse vers la gauche (mon camp)
    animate(me, shown, t);
    animate(them, -shown, t);

    // Corde tendue d'un museau à l'autre, ruban au milieu (dès que les deux animaux sont là)
    if (!me.mouth || !them.mouth) { renderer.render(scene, camera); return; }
    rope.visible = ribbon.visible = true;
    me.body.localToWorld(mouthA.copy(me.mouth));
    them.body.localToWorld(mouthB.copy(them.mouth));
    team.worldToLocal(mouthA);
    team.worldToLocal(mouthB);
    dir.subVectors(mouthB, mouthA);
    rope.position.addVectors(mouthA, mouthB).multiplyScalar(0.5);
    rope.scale.set(1, dir.length(), 1);
    rope.quaternion.setFromUnitVectors(UP, dir.normalize());
    // Ruban au centre de l'équipe (sur la ligne à égalité), à la hauteur de la corde à cet endroit
    const k = Math.min(1, Math.max(0, -mouthA.x / (mouthB.x - mouthA.x)));
    ribbon.position.set(0, lerp(mouthA.y, mouthB.y, k) - 0.18, lerp(mouthA.z, mouthB.z, k));

    renderer.render(scene, camera);
  });

  return {
    setTug(r) { tug = Math.max(-1, Math.min(1, r)); },
    pull(side) {
      const t = clock.getElapsedTime();
      const [a, b] = side === "me" ? [me, them] : [them, me];
      a.pullAt = t;
      b.stumbleAt = t;
    },
    finish(r) { result = r; },
    // Libérer la scène : les téléphones limitent le nombre de contextes WebGL
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      disposeScene(scene); // les animaux viennent du cache partagé : ils ne sont pas libérés ici
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
