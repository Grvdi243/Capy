// ============================================================
//  La fleur de la leçon à l'écran : de vrais pétales qui se chevauchent, fermés en boutons, qui s'ouvrent en éventail (démo validée
//  par Glady le 25/12/2026, design/maquettes-reussite/cinetic.html ; mise en scène d'après les règles de cinetic). Un seul canvas,
//  des images de pétales préparées une fois, des ressorts partout : rien ne s'arrête net.
//  creeFleurVue(canvas, { teintes, calme, place }) → la fleur ; creeVol(canvas) → la réponse qui s'envole et devient pétale.
//  Quelle part, quelle question : js/fleur.js. Piloté par src/components/moteurFleur.ts.
// ============================================================
import { couronnes, place as placeDe } from "./fleur.js";

const { sin, cos, min, max, exp, hypot, abs, PI } = Math, TAU = 2 * PI;
export const COEUR = 90 / 660; // rayon du rond où vit l'animal, en parts de la fleur
// Du centre au bord : pétales, rayon de la base, longueur, largeur, secondes par tour ; perle : un rond ; pointe : une feuille
const DESSIN = [
  { nb: 12, r: 78, long: 82, large: 54, tour: 46 }, { nb: 24, r: 158, long: 17, large: 17, perle: true, tour: 58 },
  { nb: 18, r: 134, long: 96, large: 46, tour: 66, pointe: true }, { nb: 16, r: 176, long: 100, large: 72, tour: 78 },
  { nb: 32, r: 276, long: 15, large: 15, perle: true, tour: 88 }, { nb: 20, r: 226, long: 116, large: 74, tour: 98 },
];
const ORDRE = [5, 3, 4, 2, 1, 0]; // du fond vers l'avant
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Le mélange de deux couleurs #rrggbb, k de 0 à 1. */
export const mele = (a, b, k) => { const y = rvb(b); return `#${rvb(a).map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")}`; };

/** Pour chaque part i sur n : les pétales (rang dans la couronne) qu'elle ouvre. Pur, testé. */
export function petalesDe(n, i) {
  const p = placeDe(n, i); if (!p) return null;
  const parts = couronnes(n)[p.c], { nb } = DESSIN[p.c];
  return { c: p.c, rangs: Array.from({ length: nb }, (_, k) => k).filter(k => Math.floor(k / nb * parts) === p.p) };
}

