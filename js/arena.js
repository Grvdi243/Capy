// ============================================================
//  Le terrain du duel : les deux animaux tirent à la corde (Three.js).
//  API : createArena(container, { mine, theirs }) → { setTug, pull, finish, dispose }
//  - mine / theirs : { species, growth } (mon animal à gauche, le sien à droite)
//  - setTug(r) : r entre -1 et 1, positif = je mène (tout glisse de mon côté)
//  - pull("me" | "them") : un coup de corde (l'autre trébuche)
//  - finish("win" | "lose" | "draw") : le gagnant saute de joie, le perdant s'assoit (dans la boue)
//  Le spectacle seulement : les points sont comptés par le serveur.
//
//  Décor : le pré de js/rooms.js (createField : herbe, boue au milieu, arbres, collines, brume).
//  Caméra proche, qui suit le glissement de l'équipe : les animaux restent grands dans un cadre bas.
//  Corde : une suite de petits tronçons torsadés le long d'une courbe qui se creuse quand elle est
//  lâche et se tend quand on tire ; un bout traîne au sol derrière chaque animal ; foulard rouge au milieu.
// ============================================================
import * as THREE from "three";
import { animalPath, placeModel, disposeScene } from "./models3d.js";
import { libererScene } from "./animals.js";
import { lookDe, tailleDe } from "./compagnons.js";
import { penderie } from "./garderobe.js";
import { rigAnimal } from "./rig.js";
import { createField } from "./rooms.js";

const ANIMAL_HEIGHT = 1.5;  // taille sur le terrain (× croissance)
const SPACING = 1.75;       // distance de chaque animal au foulard
const SHIFT = 1.45;         // glissement maximal de l'équipe : le perdant finit dans la boue (x = 0)
const HALF_WIDTH = 3.4;     // demi-largeur à garder visible autour du centre de l'équipe
const FOLLOW = 0.7;         // la caméra suit l'équipe (sans tout à fait la rattraper)
const YANK = 0.45;          // durée d'un coup de corde (s)
const ROPE_R = 0.045;       // rayon de la corde
const SEGMENTS = 18;        // tronçons entre les deux gueules
const TAIL = 7;             // tronçons du bout qui traîne derrière chaque animal
const lerp = (a, b, t) => a + (b - a) * t;

// Corde torsadée : brins clairs et sombres en diagonale (texture partagée)
let ropeTexture = null;
function ropeMap() {
  if (ropeTexture) return ropeTexture;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#d9b27c"; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#a9814f"; g.lineWidth = 9;
  for (let i = -64; i < 128; i += 21) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); }
  g.strokeStyle = "rgba(255, 245, 220, .5)"; g.lineWidth = 3;
  for (let i = -64; i < 128; i += 21) { g.beginPath(); g.moveTo(i + 6, 0); g.lineTo(i + 70, 64); g.stroke(); }
  ropeTexture = new THREE.CanvasTexture(c);
  ropeTexture.colorSpace = THREE.SRGBColorSpace;
  ropeTexture.wrapS = ropeTexture.wrapT = THREE.RepeatWrapping;
  ropeTexture.repeat.set(1, 3);
  return ropeTexture;
}

