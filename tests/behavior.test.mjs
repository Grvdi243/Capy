import { test } from "node:test";
import assert from "node:assert/strict";
import { shortestAngle, headingTo, buildWalkMap, clearPath, pickTarget, spotNear, actionWeights, chooseAction, energyRate, isNight, sleepChance, planStroll, planExcursion, durationOf, illnessView, walkSpeed } from "../js/behavior.js";

// Diorama de test : sol plat à 0.3, un rocher haut centré en (1, 0) de rayon 0.4
const rock = (x, z) => Math.hypot(x - 1, z) < 0.4;
const heightAt = (x, z) => (rock(x, z) ? 1.2 : 0.3);
const map = buildWalkMap(heightAt, { floor: 0.3 });

test("shortestAngle prend le plus court chemin", () => {
  assert.ok(Math.abs(shortestAngle(0, Math.PI / 2) - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(shortestAngle(3, -3) - (2 * Math.PI - 6)) < 1e-9); // en passant par π
  assert.ok(Math.abs(shortestAngle(0, 2 * Math.PI)) < 1e-9);
});

test("headingTo : modèles tournés vers +z", () => {
  assert.equal(headingTo(0, 0, 0, 1), 0);
  assert.ok(Math.abs(headingTo(0, 0, 1, 0) - Math.PI / 2) < 1e-9);
});

test("la carte évite le rocher et ses abords", () => {
  assert.equal(map.walkable(1, 0), false);
  assert.equal(map.walkable(1.6, 0), false, "trop près du rocher (dégagement)");
  assert.equal(map.walkable(-1, 0), true);
  assert.equal(map.walkable(0, 2.5), false, "hors du diorama");
  assert.equal(map.height(-1, 0), 0.3);
});

test("les zones réservées (jouets) ne sont pas praticables", () => {
  const m = buildWalkMap(heightAt, { floor: 0.3, blocked: (x, z) => Math.hypot(x + 1, z) < 0.3 });
  assert.equal(m.walkable(-1, 0), false);
});

test("clearPath refuse de traverser le rocher", () => {
  assert.equal(clearPath(map, { x: -0.4, z: -1.2 }, { x: -0.4, z: 1.2 }), true); // loin du rocher et de sa marge
  assert.equal(clearPath(map, { x: -0.2, z: 0 }, { x: 1.9, z: 0 }), false);
});

test("pickTarget renvoie un point praticable, joignable, à bonne distance", () => {
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const from = { x: -0.5, z: 0 };
  for (let k = 0; k < 20; k++) {
    const p = pickTarget(map, from, rnd);
    assert.ok(p, "une cible existe");
    assert.ok(map.walkable(p.x, p.z));
    const d = Math.hypot(p.x - from.x, p.z - from.z);
    assert.ok(d >= 0.7 && d <= 2.2);
    assert.ok(clearPath(map, from, p));
  }
});

test("spotNear : une place devant le jouet, hors du rocher", () => {
  const p = spotNear(map, { x: -1, z: 0 }, { x: 0, z: 1 });
  assert.ok(p && map.walkable(p.x, p.z));
  assert.ok(Math.abs(Math.hypot(p.x, p.z - 1) - 0.75) < 1e-9);
});

test("triste : surtout couché ; heureux : joue ; mouvements réduits : ni marche ni jeu", () => {
  const sad = actionWeights({ hunger: 20, love: 80 });
  assert.ok(sad.lie > sad.walk && sad.play === 0);
  const happy = actionWeights({ hunger: 90, love: 90 });
  assert.ok(happy.play >= happy.lie);
  assert.equal(actionWeights({ hunger: 90, love: 90 }, { hasToys: false }).play, 0);
  const calm = actionWeights({ hunger: 50, love: 50 }, { calm: true });
  assert.equal(calm.walk + calm.play, 0);
});

test("chooseAction suit les poids", () => {
  const counts = {};
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 2000; k++) { const a = chooseAction({ hunger: 10, love: 10 }, {}, rnd); counts[a] = (counts[a] || 0) + 1; }
  assert.ok(counts.lie > 900, "triste : couché plus de la moitié du temps");
  assert.equal(counts.play, undefined);
});

test("aller au fond : seulement si permis, jamais en mouvements réduits", () => {
  assert.equal(actionWeights({ hunger: 80, love: 80 }).roam, 0);
  assert.ok(actionWeights({ hunger: 80, love: 80 }, { canRoam: true }).roam > 0);
  assert.equal(actionWeights({ hunger: 80, love: 80 }, { canRoam: true, calm: true }).roam, 0);
  // Triste, il sort rarement : il préfère se coucher
  const sad = actionWeights({ hunger: 10, love: 10 }, { canRoam: true });
  assert.ok(sad.roam < sad.lie);
});

