// Le carnet de bord (js/carnet.js) : ce qui se passait quand la page s'est arrêtée d'un coup
import { test } from "node:test";
import assert from "node:assert/strict";
import { arretsEnAttente, oublieArrets, ouvreCarnet } from "../js/carnet.js";

function telephone() {
  const m = new Map(); let t = 1_000_000;
  const memoire = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  return { memoire, avance: s => { t += s * 1000; }, ouvre: (o = {}) => ouvreCarnet({ memoire, maintenant: () => t, version: "v1", retour: "back_forward", ...o }) };
}

test("arrêtée en pleine utilisation : on sait où, depuis quand, et pendant quoi", () => {
  const tel = telephone(), c = tel.ouvre();
  c.note({ vue: "pet" }); tel.avance(30); c.note({ folie: "ovni" }); tel.avance(4); c.bat(850); tel.avance(3);
  tel.ouvre({ version: "v2" });
  const [a, ...reste] = arretsEnAttente(tel.memoire);
  assert.equal(reste.length, 0);
  assert.deepEqual({ ...a }, { version: "v1", duree: 34, ecart: 3, vue: "pet", folie: "ovni", blocage: 850, images_perdues: 0, erreur: null, retour: "back_forward" });
});

test("mise en arrière-plan, fermeture ou mise à jour voulue : ce n'est pas un arrêt brutal", () => {
  for (const fin of [c => c.visible(false), c => c.ferme()]) {
    const tel = telephone(), c = tel.ouvre();
    fin(c); c.bat(0); tel.avance(60); tel.ouvre();
    assert.deepEqual(arretsEnAttente(tel.memoire), []);
  }
});

test("revenue au premier plan, puis arrêtée : c'est noté", () => {
  const tel = telephone(), c = tel.ouvre();
  c.visible(false); tel.avance(500); c.visible(true); tel.avance(5); c.bat(0); tel.avance(2); tel.ouvre();
  assert.equal(arretsEnAttente(tel.memoire).length, 1);
});

test("cinq au plus en attente, puis oubliés une fois envoyés", () => {
  const tel = telephone();
  for (let i = 0; i < 9; i++) { tel.ouvre(); tel.avance(5); }
  assert.equal(arretsEnAttente(tel.memoire).length, 5);
  oublieArrets(tel.memoire, 5);
  assert.deepEqual(arretsEnAttente(tel.memoire), []);
});

test("mémoire refusée ou abîmée (navigation privée) : rien ne casse", () => {
  const refus = () => { throw new Error("refusé"); };
  const c = ouvreCarnet({ memoire: { getItem: refus, setItem: refus, removeItem: refus }, maintenant: () => 0, version: "v", retour: "" });
  c.note({ vue: "x" }); c.bat(1); c.visible(false); c.ferme();
  const tel = telephone(); tel.memoire.setItem("carnet", "{abîmé"); tel.memoire.setItem("carnet_arrets", "3"); tel.ouvre();
  assert.deepEqual(arretsEnAttente(tel.memoire), []);
});
