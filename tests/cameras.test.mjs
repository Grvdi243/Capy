import test from "node:test";
import assert from "node:assert/strict";
import { creerCameras, direction, limites, ouverture, placeDe, plusHaut, vers } from "../js/cameras.js";

const PET = { x: 0, y: .7, z: 0 }, tout = () => 1;
// Fait passer du temps, image par image ; renvoie la dernière image
function passe(c, etat, de, duree, o = {}) {
  let v = null;
  for (let t = de; t < de + duree; t += 1 / 60) v = c.image(t, 1 / 60, { cible: PET, format: 1.2, voit: tout, ...etat, ...o });
  return v;
}
const vise = (v, p) => { const d = direction(vers(v.place, p)); return Math.acos(Math.min(1, d.x * v.dir.x + d.y * v.dir.y + d.z * v.dir.z)) * 180 / Math.PI; };

test("elle est dans un coin, en haut, et regarde l'animal", () => {
  for (const lieu of ["chat", "chien", "capybara"]) {
    const c = creerCameras({ lieu }), v = passe(c, {}, 0, 1);
    assert.ok(Math.abs(v.place.x) > 6 && v.place.y > 5 && v.place.z > 5);
    assert.ok(vise(v, PET) < (lieu === "chat" ? 1 : 12)); // dehors, écran large : un peu au-dessus du milieu (plusHaut)
  }
});

test("elle ne tremble pas pour un petit pas, elle suit un grand déplacement", () => {
  const c = creerCameras({ lieu: "chat" }), avant = passe(c, {}, 0, 1);
  assert.deepEqual(passe(c, { cible: { x: .4, y: .7, z: 0 } }, 1, 1).dir, avant.dir);
  const loin = { x: -4, y: .7, z: -3 };
  assert.ok(vise(passe(c, { cible: loin }, 2, 4), loin) < 2);
});

test("elle tourne sans à-coup", () => {
  const c = creerCameras({ lieu: "chien" }); let v = passe(c, {}, 0, 1);
  for (let t = 1; t < 4; t += 1 / 60) {
    const n = c.image(t, 1 / 60, { cible: { x: -5, y: .7, z: -4 }, format: 1.2, voit: tout });
    assert.ok(Math.hypot(n.dir.x - v.dir.x, n.dir.y - v.dir.y, n.dir.z - v.dir.z) < .04);
    v = n;
  }
});

test("le doigt la tourne dans toute la pièce, puis elle revient sur lui", () => {
  const c = creerCameras({ lieu: "chat" }), avant = passe(c, {}, 0, 1);
  c.tourne(-200, 0, 600, 1); // le décor part à gauche avec le doigt : on regarde plus à droite
  const tournee = passe(c, {}, 1, .5);
  assert.ok(vers(avant.place, { x: avant.place.x + tournee.dir.x, y: 0, z: avant.place.z + tournee.dir.z }).lacet > vers(avant.place, PET).lacet + .1);
  assert.ok(vise(passe(c, {}, 1.5, 3), PET) > 5, "elle reste où on l'a mise");
  assert.ok(vise(passe(c, {}, 6.1, 4), PET) < 2, "sans geste, elle revient");
});

test("jamais vers le côté sans décor, quel que soit l'écran", () => {
  for (const format of [.46, .75, 1.78, 2.2]) for (const nom of ["droite", "gauche"]) {
    const l = limites(nom, format), demi = Math.atan(Math.tan(ouverture(format) / 360 * Math.PI) * format);
    assert.ok(l.lacet[0] < l.lacet[1]);
    assert.ok(Math.max(...l.lacet.map(Math.abs)) + demi <= Math.PI / 2 + 1e-9);
  }
  const c = creerCameras({ lieu: "chat" }); passe(c, {}, 0, 1);
  for (let i = 0; i < 50; i++) c.tourne(300, 300, 600, 1);
  assert.ok(c.image(1, 1 / 60, { cible: PET, format: 1.2, voit: tout }).dir.z < 0);
});

test("caché par un meuble : l'autre coin, sinon la face, puis le coin dès qu'on l'y revoit", () => {
  const vus = [], c = creerCameras({ lieu: "chat", prevenir: e => vus.push(`${e.type}:${e.nom}`) });
  passe(c, {}, 0, 7);
  passe(c, { voit: n => (n === "droite" ? 0 : 1) }, 7, 1.5);
  assert.equal(c.nom, "droite", "un instant caché : elle ne bouge pas");
  passe(c, { voit: n => (n === "droite" ? 0 : 1) }, 8.5, 2);
  assert.equal(c.nom, "gauche");
  assert.deepEqual(vus, ["coupe:gauche", "vue:gauche"]);
  passe(c, { voit: n => (n === "face" ? 1 : 0) }, 10.5, 9);
  assert.equal(c.nom, "face");
  passe(c, {}, 19.5, 9);
  assert.equal(c.nom, "droite");
});