test("promenade visible : la rive, les fenêtres et le sentier ont chacun leur limite", () => {
  const room = buildWalkMap(() => 0, { floor: 0, radius: 9.7, step: .3 });
  for (const [species, back] of [["capybara", -5.4], ["chat", -5.1], ["chien", -7.5]]) {
    for (const value of [.05, .95]) {
      const path = planExcursion(room, { x: 0, z: .45 }, species, { rnd: () => value });
      assert.equal(path.length, 1, "chemin direct sur terrain libre");
      assert.ok(Math.abs(path[0].z - back) < .01, species);
      assert.ok(Math.abs(path[0].x) < 2.5);
      if (species === "capybara") assert.ok(path[0].x <= .3, "la tête reste à gauche des palmes");
      const [home] = planExcursion(room, path[0], species, { returning: true });
      assert.ok(Math.abs(home.x) < .3 && home.z > 0 && home.z < 1);
    }
  }
});

test("promenade et rappel en cours de route contournent les meubles", () => {
  const room = buildWalkMap(() => 0, {
    floor: 0, radius: 8, step: .3,
    blocked: (x, z) => Math.abs(x) < 2 && z < -1 && z > -3,
  });
  const start = { x: 0, z: .45 };
  const path = planExcursion(room, start, "chien", { rnd: () => .5 });
  assert.ok(path.length > 1);
  assert.ok(path.at(-1).z < -7);
  let at = start;
  for (const p of path) {
    assert.ok(clearPath(room, at, p));
    let mid = { x: (at.x+p.x)/2, z: (at.z+p.z)/2 };
    for (const next of planExcursion(room, mid, "chien", { returning: true })) {
      assert.ok(clearPath(room, mid, next));
      mid = next;
    }
    assert.ok(Math.hypot(mid.x, mid.z - .45) <= .3);
    at = p;
  }
});

test("pas de départ à travers une barrière sans passage", () => {
  const room = buildWalkMap(() => 0, { floor: 0, radius: 8, step: .3, blocked: (_, z) => z < -1 && z > -2 });
  assert.deepEqual(planExcursion(room, { x: 0, z: .45 }, "chat"), []);
});

test("le chat cherche un endroit visible si la bibliothèque masque sa fenêtre", () => {
  const room = buildWalkMap(() => 0, { floor: 0, radius: 8, step: .3 });
  const visible = p => p.x > -1;
  const path = planExcursion(room, { x: 0, z: .45 }, "chat", { rnd: () => .1, visible });
  assert.ok(visible(path.at(-1)));
  assert.ok(path.at(-1).z < -4);
});

import { strangerReaction, strangerWeights, STRANGER } from "../js/behavior.js";

test("un inconnu le touche : jamais deux fois la même réaction de suite", () => {
  let last = null;
  for (let i = 0; i < 200; i++) {
    const k = strangerReaction({ last });
    assert.ok(k in STRANGER);
    assert.notEqual(k, last);
    last = k;
  }
});

test("un inconnu le touche : toutes les réactions arrivent ; il accepte parfois, pas toujours", () => {
  const seen = {};
  for (let i = 0; i < 1000; i++) { const r = (i + 0.5) / 1000; const k = strangerReaction({}, () => r); seen[k] = (seen[k] ?? 0) + 1; }
  assert.deepEqual(Object.keys(seen).sort(), Object.keys(STRANGER).sort());
  assert.ok(seen.accept > 100 && seen.accept < 300, `accepte ${seen.accept} fois sur 1000`);
});

test("un inconnu le touche : heureux, il accepte plus souvent ; malheureux, presque jamais", () => {
  const share = mood => { const w = strangerWeights(mood); return w.accept / Object.values(w).reduce((a, b) => a + b, 0); };
  const happy = share({ hunger: 90, love: 90 }), normal = share({ hunger: 60, love: 60 }), sad = share({ hunger: 20, love: 60 });
  assert.ok(happy > normal && normal > sad, `${happy} > ${normal} > ${sad}`);
  assert.ok(happy < 0.5, "même heureux, pas toujours");
});

test("un inconnu le touche : mouvements réduits = il ne se déplace pas ; re-touché = il s'enfuit", () => {
  for (let i = 0; i < 100; i++) assert.ok(["hiss", "snub", "accept"].includes(strangerReaction({ calm: true })));
  assert.equal(strangerReaction({ poked: true }), "flee");
  assert.notEqual(strangerReaction({ poked: true, calm: true }), "flee");
});

