// Fermer une scène 3D rend toute la mémoire de la carte graphique (js/rendu.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { tientCompte } from "../js/rendu.js";

function fauxGl() {
  const vivants = new Set(), faits = [];
  const gl = { canvas: { width: 1080, height: 2343 }, getExtension: n => (n === "WEBGL_lose_context" ? { loseContext: () => faits.push(["perdu", vivants.size, gl.canvas.width]) } : null) };
  for (const n of ["Texture", "Buffer", "Renderbuffer", "Framebuffer", "VertexArray", "Program", "Shader"]) {
    gl[`create${n}`] = () => { const o = { n }; vivants.add(o); return o; };
    gl[`delete${n}`] = o => { faits.push([n, o]); vivants.delete(o); };
  }
  return { gl, vivants, faits };
}

test("tout est effacé et l'image réduite avant de perdre le contexte (Safari garde le reste)", () => {
  const { gl, vivants, faits } = fauxGl(), rends = tientCompte(gl);
  gl.createTexture(); gl.createTexture(); gl.createBuffer(); gl.createRenderbuffer(); gl.createFramebuffer(); gl.createVertexArray(); gl.createProgram(); gl.createShader();
  rends();
  assert.equal(vivants.size, 0);
  assert.deepEqual(faits.at(-1), ["perdu", 0, 1]);
});

test("ce que la scène a déjà effacé ne l'est pas deux fois ; fermer deux fois ne fait rien de plus", () => {
  const { gl, faits } = fauxGl(), rends = tientCompte(gl), t = gl.createTexture();
  gl.createBuffer(); gl.deleteTexture(t); gl.deleteTexture(null);
  rends(); rends();
  assert.equal(faits.filter(([n, o]) => n === "Texture" && o === t).length, 1);
  assert.equal(faits.filter(([n]) => n === "perdu").length, 1);
});

test("toute scène de l'app passe par js/rendu.js, à l'ouverture comme à la fermeture", () => {
  const dossier = new URL("../js/", import.meta.url), fautes = readdirSync(dossier).filter(f => f.endsWith(".js") && f !== "rendu.js" && /new THREE\.WebGLRenderer|forceContextLoss\(/.test(readFileSync(new URL(f, dossier), "utf8")));
  assert.deepEqual(fautes, []);
});