test("nulle part mieux vu : elle ne change pas sans arrêt", () => {
  const vus = [], c = creerCameras({ lieu: "chien", prevenir: e => vus.push(e.type) });
  passe(c, { voit: () => 0 }, 0, 40);
  assert.equal(vus.length, 0);
});

test("pas de changement pendant un geste ; la face tout de suite pour un coup de folie", () => {
  const c = creerCameras({ lieu: "chat" }); passe(c, {}, 0, 7);
  passe(c, { voit: n => (n === "droite" ? 0 : 1), occupe: true }, 7, 10);
  assert.equal(c.nom, "droite");
  assert.equal(passe(c, { face: true }, 17, .5), null);
  assert.equal(c.nom, "face");
});

test("à l'ouverture, la caméra d'où on le voit, sans grésillement", () => {
  const vus = [], c = creerCameras({ lieu: "chat", prevenir: e => vus.push(e.type) });
  passe(c, { voit: n => (n === "droite" ? 0 : 1) }, 0, 1);
  assert.equal(c.nom, "gauche");
  assert.ok(!vus.includes("coupe"));
});

test("l'image s'allume : elle regarde ailleurs, puis le trouve", () => {
  const c = creerCameras({ lieu: "chat" });
  passe(c, { cible: null }, 0, .2); c.cherche();
  assert.ok(vise(passe(c, {}, .2, .05), PET) > 15);
  assert.ok(vise(passe(c, {}, .3, 3), PET) < 2);
});

test("mouvements réduits : la vue change d'un coup, sans recherche", () => {
  const vus = [], c = creerCameras({ lieu: "chat", calm: true, prevenir: e => vus.push(e.type) });
  passe(c, {}, 0, 1); c.cherche();
  const loin = { x: -4, y: .7, z: -3 };
  assert.ok(vise(passe(c, { cible: loin }, 1, .1), loin) < 2);
  passe(c, { face: true }, 2, .1);
  assert.deepEqual(vus, ["vue"]);
});

test("les places : la gauche est le miroir de la droite", () => {
  assert.equal(placeDe("chat", "gauche").x, -placeDe("chat", "droite").x);
});

test("la pièce se charge encore, puis l'autre change de lieu", () => {
  const c = creerCameras({ lieu: "chat" });
  c.demenage(null);
  assert.ok(passe(c, { cible: null }, 0, .1).place.x > 0);
  assert.ok(vise(passe(c, { cible: { x: 1, y: .7, z: -1 } }, .1, .1), { x: 1, y: .7, z: -1 }) < 1, "dès qu'il est là, elle est sur lui");
  c.demenage("capybara");
  assert.equal(passe(c, {}, .1, 1).place.x, placeDe("capybara", "gauche").x);
});

test("sur un téléphone, il est à gauche des boutons, sans s'éloigner du milieu", () => {
  for (const lieu of ["chat", "capybara"]) {
    const c = creerCameras({ lieu }), v = passe(c, { format: .55 }, 0, 1), regard = Math.atan2(v.dir.x, -v.dir.z);
    const ecart = (regard - vers(v.place, PET).lacet) / Math.atan(Math.tan(v.fov / 360 * Math.PI) * .55);
    assert.ok(ecart > .1 && ecart < .3, `${ecart}`);
  }
});

test("une farce se joue à plusieurs : la vue s'élargit", () => {
  const c = creerCameras({ lieu: "chien" });
  assert.ok(passe(c, { ampleur: 1 }, 0, 1).fov > passe(c, {}, 1, 1).fov + 8);
});

test("dehors, elle ne lève pas les yeux vers le bout du terrain, mais voit l'animal partout", () => {
  for (const lieu of ["chien", "capybara"]) for (const format of [.55, 1.78]) for (const nom of ["droite", "gauche"]) {
    const de = placeDe(lieu, nom), s = Math.sign(de.x);
    for (const p of [{ x: -5 * s, y: .7, z: 3 }, { x: -5 * s, y: .7, z: -6 }, { x: 4 * s, y: .7, z: -6 }, PET]) {
      const a = vers(de, p), l = limites(nom, format), lacet = Math.max(l.lacet[0], Math.min(l.lacet[1], a.lacet));
      const site = Math.min(a.site, plusHaut(lieu, lacet, format)), demi = ouverture(format) / 360 * Math.PI;
      assert.ok(Math.abs(a.site - site) < demi * .8 && Math.abs(a.lacet - lacet) < Math.atan(Math.tan(demi) * format) * .9, `${lieu} ${nom} ${format} ${JSON.stringify(p)}`);
    }
  }
});
