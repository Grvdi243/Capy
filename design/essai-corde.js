// ESSAI (voir essai-corde.html) : la kermesse, les deux animaux et la corde. Les coups se jouent tout seuls, ou aux boutons.
import * as THREE from "three";
import "@fontsource/young-serif/400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import { animalPath, placeModel } from "../js/models3d.js";
import { rigAnimal } from "../js/rig.js";
import { COMPAGNONS, tailleDe } from "../js/compagnons.js";
import { createKermesse } from "../js/kermesse.js";
import { createRopeSound, preloadRopeSound } from "../js/corde-son.js";
import { initSfx, setSfxEnabled, setSfxVolume, sfxEnabled, sfxOutput, sfxVolume } from "../js/sfx.js";

const { sin, cos, PI, min, max, random } = Math, q = new URLSearchParams(location.search), $ = s => document.querySelector(s);
const mix = (a, b, k) => a + (b - a) * k, h = (a = 1) => (random() - .5) * 2 * a, V = (x, y, z) => new THREE.Vector3(x, y, z);
const boite = $("#scene"), rendu = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
rendu.setPixelRatio(min(devicePixelRatio, 3)); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap; boite.append(rendu.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), fete = createKermesse(); scene.add(fete.groupe);

// Le même soleil que dans Blender (atelier.py), pour que les ombres tombent du même côté
const soleil = new THREE.DirectionalLight(0xfffbf2, 2.15); soleil.position.set(-4.2, 8, 6); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03; soleil.shadow.radius = 4;
Object.assign(soleil.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
const contre = new THREE.DirectionalLight(0xdff1ff, 1.3); contre.position.set(3, 4, -6); scene.add(new THREE.HemisphereLight(0xe4f2ff, 0x9cc47e, 1.45), soleil, contre);
const ombres = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.ShadowMaterial({ color: 0x1c2410, opacity: .42, depthWrite: false })); ombres.rotation.x = -PI / 2; ombres.position.y = .012; ombres.receiveShadow = true; scene.add(ombres);

// ---------- Les animaux ----------
const ECART = 1.5, PROF = .15;
const joueurs = await Promise.all([q.get("moi") ?? "renard-roux", q.get("autre") ?? "chat-blanc"].map(async (look, i) => {
  const corps = await placeModel(animalPath("chien", look), { height: 1.62 * tailleDe(look) / 1.7 }), pivot = new THREE.Group(); pivot.add(corps); scene.add(pivot);
  corps.traverse(o => { if (o.isSkinnedMesh && !o.userData.pelage) o.castShadow = true; });
  return { cote: i ? 1 : -1, famille: COMPAGNONS[look].famille, oiseau: COMPAGNONS[look].corps === "oiseau", corps, pivot, rig: rigAnimal(corps, "chien", look), tire: -9, glisse: -9 };
}));
await fete.prete;

// ---------- La corde et le foulard ----------
const toile = (w, hh, f, rx = 1) => { const c = document.createElement("canvas"); c.width = w; c.height = hh; f(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.x = rx; t.anisotropy = 4; return t; };
const brins = clair => g => { // trois torons, leurs creux et quelques fibres
  g.fillStyle = clair ? "#e6c48d" : "#999"; g.fillRect(0, 0, 128, 128);
  for (let i = -128; i < 256; i += 43) { const d = g.createLinearGradient(i, 0, i + 43, 0); clair ? [["0", "#b98a54"], [".2", "#efcf98"], [".55", "#fff0cd"], ["1", "#cfa368"]].forEach(([k, c]) => d.addColorStop(+k, c)) : [["0", "#555"], [".5", "#fff"], ["1", "#555"]].forEach(([k, c]) => d.addColorStop(+k, c)); g.save(); g.transform(1, 0, 1, 1, 0, 0); g.fillStyle = d; g.fillRect(i - 128, 0, 43.5, 128); g.fillRect(i, 0, 43.5, 128); g.restore(); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = i % 2 ? "#fff3d233" : "#6b461f33"; const x = random() * 128, y = random() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 12); g.stroke(); }
};
const corde = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: toile(128, 128, brins(true), 30), bumpMap: toile(128, 128, brins(false), 30), bumpScale: 3, roughness: .9 })); corde.castShadow = true; corde.frustumCulled = false; scene.add(corde);
const tissu = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: toile(128, 256, g => { g.fillStyle = "#d9432b"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#ffe9c4"; for (let y = 16; y < 256; y += 34) for (let x = 0; x < 160; x += 34) { g.beginPath(); g.arc(x + (y % 68 > 30 ? 17 : 0), y, 6, 0, 7); g.fill(); } }) });
const foulard = new THREE.Group(), noeud = new THREE.Mesh(new THREE.SphereGeometry(.13, 24, 18), tissu); noeud.scale.set(1, .85, .9); foulard.add(noeud); scene.add(foulard);
const pans = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 14), tissu); m.castShadow = true; foulard.add(m); return { s, m }; });
function plisse(T, elan) { // deux pans d'étoffe qui pendent, s'évasent et flottent
  for (const { s, m } of pans) { const p = m.geometry.attributes.position, uv = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { const u = uv.getX(i) - .5, v = 1 - uv.getY(i), l = .07 + .2 * v; p.setXYZ(i, s * (.03 + .17 * v) + u * l + elan * .3 * v * v, -.05 - .56 * v - .07 * v * (1 - 4 * u * u), .05 + .035 * sin(u * 13 + s) * v + .03 * sin(T * 3 + v * 5 + s) * v); } p.needsUpdate = true; m.geometry.computeVertexNormals(); }
}

