// « Installer Capy » dans le menu (js/installer.js) : quand, et sous quelle forme
import { test } from "node:test";
import assert from "node:assert/strict";
import { estAndroid, ligneInstaller } from "../js/installer.js";

const base = { appli: false, android: true, invite: false, deja: false };
test("la ligne du menu", () => {
  for (const [cas, attendu] of [
    [{ invite: true }, "bouton"],
    [{}, "consigne"],                          // Firefox, lien ouvert dans une autre app, demande refusée
    [{ deja: true }, null],
    [{ deja: true, invite: true }, "bouton"],  // désinstallée depuis : le navigateur la repropose
    [{ appli: true, invite: true }, null],     // ouverte depuis son icône
    [{ android: false, invite: true }, null],  // iPhone, ordinateur : rien ne change
  ]) assert.equal(ligneInstaller({ ...base, ...cas }), attendu, JSON.stringify(cas));
});

test("reconnaître Android, tablettes comprises", () => {
  const tel = "Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";
  const tablette = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36"; // « version ordinateur » d'office
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1";
  const pc = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36";
  assert.equal(estAndroid(tel, true), true);
  assert.equal(estAndroid(tablette, true), true);
  assert.equal(estAndroid(tablette, false), false); // ordinateur sous Linux
  assert.equal(estAndroid(iphone, true), false);
  assert.equal(estAndroid(pc, false), false);
});
