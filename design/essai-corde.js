// ESSAI JETABLE : voir essai-corde.html. Trois décors, mêmes animaux, même corde, mêmes coups.
import * as THREE from "three";
import "@fontsource/young-serif/400.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import { animalPath, placeModel } from "../js/models3d.js";
import { rigAnimal } from "../js/rig.js";
import { tailleDe } from "../js/compagnons.js";
import { createCircus } from "../js/cirque.js";

const { sin, cos, PI, min, max, abs, random } = Math, q = new URLSearchParams(location.search);
const decor = q.get("decor") ?? "a", $ = s => document.querySelector(s);
const mix = (a, b, k) => a + (b - a) * k, h = (a = 1) => (random() - .5) * 2 * a;
document.querySelectorAll("nav button").forEach(b => { b.ariaPressed = String(b.dataset.d === decor); b.onclick = () => { q.set("decor", b.dataset.d); location.search = q; }; });
if (q.has("nu")) $("nav").remove();
$("#ecran").style.setProperty("--fond", { a: "#232250", b: "#17694f", c: "#120d2b" }[decor]);

const toile = (w, hh, f, rx = 1, ry = 1) => { const c = document.createElement("canvas"); c.width = w; c.height = hh; f(c.getContext("2d"), w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const basic = o => new THREE.MeshBasicMaterial({ fog: false, ...o }), mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
const boite = $("#scene"), rendu = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
rendu.setPixelRatio(min(devicePixelRatio, 2)); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap; boite.append(rendu.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 120), pose = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };
const halo = toile(64, 64, g => { const d = g.createRadialGradient(32, 32, 1, 32, 32, 31); d.addColorStop(0, "#fff"); d.addColorStop(.25, "#fff8"); d.addColorStop(1, "#fff0"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });

// ---------- Lumières ----------
const L = { a: [0xb9c2ff, 0x5b4a6e, 1.35, 0xffffff, 1.9, 0xff7fae, 0x6fa8ff, 2.4], b: [0xffffff, 0xa9c49a, 1.5, 0xffffff, 2.6, 0xe6f1ff, 0xe6f1ff, 1.1], c: [0xdfe6ff, 0x5a3f58, 1.05, 0xffffff, 1.9, 0xff5a86, 0x5fa8ff, 2.2] }[decor];
const soleil = new THREE.DirectionalLight(L[3], L[4]); soleil.position.set(1.5, 7, 5); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .03; Object.assign(soleil.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 18 });
const rose = new THREE.DirectionalLight(L[5], L[7]), bleu = new THREE.DirectionalLight(L[6], L[7]); rose.position.set(6, 3.5, -5); bleu.position.set(-6, 3.5, -5);
scene.add(new THREE.HemisphereLight(L[0], L[1], L[2]), soleil, rose, bleu);

// ---------- Ce que les décors A et B partagent ----------
const bouge = []; // fonctions appelées à chaque image : (T, dt, mene)
const herbe = (fond, brins) => toile(512, 512, (g, w) => { g.fillStyle = fond; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { g.strokeStyle = brins[i % brins.length]; g.lineWidth = 1.5; const x = random() * w, y = random() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + h(4), y - 6 - random() * 8); g.stroke(); } }, 16, 16);
function pre(fond, brins, terre) {
  const s = pose(new THREE.Mesh(new THREE.CircleGeometry(40, 64), mat(0xffffff, { map: herbe(fond, brins) })), 0, 0, 0); s.rotation.x = -PI / 2; s.receiveShadow = true;
  // La bande de terre battue où l'on tire
  const t = pose(new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), mat(0xffffff, { transparent: true, depthWrite: false, map: toile(1024, 384, (g, w, hh) => {
    for (let i = 0; i < 900; i++) { const a = random() * 2 * PI, r = Math.sqrt(random()), x = w / 2 + cos(a) * r * w * .44, y = hh / 2 + sin(a) * r * hh * .36, R = 14 + random() * 26; g.fillStyle = terre[i % terre.length] + "66"; g.beginPath(); g.ellipse(x, y, R * 1.6, R * .7, 0, 0, 7); g.fill(); }
  }) })), 0, .008, .15); t.rotation.x = -PI / 2; t.receiveShadow = true;
}
function ciel(bandes, etoiles) {
  scene.background = toile(8, 512, (g, w, hh) => { const d = g.createLinearGradient(0, 0, 0, hh); bandes.forEach(([k, c]) => d.addColorStop(k, c)); g.fillStyle = d; g.fillRect(0, 0, w, hh); });
  if (etoiles) { const p = new THREE.BufferGeometry(); p.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 130 }, () => [h(22), 7 + random() * 12, -38]).flat(), 3)); scene.add(new THREE.Points(p, new THREE.PointsMaterial({ size: .28, map: halo, transparent: true, depthWrite: false, fog: false }))); }
}
const colline = (y, z, haut, c, k) => { const f = new THREE.Shape(); f.moveTo(-34, -2); for (let x = -34; x <= 34; x += .5) f.lineTo(x, haut * (.6 + .28 * sin(x * .21 * k + k) + .14 * sin(x * .53 * k))); f.lineTo(34, -2); pose(new THREE.Mesh(new THREE.ShapeGeometry(f), basic({ color: c })), 0, y, z); };
const arbre = (x, z, t, feuilles, tronc) => { pose(new THREE.Mesh(new THREE.CylinderGeometry(.1 * t, .16 * t, 1.4 * t, 8), mat(tronc)), x, .7 * t, z); for (const [a, b, r] of [[0, 1.9, .85], [-.55, 1.5, .6], [.55, 1.55, .62]]) pose(new THREE.Mesh(new THREE.SphereGeometry(r * t, 18, 14), mat(feuilles)), x + a * t, b * t, z); };
// Le public : des bêtes rondes derrière la barrière, qui sautent quand ça tire
function public_(couleurs, bois) {
  const N = 40, corps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 16), mat(0xffffff), N), oreilles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat(0xffffff), 2 * N), blanc = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), basic({ color: 0xffffff }), 2 * N), noir = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), basic({ color: 0x17141f }), 2 * N);
  const m = new THREE.Matrix4(), r = new THREE.Quaternion(), c = new THREE.Color(), gens = Array.from({ length: N }, (_, i) => { const rang = i % 3; return { x: -5.4 + 10.8 * ((i + .5) / N) + h(.12), z: -2.9 - rang * .75, y: .5 + rang * .42, t: .3 + random() * .09, p: random() * 6, long: random() < .4 }; });
  gens.forEach((e, i) => { c.set(couleurs[Math.floor(random() * couleurs.length)]); corps.setColorAt(i, c); oreilles.setColorAt(2 * i, c); oreilles.setColorAt(2 * i + 1, c); });
  for (const o of [corps, oreilles, blanc, noir]) { o.frustumCulled = false; scene.add(o); }
  bouge.push((T, dt, mene, joie, x0) => { gens.forEach((e, i) => {
    const y = e.y + abs(sin(T * 5 + e.p)) * (.04 + .3 * joie), met = (o, k, x, yy, z, a, b, d) => o.setMatrixAt(k, m.compose(new THREE.Vector3(x, yy, z), r, new THREE.Vector3(a, b, d)));
    met(corps, i, e.x, y, e.z, e.t, e.t * 1.12, e.t * .9);
    for (const s of [0, 1]) { const k = s ? 1 : -1, g = max(-1, min(1, (x0 - e.x) / 4)); met(oreilles, 2 * i + s, e.x + k * e.t * .55, y + e.t * (e.long ? 1.35 : 1.05), e.z, e.t * .22, e.t * (e.long ? .62 : .3), e.t * .16); met(blanc, 2 * i + s, e.x + k * e.t * .36, y + e.t * .28, e.z + e.t * .74, e.t * .25, e.t * .28, e.t * .14); met(noir, 2 * i + s, e.x + k * e.t * .36 + g * e.t * .08, y + e.t * .26, e.z + e.t * .85, e.t * .14, e.t * .17, e.t * .08); }
  }); for (const o of [corps, oreilles, blanc, noir]) o.instanceMatrix.needsUpdate = true; });
  for (let x = -6; x <= 6; x += .75) { const p = pose(new THREE.Mesh(new THREE.BoxGeometry(.13, .8, .1), mat(bois)), x, .4, -2.25); p.castShadow = true; } for (const y of [.3, .62]) pose(new THREE.Mesh(new THREE.BoxGeometry(12.6, .1, .07), mat(bois)), 0, y, -2.2);
}
const corde2 = (x0, y0, x1, y1, z, creux, n, f) => { const pts = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return new THREE.Vector3(mix(x0, x1, k), mix(y0, y1, k) - 4 * creux * k * (1 - k), z); }); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2a2233 }))); pts.slice(1, -1).forEach((p, i) => f(p, i)); };
const fanions = (couleurs, y, z) => corde2(-6, y, 6, y, z, .55, 30, (p, i) => { const f = new THREE.Shape(); f.moveTo(-.17, 0); f.lineTo(.17, 0); f.lineTo(0, -.36); const o = pose(new THREE.Mesh(new THREE.ShapeGeometry(f), mat(couleurs[i % couleurs.length], { side: THREE.DoubleSide })), p.x, p.y, p.z); bouge.push(T => { o.rotation.x = .25 * sin(T * 2 + i); }); });
const maison = (x, z, t, mur, toit, fenetre) => { pose(new THREE.Mesh(new THREE.BoxGeometry(1.7 * t, 1.3 * t, 1.3 * t), mat(mur)), x, .65 * t, z); const c = pose(new THREE.Mesh(new THREE.ConeGeometry(1.5 * t, 1.05 * t, 4), mat(toit)), x, 1.8 * t, z); c.rotation.y = PI / 4; for (const s of [-.42, .42]) pose(new THREE.Mesh(new THREE.PlaneGeometry(.34 * t, .42 * t), basic({ color: fenetre })), x + s * t, .75 * t, z + .66 * t); };
const stand = (x, z, c1, c2) => {
  const raye = toile(256, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * 32, 0, 32, 64); } });
  pose(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.5, 24, 1, true), mat(0xffffff, { map: raye, side: THREE.DoubleSide })), x, .95, z); pose(new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.15, 24), mat(0xffffff, { map: raye })), x, 2.25, z); pose(new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), mat(0xf6b93b)), x, 2.88, z);
};