// Foulard rouge noué au milieu de la corde : un nœud, deux pans qui pendent en s'écartant,
// pois moutarde, bord d'encre. C'est lui qui montre qui gagne (au-dessus de la boue = égalité).
function makeScarf() {
  const c = document.createElement("canvas");
  c.width = 192; c.height = 176;
  const g = c.getContext("2d");
  const tail = dir => { // un pan : part du nœud, s'élargit, finit en pointe de biais
    g.beginPath();
    g.moveTo(96 + dir * 6, 30);
    g.quadraticCurveTo(96 + dir * 40, 70, 96 + dir * 70, 150);
    g.lineTo(96 + dir * 38, 166);
    g.quadraticCurveTo(96 + dir * 22, 90, 96 - dir * 4, 40);
    g.closePath();
  };
  for (const dir of [-1, 1]) {
    tail(dir);
    g.fillStyle = "#d9472f"; g.fill();
    g.save(); g.clip();
    g.fillStyle = "#f2b53c";
    for (let y = 50; y < 170; y += 26) for (let x = 0; x < 192; x += 26) { g.beginPath(); g.arc(x + (y % 52 ? 13 : 0), y, 5, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "rgba(28, 42, 34, .16)"; g.fillRect(96 + dir * 30 - 6, 0, 12, 176); // pli
    g.restore();
    tail(dir);
    g.lineWidth = 8; g.strokeStyle = "#1c2a22"; g.lineJoin = "round"; g.stroke();
  }
  g.beginPath(); g.ellipse(96, 30, 26, 22, 0, 0, Math.PI * 2); // le nœud
  g.fillStyle = "#b83a26"; g.fill(); g.lineWidth = 8; g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const W = 0.78, H = 0.72; // bien visible : c'est le repère de la partie
  const scarf = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
  scarf.geometry.translate(0, -H / 2 + H * 0.17, 0); // pivot sur le nœud : il pend sous la corde
  return scarf;
}

export function createArena(container, { mine, theirs }) {
  libererScene(); // deux grandes scènes à la fois : trop pour un téléphone
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x85898c, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(3, 6, 5);
  scene.add(sun);

  // ---------- Le pré ----------
  const field = createField();
  scene.add(field);
  const f = field.userData.fog;
  scene.fog = new THREE.Fog(f.color, f.near, f.far);

  // ---------- Les deux équipes : tout glisse ensemble (animaux, corde, foulard) ----------
  const team = new THREE.Group();
  scene.add(team);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });

  function player(who, side) { // side : -1 à gauche (moi), +1 à droite (l'autre)
    const holder = new THREE.Group(); // pivot aux pattes : recul, penché, saut
    team.add(holder);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.75 * who.growth, 24), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.3, 0.8, 1);
    team.add(shadow);
    const a = { holder, shadow, side, mouth: null, body: null, back: 0.8, pullAt: -10, stumbleAt: -10 };
    // Les modèles regardent vers +z : on les tourne face au foulard. Chargés à part (cache partagé).
    placeModel(animalPath(who.species, who.look), { height: ANIMAL_HEIGHT * who.growth * tailleDe(lookDe(who.species, who.look)) / 1.7 }).then(body => {
      if (disposed) return;
      const box = body.userData.box;
      a.mouth = new THREE.Vector3(0, box.max.y * 0.6, box.max.z * 0.92); // le museau, à l'avant
      a.back = -box.min.z;                                                  // l'arrière-train
      body.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      holder.add(body);
      a.body = body;
      a.rig = rigAnimal(body, who.species, who.look); // ils tirent des quatre pattes
      if (a.rig) penderie(body, a.rig, lookDe(who.species, who.look)).porte(who.tenue ?? []).catch(() => {});
    });
    return a;
  }
  let disposed = false;
  const me = player(mine, -1);
  const them = player(theirs, 1);

  // Corde : tronçons réutilisés à chaque image (pas d'allocation pendant le jeu)
  const ropeMat = new THREE.MeshLambertMaterial({ map: ropeMap() });
  const pieceGeo = new THREE.CylinderGeometry(ROPE_R, ROPE_R, 1, 8, 1, true);
  const pieces = Array.from({ length: SEGMENTS + 2 * TAIL }, () => {
    const m = new THREE.Mesh(pieceGeo, ropeMat);
    m.visible = false; // jusqu'à l'arrivée des deux animaux
    team.add(m);
    return m;
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(ROPE_R * 1.9, 10, 8), ropeMat);
  const flag = makeScarf();
  knot.visible = flag.visible = false;
  team.add(knot, flag);

  // ---------- Taille ----------
  let camZ = 6, camY = 2;
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Distance juste suffisante pour voir HALF_WIDTH de chaque côté du centre de l'équipe
    const tanX = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    camZ = Math.max(5.2, HALF_WIDTH / tanX);
    camY = 0.9 + camZ * 0.2; // assez bas pour voir le fond du pré, assez haut pour voir la boue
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
  let lastPull = -10;   // dernier coup de corde (la corde vibre)
  const mouthA = new THREE.Vector3(), mouthB = new THREE.Vector3();
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), dir = new THREE.Vector3(), mid = new THREE.Vector3();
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
    const x = a.side * (SPACING + 0.3 * yank - 0.25 * stumble);
    a.holder.position.set(x, y, 0);
    a.holder.rotation.z = lerp(a.holder.rotation.z, -a.side * lean, 0.25); // se pencher en arrière = vers son camp
    a.shadow.position.set(x + a.side * 0.15, 0.012, 0);
    const s = 1 - Math.min(0.4, y); // en l'air : l'ombre rétrécit
    a.shadow.scale.set(1.3 * s, 0.8 * s, 1);
    // Le gagnant se dandine, le perdant se tasse
    if (a.body) {
      a.body.rotation.x = won ? Math.sin(t * 8) * 0.12 : 0;
      a.rig?.pose({ walk: result ? .2 : .35 + .6 * Math.max(yank, stumble), phase: (won ? 9 : 5) * t + 6 * yank, headPitch: lost ? .35 : -.12 * yank,
        tail: Math.sin(t * (won ? 16 : 7)) * .3, joie: won ? 1 : 0, triste: lost ? 1 : 0 });
      a.body.scale.y = lerp(a.body.scale.y, lost ? 0.85 : 1, 0.1);
    }
  }

  // Pose un tronçon de corde entre deux points (repère de l'équipe)
  let used = 0;
  function segment(a, b) {
    const m = pieces[used++];
    dir.subVectors(b, a);
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.scale.set(1, dir.length() + ROPE_R, 1); // un peu plus long : pas de jour entre les tronçons
    m.quaternion.setFromUnitVectors(UP, dir.normalize());
    m.visible = true;
  }

  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    const target = result === "win" ? 1 : result === "lose" ? -1 : result === "draw" ? 0 : tug;
    shown = lerp(shown, target, 0.06);
    team.position.x = -shown * SHIFT; // je mène → tout glisse vers la gauche (mon camp)
    animate(me, shown, t);
    animate(them, -shown, t);
    const cx = team.position.x * FOLLOW;
    camera.position.set(cx, camY, camZ);
    camera.lookAt(cx, 0.75, 0);

    // Corde d'une gueule à l'autre (dès que les deux animaux sont là)
    if (!me.mouth || !them.mouth) { renderer.render(scene, camera); return; }
    me.body.localToWorld(mouthA.copy(me.mouth));
    them.body.localToWorld(mouthB.copy(them.mouth));
    team.worldToLocal(mouthA);
    team.worldToLocal(mouthB);
    // Creux : lâche au repos, presque droite quand on tire ; elle vibre juste après un coup
    const sinceYank = t - lastPull;
    const sag = 0.16 - 0.1 * Math.min(1, Math.abs(shown) * 1.5) + (sinceYank < 0.6 ? Math.sin(sinceYank * 30) * 0.04 * (1 - sinceYank / 0.6) : 0);
    used = 0;
    const point = (k, out) => out.lerpVectors(mouthA, mouthB, k).setY(lerp(mouthA.y, mouthB.y, k) - 4 * sag * k * (1 - k));
    point(0, p0);
    for (let i = 1; i <= SEGMENTS; i++) { point(i / SEGMENTS, p1); segment(p0, p1); p0.copy(p1); }
    // Le bout qui traîne : de la gueule, il retombe et file au sol derrière l'animal, côté caméra
    for (const [a, mouth] of [[me, mouthA], [them, mouthB]]) {
      const endX = a.holder.position.x + a.side * (a.back + 0.5);
      p0.copy(mouth);
      for (let i = 1; i <= TAIL; i++) {
        const k = i / TAIL;
        p1.set(lerp(mouth.x, endX, k), Math.max(ROPE_R, mouth.y * (1 - k) * (1 - k)), lerp(mouth.z, 0.35, Math.sqrt(k)));
        segment(p0, p1);
        p0.copy(p1);
      }
    }
    // Nœud et foulard au milieu (à x = 0 de l'équipe : au-dessus de la boue quand c'est l'égalité)
    const k = Math.min(1, Math.max(0, -mouthA.x / (mouthB.x - mouthA.x)));
    point(k, mid);
    knot.position.copy(mid);
    flag.position.copy(mid);
    flag.rotation.set(Math.sin(t * 3) * 0.12 + (sinceYank < 0.6 ? Math.sin(sinceYank * 18) * 0.3 * (1 - sinceYank / 0.6) : 0), 0, -shown * 0.25);
    knot.visible = flag.visible = true;

    renderer.render(scene, camera);
  });

  return {
    setTug(r) { tug = Math.max(-1, Math.min(1, r)); },
    pull(side) {
      const t = clock.getElapsedTime();
      const [a, b] = side === "me" ? [me, them] : [them, me];
      a.pullAt = t;
      b.stumbleAt = t;
      lastPull = t;
    },
    finish(r) { result = r; },
    // Libérer la scène : les téléphones limitent le nombre de contextes WebGL
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      flag.material.map.dispose(); // propre à ce duel (la texture de la corde, elle, est partagée)
      disposeScene(scene); // les animaux viennent du cache partagé : ils ne sont pas libérés ici
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