// ---------- Mottes et gouttes de boue ----------
const motte = (() => { const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + .22 * sin(3.1 * x + 1) * cos(2.7 * y) + .16 * sin(5 * z + 2 * x); p.setXYZ(i, x * k, y * k * .8, z * k); } g.computeVertexNormals(); return g; })();
const boue = [new THREE.MeshStandardMaterial({ color: 0x7d4c2b, roughness: .4 }), new THREE.MeshStandardMaterial({ color: 0x9a683d, roughness: .85 })];
const mottes = Array.from({ length: 80 }, (_, i) => { const m = new THREE.Mesh(motte, boue[i % 2]); m.visible = false; m.castShadow = true; scene.add(m); return { m, v: V(0, 0, 0), t: 0, r: 0 }; }); let quelle = 0;
const jette = (x, sens, n, fort = 1) => { for (let i = 0; i < n; i++) { const g = mottes[quelle = (quelle + 1) % mottes.length]; g.m.visible = true; g.t = 0; g.r = .018 + random() ** 2 * .06; g.m.position.set(x + h(.25), .06, PROF + h(.3)); g.v.set(sens * (.5 + random() * 2) * fort, (1.2 + random() * 2.6) * fort, h(1.2)); } };
const gueule = j => { // là où il mord la corde : sous le bout du museau, ou au bout du bec
  j.pivot.updateMatrixWorld(true); const b = j.rig.headBox;
  return j.rig.head.localToWorld(j.oiseau ? V((b.min.x + b.max.x) / 2, mix(b.min.y, b.max.y, .3), b.max.z * .97) : b.getCenter(V(0, 0, 0)).lerp(j.rig.snout, .97).add(V(0, -.035, 0)));
};