if (decor === "a") {
  ciel([[0, "#131a47"], [.34, "#3a3786"], [.6, "#9a5aa6"], [.76, "#f08fae"], [1, "#ffc0c4"]], true); scene.fog = new THREE.Fog(0x7a5a9c, 14, 46);
  pre("#2f6a58", ["#3c8068", "#255646", "#4c9276"], ["#7a5a5e", "#6b4c55", "#8b686a"]);
  colline(0, -26, 5.2, 0x6a4b95, .8); colline(0, -20, 3.4, 0x4b3f86, 1.3);
  for (const [x, z, t] of [[-6.4, -10, 2], [-3.3, -12, 2.1], [.3, -13, 2.4], [3.9, -11.5, 2.05], [7.2, -10, 2.1]]) maison(x, z, t, 0x8a6fae, 0x3a2f6b, 0xffd98a);
  for (const [x, z, t] of [[-4.7, -7.5, 1.1], [5.2, -7.6, 1.2], [-8, -8, 1.5], [8.4, -8, 1.5]]) arbre(x, z, t, 0x2c5f6a, 0x3a2c48);
  public_(["#e79a62", "#f3e4d2", "#8c78c4", "#c9705c", "#6fae9e", "#d9b27c"], 0x6b4a5a);
  // Les lampions : ceux du camp qui mène s'allument (moutarde pour moi, bleu pour l'autre)
  const rangs = [[3.15, -1.9], [3.95, -4.2]], lueur = [new THREE.PointLight(0xffc24a, 0, 9), new THREE.PointLight(0x55adff, 0, 9)]; lueur.forEach((l, i) => pose(l, i ? 2.8 : -2.8, 2.6, .4));
  for (const [y, z] of rangs) corde2(-5.5, y, 5.5, y, z, .5, 15, (p, i) => {
    const moi = p.x < 0, place = abs(p.x) / 5.5, c = new THREE.Color(moi ? 0xffc24a : 0x55adff), m = basic({ color: 0xffffff }), o = pose(new THREE.Mesh(new THREE.SphereGeometry(.21, 18, 14), m), p.x, p.y - .26, p.z); o.scale.y = 1.15;
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .05, 12), basic({ color: 0x2a2233 })); b.position.y = s * .21; o.add(b); }
    const g = pose(new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), p.x, p.y - .26, p.z + .05); g.scale.setScalar(1.05); let v = .5;
    bouge.push((T, dt, mene) => { const force = moi ? mene : -mene; v = mix(v, force > place - .45 ? 1 : .2, .08); m.color.copy(c).multiplyScalar(.28 + .95 * v); g.material.opacity = v * (.5 + .06 * sin(T * 6 + i)); o.rotation.z = .1 * sin(T * 1.6 + i); });
  });
  bouge.push((T, dt, mene) => { lueur[0].intensity = 7 + 9 * max(0, mene); lueur[1].intensity = 7 + 9 * max(0, -mene); });
  const l = new THREE.BufferGeometry(); l.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 40 }, () => [h(4.5), .3 + random() * 2.6, -1.8 + random() * 3]).flat(), 3)); const lu = new THREE.Points(l, new THREE.PointsMaterial({ size: .13, map: halo, color: 0xd9ff9a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(lu); bouge.push(T => { lu.position.set(.3 * sin(T * .5), .15 * sin(T * .8), 0); lu.material.opacity = .65 + .35 * sin(T * 2.3); }); // lucioles
}
if (decor === "b") {
  ciel([[0, "#2f9fdf"], [.55, "#8fd6f4"], [1, "#e9f8fb"]]); scene.fog = new THREE.Fog(0xcdeaf2, 18, 60);
  pre("#6cbb4e", ["#83cf60", "#57a53f", "#95da6d"], ["#c99a68", "#b98655", "#d9ae7c"]);
  colline(0, -28, 5, 0x9fd0b4, .8); colline(0, -21, 3.1, 0x74b978, 1.3);
  for (const [x, z, t] of [[-9, -11, 1.7], [-1.6, -13, 1.6], [2, -13, 1.5], [9, -11, 1.8]]) arbre(x, z, t, 0x4fa04a, 0x7d5636);
  stand(-4.4, -7, "#d8452b", "#fff6e6"); stand(4.6, -7, "#225f7d", "#fff6e6"); stand(0, -9.5, "#17805c", "#fff6e6");
  for (const [x, y, z, r] of [[-5, 8.6, -26, 1.3], [4.6, 9.8, -27, 1.6]]) for (const [a, b, k] of [[0, 0, 1], [-1.1, -.2, .7], [1.1, -.2, .75]]) pose(new THREE.Mesh(new THREE.SphereGeometry(r * k, 18, 14), basic({ color: 0xffffff })), x + a * r, y + b * r, z);
  public_(["#e98a4a", "#fff3e0", "#8fa7d8", "#d8604a", "#69b89a", "#e8c07a", "#8a5f46"], 0xfff3e0);
  fanions(["#d8452b", "#f6b93b", "#225f7d", "#fbf3e6", "#17805c"], 3.3, -1.9); fanions(["#f6b93b", "#17805c", "#d8452b", "#225f7d"], 4.3, -4.4);
  for (const [i, x] of [-4.1, -3.6, 3.7, 4.2].entries()) { const y = 2.3 + (i % 2) * .5, o = pose(new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 16), mat([0xd8452b, 0xf6b93b, 0x5fb8ff, 0x54d6a0][i], { roughness: .25 })), x, y, -2.1); o.scale.y = 1.2; scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, y - .35, -2.1), new THREE.Vector3(x, .8, -2.2)]), new THREE.LineBasicMaterial({ color: 0x17261f }))); bouge.push(T => { o.position.x = x + .06 * sin(T * 1.3 + i); }); }
}
if (decor === "c") { scene.background = new THREE.Color(0x0b0920); const c = createCircus(); scene.add(c.groupe); bouge.push((T, dt, mene, joie, x) => c.tick(dt, { danger: .3 + .3 * joie, x, peur: false, fete: false, final: false })); }

