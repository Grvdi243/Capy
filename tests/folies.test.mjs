// Les coups de folie de l'animal (js/folies.js) : tirage, rythme et place dans la pièce
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { DUREE, FOLIES, allureRacine, couloir, prochaine, sortie, tireFolie } from "../js/folies.js";
import { FAMILLE, visage } from "../js/invites.js";
import { hein, temoin, tournis } from "../js/acteur.js";
import { SOUNDS } from "../js/sfx.js";
import { OVNI, VISITEURS, dureeFile, file, rangee } from "../js/visiteurs.js";

const tirages = (opts, n = 400) => { let last = null; return Array.from({ length: n }, () => (last = tireFolie({ ...opts, last }))); };

test("jamais deux fois le même coup de folie de suite", () => {
  for (const ou of ["chez", "espion"]) {
    const l = tirages({ ou });
    for (let i = 1; i < l.length; i++) assert.notEqual(l[i], l[i - 1]);
    assert.deepEqual(new Set(l), new Set(Object.keys(FOLIES[ou]).filter(k => FOLIES[ou][k] > 0)), "tous finissent par arriver");
  }
});

test("chacun son lieu : l'éternuement chez soi, la cachette chez l'autre", () => {
  for (const k of ["eternue"]) assert.ok(FOLIES.chez[k] && !FOLIES.espion[k], k);
  for (const k of ["cache"]) assert.ok(FOLIES.espion[k] && !FOLIES.chez[k], k);
});

test("mouvements réduits : aucun, ils le déplacent tous", () => {
  for (const ou of ["chez", "espion"]) assert.equal(tireFolie({ ou, calm: true }), null);
});

test("retirés à la demande de Glady (23/12/2026) : gravité, coin vide, drame, signal perdu, ascenseur, vitre embuée", () => {
  for (const k of ["gravite", "coin", "drame", "coupe", "ascenseur", "vitre"]) assert.ok(!(k in FOLIES.chez) && !(k in FOLIES.espion) && !(k in DUREE), k);
});

test("un coup de folie impossible ici est écarté ; plus aucun : rien", () => {
  for (let i = 0; i < 50; i++) assert.notEqual(tireFolie({ ou: "chez", sauf: ["carotte", "lune"] }), "carotte");
  assert.equal(tireFolie({ ou: "chez", sauf: Object.keys(FOLIES.chez) }), null);
});

test("rare : 9 à 30 s après l'ouverture (ou pas cette fois), puis 4 à 8 min ; Espionner : 15 à 27 s, puis plus souvent", () => {
  const cas = { chez: { d: [9, 30], s: [240, 480], chance: .75 }, espion: { d: [15, 27], s: [90, 180], chance: .8 } };
  for (const [ou, { d, s, chance }] of Object.entries(cas)) {
    for (const r of [0, .3, .999]) {
      const suite = prochaine({ ou, premiere: false }, () => r);
      assert.ok(suite >= s[0] && suite <= s[1]);
    }
    let vite = 0;
    for (let i = 0; i < 4000; i++) {
      const x = prochaine({ ou, premiere: true });
      if (x <= d[1]) { vite++; assert.ok(x >= d[0]); } else assert.ok(x >= s[0]);
    }
    assert.ok(Math.abs(vite / 4000 - chance) < .04, ou);
  }
});

test("la carotte ne traverse aucun meuble : la rangée la plus au fond qui est libre, sinon rien", () => {
  const meuble = (x, z) => ({ x, z, hx: .6, hz: .6, rot: 0 });
  const options = { zMin: -5, zMax: -1.5, demi: 4, r: .5 };
  assert.ok(Math.abs(couloir([], options) + 5) < 1e-9);
  const z = couloir([meuble(1, -4.8)], options);
  assert.ok(z >= -4.8 + .6 + .5 && z <= -1.5);
  assert.equal(couloir([meuble(0, -4.4), meuble(2, -3), meuble(-2, -1.8)], options), null);
  assert.ok(Math.abs(couloir([meuble(9, -5)], options) + 5) < 1e-9, "un meuble hors du passage ne gêne pas");
});

test("les canards : la rangée libre la plus près de nous, jamais dans un meuble ni sur l'animal", () => {
  const meuble = (x, z) => ({ x, z, hx: .6, hz: .6, rot: 0 }), o = { ideal: 4.5, min: 2, demi: 3, r: .5 };
  assert.equal(rangee([], o), 4.5);
  assert.equal(rangee([meuble(0, 1)], o), 4.5);
  const z = rangee([meuble(1, 4.4)], o);
  assert.ok(z <= 4.4 - .6 - .5 + 1e-9 && z >= 3, `${z}`);
  assert.equal(rangee([meuble(-2, 4.4), meuble(0, 3), meuble(2, 1.9)], o), null);
  assert.equal(rangee([meuble(9, 4.4)], { ...o, x: 9 }), rangee([meuble(0, 4.4)], o), "autour de la vue, où qu'elle soit");
});

test("chaque coup de folie a sa durée, courte", () => {
  for (const k of new Set([...Object.keys(FOLIES.chez), ...Object.keys(FOLIES.espion)])) assert.ok(DUREE[k] > 2 && DUREE[k] <= (["ovni", "pince"].includes(k) ? 20 : 14), k); // l'ovni : 5 s d'absence
  for (const s of ["sneeze", "sneak", "claw_shake", "hug", "ufo", "ufo_beam", "claw", "claw_grab", "ducks", "fake_quack", "disco", "disco_stop"]) assert.ok(SOUNDS[s], s);
});

