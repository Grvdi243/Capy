// ============================================================
//  La kermesse du tir à la corde : le décor calculé dans Blender (tools/kermesse/), posé en couches dans la scène.
//  createKermesse() → { groupe, prete, cadre(camera, aspect, x, zoom), tick(T, { x, joie }), dispose() }
//  Chaque image a été rendue par UNE caméra (CAM, VISE, DEMI : les mêmes que tools/kermesse/atelier.py). Elle est reprojetée
//  sur des volumes simples placés à la bonne distance : la vue peut donc glisser un peu, et les plans se décalent entre eux.
//  C'est pourquoi la caméra ne change jamais de place ni d'inclinaison selon l'écran : seul son champ s'ouvre ou se resserre.
// ============================================================
import * as THREE from "three";

const CAM = new THREE.Vector3(0, 3.4, 13), VISE = new THREE.Vector3(0, 2, 0), DEMI = .43, FORMAT = 2600 / 2130;
const BASE = `${import.meta.env?.BASE_URL ?? "/Capy/"}duel/kermesse-`;
/** Les images du décor, à demander d'avance (page Duels) : la partie s'ouvre sans attendre. */
export const IMAGES = ["fond", "barriere", "guirlandes", "public"].map(n => `${BASE}${n}.webp`);
const { sin, abs, max, min, PI } = Math;
const calme = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const modele = new THREE.PerspectiveCamera(2 * Math.atan(DEMI / FORMAT) * 180 / PI, FORMAT, .1, 200); // la caméra de Blender
modele.position.copy(CAM); modele.lookAt(VISE); modele.updateMatrixWorld();
const PROJ = new THREE.Matrix4().multiplyMatrices(modele.projectionMatrix, modele.matrixWorldInverse);