function trace(x, o) { // un pétale, base en (0, 0), pointe en haut
  x.beginPath();
  if (o.perle) { x.arc(0, -o.long / 2, o.long / 2, 0, TAU); return; }
  const l = o.large * .667, h = o.long, b = o.pointe ? .3 : .16, t = o.pointe ? .62 : .86;
  x.moveTo(0, 0); x.bezierCurveTo(l, -h * b, l, -h * t, 0, -h); x.bezierCurveTo(-l, -h * t, -l, -h * b, 0, 0); x.closePath();
}
const MARGE = 16;
/** L'image d'un pétale : on (gagné), vide (bouton fermé), rate (contour), clair (la lumière qui passe). */
function image(o, sorte, coul, teintes, res) {
  const c = document.createElement("canvas"); c.width = Math.ceil((o.large + 2 * MARGE) * res); c.height = Math.ceil((o.long + 2 * MARGE) * res);
  const x = c.getContext("2d"); x.scale(res, res); x.translate(o.large / 2 + MARGE, o.long + MARGE); trace(x, o);
  if (sorte === "rate") { x.fillStyle = "#ffffff14"; x.fill(); x.strokeStyle = "#ffffffd9"; x.lineWidth = o.perle ? 2.4 : 2.8; x.setLineDash(o.perle ? [] : [9, 7]); x.lineCap = "round"; x.stroke(); return c; }
  if (sorte === "clair") { x.fillStyle = "#fff"; x.fill(); return c; }
  const on = sorte === "on", g = x.createLinearGradient(0, 0, 0, -o.long);
  if (on) { g.addColorStop(0, mele(coul, teintes.nuit, .3)); g.addColorStop(.42, coul); g.addColorStop(1, mele(coul, "#ffffff", .42)); }
  else { g.addColorStop(0, mele(teintes.fond, teintes.nuit, .3)); g.addColorStop(1, mele(teintes.fond, "#ffffff", .16)); }
  x.save(); x.shadowColor = teintes.bord + "a6"; x.shadowBlur = 9 * res; x.fillStyle = g; x.fill(); x.restore();
  if (o.perle) return c;
  x.save(); x.clip(); // le pli : une moitié dans l'ombre, et une nervure claire
  x.fillStyle = teintes.nuit + "1e"; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(o.large * .07, -o.long * .5, 0, -o.long); x.lineTo(o.large, -o.long); x.lineTo(o.large, 0); x.fill();
  if (on) { x.strokeStyle = "#ffffff8c"; x.lineWidth = 1.7; x.lineCap = "round"; x.beginPath(); x.moveTo(0, -o.long * .2); x.quadraticCurveTo(o.large * .06, -o.long * .5, 0, -o.long * .8); x.stroke(); }
  x.restore(); return c;
}
/** Un canvas net sans excès : 2 points par pixel au plus, moins sur un grand écran. */
const finesse = (l, h) => min(2, window.devicePixelRatio || 1, Math.sqrt(3.4e6 / max(1, l * h)));

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ teintes: { couronnes: string[], fond: string, nuit: string, bord: string }, calme?: boolean, place?: (o: { x: number, y: number, t: number }) => void }} options
 *   place : à chaque image, où est la fleur et sa taille (l'animal la suit)
 */
export function creeFleurVue(canvas, { teintes, calme = false, place = () => {} }) {
  const x = canvas.getContext("2d");
  let L = 0, H = 0, d = 1, res = 0, images = [], avant = 0, temps = 0, vite = 1, ondes = [], agite = 0, raf = 0, fini = false, n = 0;
  const cam = { x: { v: 0, d: 0, but: 0 }, y: { v: 0, d: 0, but: 0 }, t: { v: 0, d: 0, but: 0 } }, serre = { v: 1, d: 0, but: 1 }; let raide = 9;
  const P = DESSIN.map((o, c) => Array.from({ length: o.nb }, (_, i) => ({ c, i, a: TAU * (i + (c % 2 ? .5 : 0)) / o.nb, etat: "vide", o: 0, vo: 0, an: 0, va: 0, att: 0, col: 0, trou: 0, trouBut: 0 })));
  const tours = DESSIN.map(() => 0);
  const rends = () => { for (const im of images) for (const c of Object.values(im)) c.width = c.height = 0; images = []; }; // Safari ne rend la mémoire d'un canvas qu'à ce prix
  const prepare = () => { const r = min(3, max(1, d * cam.t.but / 660 * 1.15)); if (images.length && r <= res * 1.2) return; res = r; rends(); images = DESSIN.map((o, c) => Object.fromEntries(["on", "vide", "rate", "clair"].map(s => [s, image(o, s, teintes.couronnes[c], teintes, res)]))); };
  const mesure = () => { const l = canvas.clientWidth, h = canvas.clientHeight; if (!l || !h || (l === L && h === H)) return; L = l; H = h; d = finesse(l, h); canvas.width = Math.round(l * d); canvas.height = Math.round(h * d); reveille(); };
  const ro = new ResizeObserver(mesure); ro.observe(canvas);
  const ressort = (s, w, z, h) => { s.d += (w * w * (s.but - s.v) - 2 * z * w * s.d) * h; s.v += s.d * h; };

  function avance(dt) {
    temps += dt; const pas = max(1, Math.ceil(dt * 120)), h = dt / pas;
    for (let k = 0; k < pas; k++) {
      for (const s of [cam.x, cam.y, cam.t]) ressort(s, raide, 1, h);
      ressort(serre, serre.but < 1 ? 15 : 11, serre.but < 1 ? 1 : .42, h);
      for (const couronne of P) for (const q of couronne) {
        if (q.att > 0) { q.att -= h; continue; }
        const but = q.etat === "on" ? 1 : 0;
        if (but !== q.o || q.vo) { q.vo += (170 * (but - q.o) - 13 * q.vo) * h; q.o += q.vo * h; if (abs(q.vo) < .002 && abs(but - q.o) < .002) { q.o = but; q.vo = 0; } }
        if (q.an) { q.va += (-110 * q.an - 16.4 * q.va) * h; q.an += q.va * h; if (abs(q.an) < .0006 && abs(q.va) < .004) q.an = q.va = 0; }
        q.col += (but - q.col) * min(1, (but ? 26 : 9) * h); q.trou += (q.trouBut - q.trou) * min(1, 8 * h);
      }
    }
    vite = 1 + (vite - 1) * exp(-dt * 1.25);
    if (!calme) DESSIN.forEach((o, c) => { tours[c] = (tours[c] + dt * vite * TAU / o.tour * (c % 2 ? -1 : 1)) % TAU; });
    ondes = ondes.filter(w => (w.t += dt) < 1.6);
  }
  // L'onde qui traverse la fleur : elle soulève et éclaire chaque pétale à son passage
  const bosse = (px, py) => { let s = 0; for (const w of ondes) { const q = (w.t - hypot(px - w.x, py - w.y) / w.v) / .085; if (abs(q) < 3) s += w.f * exp(-q * q) * exp(-w.t * 1.1); } return s; };

  function dessine() {
    const k = cam.t.v / 660 * d, X = cam.x.v * d, Y = cam.y.v * d;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, canvas.width, canvas.height);
    x.fillStyle = "#ffffff08"; // au loin, d'immenses pétales tournent à peine : la fleur continue hors de l'écran
    for (const [r, nb, long, large, s] of [[330, 14, 250, 150, .05], [500, 18, 330, 190, -.034]]) for (let i = 0; i < nb; i++) { const a = TAU * i / nb + (calme ? 0 : temps * s), ca = cos(a) * k, sa = sin(a) * k; x.setTransform(ca, sa, -sa, ca, X + sa * r, Y - ca * r); trace(x, { long, large }); x.fill(); }
    for (const c of ORDRE) {
      const o = DESSIN[c], im = images[c], souffle = calme ? 0 : 3.2 * sin(temps * 1.15 - c * .75);
      const pose = (img, a, sx, sy, alpha, plus) => {
        if (alpha < .01) return;
        const r = (o.r + souffle) * serre.v + plus, ca = cos(a) * k, sa = sin(a) * k; x.globalAlpha = min(1, alpha);
        if (o.perle) { const m = r + o.long / 2; x.setTransform(ca * sx, sa * sx, -sa * sx, ca * sx, X + sa * m, Y - ca * m); x.translate(0, o.long / 2); }
        else x.setTransform(ca * sx, sa * sx, -sa * sy, ca * sy, X + sa * r, Y - ca * r);
        x.drawImage(img, -(o.large / 2 + MARGE), -(o.long + MARGE), o.large + 2 * MARGE, o.long + 2 * MARGE);
      };
      for (const q of P[c]) { // les boutons fermés, et les trous
        if (q.col > .985 && !q.an) continue;
        const a = q.a + tours[c], b = ondes.length ? bosse(sin(a) * o.r, -cos(a) * o.r) : 0, f = q.etat === "on" ? 0 : max(0, q.o) * .9; // f : il essaie de s'ouvrir
        pose(im.vide, a, (o.perle ? .62 : .36) + .1 * b + f, (o.perle ? .62 : .66) + .06 * b, (1 - q.trou) * (.8 + b * .5), b * 7);
        if (q.trou > .01) pose(im.rate, a, .3 + .56 * q.trou, .6 + .32 * q.trou, q.trou * (1 - q.col), b * 7);
      }
      for (const q of P[c]) { // les pétales ouverts, par-dessus
        if (q.col < .01) continue;
        const a = q.a + tours[c] + q.an, b = ondes.length ? bosse(sin(a) * o.r, -cos(a) * o.r) : 0, s = max(0, q.o);
        const sx = (o.perle ? .3 + .7 * s : .34 + .66 * s) * (1 + .05 * b), sy = o.perle ? sx : .55 + .45 * s + .07 * b;
        pose(im.on, a, sx, sy, q.col, b * 13); if (b > .03) pose(im.clair, a, sx, sy, min(.32, b * .3), b * 13);
      }
    }
    const R = 90 * (1 + (serre.v - 1) * .35); // le cœur, où vit l'animal
    x.setTransform(k, 0, 0, k, X, Y); x.globalAlpha = 1;
    x.save(); x.shadowColor = teintes.bord + "99"; x.shadowBlur = 16 * k; x.fillStyle = "#fff3dd"; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore();
    const g = x.createRadialGradient(0, -R * .25, R * .2, 0, 0, R); g.addColorStop(0, "#ffffff"); g.addColorStop(.72, "#fff6e6"); g.addColorStop(1, "#f9dfb6");
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill();
    x.fillStyle = teintes.nuit + "26"; x.beginPath(); x.ellipse(0, R * .8, R * .46, R * .1, 0, 0, TAU); x.fill();
  }
  function boucle(t) {
    raf = 0; if (fini || document.hidden) return;
    const vif = temps <= agite;
    if (calme && !vif) return; // mouvements réduits : plus rien ne bouge, on ne dessine plus
    raf = requestAnimationFrame(boucle);
    if (t - avant < (vif ? 1000 / 60 : 1000 / 30) - 4) return; // au repos 30 images par seconde ; jamais plus de 60
    const dt = min(.05, (t - avant) / 1000); avant = t; avance(dt);
    if (images.length && L) { dessine(); place({ x: cam.x.v, y: cam.y.v, t: cam.t.v }); }
  }
  function reveille(s = 1.8) { agite = max(agite, temps + s); if (!raf && !fini) raf = requestAnimationFrame(boucle); }
  const visible = () => { if (!document.hidden) reveille(.2); };
  document.addEventListener("visibilitychange", visible);
  mesure();
  const de = i => { const p = petalesDe(n, i); return p ? p.rangs.map(k => P[p.c][k]) : []; };
  const tousVides = () => { for (const q of P.flat()) Object.assign(q, { etat: "vide", trouBut: 0, att: 0 }); };

  return {
    /** Où elle est (px) et sa taille ; net : tout de suite, sans glisser. */
    camera({ x: X, y: Y, t }, { net = false, w = 9 } = {}) {
      raide = w; cam.x.but = X; cam.y.but = Y; cam.t.but = t;
      if (net || calme || !cam.t.v) for (const s of [cam.x, cam.y, cam.t]) { s.v = s.but; s.d = 0; }
      if (images.length && L) place({ x: cam.x.v, y: cam.y.v, t: cam.t.v });
      prepare(); reveille();
    },
    /** Telle quelle, sans animation : leçon ouverte ou reprise. */
    /** @param {{ n: number, justes: number[], ratees: number[], demis?: number[] }} e */
    montre({ n: total, justes, ratees, demis = [] }) {
      n = total; tousVides();
      // Une demi-part (petite faute) : un pétale sur deux reste un contour
      for (const i of justes) de(i).forEach((q, k) => Object.assign(q, demis.includes(i) && k % 2 ? { etat: "rate", trou: 1, trouBut: 1 } : { etat: "on", o: 1, vo: 0, col: 1, an: 0, va: 0 }));
      for (const i of ratees) for (const q of de(i)) Object.assign(q, { etat: "rate", trou: 1, trouBut: 1 });
      reveille();
    },
    /** Tout se referme, en douceur : la fin va la rejouer part après part. */
    vide(total) { n = total; tousVides(); reveille(); },
    /** Le pétale de cette part où la couleur va se poser : le plus bas qu'on voit bien, du côté du doigt. ou() suit la rotation. */
    cible(i, cote, { haut = 0, bas = H, gauche = 0, droite = L } = {}) {
      const qs = de(i); if (!qs.length) return null;
      const o = DESSIN[qs[0].c], ou = q => { const k = cam.t.v / 660, a = q.a + tours[q.c], r = o.r + o.long * .5; return { x: cam.x.v + sin(a) * r * k, y: cam.y.v - cos(a) * r * k, a, l: o.large * k, h: o.long * k, perle: Boolean(o.perle) }; };
      const gene = q => { const z = ou(q); return (z.x < gauche + 26 || z.x > droite - 26 ? 400 : 0) + (z.y < haut + 14 ? 400 : 0) + (z.y > bas - 14 ? 400 : 0) - z.y * .6 - cote * z.x * .5; };
      const q = qs.reduce((a, b) => (gene(b) < gene(a) ? b : a)); return { rang: q.i, ou: () => ou(q) };
    },
    /** La part s'ouvre ; depuis : le pétale touché, les autres se déplient à partir de lui comme un éventail.
     *  demi : un demi-point, un pétale sur deux reste un contour (comme la démo design/duree-lecon/fleur.js). */
    ouvre(i, depuis = -1, demi = false) {
      const qs = de(i), z = qs.find(q => q.i === depuis) ?? qs[qs.length >> 1];
      for (const q of qs) {
        if (demi && abs(q.i - z.i) % 2) { q.etat = "rate"; q.trouBut = 1; continue; }
        q.etat = "on"; q.trouBut = 0; q.vo = 0; if (calme) { q.o = 1; continue; } q.o = q === z ? .55 : .1; q.att = abs(q.i - z.i) * (q.c === 4 ? .014 : .03); q.an = z.a - q.a; q.va = 0; }
      reveille(2.2);
    },
    /** La part essaie de s'ouvrir, et reste vide. */
    rate(i) { for (const q of de(i)) { if (q.etat === "on") continue; q.etat = "rate"; q.trouBut = 1; if (!calme) q.vo = 2.2; } reveille(); },
    /** Une onde part de ce point de l'écran et traverse la fleur. */
    onde(X = cam.x.v, Y = cam.y.v, f = 1, v = 760) { if (calme || !cam.t.v) return; const k = cam.t.v / 660; ondes.push({ x: (X - cam.x.v) / k, y: (Y - cam.y.v) / k, f, v, t: 0 }); reveille(); },
    /** Elle se ramasse, puis éclot d'un coup en tournant : une couronne est complète. */
    async eclot(force = 1) { if (calme) return; reveille(4.5); serre.but = 1 - .2 * force; await new Promise(ok => { setTimeout(ok, 210); }); serre.but = 1; vite = 5 + 9 * force; ondes.push({ x: 0, y: 0, f: 1.1 * force, v: 620, t: 0 }); },
    get x() { return cam.x.v; }, get y() { return cam.y.v; }, get t() { return cam.t.v; },
    dispose() { fini = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", visible); rends(); canvas.width = canvas.height = 0; },
  };
}

// ---------- La réponse s'envole : du bouton au pétale ----------
const N = 64, doux = k => k * k * (3 - 2 * k), sup = (v, p) => Math.sign(v) * abs(v) ** (2 / p);
const angle = i => -PI / 2 + TAU * i / N;
const PETALE = Array.from({ length: N }, (_, i) => { const g = i >= N / 2, t = (i % (N / 2)) / (N / 2), u = 1 - t, y = g ? [.5, .34, -.36, -.5] : [-.5, -.36, .34, .5]; return [(g ? -1 : 1) * 3 * u * t * .667, u ** 3 * y[0] + 3 * u * u * t * y[1] + 3 * u * t * t * y[2] + t ** 3 * y[3]]; });
const BOITE = PETALE.map((_, i) => [sup(cos(angle(i)), 5.5) / 2, sup(sin(angle(i)), 5.5) / 2]), ROND = PETALE.map((_, i) => [cos(angle(i)) / 2, sin(angle(i)) / 2]);

/**
 * Le trajet, à l'instant t (0 à 1) : du rectangle « de » (px) au pétale « fin », en contournant la carte par le bord. Il part de l'arrêt
 * et arrive encore lancé : l'éventail reprend sa vitesse. m : 0 bouton, 1 pétale. Pur, testé.
 */
export function trajet(t, de, fin, cote, { gauche, droite }) {
  const A = { x: de.x + de.l / 2, y: de.y + de.h / 2 }, L = droite - gauche, B = { x: gauche + L * (cote > 0 ? 1.2 : -.2), y: (A.y + fin.y) / 2 };
  const e = t * t * (2.1 - 1.1 * t), u = 1 - e, m = doux(min(1, t / .5)), a0 = cote * PI / 2, da = Math.atan2(sin(fin.a - a0), cos(fin.a - a0));
  const s = 1 - .17 * doux(max(0, (t - .55) / .45)); // couché d'abord : la longueur du bouton devient celle du pétale
  return {
    x: u * u * A.x + 2 * u * e * B.x + e * e * fin.x, y: u * u * A.y + 2 * u * e * B.y + e * e * fin.y, m, a: a0 + da * doux(t),
    l: de.h * (fin.l * 1.2 / de.h) ** m * s, h: de.l * (fin.h * 1.2 / de.l) ** m * s * (1 + .22 * sin(PI * min(1, max(0, (t - .35) / .65)))),
  };
}
/** Un canvas par-dessus l'exercice ; vole({ de, ou, couleur, cote, bords }) : promesse tenue au contact (ou si on quitte). */
export function creeVol(canvas) {
  const x = canvas.getContext("2d"); let fini = false, lache = null;
  return {
    vole({ de, ou, couleur, cote, bords, duree = 560 }) {
      const d = finesse(canvas.clientWidth, canvas.clientHeight); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d;
      const peint = (f, but, alpha, gros) => {
        x.setTransform(d, 0, 0, d, 0, 0); x.translate(f.x, f.y); x.rotate(f.a); x.globalAlpha = alpha; x.beginPath();
        for (let i = 0; i < N; i++) x.lineTo((BOITE[i][0] + (but[i][0] - BOITE[i][0]) * f.m) * f.l * gros, (BOITE[i][1] + (but[i][1] - BOITE[i][1]) * f.m) * f.h * gros);
        x.closePath(); x.fill();
      };
      return new Promise(ok => {
        lache = ok; const debut = performance.now();
        requestAnimationFrame(function pas(n) {
          if (fini) { ok(); return; }
          const t = min(1, max(0, (n - debut) / duree)), fin = ou(), but = fin.perle ? ROND : PETALE;
          x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height);
          if (t >= 1) { canvas.width = canvas.height = 0; ok(); return; }
          x.fillStyle = couleur; // sa traîne, puis lui
          for (let i = 7; i > 0; i--) { const q = t - i * .022; if (q > .24) peint(trajet(q, de, fin, cote, bords), but, .16 * (1 - i / 8), 1 - i * .085); }
          x.shadowColor = "#07182e80"; x.shadowBlur = 14 * d; const f = trajet(t, de, fin, cote, bords); peint(f, but, 1, 1); x.shadowBlur = 0;
          if (!fin.perle) { x.globalAlpha = .6 * f.m; x.strokeStyle = "#fff"; x.lineWidth = 1.6; x.lineCap = "round"; x.beginPath(); x.moveTo(0, f.h * .3); x.quadraticCurveTo(f.l * .06, 0, 0, -f.h * .3); x.stroke(); }
          requestAnimationFrame(pas);
        });
      });
    },
    dispose() { fini = true; canvas.width = canvas.height = 0; lache?.(); },
  };
}
