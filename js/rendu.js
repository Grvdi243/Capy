// ============================================================
//  Ouvrir et fermer une scène 3D. Toutes les scènes de l'app passent par ici (tests/rendu.test.mjs).
//  Pourquoi : Safari garde en mémoire tout ce qu'une scène avait envoyé à la carte graphique, même une fois son
//  contexte perdu (bugs.webkit.org 218305) ; Chrome, lui, rend tout. Les modèles sont partagés entre les scènes, donc
//  jamais effacés par leur scène : environ 285 Mo de plus à chaque changement d'écran, jusqu'à ce que l'iPhone tue la
//  page (25/12/2026). On tient donc le compte de ce que la scène crée, et on efface tout avant de la fermer.
// ============================================================
import * as THREE from "three";

const SORTES = ["Texture", "Buffer", "Renderbuffer", "Framebuffer", "VertexArray", "Program", "Shader"];

/** Suit ce qui est créé dans ce contexte WebGL ; rend la fonction qui efface tout, réduit l'image et perd le contexte. */
export function tientCompte(gl) {
  const vivants = SORTES.map(n => {
    const s = new Set(), cree = gl[`create${n}`], efface = gl[`delete${n}`];
    gl[`create${n}`] = function (...a) { const o = cree.apply(gl, a); if (o) s.add(o); return o; };
    gl[`delete${n}`] = function (o) { s.delete(o); return efface.call(gl, o); };
    return [n, s];
  });
  let ferme = false;
  return () => {
    if (ferme) return;
    ferme = true;
    for (const [n, s] of vivants) for (const o of [...s]) gl[`delete${n}`](o);
    gl.canvas.width = gl.canvas.height = 1; // l'image elle-même : 60 à 115 Mo
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // l'iPhone limite aussi le nombre de contextes
  };
}

/** Un THREE.WebGLRenderer, avec fermer() à la place de dispose() + forceContextLoss(). */
export function creerRendu(options) {
  const rendu = new THREE.WebGLRenderer(options), rends = tientCompte(rendu.getContext());
  return Object.assign(rendu, { fermer() { rendu.setAnimationLoop(null); rendu.dispose(); rends(); } });
}
