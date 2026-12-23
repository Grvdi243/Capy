// ============================================================
//  Le cirque de nuit de La Bombe (js/bombe-scene.js) : piste à la rosace de pagne, chapiteau, ampoules qui courent,
//  projecteurs, et un public dont on ne voit que les yeux.
//  createCircus() → { groupe, tick(dt, { danger, x, peur, fete, final }), eteins(), rallume(), marque(x, z), flash(couleur) }
//  danger 0 → 1 : ampoules plus vives et rouges, yeux écarquillés ; x : ce que tout le monde regarde.
// ============================================================
import * as THREE from "three";

const { sin, cos, PI, max, min, random, floor, abs } = Math;
const toile = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const RAYON = 3.55;

// La piste : bois sombre verni et grande rosace de pagne (motif de Capy), en couronnes
const piste = () => toile(1536, 1536, g => {
  const M = 768; g.fillStyle = "#7c2418"; g.fillRect(0, 0, 1536, 1536); g.translate(M, M);
  const disque = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  const tour = (n, f) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(2 * PI * i / n); f(i); g.restore(); } };
  const petale = (r0, r1, l, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -r0); g.bezierCurveTo(l, -r0 - (r1 - r0) * .3, l, -r1 + (r1 - r0) * .25, 0, -r1); g.bezierCurveTo(-l, -r1 + (r1 - r0) * .25, -l, -r0 - (r1 - r0) * .3, 0, -r0); g.fill(); };
  disque(766, "#f6b93b"); disque(738, "#17261f"); disque(724, "#d8452b");
  tour(36, i => petale(560, 716, 52, i % 2 ? "#a5301c" : "#f6b93b")); tour(36, i => petale(596, 690, 24, i % 2 ? "#f6b93b" : "#d8452b"));
  disque(556, "#17261f"); disque(546, "#17694f");
  tour(48, i => { g.fillStyle = i % 3 ? "#cdebdd" : "#f6b93b"; g.beginPath(); g.arc(0, -512, i % 3 ? 10 : 17, 0, 7); g.fill(); });
  tour(24, i => petale(330, 484, 46, i % 2 ? "#0e4434" : "#f6b93b")); tour(24, i => petale(366, 460, 20, i % 2 ? "#f6b93b" : "#d8452b"));
  disque(326, "#17261f"); disque(316, "#225f7d");
  tour(16, i => petale(120, 306, 50, i % 2 ? "#163f56" : "#66acce")); tour(16, () => petale(170, 270, 20, "#fbf3e6"));
  disque(126, "#17261f"); disque(116, "#f6b93b"); disque(70, "#d8452b"); disque(28, "#fbf3e6");
  g.globalAlpha = .13; g.fillStyle = "#000"; for (let y = -768; y < 768; y += 96) g.fillRect(-768, y, 1536, 4); // lames du plancher
});
// Le chapiteau : bandes rouges et bleu nuit, plis ombrés, plus sombre vers le haut
const bache = () => toile(1024, 512, g => {
  for (let i = 0; i < 16; i++) {
    const x = i * 64, d = g.createLinearGradient(x, 0, x + 64, 0), c = i % 2 ? ["#4d1220", "#a92f2b", "#6b1a22"] : ["#101c3c", "#28467a", "#14234a"];
    c.forEach((v, k) => d.addColorStop(k / 2, v)); g.fillStyle = d; g.fillRect(x, 0, 64, 512);
  }
  const o = g.createLinearGradient(0, 0, 0, 512); o.addColorStop(0, "#070616e6"); o.addColorStop(.45, "#07061640"); o.addColorStop(1, "#070616d9"); g.fillStyle = o; g.fillRect(0, 0, 1024, 512);
});
const halo = c => toile(64, 64, g => { const d = g.createRadialGradient(32, 32, 1, 32, 32, 31); d.addColorStop(0, "#fff"); d.addColorStop(.2, c); d.addColorStop(1, "#0000"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
const faisceau = () => toile(128, 256, g => {
  for (let y = 0; y < 256; y++) { const l = 6 + y * .22, d = g.createLinearGradient(64 - l, 0, 64 + l, 0), a = .55 * (1 - y / 256) ** .7; d.addColorStop(0, "#fff0"); d.addColorStop(.5, `rgba(255,255,255,${a})`); d.addColorStop(1, "#fff0"); g.fillStyle = d; g.fillRect(64 - l, y, 2 * l, 1); }
});

export function createCircus() {
  const groupe = new THREE.Group(), ajoute = (...m) => { groupe.add(...m); return m[0]; };
  const basic = o => new THREE.MeshBasicMaterial({ fog: false, ...o });

  // ---------- Sol, podium, chapiteau ----------
  const sol = ajoute(new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ color: 0x120d24, roughness: .9 }))); sol.rotation.x = -PI / 2; sol.position.y = -.42; sol.receiveShadow = true;
  const plateau = ajoute(new THREE.Mesh(new THREE.CircleGeometry(RAYON, 96), new THREE.MeshStandardMaterial({ map: piste(), roughness: .38, metalness: .05 }))); plateau.rotation.x = -PI / 2; plateau.receiveShadow = true;
  const bord = ajoute(new THREE.Mesh(new THREE.CylinderGeometry(RAYON + .1, RAYON + .22, .42, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x8e2a1c, roughness: .5 }))); bord.position.y = -.21;
  const levre = ajoute(new THREE.Mesh(new THREE.TorusGeometry(RAYON + .05, .07, 12, 96), new THREE.MeshStandardMaterial({ color: 0xf6b93b, roughness: .3, metalness: .5 }))); levre.rotation.x = PI / 2;
  const tissu = bache(); tissu.wrapS = THREE.RepeatWrapping; tissu.repeat.x = 3;
  const mur = ajoute(new THREE.Mesh(new THREE.CylinderGeometry(9.5, 11, 9, 64, 1, true), basic({ map: tissu, side: THREE.BackSide }))); mur.position.y = 3.6;
  const plafond = ajoute(new THREE.Mesh(new THREE.ConeGeometry(9.6, 4.5, 64, 1, true), basic({ map: tissu, side: THREE.BackSide, color: 0x9a92b8 }))); plafond.position.y = 10.3;

  // ---------- Ampoules : le tour de la piste et des guirlandes ----------
  const places = [];
  for (let i = 0; i < 54; i++) { const a = 2 * PI * i / 54; places.push([cos(a) * (RAYON + .2), -.17, sin(a) * (RAYON + .2), .085, i, 0]); }
  for (let k = 0; k < 4; k++) for (let i = 0; i <= 15; i++) { const u = i / 15, x = -6 + 12 * u; places.push([x, 4.1 + k * .75 - sin(u * PI * 2 % PI) * (.75 - .05 * k), -3.2 - k * .9, .085, i + k * 4, 1]); }
  const verre = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), basic({ color: 0xffffff }), places.length), m4 = new THREE.Matrix4(), coul = new THREE.Color();
  places.forEach(([x, y, z, r], i) => verre.setMatrixAt(i, m4.makeScale(r, r, r).setPosition(x, y, z)));
  const pts = new THREE.BufferGeometry();
  pts.setAttribute("position", new THREE.Float32BufferAttribute(places.flatMap(p => p.slice(0, 3)), 3)); pts.setAttribute("color", new THREE.BufferAttribute(new Float32Array(places.length * 3), 3));
  ajoute(verre, new THREE.Points(pts, new THREE.PointsMaterial({ size: 1.25, map: halo("#ffffff73"), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  const couleurs = [0xffc247, 0xff5a3c, 0x54d6a0, 0x5fb8ff].map(c => new THREE.Color(c)), rouge = new THREE.Color(0xff2413), blanc = new THREE.Color(0xfff3c4);

  // ---------- Le public : des paires d'yeux dans le noir ----------
  const yeux = [];
  for (let rang = 0; rang < 4; rang++) for (let i = 0; i < 15 + rang * 2; i++) {
    const a = PI * (1.12 + .76 * (i + (rang % 2 ? .5 : 0) + random() * .35) / (15 + rang * 2)), r = 5 + rang * .85;
    yeux.push({ x: cos(a) * r, y: .35 + rang * .55 + random() * .15, z: sin(a) * r, t: .075 + random() * .05, clin: random() * 6, saut: random() * 6, c: [0xfff7d6, 0xdfffe9, 0xffe0d0, 0xe2f0ff][floor(random() * 4)] });
  }
  const oeil = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20), basic({ color: 0xffffff }), yeux.length * 2), pupille = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16), basic({ color: 0x0a0814 }), yeux.length * 2);
  const tetes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), basic({ color: 0x0c0a1c }), yeux.length);
  yeux.forEach((e, i) => { for (const k of [0, 1]) oeil.setColorAt(2 * i + k, coul.setHex(e.c)); });
  for (const m of [verre, oeil, pupille, tetes]) m.frustumCulled = false;
  ajoute(tetes, oeil, pupille);

  // ---------- Projecteurs, confettis de poussière, brûlures ----------
  const tFaisceau = faisceau(), rayons = [-1, 1, -.45, .45].map((s, i) => {
    const m = ajoute(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9), basic({ map: tFaisceau, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: .3, color: [0xffe2a0, 0x9fd4ff, 0xff9a86, 0x9ff0cc][i] })));
    m.geometry = m.geometry.clone().translate(0, -4.5, 0); m.position.set(s * 4.4, 7.6, -2.2 - (i > 1 ? 1.4 : 0)); return { m, s };
  });
  const poussiere = new THREE.BufferGeometry(); poussiere.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 110 }, () => [(random() - .5) * 8, random() * 5, (random() - .5) * 5]).flat(), 3));
  const grains = ajoute(new THREE.Points(poussiere, new THREE.PointsMaterial({ size: .05, map: halo("#ffffffaa"), color: 0xffe6b0, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  const brule = toile(128, 128, g => { const d = g.createRadialGradient(64, 64, 6, 64, 64, 62); d.addColorStop(0, "#0a0604f2"); d.addColorStop(.5, "#0a0604b0"); d.addColorStop(1, "#0a060400"); g.fillStyle = d; g.beginPath(); for (let i = 0; i < 26; i++) { const a = 2 * PI * i / 26, r = i % 2 ? 62 : 40 + random() * 12; g.lineTo(64 + cos(a) * r, 64 + sin(a) * r); } g.fill(); });

  let T = 0, course = 0, courant = 1, vise = 1, teinte = null, teinteFin = 0, dx = 0, sombre = 1;
  const pose = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  return {
    groupe,
    eteins() { courant = 0; vise = 0; }, rallume() { vise = 1; },
    flash(c, duree = .5) { teinte = new THREE.Color(c); teinteFin = T + duree; },
    marque(x, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map: brule, transparent: true, depthWrite: false })); m.rotation.set(-PI / 2, 0, random() * 6); m.position.set(x, .006 + random() * .002, z); groupe.add(m); },
    tick(dt, { danger, x, peur, fete, final }) {
      T += dt; sombre += ((final ? .3 : 1) - sombre) * min(1, 4 * dt); dx += (x - dx) * min(1, 5 * dt);
      courant += (vise - courant) * min(1, 2.2 * dt); const vacille = courant < .97 && vise ? (random() < .35 ? .25 : 1) : 1;
      // Les ampoules courent autour de la piste ; plus ça chauffe, plus elles vont vite et rougissent
      course += dt * (3 + 22 * danger + (fete ? 14 : 0));
      const col = pts.attributes.color, flash = teinte && T < teinteFin;
      places.forEach((p, i) => {
        const allume = p[5] ? .55 + .45 * sin(T * 2.4 + p[4] * 1.7) : ((p[4] - floor(course)) % 3 + 3) % 3 === 0 ? 1 : .16;
        coul.copy(p[5] || fete ? couleurs[(p[4] + (fete ? floor(T * 8) : 0)) % 4] : blanc).lerp(rouge, fete ? 0 : danger * (p[5] ? .85 : 1)); if (flash) coul.copy(teinte);
        coul.multiplyScalar((flash ? 1 : allume) * courant * vacille * (final && !fete ? .1 : 1)); col.setXYZ(i, coul.r, coul.g, coul.b); verre.setColorAt(i, coul.multiplyScalar(1.4).addScalar(.04));
      });
      col.needsUpdate = true; verre.instanceColor.needsUpdate = true;
      // Le public suit la bombe des yeux, les écarquille, puis se cache au boum
      yeux.forEach((e, i) => {
        const saute = fete ? abs(sin(T * 7 + e.saut)) * .28 : 0, ty = e.y + saute + .02 * sin(T * 1.6 + e.saut) - (peur ? .5 : 0) * (1 - rangPeur(e));
        const cligne = (T * .9 + e.clin) % 5 < .13 && danger < .5 ? .1 : 1, ouvre = peur ? .12 : cligne * (.72 + .55 * danger), g = e.t * (1 + .35 * danger);
        v.set(e.x, ty - .1, e.z - .05); tetes.setMatrixAt(i, pose.compose(v, q.identity(), s3.set(e.t * 4.2, e.t * 4.6, e.t * 2)));
        for (const k of [0, 1]) {
          const ex = e.x + (k ? 1 : -1) * e.t * 1.25, reg = max(-1, min(1, (dx * 1.6 - e.x) / 5));
          oeil.setMatrixAt(2 * i + k, pose.compose(v.set(ex, ty, e.z + e.t * 2.2), q, s3.set(g, g * ouvre, 1)));
          pupille.setMatrixAt(2 * i + k, pose.compose(v.set(ex + reg * g * .42, ty - g * .12 * ouvre, e.z + e.t * 2.2 + .01), q, s3.set(g * (.52 - .24 * danger), g * (.52 - .24 * danger) * min(1, ouvre * 1.3), 1)));
        }
      });
      for (const m of [oeil, pupille, tetes]) m.instanceMatrix.needsUpdate = true;
      // Projecteurs : ils se promènent, puis se fixent sur la bombe
      rayons.forEach(({ m }, i) => {
        const vers = final ? 1 : min(1, danger * 1.6), but = sin(T * (.7 + .13 * i) + i * 2) * 2.6 * (1 - vers) + dx * vers;
        m.rotation.z = Math.atan2(but - m.position.x, 7.6); m.material.opacity = (final ? (fete ? .22 : 0) : .5 + .3 * danger) * courant * vacille;
      });
      const p = poussiere.attributes.position; for (let i = 0; i < p.count; i++) { p.setY(i, (p.getY(i) + dt * (.12 + .5 * danger)) % 5); p.setX(i, p.getX(i) + sin(T + i) * dt * .06); } p.needsUpdate = true;
      grains.material.opacity = .7 * courant; mur.material.color.setScalar(sombre * (.5 + 1 * courant * vacille)); plafond.material.color.setScalar(.3 + .4 * courant);
    },
  };
}
const rangPeur = e => (e.y > 1.6 ? .4 : 0);
