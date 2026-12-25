// Sur quoi tourne Capy (js/support.js) : ce que l'app note
import { test } from "node:test";
import assert from "node:assert/strict";
import { supportDe } from "../js/support.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const de = (ua, plus = {}) => supportDe({ ua, plateforme: "", touches: 0, doigt: false, largeur: 1366, hauteur: 768, densite: 1, ...plus });

test("iPhone : la taille de l'écran, dans le même sens qu'il soit debout ou couché", () => {
  const vu = { telephone: "iPhone", ecran: "393x852@3" };
  assert.deepEqual(de(IPHONE, { largeur: 393, hauteur: 852, densite: 3 }), vu);
  assert.deepEqual(de(IPHONE, { largeur: 852, hauteur: 393, densite: 3 }), vu);
});

test("un iPad se dit Mac, mais il se touche ; un vrai Mac reste un ordinateur, sans rien de plus", () => {
  assert.equal(de(MAC, { plateforme: "MacIntel", touches: 5, largeur: 820, hauteur: 1180, densite: 2 }).telephone, "iPad");
  assert.deepEqual(de(MAC, { plateforme: "MacIntel" }), { telephone: "ordinateur" });
});

test("Android : le modèle s'il est donné, nettoyé ; jamais la taille", () => {
  assert.deepEqual(de(ANDROID, { modele: " SM-S921B " }), { telephone: "Android", modele: "SM-S921B" });
  for (const modele of [undefined, "", "K", 12]) assert.deepEqual(de(ANDROID, { modele }), { telephone: "Android" });
  assert.equal(de(ANDROID, { modele: "x".repeat(200) }).modele.length, 40);
  assert.equal(de("Mozilla/5.0 (X11; Linux x86_64) Chrome/143", { doigt: true }).telephone, "Android", "une tablette en version ordinateur");
  assert.equal(de("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143", { modele: "XPS" }).modele, undefined);
});
