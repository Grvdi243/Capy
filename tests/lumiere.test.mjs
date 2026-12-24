// La lumière des scènes 3D : rien ne passe au blanc (js/lumiere.js), aucune couleur impossible (voiles de js/source.js et js/rooms.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { adoucir, DOUX } from "../js/lumiere.js";

const lis = f => readFileSync(new URL(`../js/${f}`, import.meta.url), "utf8");

test("la lumière forte est arrondie, jamais coupée ; la douce ne change pas", () => {
  for (const l of [0, .2, .5, DOUX]) assert.equal(adoucir(l), l);
  let avant = adoucir(DOUX);
  for (let l = DOUX + .02; l < 3; l += .02) {
    const v = adoucir(l);
    assert.ok(v > avant && v < 1, `${l} → ${v}`);   // toujours un peu plus clair : le volume se lit encore
    avant = v;
  }
});

test("l'arrondi est bien dans toutes les matières éclairées", () => {
  const s = THREE.ShaderLib.physical.fragmentShader;   // une mise à jour de Three.js pourrait renommer ce morceau
  assert.equal(s.split("float fort =").length, 2);
  assert.ok(s.indexOf("float fort =") < s.indexOf("#include <opaque_fragment>"));
  assert.match(lis("models3d.js"), /import "\.\/lumiere\.js"/);
});

test("ce qui est mat ne brille pas comme du plastique quand la vue tourne", () => {
  const s = THREE.ShaderLib.physical.fragmentShader, i = s.indexOf("reflectedLight.directSpecular = min(");
  assert.ok(i > s.indexOf("#include <lights_fragment_end>") && i < s.indexOf("vec3 totalSpecular"));
  assert.match(s.slice(i - 60, i), /#ifdef CIEL_HAUT/);
  assert.match(lis("matieres.js"), /if \(m\.userData\.mate\) ciel\(m/);
});

test("les voiles ne calculent jamais la puissance d'un nombre négatif (lignes blanches sur la lagune)", () => {
  for (const f of ["source.js", "rooms.js"])
    for (const [, x] of lis(f).matchAll(/\bpow\(((?:[^(),]|\([^()]*\))+(?:\([^()]*\))?[^,]*?),/g))
      assert.match(x, /^(max\(0\.|bord$)/, `${f} : pow(${x}, …)`);
});