test("les visiteurs : tous chez soi ; l'ovni et les canards aussi dans Espionner", () => {
  assert.deepEqual([...VISITEURS].sort(), ["canards", "disco", "ovni", "pince"]);
  for (const k of VISITEURS) {
    assert.ok(FOLIES.chez[k], k);
    assert.equal(Boolean(FOLIES.espion[k]), ["ovni", "canards"].includes(k), k);
  }
});

test("l'ovni repart avec lui : la pièce reste vide 5 secondes", () => {
  assert.equal(OVNI.revient - OVNI.parti, 5);
  assert.ok(OVNI.avale < OVNI.parti && OVNI.revient < OVNI.rend && OVNI.rend < DUREE.ovni);
});

test("la famille de canards : en file, l'intrus (le dernier) s'arrête au milieu, puis tous sont sortis", () => {
  for (const demi of [1.6, 3, 8]) {
    const fin = dureeFile(demi);
    assert.ok(fin < 14, `${fin} s`);
    let arret = 0;
    for (let e = 0; e < fin; e += .05) {
      const f = file(e, demi);
      assert.equal(f.length, 7);
      for (let i = 1; i < 7; i++) assert.ok(f[i - 1].x - f[i].x > .3, "jamais l'un dans l'autre");
      if (f[6].arret) { arret += .05; assert.ok(Math.abs(f[6].x) < .01); }
      assert.ok(f.slice(0, 6).every(c => !c.arret));
    }
    assert.ok(arret > 1.5 && arret < 3);
    assert.ok(file(fin, demi).every(c => c.x >= demi - .01));
  }
});

test("son jeu : « hein ?! » le fige les yeux grands ouverts, le tournis se calme ; rien ne reste après", () => {
  assert.equal(hein(0, 1).choc, 0);
  assert.equal(hein(1.5, 1).choc, 1);
  assert.ok(hein(1.15, 1).saut > .2 && hein(1.4, 1).saut < 1e-9);
  assert.ok(hein(1 + 1.55, 1).cligne > .9, "il cligne pour être sûr");
  assert.ok(tournis(2, 1).vacille > .9);
  for (const j of [hein(9, 1), tournis(9, 1)]) for (const [k, x] of Object.entries(j)) assert.ok(Math.abs(x) < 1e-9, k);
  assert.ok(temoin(2, 1, 3) === 1 && temoin(3, 1, 3) === 0);
});

test("Monsieur Racine traverse d'un pas pressé, sans traîner même sur un grand écran", () => {
  for (const demi of [2, 4, 8]) { assert.ok(allureRacine(demi) >= 1.5); assert.ok(demi * 2 / allureRacine(demi) < 6); }
});

test("les invités : leur modèle est là, léger, avec les os que l'app fait bouger", () => {
  const os = { racine: ["bras_g", "bras_d"], plume: ["cou", "queue"], casserole: ["casserole"], bouee: ["bouee"], dodo: ["bulle", "couverture"], bottes: ["aile_g"], touffe: ["huppe"], ananard: ["feuilles"],
    trompinou: ["pilote", "colis"], crochet: ["couronne", "bouche", ...["oeil", "paupiere", "bas", "sourcil", "coin"].flatMap(k => [`${k}_g`, `${k}_d`]), ...[0, 1, 2, 3].flatMap(i => [`doigt_${i}`, `bout_${i}`])], calinou: ["haut_g", "haut_d", "bas_g", "bas_d"].flatMap(k => [`bras_${k}`, `main_${k}`]) };
  const marcheurs = ["racine", ...FAMILLE];
  for (const [nom, l] of Object.entries(os)) {
    const f = new URL(`../public/models/invites/${nom}.glb`, import.meta.url);
    assert.ok(existsSync(f), nom);
    assert.ok(statSync(f).size < 1.4e6, `${nom} : ${statSync(f).size} octets`);
    const b = readFileSync(f), json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString("utf8")), noms = json.nodes.map(n => n.name);
    for (const o of ["racine", "corps", ...l, ...(marcheurs.includes(nom) ? ["tete", "jambe_g", "jambe_d"] : [])]) assert.equal(noms.filter(n => n === o).length, 1, `${nom} : os ${o}`);
  }
});

test("Madame Crochet : son visage change vraiment d'une humeur à l'autre, sans saut", () => {
  const suite = [[0, "blasee"], [1, "trouve"], [2, "digne"]], mine = e => visage(e, suite, [0, 0], 1);
  assert.ok(mine(1.6).paupiere_g[0] < mine(.6).paupiere_g[0] - .3, "yeux écarquillés");
  assert.ok(mine(2.6).paupiere_g[0] > mine(.6).paupiere_g[0] + .7, "yeux fermés");
  assert.ok(mine(1.6).sourcil_g[4] > mine(.6).sourcil_g[4] + .02 && mine(1.6).bouche[7] > 1.6);
  for (let e = .02; e < 3; e += .02) assert.ok(Math.abs(mine(e).paupiere_g[0] - mine(e - .02).paupiere_g[0]) < .35, "elle glisse");
});

test("« Personne » : il s'éclipse en trois fois, avec de vrais arrêts, sans jamais revenir en arrière", () => {
  let avant = 0, arrets = 0, bouge = false;
  for (let e = 0; e <= 5.3; e += .05) {
    const k = sortie(e);
    assert.ok(k >= avant - 1e-9);
    if (k - avant > 1e-6) bouge = true; else if (bouge) { arrets++; bouge = false; }
    avant = k;
  }
  assert.equal(sortie(1), 0);
  assert.equal(sortie(5.3), 1);
  assert.equal(arrets, 3);
});