// ---------- Sa vraie vie : énergie, nuit, siestes, balades ----------
test("énergie : fatigué, il se couche plus et joue moins ; reposé, l'inverse", () => {
  const mood = { hunger: 70, love: 70 };
  const tired = actionWeights(mood, { energy: 0.15 }), rested = actionWeights(mood, { energy: 0.95 });
  assert.ok(tired.lie > rested.lie * 3);
  assert.ok(rested.play > tired.play * 3);
  assert.ok(rested.walk > tired.walk);
});

test("la nuit, il dort beaucoup plus", () => {
  const mood = { hunger: 70, love: 70 };
  assert.ok(actionWeights(mood, { night: true }).lie > actionWeights(mood).lie * 2);
  assert.equal(isNight(new Date(2026, 11, 17, 23)), true);
  assert.equal(isNight(new Date(2026, 11, 17, 3)), true);
  assert.equal(isNight(new Date(2026, 11, 17, 15)), false);
});

test("énergie : dormir la remonte, jouer la vide le plus vite", () => {
  assert.ok(energyRate("lie", true) > energyRate("lie", false));
  assert.ok(energyRate("lie", false) > 0);
  assert.ok(energyRate("play") < energyRate("walk"));
  assert.ok(energyRate("walk") < 0);
  // Une sieste complète (≥ 35 s) remonte une bonne part ; ~1 min de jeu fatigue nettement
  assert.ok(energyRate("lie", true) * 35 >= 0.3);
  assert.ok(energyRate("play") * 60 <= -0.4);
});

test("sieste : couché et bien portant, il s'endort ; fatigué ou la nuit, presque toujours ; triste, jamais", () => {
  const ok = { hunger: 70, love: 70 };
  assert.ok(sleepChance(ok, 0.7, false) >= 0.5);
  assert.ok(sleepChance(ok, 0.15, false) >= 0.9);
  assert.ok(sleepChance(ok, 0.7, true) >= 0.9);
  assert.equal(sleepChance({ hunger: 20, love: 70 }, 0.1, true), 0);
  assert.ok(durationOf("nap", () => 0) >= 30, "une vraie sieste, pas quelques secondes");
});

test("balade : 2 à 4 étapes praticables, chacune joignable depuis la précédente", () => {
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(3);
  for (let k = 0; k < 30; k++) {
    const from = { x: -1, z: 0.5 };
    const route = planStroll(map, from, rnd);
    assert.ok(route.length >= 1 && route.length <= 4, `${route.length} étapes`);
    let prev = from;
    for (const p of route) { assert.ok(map.walkable(p.x, p.z)); assert.ok(clearPath(map, prev, p)); prev = p; }
  }
});

// ---------- Un inconnu lance son jouet ----------
import { strangerFetch, strangerFetchWeights, STRANGER_FETCH } from "../js/behavior.js";

test("strangerFetch : jamais deux fois la même réaction de suite", () => {
  let last = null;
  for (let i = 0; i < 200; i++) {
    const k = strangerFetch({ last });
    assert.ok(Object.keys(STRANGER_FETCH).includes(k));
    assert.notEqual(k, last);
    last = k;
  }
});

test("strangerFetch : heureux, il le rapporte plus souvent ; malheureux, il boude plus", () => {
  const share = (mood, k) => { const w = strangerFetchWeights(mood); return w[k] / Object.values(w).reduce((a, b) => a + b, 0); };
  assert.ok(share({ hunger: 90, love: 90 }, "bring") > share({}, "bring"));
  assert.ok(share({ hunger: 20, love: 90 }, "bring") < share({}, "bring"));
  assert.ok(share({ hunger: 90, love: 20 }, "ignore") > share({}, "ignore"));
});

test("strangerFetch : mouvements réduits, il ne bouge pas (il boude)", () => {
  for (let i = 0; i < 50; i++) assert.equal(strangerFetch({ calm: true }), "ignore");
});

test("malade : ni jeu, ni balade, ni sortie", () => {
  const w = actionWeights({ hunger: 90, love: 90, sick: true }, { canRoam: true, hasToys: true, energy: 0.9 });
  assert.equal(w.play, 0);
  assert.equal(w.walk, 0);
  assert.equal(w.roam, 0);
  assert.equal(w.sniff, 0);
  assert.deepEqual({ lie: w.lie, sit: w.sit, idle: w.idle, look: w.look }, { lie: 8, sit: 2, idle: 2, look: 1 });
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 500; k++) assert.ok(["lie", "sit", "idle", "look"].includes(chooseAction({ hunger: 90, love: 90, sick: true }, { canRoam: true }, rnd)));
});