// ---------- La partie (essai) : 30 secondes, coups automatiques ou aux boutons, puis on recommence ----------
initSfx();
const DUREE = Number(q.get("duree") ?? 30), son = createRopeSound(); window.__son = son;
let T = 0, avant = performance.now(), mene = 0, but = 0, joie = 0, effort = 0, secousse = 0, prochain = 1.4, debut = null, fini = false, tic = 0; const score = [0, 0];
function affiche() { $("#moi").textContent = score[0]; $("#elle").textContent = score[1]; }
function coup(i) {
  const a = joueurs[i], b = joueurs[1 - i]; a.tire = T; b.glisse = T; score[i]++; but = max(-1, min(1, (score[0] - score[1]) / 3)); joie = effort = secousse = 1;
  jette(a.pivot.position.x + a.cote * .1, a.cote * .6, 12); jette(b.pivot.position.x - b.cote * .3, -b.cote * .7, 16); affiche();
  son.pull(i ? "them" : "me", { mine: a.famille, other: b.famille });
}
function partie() { score[0] = score[1] = but = 0; fini = false; debut = T; tic = 0; prochain = T + 2; affiche(); son.start(); }
// Les navigateurs n'autorisent le son qu'après un toucher : c'est « Commencer » qui le donne
$("#go").onclick = async () => { $("#depart").classList.add("charge"); for (let i = 0; i < 40 && sfxOutput()?.ctx.state !== "running"; i++) await new Promise(f => setTimeout(f, 50)); await preloadRopeSound(); $("#depart").remove(); partie(); };
const moi = i => () => { if (debut === null || fini) return; coup(i); prochain = T + 4; }; // on joue soi-même : les coups automatiques attendent 4 s
$("#tire").onclick = moi(0); $("#cede").onclick = moi(1);
// L'état du son, toujours visible : le réglage du menu de Capy vaut aussi ici, et un essai muet sans explication ne sert à rien
const etat = $("#son"), jauge = $("#son i"); let ecoute = null;
const coupe = () => !sfxEnabled() || sfxVolume() === 0;
etat.onclick = async () => { if (sfxVolume() === 0) setSfxVolume(1); setSfxEnabled(true); await preloadRopeSound(); };
setInterval(() => {
  const o = sfxOutput(), marche = o?.ctx.state === "running";
  if (marche && ecoute?.ctx !== o.ctx) { const a = o.ctx.createAnalyser(); o.master.connect(a); ecoute = { ctx: o.ctx, a, d: new Uint8Array(a.fftSize) }; }
  let niveau = 0; if (marche && ecoute) { ecoute.a.getByteTimeDomainData(ecoute.d); for (const v of ecoute.d) niveau = max(niveau, Math.abs(v - 128) / 128); }
  etat.classList.toggle("alerte", coupe() || (debut !== null && !marche));
  $("#son span").textContent = coupe() ? "Son coupé dans Capy : touche ici pour l'activer" : marche || debut === null ? "Son" : "Touche ici pour lancer le son";
  jauge.style.transform = `scaleX(${min(1, niveau * 1.6)})`;
}, 90);
function deroule() {
  if (debut === null) { son.mix({}); return; }
  const left = max(0, DUREE - (T - debut)), sec = Math.ceil(left);
  if (!fini) {
    $(".t").textContent = `${sec} s`; $(".t").classList.toggle("bas10", sec <= 10);
    if (sec !== tic) { tic = sec; if (sec <= 5 && sec > 0) son.play("count", { rate: 1 + (5 - sec) * .06 }); }
    if (T > prochain && !q.has("seul")) { coup(random() < .5 ? 0 : 1); prochain = T + (left < 10 ? 1.3 : 2.2) + random() * .8; }
    if (!left) { fini = true; joie = 1; son.finish(score[0] === score[1] ? "draw" : score[0] > score[1] ? "win" : "lose"); setTimeout(partie, 7000); }
  } else joie = max(joie, .75);
  son.mix({ left, joie, effort, lead: mene, fini });
}
const bosse = (t0, d) => { const k = (T - t0) / d; return k > 0 && k < 1 ? sin(k * PI) : 0; };
new ResizeObserver(() => { const w = boite.clientWidth, hh = boite.clientHeight; rendu.setSize(w, hh, false); cam.aspect = w / hh; }).observe(boite);
rendu.setAnimationLoop(() => {
  const n = performance.now(), dt = min(.05, (n - avant) / 1000); avant = n; T += dt;
  deroule();
  mene = mix(mene, but, .07); joie = max(0, joie - dt * .6); effort = max(0, effort - dt * 1.2); secousse = max(0, secousse - dt * 2.6);
  for (const j of joueurs) {
    const y = bosse(j.tire, .6), g = bosse(j.glisse, .65), force = -j.cote * mene;
    j.pivot.position.set(j.cote * (ECART + .24 * y - .2 * g) - mene * .55, 0, PROF); j.pivot.rotation.y = -j.cote * 1.15;
    j.corps.rotation.x = -.13 - .05 * force - .2 * y + .16 * g + .01 * sin(T * 17); // arc-bouté en arrière ; l'autre pique du nez
    j.rig.pose({ walk: .3 + .6 * max(y, g), phase: 5 * T + 6 * y, headPitch: -.04 - .1 * y + .12 * g, headYaw: j.cote * .16, tail: .35 * sin(T * 9), breath: .02 * sin(T * 4) });
  }
  const [a, b] = joueurs.map(gueule), creux = .1 * (1 - max(bosse(joueurs[0].tire, .6), bosse(joueurs[1].tire, .6))), pts = [];
  // Le bout libre retombe derrière l'animal, puis traîne dans l'herbe
  const bout = (p, j) => [V(p.x + j.cote * 2.1, .05, .62), V(p.x + j.cote * 1.6, .05, -.1), V(p.x + j.cote * .9, .06, -.5), V(p.x + j.cote * .35, p.y * .42, -.42)];
  pts.push(...bout(a, joueurs[0]), a); for (let i = 1; i < 8; i++) { const k = i / 8; pts.push(new THREE.Vector3().lerpVectors(a, b, k).add(V(0, -4 * creux * k * (1 - k) + .02 * sin(T * 40 + i) * secousse, 0))); } pts.push(b, ...bout(b, joueurs[1]).reverse());
  corde.geometry.dispose(); corde.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 110, .05, 10);
  foulard.position.lerpVectors(a, b, .5); foulard.position.y -= creux; foulard.rotation.z = .08 * sin(T * 3); plisse(T, secousse * sin(T * 14));
  for (const g of mottes) if (g.m.visible) { g.t += dt; g.v.y -= 8 * dt; g.m.position.addScaledVector(g.v, dt); g.m.rotation.x += 7 * dt * (g.v.x ? 1 : 0); if (g.m.position.y < .03 && g.v.y < 0) { g.v.set(0, 0, 0); g.m.position.y = .02; } g.m.scale.setScalar(g.r * min(1, (1.5 - g.t) * 4)); if (g.t > 1.5) g.m.visible = false; }
  fete.tick(T, { x: foulard.position.x, joie });
  fete.cadre(cam, { x: -mene * .3 + h(.025) * secousse, dy: h(.025) * secousse, zoom: 1 + .05 * joie });
  rendu.render(scene, cam); window.__pret = T;
});