// Une couche : la couleur de l'image vue par la caméra de Blender, sans éclairage (il est déjà dedans). souffle : la brise.
const couche = (map, transparent, souffle = 0) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map }, proj: { value: PROJ }, temps: { value: 0 }, souffle: { value: calme ? 0 : souffle } }, transparent, depthWrite: false, // peint d'abord, sans profondeur : rien n'est coupé au ras du sol
  vertexShader: "uniform mat4 proj; varying vec4 p; varying vec3 m; void main() { vec4 w = modelMatrix * vec4(position, 1.); m = w.xyz; p = proj * w; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform sampler2D map; uniform float temps, souffle; varying vec4 p; varying vec3 m;
    void main() {
      vec2 uv = p.xy / p.w * .5 + .5;
      uv += souffle * vec2(sin(temps * 1.7 + m.x * 1.9), .6 * sin(temps * 2.3 + m.x * 2.6 + 1.));
      vec4 c = texture2D(map, uv); if (c.a < .004) discard; gl_FragColor = c;
      #include <colorspace_fragment>
    }`,
});

// Le public : trois rangs sur les gradins (y = hauteur des planches dans decor.py). n : la bête, dans l'ordre de planche.py
const LARGE = 1.16, HAUT = 1.62;
const RANGS = [[6, 0, 3, 1, 4, 7, 2], [4, 2, 7, 5, 0, 6, 3, 1], [1, 5, 0, 3, 2, 4, 5, 7]]; // jamais deux pareilles côte à côte
const PUBLIC = [[0, 7, -3.25, .3], [1, 8, -3.97, .6], [2, 8, -4.69, .9]].flatMap(([rang, n, z, y]) => Array.from({ length: n }, (_, i) => {
  const k = rang * 8 + i;
  return { bete: RANGS[rang][i], x: (i - (n - 1) / 2) * 1.02 + .13 * sin(k * 7.3), y, z, t: .92 + .09 * sin(k * 3.7), phase: (k * 2.4) % 6.3, vif: .75 + .25 * sin(k * 5.1), miroir: k * 5 % 3 ? 1 : -1 };
}));

export function createKermesse() {
  const groupe = new THREE.Group(), chargeur = new THREE.TextureLoader(), textures = [], animes = [];
  const image = async url => { const t = await chargeur.loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; textures.push(t); return t; };
  const plan = (z, mat, ordre) => { // un grand écran face à la caméra de Blender, à cette profondeur
    const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), mat); m.position.set(0, 8, z); m.renderOrder = ordre; groupe.add(m); return m;
  };
  let foule = null;

  const prete = Promise.all(IMAGES.map(image)).then(([fond, barriere, guirlandes, bete]) => {
    // Le fond : un écran au loin, et la pelouse à plat devant (les animaux y posent les pattes)
    const mFond = couche(fond, false), sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), mFond); sol.rotation.x = -PI / 2; sol.position.z = 2.5; sol.renderOrder = -10; groupe.add(sol);
    plan(-7.5, mFond, -10);
    const g = couche(guirlandes, true, .0011); animes.push(g);
    plan(-1.95, g, 2); plan(-2.2, couche(barriere, true), 1);
    // Une seule géométrie pour toute la foule : la case de la planche et la place changent par bête
    bete.generateMipmaps = true;
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), mat = new THREE.MeshBasicMaterial({ map: bete, transparent: true, depthWrite: false });
    const cases = new THREE.InstancedBufferAttribute(new Float32Array(PUBLIC.length * 3), 3); geo.setAttribute("place", cases);
    mat.onBeforeCompile = s => { s.vertexShader = "attribute vec3 place;\n" + s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = (vec2(place.z > 0. ? uv.x : 1. - uv.x, uv.y) + place.xy) / vec2(8., 2.);"); };
    foule = new THREE.InstancedMesh(geo, mat, PUBLIC.length); foule.frustumCulled = false; foule.renderOrder = 0; groupe.add(foule);
    PUBLIC.sort((p, q) => p.z - q.z); // du fond vers l'avant : les transparences se recouvrent dans le bon ordre
  });

  const m = new THREE.Matrix4(), p = new THREE.Vector3(), r = new THREE.Quaternion(), e = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return {
    groupe, prete,
    /** Règle la caméra : `large` unités visibles de chaque côté au moins ; x : glissement ; zoom : plus près ; bas : place des pattes dans l'image (0 à 1). */
    cadre(cam, { x = 0, dy = 0, zoom = 1, large = 2.75, bas = .2 } = {}) {
      const loin = CAM.distanceTo(VISE), v = max(large / cam.aspect, 2.05) / loin / zoom, H = DEMI / FORMAT * .985; // demi-champ vertical
      const demiV = min(v, H, DEMI * .985 / cam.aspect);
      cam.position.set(CAM.x + x, CAM.y + dy, CAM.z); cam.quaternion.copy(modele.quaternion);
      cam.near = .5; cam.far = 80; cam.updateMatrixWorld();
      // L'image est décalée (jamais la caméra tournée) pour poser les pattes à `bas` du bord, sans sortir du rendu
      const pattes = -.142, c = max(-(H - demiV), min(H - demiV, pattes + demiV * (1 - 2 * bas)));
      const n = cam.near; cam.projectionMatrix.makePerspective(-demiV * cam.aspect * n, demiV * cam.aspect * n, (c + demiV) * n, (c - demiV) * n, n, cam.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    },
    /** T : secondes ; x : ce que la foule regarde ; joie 0 → 1 : elle saute, bras en l'air. */
    tick(T, { x = 0, joie = 0 } = {}) {
      for (const c of animes) c.uniforms.temps.value = T;
      if (!foule) return;
      const place = foule.geometry.attributes.place;
      PUBLIC.forEach((b, i) => {
        const acclame = joie * b.vif > .22 + .12 * sin(b.phase * 3), saut = calme ? 0 : acclame ? abs(sin(T * 7.5 * b.vif + b.phase)) : 0, respire = calme ? 0 : sin(T * 2.2 + b.phase);
        const ecrase = 1 + (acclame ? .07 * saut - .035 : .012 * respire), penche = calme ? 0 : .035 * sin(T * 1.3 + b.phase) + max(-.05, min(.05, (b.x - x) * .02)) + (acclame ? .07 * sin(T * 7.5 * b.vif / 2 + b.phase) : 0);
        place.setXYZ(i, b.bete, acclame ? 0 : 1, b.miroir);
        foule.setMatrixAt(i, m.compose(p.set(b.x, b.y - .06 + .2 * saut, b.z), r.setFromAxisAngle(Z, penche), e.set(LARGE * b.t / ecrase, HAUT * b.t * ecrase, 1)));
      });
      place.needsUpdate = foule.instanceMatrix.needsUpdate = true;
    },
    dispose() { textures.forEach(t => t.dispose()); groupe.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}