test("illnessView : malade, convalescent, ou rien", () => {
  const none = { illness: null, convalescent: false };
  assert.deepEqual(illnessView({ illness: { kind: "fever" }, healed: null }), { illness: "fever", convalescent: false });
  assert.deepEqual(illnessView({ illness: null, healed: { kind: "fever" } }), { illness: "fever", convalescent: true });
  assert.deepEqual(illnessView({ illness: { kind: "paw" }, healed: { kind: "fever" } }), { illness: "paw", convalescent: false }); // retombé malade
  assert.deepEqual(illnessView({ illness: null, healed: null }), none);
  assert.deepEqual(illnessView({ sick: true, hunger: 0, love: 0 }), none); // base d'avant 024 : pas de maladie à soigner
  assert.deepEqual(illnessView(null), none);
  assert.deepEqual(illnessView(undefined), none);
});

test("walkSpeed : malade, il rentre de promenade plus lentement, sans se traîner", () => {
  const ill = { ill: true };
  assert.ok(walkSpeed({}, ill) < walkSpeed({}), "dans la pièce");
  for (const hurry of [false, true]) {
    const back = walkSpeed({ trip: "back", hurry }, ill);
    assert.ok(back < walkSpeed({ trip: "back", hurry }), "plus lent qu'en forme");
    assert.ok(8 / back < 12, "du sentier jusqu'à nous en moins de 12 s");
  }
  assert.ok(walkSpeed({ trip: "back", hurry: true }, ill) > walkSpeed({ trip: "back" }, ill), "appelé, il se presse");
  assert.equal(walkSpeed({ trip: "out" }, { sad: true }), walkSpeed({ trip: "out" }), "triste, sa promenade ne change pas");
});

test("malade, une promenade n'est jamais tirée, même en pleine forme et permise", () => {
  for (let i = 0; i < 200; i++) assert.notEqual(chooseAction({ hunger: 90, love: 90, sick: true }, { canRoam: true, energy: 1 }), "roam");
});

// ---------- Envies : chasse, course folle, flânerie, invitation à jouer ----------
const joyeux = { hunger: 90, love: 90 }, tout = { envies: true, prey: true, mine: true, fetchToy: true, energy: 0.6 };
test("envies : rien sans l'option, rien si malade, triste ou mouvements réduits", () => {
  for (const w of [actionWeights(joyeux), actionWeights({ ...joyeux, sick: true }, tout), actionWeights({ hunger: 20, love: 90 }, tout), actionWeights(joyeux, { ...tout, calm: true })])
    assert.deepEqual([w.hunt, w.zoom, w.explore, w.offer], [0, 0, 0, 0]);
});
test("envies : heureux, il chasse, court, flâne et invite", () => {
  const w = actionWeights(joyeux, tout);
  assert.deepEqual([w.hunt, w.zoom, w.explore, w.offer], [4, 1.4, 2.5, 1.5]);
});
test("envies : pas de chasse sans proie, pas d'invitation chez l'autre ou sans jouet à lancer", () => {
  assert.equal(actionWeights(joyeux, { ...tout, prey: false }).hunt, 0);
  assert.equal(actionWeights(joyeux, { ...tout, mine: false }).offer, 0);
  assert.equal(actionWeights(joyeux, { ...tout, fetchToy: false }).offer, 0);
});
test("envies : fatigué ni chasse ni course ; la nuit pas de chasse", () => {
  const las = actionWeights(joyeux, { ...tout, energy: 0.2 });
  assert.deepEqual([las.hunt, las.zoom], [0, 0]);
  assert.equal(actionWeights(joyeux, { ...tout, night: true }).hunt, 0);
});
test("envies : l'entrain donne plus de chasse, de course et de jeu", () => {
  const a = actionWeights(joyeux, tout), b = actionWeights(joyeux, { ...tout, pep: true });
  for (const k of ["hunt", "zoom", "play"]) assert.ok(Math.abs(b[k] - a[k] * 1.6) < 1e-9, k);
  assert.equal(b.explore, a.explore);
});
test("il a quelque chose à dire : il reste près de nous, éveillé, sans se figer", () => {
  for (const mood of [joyeux, { hunger: 20, love: 80 }, { hunger: 60, love: 60 }]) {
    const w = actionWeights(mood, { ...tout, canRoam: true, water: true, reste: true });
    for (const k of ["roam", "lie", "play", "hunt", "zoom", "explore", "offer", "drink"]) assert.equal(w[k], 0, k);
    assert.ok(w.walk > 0 && w.sit > 0 && w.look > 0);
  }
  assert.ok(actionWeights({ hunger: 60, love: 60, sick: true }, { reste: true }).lie > 0); // malade, il garde le lit
});
test("envies : la course coûte cher, elle va vite", () => {
  assert.equal(energyRate("zoom"), -0.03);
  assert.equal(energyRate("hunt"), -0.009);
  assert.equal(walkSpeed({ zoom: true }), 3);
});
