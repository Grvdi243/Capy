// ============================================================
//  La vitre embuée (coup de folie « vitre », js/folies.js) : son souffle couvre l'écran, puis il y écrit
//  de la patte (ou de l'aile) le prénom de la personne et un cœur (ou un grand cœur seul).
//  Un seul plan devant l'objectif ; la buée et les lettres sont dessinées dans une toile, refaite seulement quand ça change.
// ============================================================
import * as THREE from "three";

const L = 640, ECRITURE = '700 100px "Caveat Variable", "Segoe Print", cursive';
const coeurAt = k => { const a = Math.PI * 2 * k; return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; };

export function creerBuee() {
  const toile = document.createElement("canvas"), c = toile.getContext("2d"), voile = document.createElement("canvas"), texture = new THREE.CanvasTexture(toile);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  mesh.renderOrder = 20;
  mesh.visible = false;
  let mot = "", plan = null, vu = "";

  // Une buée irrégulière, plus dense au milieu, avec quelques gouttes
  function embue(H) {
    voile.width = L; voile.height = H;
    const v = voile.getContext("2d");
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 46), x = L * (.5 + .4 * r * Math.cos(a)), y = plan.y + plan.h * r * Math.sin(a), t = L * (.17 + .05 * Math.sin(i * 7)), g = v.createRadialGradient(x, y, 0, x, y, t);
      g.addColorStop(0, "rgba(244,249,250,.34)"); g.addColorStop(.6, "rgba(244,249,250,.2)"); g.addColorStop(1, "rgba(244,249,250,0)");
      v.fillStyle = g; v.fillRect(0, 0, L, H);
    }
  }
  /** Prépare l'écriture : mot (vide : un grand cœur seul), aspect du cadre. */
  function prepare(texte, aspect) {
    mot = texte;
    const H = Math.round(Math.min(1400, L / aspect));
    toile.width = L; toile.height = H;
    texture.dispose(); // la toile a pu changer de taille
    c.font = ECRITURE;
    const place = aspect < .72 ? L * .77 : L; // cadre haut (animal agrandi, Espionner) : les boutons occupent la droite
    const large = mot ? c.measureText(mot).width : 0, k = mot ? Math.min(2.1, place * .62 / large, H * .24 / 100) : 0;
    const coeur = mot ? 30 * k + 6 : Math.min(place * .24, H * .19), total = mot ? large * k + 26 * k + coeur * 2 : coeur * 2;
    const x = (place - total) / 2, y = H * .4;
    plan = { H, k, x, y, h: Math.min(H * .3, L * .5), large: large * k, coeur, cx: mot ? x + total - coeur : place / 2, trait: Math.max(10, coeur * .3) };
    embue(H);
    vu = "";
  }
  const coeurJusque = k => { c.beginPath(); for (let i = 0; i <= 60 * k; i++) { const [x, y] = coeurAt(i / 60); c.lineTo(plan.cx + x * plan.coeur, plan.y + y * plan.coeur); } };
  /** La buée (force de 0 à 1), le mot écrit jusqu'à kMot et le cœur jusqu'à kCoeur. */
  function dessine(force, kMot, kCoeur) {
    mesh.visible = force > .01;
    mesh.material.opacity = force;
    const cle = `${kMot.toFixed(3)}:${kCoeur.toFixed(3)}`;
    if (!mesh.visible || cle === vu) return;
    vu = cle;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, L, plan.H);
    c.drawImage(voile, 0, 0);
    c.lineCap = c.lineJoin = "round";
    for (const [mode, couleur, gras] of [["destination-out", "#000", 1], ["source-over", "rgba(22,40,52,.42)", .8]]) { // le doigt enlève la buée ; un peu d'ombre pour lire sur fond clair
      c.globalCompositeOperation = mode; c.strokeStyle = c.fillStyle = couleur;
      if (mot && kMot > 0) {
        c.save();
        c.beginPath(); c.rect(0, 0, plan.x + plan.large * kMot + (kMot >= 1 ? 30 : 0), plan.H); c.clip();
        c.translate(plan.x, plan.y + 26 * plan.k); c.scale(plan.k, plan.k);
        c.font = ECRITURE; c.lineWidth = 5 * gras;
        c.strokeText(mot, 0, 0); c.fillText(mot, 0, 0);
        c.restore();
      }
      if (kCoeur > 0) { c.lineWidth = plan.trait * gras; coeurJusque(kCoeur); c.stroke(); }
    }
    texture.needsUpdate = true;
  }
  /** Où est le bout de sa patte dans l'image (de -1 à 1) quand il en est là. */
  function plume(kMot, kCoeur, e) {
    let x, y;
    if (mot && kCoeur <= 0) { x = plan.x + plan.large * kMot; y = plan.y + 20 * plan.k * Math.sin(e * 15) * (kMot > 0 && kMot < 1 ? 1 : 0); }
    else { const [a, b] = coeurAt(kCoeur); x = plan.cx + a * plan.coeur; y = plan.y + b * plan.coeur; }
    return { x: x / L * 2 - 1, y: 1 - y / plan.H * 2 };
  }
  return { mesh, prepare, dessine, plume, charge: texte => { document.fonts?.load(ECRITURE, texte || "a").catch(() => {}); } };
}