// ---------- La fosse de boue ----------
const boueT = toile(512, 512, (g, w) => { g.fillStyle = "#7a4a2a"; g.fillRect(0, 0, w, w); for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? "#96613b66" : "#5a351d66"; g.beginPath(); g.ellipse(random() * w, random() * w, 12 + random() * 50, 6 + random() * 18, 0, 0, 7); g.fill(); } });
const forme = (rx, rz) => { const f = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = 2 * PI * i / 60, r = 1 + .06 * sin(3 * a + 1) + .04 * sin(7 * a); f[i ? "lineTo" : "moveTo"](cos(a) * rx * r, sin(a) * rz * r); } return new THREE.ShapeGeometry(f); };
const bord = pose(new THREE.Mesh(forme(1.2, .98), mat(0x4a2c18)), 0, .014, .15), boue = pose(new THREE.Mesh(forme(1.08, .87), mat(0xffffff, { map: boueT, roughness: .16, metalness: .1 })), 0, .022, .15); boueT.repeat.set(.5, .5);
for (const m of [bord, boue]) { m.rotation.x = -PI / 2; m.receiveShadow = true; }
const bulles = Array.from({ length: 6 }, (_, i) => { const b = pose(new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), mat(0x6e472c, { roughness: .15 })), h(.6), .02, .15 + h(.45)); return { b, p: i * .7 }; });
bouge.push(T => bulles.forEach(({ b, p }) => { const k = (T * .5 + p) % 1.6; b.scale.setScalar(k < 1 ? k : 0.001); if (k > 1.55) b.position.set(h(.6), .02, .15 + h(.45)); }));

