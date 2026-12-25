// ============================================================
//  Les voisins au loin (demande de Glady, 25/12/2026 : que l'animal n'ait pas l'air seul au milieu de nulle part).
//  Prairie et salon : un hameau et son moulin. Lagune : des cabanes sur pilotis et une barque à voile.
//  Modèles et places : tools/voisins_blender.py. Purement décoratif : rien ne reçoit les gestes.
//  Le jour, les cheminées fument ; la nuit, les fenêtres s'allument.
// ============================================================
import * as THREE from "three";
import { cloneModel } from "./models3d.js";
import { matiere } from "./matieres.js";
import { PLACES } from "./voisins-places.js";

const BOUFFEES = 9; // par cheminée

// Toutes les fumées en un seul dessin : chaque bouffée monte, enfle, dérive et s'efface, calculé par la carte graphique.
function fumees(sources) {
  const n = sources.length * BOUFFEES, place = new Float32Array(3 * n), phase = new Float32Array(n);
  for (let i = 0; i < n; i++) { place.set(sources[Math.floor(i / BOUFFEES)], 3 * i); phase[i] = (i % BOUFFEES) / BOUFFEES + .37 * Math.floor(i / BOUFFEES); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(place, 3));
  geo.setAttribute("phase", new THREE.BufferAttribute(phase, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, teinte: { value: new THREE.Color("#ffffff") }, force: { value: .5 }, haut: { value: 800 } },
    vertexShader: `
      attribute float phase; uniform float t, haut; varying float age; varying float tour;
      void main(){
        age = fract(t*.075 + phase); tour = phase*21.;
        vec3 p = position;
        p.y += 1.9*age;
        p.x += .75*age*age + .10*sin(t*.7 + phase*19.)*age;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (.20 + .85*age) * projectionMatrix[1][1] * haut * .5 / -mv.z;
      }`,
    fragmentShader: `
      uniform vec3 teinte; uniform float force; varying float age; varying float tour;
      void main(){
        vec2 q = gl_PointCoord - .5;
        float a = atan(q.y, q.x + 1e-5), r = length(q)*2.;
        float bord = .80 + .10*sin(3.*a + tour) + .06*sin(5.*a - tour*1.7);
        float k = 1. - smoothstep(bord*.35, bord, r);
        gl_FragColor = vec4(teinte, k * force * smoothstep(0., .12, age) * (1. - smoothstep(.35, 1., age)));
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, m);
  points.frustumCulled = false;
  points.raycast = () => {};
  const taille = new THREE.Vector2();
  points.onBeforeRender = r => { m.uniforms.haut.value = r.getDrawingBufferSize(taille).y; };
  return points;
}

/**
 * @param {string} sp le lieu ("chien" | "chat" | "capybara")
 * @param {{ murs: THREE.Material, feuillage: THREE.Material, halo: THREE.Texture }} o murs : la matière `relief` du lieu ; feuillage : celle des arbres (collines et arbres des côtés) ; halo : un rond de lumière qui s'efface
 */
export function createVoisins(sp, { murs, feuillage, halo }) {
  const lieu = sp === "capybara" ? "capybara" : "chien", { fumees: cheminees, lueurs } = PLACES[lieu];
  const root = new THREE.Group();
  const jour = matiere(sp, 1.1, { color: 0x9cc6d8, roughness: .2, side: THREE.DoubleSide });
  const nuit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const smoke = fumees(cheminees);
  root.add(smoke);

  // La nuit : un halo devant chaque fenêtre allumée et, à la lagune, son reflet qui tremble sur l'eau
  const pos = new Float32Array(lueurs.flat());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const lumiere = new THREE.PointsMaterial({ map: halo, color: 0xffa64d, size: 2.4, transparent: true, opacity: .85, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const halos = new THREE.Points(geo, lumiere);
  halos.raycast = () => {};
  root.add(halos);
  const reflets = [];
  const nappe = new THREE.MeshBasicMaterial({ map: halo, color: 0xffa64d, transparent: true, opacity: .9, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
  if (lieu === "capybara") {
    const plan = new THREE.PlaneGeometry(1.1, 5).rotateX(-Math.PI / 2);
    for (const [x, , z] of lueurs) {
      if (z < -18.6 || z > -9) continue; // ailleurs, c'est du sable
      const m = new THREE.Mesh(plan, nappe);
      m.position.set(x, .02, z + 2.6);
      m.renderOrder = 1; // par-dessus l'eau et sa lueur
      m.raycast = () => {};
      reflets.push(m);
      root.add(m);
    }
  }

  let vitres = null, ailes = null, barque = null, dark = false;
  const habille = () => { if (vitres) vitres.material = dark ? nuit : jour; };
  const load = cloneModel(`voisins/${lieu}.glb`).then(model => {
    model.traverse(o => {
      if (!o.isMesh) return;
      o.raycast = () => {};
      if (o.name.startsWith("Vitres")) vitres = o;
      else if (o.name.startsWith("Cotes")) { o.material = feuillage; o.receiveShadow = true; }
      else {
        o.material = murs;
        o.receiveShadow = false;
        if (o.name.startsWith("Ailes")) ailes = o;
        if (o.name.startsWith("Barque")) { barque = o; o.scale.setScalar(.72); }
      }
    });
    habille();
    root.add(model);
    tick(0);
  });

  const penche = ailes => ailes.userData.base ??= ailes.quaternion.clone();
  const tour = new THREE.Quaternion(), AXE = new THREE.Vector3(0, 0, 1);
  function tick(t) {
    smoke.material.uniforms.t.value = t + 40;
    if (ailes) ailes.quaternion.copy(penche(ailes)).multiply(tour.setFromAxisAngle(AXE, -.38 * t));
    if (barque) {
      // Elle va et vient entre la rive et les îlots, lentement, et vire de bord hors du cadre
      const a = t * .045 - .35, x = 7.5 * Math.sin(a), sens = Math.cos(a);
      barque.position.set(x, .03 + .035 * Math.sin(t * 1.3), -10.5 + .3 * Math.cos(a * 2));
      barque.rotation.set(.045 * Math.sin(t * 1.1), sens >= 0 ? .12 : .12 + Math.PI, .03 * Math.sin(t * .9 + 1));
      const vire = Math.min(1, Math.abs(sens) * 5); // de profil quand elle avance, de face quand elle vire
      barque.rotation.y = .12 + (sens >= 0 ? 1 - vire : 1 + vire) * Math.PI / 2;
    }
    if (dark) {
      lumiere.opacity = .85 + .03 * Math.sin(t * 2.3) + .02 * Math.sin(t * 5.1);
      reflets.forEach((m, i) => { m.scale.x = 1 + .22 * Math.sin(t * 1.7 + i * 2.1); });
    }
  }
  function setNight(oui) {
    dark = oui;
    habille();
    halos.visible = oui;
    for (const m of reflets) m.visible = oui;
    smoke.material.uniforms.teinte.value.set(oui ? "#8f9cc4" : "#ffffff");
    smoke.material.uniforms.force.value = oui ? .3 : .6;
  }
  setNight(false);
  return {
    root, load, tick, setNight,
    lit: [jour], // suit la lumière du lieu (eclairer)
    dispose() { for (const m of [nuit, lumiere, nappe, smoke.material]) m.dispose(); smoke.geometry.dispose(); geo.dispose(); },
  };
}