// ---------- Les animaux et la corde ----------
const qui = [q.get("moi") ?? "renard-roux", q.get("autre") ?? "chat-blanc"], ECART = 1.5;
const joueurs = await Promise.all(qui.map(async (look, i) => {
  const corps = await placeModel(animalPath("chien", look), { height: 1.62 * tailleDe(look) / 1.7 }), pivot = new THREE.Group(); pivot.add(corps); scene.add(pivot);
  corps.traverse(o => { if (o.isSkinnedMesh && !o.userData.pelage) o.castShadow = true; });
  return { cote: i ? 1 : -1, corps, pivot, rig: rigAnimal(corps, "chien", look), tire: -9, glisse: -9 };
}));
const cordeT = toile(64, 64, g => { g.fillStyle = "#e2bf86"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "#a9793f"; g.lineWidth = 11; for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); } }, 34, 1);
const corde = new THREE.Mesh(new THREE.BufferGeometry(), mat(0xffffff, { map: cordeT })); corde.castShadow = true; corde.frustumCulled = false; scene.add(corde);
const foulard = new THREE.Group(), rouge = mat(0xe0432b, { side: THREE.DoubleSide, roughness: .6 }); foulard.add(new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), rouge));
for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(s * .2, -.2, s * .26, -.55); f.lineTo(s * .06, -.46); f.lineTo(0, 0); foulard.add(new THREE.Mesh(new THREE.ShapeGeometry(f), rouge)); } scene.add(foulard);
const mottes = Array.from({ length: 70 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mat(decor === "c" ? 0x5a3822 : 0x6e4a30)); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), t: 0 }; }); let quelle = 0;
const jette = (x, sens, n) => { for (let i = 0; i < n; i++) { const g = mottes[quelle = (quelle + 1) % mottes.length]; g.m.visible = true; g.t = 0; g.m.scale.setScalar(.03 + random() * .06); g.m.position.set(x + h(.2), .08, .15 + h(.3)); g.v.set(sens * (.6 + random() * 2), 1.4 + random() * 2.4, h(1.2)); } };
const V = new THREE.Vector3(), gueule = j => { j.pivot.updateMatrixWorld(true); const b = j.rig.headBox; return j.rig.head.localToWorld(new THREE.Vector3((b.min.x + b.max.x) / 2, mix(b.min.y, b.max.y, .3), b.max.z * .96)); };

let T = 0, avant = performance.now(), mene = 0, but = 0, joie = 0, secousse = 0, prochain = 1.2; const score = [0, 0];
function coup(i) { const a = joueurs[i], b = joueurs[1 - i]; a.tire = T; b.glisse = T; score[i]++; but = max(-1, min(1, (score[0] - score[1]) / 3)); joie = 1; secousse = 1; jette(a.pivot.position.x - a.cote * .1, -a.cote * .5, 12); jette(b.pivot.position.x, b.cote * .8, 14); $("#moi").textContent = score[0]; $("#elle").textContent = score[1]; }
const SUITE = [0, 1, 0, 0, 1, 1, 1, 0], bosse = (t0, d) => { const k = (T - t0) / d; return k > 0 && k < 1 ? sin(k * PI) : 0; }; let rang = 0;
new ResizeObserver(() => { const w = boite.clientWidth, hh = boite.clientHeight; rendu.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }).observe(boite);
rendu.setAnimationLoop(() => {
  const n = performance.now(), dt = min(.05, (n - avant) / 1000); avant = n; T += dt;
  if (T > prochain) { coup(SUITE[rang++ % SUITE.length]); prochain = T + 1.9; }
  mene = mix(mene, but, .07); joie = max(0, joie - dt * .7); secousse = max(0, secousse - dt * 3);
  for (const j of joueurs) {
    const y = bosse(j.tire, .55), g = bosse(j.glisse, .6), force = -j.cote * mene;
    j.pivot.position.set(j.cote * (ECART + .22 * y - .2 * g) - mene * .55, 0, .15); j.pivot.rotation.set(0, -j.cote * 1.22, 0);
    j.corps.rotation.x = -.17 - .06 * force - .26 * y + .3 * g + .012 * sin(T * 17); // arc-bouté en arrière ; l'autre pique du nez
    j.rig.pose({ walk: .35 + .6 * max(y, g), phase: 5 * T + 6 * y, headPitch: -.08 - .15 * y + .2 * g, headYaw: j.cote * .12, tail: .35 * sin(T * 9), joie: y > .3 ? 1 : 0, triste: g > .2 ? 1 : 0, breath: .02 * sin(T * 4) });
  }
  const [a, b] = joueurs.map(gueule), creux = .1 * (1 - max(bosse(joueurs[0].tire, .6), bosse(joueurs[1].tire, .6))), pts = [];
  const bout = (p, j) => [new THREE.Vector3(p.x + j.cote * 1.75, .05, .95), new THREE.Vector3(p.x + j.cote * .95, .06, 1.0), new THREE.Vector3(p.x + j.cote * .28, p.y * .45, .75)];
  pts.push(...bout(a, joueurs[0]), a); for (let i = 1; i < 8; i++) { const k = i / 8; pts.push(new THREE.Vector3().lerpVectors(a, b, k).add(V.set(0, -4 * creux * k * (1 - k) + .02 * sin(T * 40 + i) * secousse, 0))); } pts.push(b, ...bout(b, joueurs[1]).reverse());
  corde.geometry.dispose(); corde.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .05, 8);
  foulard.position.lerpVectors(a, b, .5); foulard.position.y -= creux; foulard.rotation.z = .12 * sin(T * 3) + .3 * secousse * sin(T * 20); foulard.position.z += .06;
  for (const g of mottes) if (g.m.visible) { g.t += dt; g.v.y -= 8 * dt; g.m.position.addScaledVector(g.v, dt); g.m.rotation.x += 9 * dt; if (g.m.position.y < .03 && g.v.y < 0) { g.v.set(0, 0, 0); g.m.position.y = .03; } if (g.t > 1.3) g.m.visible = false; }
  for (const f of bouge) f(T, dt, mene, joie, foulard.position.x);
  const tan = Math.tan(cam.fov * PI / 360), Z = max(5.6, 2.75 / (tan * cam.aspect)), x = -mene * .35;
  const vue = 1.12 + max(0, Z * tan - 2.1) * .8; // cadre haut : les animaux descendent, le ciel et la fête prennent la place
  cam.position.set(x + h(.03) * secousse, 1.25 + Z * .16 + h(.03) * secousse, Z); cam.lookAt(x, vue, 0);
  rendu.render(scene, cam); window.__pret = T;
});
