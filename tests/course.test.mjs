// tests/course.test.mjs : lancer avec `node --test tests/`
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, tileWords, currentLesson, isCorrectTiles, makeTiles, buildSession, MAX_TILES, GRADED, MAX_RETRIES, canTile, canTileTr, sessionPool, createRun, advance, runDone, currentStep, runScore, scoreOn10, isGraded, tauntDue, tauntSound, TAUNT_LAUGHS, noteFirst, runFits, wordDiff, explainMiss, breakdownItem, sceneOf, sceneFor, lessonPlace, isUpToDate, BUILD_COUNT, visibleLessons, showcase, hasVoice, runFresh } from "../js/course.js";
import { COURSES } from "../js/lessons.js";

const rng = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const item = (t, tr, alt) => ({ t, tr, ...(alt ? { alt } : {}) });
const mk = (id, verified, n = 10) => ({
  id, verified, title: id, explain: "", breakdown: [],
  items: Array.from({ length: n }, (_, i) => item(`${id} mot${i} fin`, `${id} trad${i}`)),
  drills: [{ q: `${id} q`, a: `${id} a`, wrong: [`${id} w1`, `${id} w2`] }],
});
const course = { lessons: [mk("a", true), mk("b", true), mk("c", false), mk("d", true)] };

test("normalize enlève casse, ponctuation et espaces superflus", () => {
  assert.equal(normalize("  ¿Qué  TAL? "), "qué tal");
  assert.equal(normalize("¡Hola!"), "hola");
});

test("tileWords garde la casse mais retire la ponctuation", () => {
  assert.deepEqual(tileWords("¿Dónde estás?"), ["Dónde", "estás"]);
});

test("currentLesson : première leçon visible non réussie, ignore les non vérifiées", () => {
  assert.equal(currentLesson(course, new Set()).id, "a");
  assert.equal(currentLesson(course, new Set(["a"])).id, "b");
  assert.equal(currentLesson(course, new Set(["a", "b"])).id, "d"); // c non vérifiée
  assert.equal(currentLesson(course, new Set(["a", "b", "d"])).id, "d"); // tout réussi : dernière
  assert.equal(currentLesson({ lessons: [mk("x", false)] }, new Set()), null);
});

test("isCorrectTiles accepte la phrase, ses variantes, sans casse ni ponctuation", () => {
  const it = item("Quiero comer", "Je veux manger", ["Yo quiero comer"]);
  assert.ok(isCorrectTiles("quiero comer", it));
  assert.ok(isCorrectTiles("Yo quiero comer", it));
  assert.ok(!isCorrectTiles("comer quiero", it));
});

test("makeTiles : tous les mots, leurres hors réponses acceptées, au plus MAX_TILES", () => {
  const it = item("Quiero comer", "Je veux manger", ["Yo quiero comer"]);
  const others = [it, item("Yo tengo hambre", "J'ai faim"), item("Quiero agua", "Je veux de l'eau")];
  for (let s = 1; s < 30; s++) {
    const tiles = makeTiles(it, others, rng(s));
    assert.ok(tiles.includes("Quiero") && tiles.includes("comer"));
    assert.ok(!tiles.map(normalize).includes("yo"), "« yo » rendrait une variante correcte");
    assert.ok(tiles.length <= MAX_TILES);
  }
});

// ---------- Leçon en escalier ----------
const graded = steps => steps.filter(isGraded);

test("buildSession : toutes les phrases sont présentées par une carte « Nouveau », avant d'être pratiquées", () => {
  const l = course.lessons[0];
  const steps = buildSession(course, l, new Set(), rng(3));
  for (const it of l.items) {
    const card = steps.findIndex(s => s.kind === "new" && s.item === it);
    assert.ok(card >= 0, `pas de carte pour ${it.t}`);
    const used = steps.findIndex(s => s.kind !== "new" && (s.item === it || s.source === it || s.items?.includes(it)));
    if (used >= 0) assert.ok(card < used, `${it.t} pratiquée avant sa carte`);
  }
});

test("buildSession : GRADED exercices notés, jamais plus de 20 (limite du serveur)", () => {
  for (let s = 1; s < 30; s++) {
    const steps = buildSession(course, course.lessons[1], new Set(["a"]), rng(s));
    assert.equal(graded(steps).length, GRADED);
    assert.ok(GRADED <= 20);
  }
});

test("buildSession : en révision (leçon réussie), pas de cartes « Nouveau »", () => {
  const steps = buildSession(course, course.lessons[0], new Set(["a"]), rng(4));
  assert.equal(steps.filter(s => s.kind === "new").length, 0);
  assert.equal(graded(steps).length, GRADED);
});

test("buildSession : en escalier, le plus dur (construire dans la langue apprise) à la fin", () => {
  for (let s = 1; s < 20; s++) {
    const steps = buildSession(course, course.lessons[0], new Set(), rng(s));
    const kinds = steps.map(e => (e.kind === "tiles" ? (e.native ? "native" : "target") : e.kind));
    const lastPairs = kinds.lastIndexOf("pairs");
    assert.ok(kinds.indexOf("native") > lastPairs && kinds.indexOf("target") > kinds.lastIndexOf("native"));
    assert.equal(kinds[0], "new");
  }
});

test("buildSession : chaque phrase est pratiquée au moins une fois", () => {
  const l = course.lessons[0];
  const steps = buildSession(course, l, new Set(), rng(9));
  for (const it of l.items) assert.ok(steps.some(s => s.kind !== "new" && (s.item === it || s.source === it || s.items?.includes(it))), it.t);
});

test("QCM et transformations : la réponse fait partie de choix uniques", () => {
  for (let s = 1; s < 20; s++) for (const e of buildSession(course, course.lessons[0], new Set(), rng(s))) {
    if (e.kind !== "qcm" && e.kind !== "drill") continue;
    assert.ok(e.choices.includes(e.answer));
    assert.equal(new Set(e.choices).size, e.choices.length);
  }
});

test("QCM : jamais un leurre qui aurait la même question (deux phrases de même sens)", () => {
  const l = mk("m", true);
  l.items[1] = item("m autre fin", l.items[0].tr); // même traduction que la 1re
  const c = { lessons: [l] };
  for (let s = 1; s < 40; s++) for (const e of buildSession(c, l, new Set(), rng(s))) {
    if (e.kind !== "qcm" || !e.reverse || e.prompt !== l.items[0].tr) continue;
    assert.equal(e.choices.filter(x => x === "m autre fin" || x === l.items[0].t).length, 1);
  }
});

test("une phrase avec « / » n'est jamais à étiquettes ; une traduction avec ( ou / non plus dans sa langue", () => {
  const l = mk("s", true);
  l.items = l.items.map((it, i) => ({ ...it, t: it.t.replace(" fin", " / fin"), tr: i % 2 ? `${it.tr} (précision)` : it.tr }));
  for (let s = 1; s < 20; s++) for (const e of buildSession({ lessons: [l] }, l, new Set(), rng(s))) {
    if (e.kind !== "tiles") continue;
    assert.ok(e.native, "pas d'étiquettes dans la langue apprise avec « / »");
    assert.ok(!/[()/]/.test(e.item.t));
  }
});

test("Associer les paires : 2 à 5 paires, phrases et traductions toutes différentes", () => {
  for (const e of buildSession(course, course.lessons[0], new Set(), rng(2)).filter(s => s.kind === "pairs")) {
    assert.ok(e.pairs.length >= 2 && e.pairs.length <= 5);
    assert.equal(new Set(e.pairs.map(p => p.t)).size, e.pairs.length);
    assert.equal(new Set(e.pairs.map(p => p.tr)).size, e.pairs.length);
    assert.deepEqual([...e.left].sort(), [...e.right].sort());
  }
});

test("Construire dans sa langue : les étiquettes forment la traduction", () => {
  for (const e of buildSession(course, course.lessons[0], new Set(), rng(6)).filter(s => s.kind === "tiles" && s.native)) {
    assert.ok(isCorrectTiles(e.item.t, e.item));
    for (const w of tileWords(e.item.t)) assert.ok(e.tiles.includes(w));
  }
});

// ---------- Déroulé : rattrapages et note ----------
test("une erreur revient à la fin, au plus MAX_RETRIES fois ; la boucle se termine toujours", () => {
  const steps = buildSession(course, course.lessons[0], new Set(), rng(1));
  const pool = sessionPool(course, course.lessons[0], new Set());
  let run = createRun(steps), n = 0;
  while (!runDone(run)) { run = advance(run, false, pool, rng(n)); n++; assert.ok(n < 500, "boucle infinie"); }
  const g = graded(steps).length;
  assert.equal(run.queue.length, steps.length + g * MAX_RETRIES);
  assert.deepEqual(runScore(run), { good: 0, total: g });
});

test("la note ne compte que la première tentative ; un rattrapage réussi n'en ajoute pas", () => {
  const steps = buildSession(course, course.lessons[0], new Set(), rng(2));
  const pool = sessionPool(course, course.lessons[0], new Set());
  let run = createRun(steps), wrongOnce = false;
  while (!runDone(run)) {
    const s = currentStep(run);
    const ok = !(isGraded(s) && !s.retry && !wrongOnce); // la 1re question notée est ratée, tout le reste juste
    if (!ok) wrongOnce = true;
    run = advance(run, ok, pool);
  }
  const { good, total } = runScore(run);
  assert.equal(total, GRADED);
  assert.equal(good, GRADED - 1);
  assert.equal(run.queue.filter(s => s.retry).length, 1);
  assert.equal(scoreOn10({ good, total }), Math.round(10 * (GRADED - 1) / GRADED));
});

test("une construction ratée revient en QCM, plus facile", () => {
  const steps = buildSession(course, course.lessons[0], new Set(), rng(3));
  const pool = sessionPool(course, course.lessons[0], new Set());
  let run = createRun(steps);
  while (!runDone(run)) { const s = currentStep(run); run = advance(run, !(s.kind === "tiles" && !s.retry), pool); }
  const retries = run.queue.filter(s => s.retry);
  assert.ok(retries.length > 0 && retries.every(s => s.kind === "qcm"));
});

test("le vrai contenu : chaque leçon se construit, GRADED notés, toutes les phrases montrées", () => {
  for (const course of Object.values(COURSES)) for (const l of course.lessons.filter(x => x.verified)) {
    const steps = buildSession(course, l, new Set(), rng(5));
    assert.equal(graded(steps).length, GRADED, l.id);
    assert.equal(steps.filter(s => s.kind === "new").length, l.items.length, l.id);
    for (const e of steps) if (e.kind === "tiles" && e.native) assert.ok(canTileTr(e.source), l.id);
    for (const e of steps) if (e.kind === "tiles" && !e.native) assert.ok(canTile(e.item), l.id);
  }
});

test("tauntDue : l'animal de l'autre vient narguer à la 2e erreur, puis de temps en temps", () => {
  const never = () => 0.99, always = () => 0;
  assert.equal(tauntDue(1, 0, always), false);   // une seule erreur : rien
  assert.equal(tauntDue(2, 0, never), true);     // la 2e : toujours (on découvre la blague)
  assert.equal(tauntDue(3, 2, always), false);   // pas deux fois de suite
  assert.equal(tauntDue(4, 2, always), true);    // 2 erreurs plus tard : peut-être
  assert.equal(tauntDue(4, 2, never), false);
  assert.equal(tauntDue(9, 2, () => 0.59), true); // 60 % de chance
});

test("tauntSound : « fahhh » au premier passage, puis une fois sur deux, jamais deux fois le même son", () => {
  assert.equal(tauntSound(""), "fahh");
  assert.equal(tauntSound("laugh_2", () => 0.1), "fahh");
  assert.ok(TAUNT_LAUGHS.includes(tauntSound("laugh_2", () => 0.9)));
  const r = rng(7);
  let prev = "";
  for (let i = 0; i < 200; i++) {
    const s = tauntSound(prev, r);
    assert.notEqual(s, prev);
    assert.ok(s === "fahh" || TAUNT_LAUGHS.includes(s));
    prev = s;
  }
});

// ---------- Révision mélangée ----------
import { buildReview, stepItems, reviewPool, REVIEW_PHRASES } from "../js/course.js";

// Ce que js/memoire.js donne à buildReview : ici une mémoire vide (rien d'appris)
const blank = { urgency: () => 0, level: () => 0 };

test("buildReview : rien à réviser sans leçon réussie", () => {
  assert.deepEqual(buildReview(course, new Set(), blank, 0, rng()), []);
});

test("buildReview : phrases des leçons réussies, chacune une seule fois, construction à la fin", () => {
  const passed = new Set(["a", "b"]);
  const steps = buildReview(course, passed, { ...blank, level: () => 2 }, 0, rng(7));
  const pool = new Set(reviewPool(course, passed).map(i => i.t));
  const seen = steps.flatMap(stepItems).map(i => i.t);
  assert.ok(seen.length >= 10 && seen.length <= REVIEW_PHRASES);
  assert.equal(new Set(seen).size, seen.length);          // pas de phrase répétée
  for (const t of seen) assert.ok(pool.has(t));           // jamais une leçon non réussie
  assert.ok(steps.every(s => s.kind !== "new"));
  assert.equal(steps.at(-1).kind, "tiles"); assert.equal(steps.at(-1).native, false);
  assert.deepEqual(steps.map(s => s.id), steps.map((_, i) => i));
});

test("leçon : 4 constructions dans la langue apprise, 15 exercices notés", () => {
  for (const key of ["espagnol", "lingala", "anglais"]) for (const lesson of visibleLessons(COURSES[key])) {
    const steps = buildSession(COURSES[key], lesson, new Set(), () => 0.3);
    const build = steps.filter(s => (s.kind === "tiles" && !s.native) || (s.kind === "qcm" && s.reverse && !canTile(s.item)));
    assert.ok(build.length >= BUILD_COUNT, `${lesson.id} : ${build.length}`);
    assert.equal(steps.filter(isGraded).length, GRADED, lesson.id);
  }
});
test("révision : une phrase de niveau 2 ou plus est construite, les plus urgentes passent d'abord", () => {
  const course = COURSES.espagnol, passed = new Set(visibleLessons(course).slice(0, 3).map(l => l.id));
  const urgent = new Set(reviewPool(course, passed).slice(0, 13).map(it => it.t));
  const lens = { urgency: it => (urgent.has(it.t) ? 1000 : 0), level: () => 2 };
  const steps = buildReview(course, passed, lens, Date.now(), () => 0.3);
  const seen = new Set(steps.flatMap(stepItems).map(it => it.t));
  for (const t of seen) assert.ok(urgent.has(t), t);
  assert.ok(steps.filter(s => s.kind === "tiles" && !s.native).length >= 4);
});
test("révision : au niveau 0 ou 1, 2 constructions à étiquettes comme avant, jamais plus", () => {
  const course = COURSES.espagnol, passed = new Set(visibleLessons(course).slice(0, 3).map(l => l.id));
  for (const level of [0, 1]) for (let seed = 1; seed < 15; seed++) {
    const steps = buildReview(course, passed, { urgency: () => 0, level: () => level }, Date.now(), rng(seed));
    assert.equal(steps.filter(s => s.kind === "tiles" && !s.native).length, 2);
    assert.ok(steps.slice(-2).every(s => s.kind === "tiles" && !s.native), "à la fin");
  }
});
test("révision : « comment dit-on » au niveau 2 ne chasse pas les 2 étiquettes, 5 constructions au plus", () => {
  const course = COURSES.espagnol, lesson = course.lessons.find(l => l.id === "es-numeros");
  const lens = { urgency: it => (canTile(it) ? 0 : 1000), level: it => (canTile(it) ? 0 : 2) };
  const steps = buildReview(course, new Set([lesson.id]), lens, Date.now(), () => 0.3);
  const last = steps.slice(-5);
  assert.deepEqual(last.map(s => s.kind), ["qcm", "qcm", "qcm", "tiles", "tiles"]);
  assert.ok(last.slice(0, 3).every(s => s.reverse && !canTile(s.item)));
  assert.ok(last.slice(3).every(s => !s.native));
});

// ---------- Petites séances, erreurs, reprise (étape « habitudes ») ----------
import { buildShort, errorSteps, runPlace, payOf, cheerDue, SHORT_PHRASES } from "../js/course.js";

test("buildShort : trois phrases des leçons réussies, les ratées d'abord, sans carte à parler", () => {
  const passed = new Set(["a", "b"]);
  const lens = { level: () => 0, urgency: it => (it.t === "b mot2 fin" ? 9 : 1) };
  const steps = buildShort(course, passed, lens, rng(4));
  assert.equal(steps.length, SHORT_PHRASES);
  assert.ok(steps.every(isGraded));
  const seen = steps.flatMap(stepItems).map(i => i.t);
  assert.equal(new Set(seen).size, 3);
  assert.ok(seen.includes("b mot2 fin"));
  assert.deepEqual(steps.map(s => s.id), [0, 1, 2]);
  assert.deepEqual(buildShort(course, new Set(), lens, rng()), []);
});

test("errorSteps : chaque exercice raté au premier essai, une seule fois ; rien si tout est juste", () => {
  const pool = sessionPool(course, course.lessons[0], new Set());
  const tout = (rate) => {
    let run = createRun(buildSession(course, course.lessons[0], new Set(), rng(5)));
    while (!runDone(run)) { const st = currentStep(run); run = advance(run, st.retry || !rate(st), pool, rng(6)); }
    return run;
  };
  assert.deepEqual(errorSteps(tout(() => false), pool, rng(2)), []);
  const run = tout(st => isGraded(st) && st.kind !== "pairs");
  const errs = errorSteps(run, pool, rng(2));
  assert.ok(errs.length > 0 && errs.every(e => isGraded(e) && !e.retry && e.root === undefined));
  assert.deepEqual(errs.map(e => e.id), errs.map((_, i) => i));
  const cle = e => stepItems(e).map(i => i.t).join() || e.prompt;
  assert.equal(new Set(errs.map(cle)).size, errs.length, "pas deux fois la même phrase");
  assert.ok(runFits(createRun(JSON.parse(JSON.stringify(errs))), course));
});

test("runPlace : la question où l'on en est, sans compter les cartes à regarder ni les rattrapages", () => {
  const pool = sessionPool(course, course.lessons[0], new Set());
  let run = createRun(buildSession(course, course.lessons[0], new Set(), rng(5)));
  assert.deepEqual(runPlace(run), { n: 1, total: GRADED });
  while (!isGraded(currentStep(run))) run = advance(run, true, pool);
  run = advance(run, false, pool); // ratée : un rattrapage s'ajoute, le total ne bouge pas
  assert.deepEqual(runPlace(run), { n: 2, total: GRADED });
  while (!currentStep(run).retry) run = advance(run, true, pool);
  assert.deepEqual(runPlace(run), { n: GRADED, total: GRADED });
});

test("payOf : une séance courte paie ses bonnes réponses, pas une note sur 10", () => {
  assert.equal(payOf({ good: 15, total: 15 }), 10);
  assert.equal(payOf({ good: 3, total: 3 }, true), 3);
  assert.equal(payOf({ good: 15, total: 15 }, true), 10);
  assert.equal(payOf({ good: 0, total: 3 }, true), 0);
});

test("cheerDue : mon animal vient parfois, jamais plus de deux fois par séance", () => {
  assert.equal(cheerDue(0, () => 0), true);
  assert.equal(cheerDue(0, () => 0.99), false);
  assert.equal(cheerDue(1, () => 0), true);
  assert.equal(cheerDue(2, () => 0), false);
});

// ---------- Deux essais, correction, reprise ----------
test("noteFirst : le 1er essai raté compte, même si le 2e est juste", () => {
  const steps = buildSession(course, course.lessons[0], new Set(), rng(7));
  const pool = sessionPool(course, course.lessons[0], new Set());
  let run = createRun(steps);
  while (!isGraded(currentStep(run))) run = advance(run, true, pool);
  const root = currentStep(run).id;
  run = noteFirst(run, false);
  run = noteFirst(run, true); // déjà noté : ne change rien
  run = advance(run, true, pool); // 2e essai juste
  assert.equal(run.first[root], false);
  assert.equal(run.queue.filter(s => s.retry).length, 0, "juste au 2e essai : pas de rattrapage");
});

test("runFits : un déroulé enregistré (JSON) ne reprend que si son contenu existe encore", () => {
  const steps = buildSession(course, course.lessons[0], new Set(), rng(8));
  const pool = sessionPool(course, course.lessons[0], new Set());
  let run = advance(advance(createRun(steps), true, pool), false, pool);
  const saved = JSON.parse(JSON.stringify(run));
  assert.ok(runFits(saved, course));
  const changed = { lessons: course.lessons.map(l => (l.id === "a" ? { ...l, items: l.items.slice(1) } : l)) };
  const usesFirst = saved.queue.some(s => JSON.stringify(s).includes(course.lessons[0].items[0].t));
  if (usesFirst) assert.ok(!runFits(saved, changed));
  assert.ok(!runFits({ ...saved, pos: saved.queue.length }, course), "fini : rien à reprendre");
  assert.ok(!runFits(null, course));
});

test("wordDiff : mots manquants, en trop, ou mauvais ordre", () => {
  assert.deepEqual(wordDiff("Nazali", "Nazali malamu"), { missing: ["malamu"], extra: [], order: false });
  assert.deepEqual(wordDiff("Nazali awa malamu", "Nazali malamu"), { missing: [], extra: ["awa"], order: false });
  assert.deepEqual(wordDiff("malamu Nazali", "Nazali malamu"), { missing: [], extra: [], order: true });
  assert.equal(wordDiff("¿Dónde estás?", "dónde estás").order, false);
});

test("explainMiss : QCM, étiquettes (variante la plus proche) et transformation", () => {
  const c = COURSES.lingala;
  const it = c.lessons[0].items.find(x => x.t === "Sango te");
  const other = c.lessons[0].items.find(x => x.t === "Matondo mingi");
  const qcm = { kind: "qcm", reverse: true, prompt: it.tr, answer: it.t, choices: [], item: it };
  const e = explainMiss(qcm, other.t, c);
  assert.equal(e.answer, "Sango te");
  assert.deepEqual(e.other, { says: "Matondo mingi", means: "Merci beaucoup" });
  const zala = c.lessons.find(l => l.id === "lin-zala");
  const nz = zala.items[0]; // Nazali malamu, alt : Ngai nazali malamu
  const tiles = { kind: "tiles", native: false, prompt: nz.tr, item: nz, tiles: [] };
  const t = explainMiss(tiles, "Ngai nazali", c);
  assert.equal(t.answer, "Ngai nazali malamu");
  assert.deepEqual(t.diff.missing, ["malamu"]);
  assert.equal(t.rule, zala.explain);
  const d = zala.drills[0];
  const dr = explainMiss({ kind: "drill", prompt: d.q, answer: d.a, choices: [], drill: d }, d.wrong[0], c);
  assert.equal(dr.answer, d.a);
  assert.equal(dr.rule, zala.explain);
});

test("breakdownItem : la phrase que le mot à mot découpe (morceaux collés, casse et ponctuation ignorées)", () => {
  const lesson = {
    breakdown: [["Na", "je"], ["zali", "suis"], ["malamu", "bien"]],
    items: [{ t: "Mbote", tr: "Bonjour" }, { t: "Nazali malamu", tr: "Je vais bien" }],
  };
  assert.equal(breakdownItem(lesson)?.t, "Nazali malamu");
  assert.equal(breakdownItem({ breakdown: [["x", "y"]], items: lesson.items }), undefined);
});

// ---------- Scènes Mbayo ↔ Abi ----------
const lines = [{ who: "mbayo", t: "a mot0 fin", tr: "x" }, { who: "abi", t: "a mot1 fin", tr: "y" }];
const withScene = verified => {
  const l = { ...mk("s", true), scene: { verified, where: "Au marché", lines } };
  return { course: { lessons: [l] }, l };
};

test("sceneOf : la scène seulement si elle est relue (verified)", () => {
  assert.equal(sceneOf(withScene(false).l), null);
  assert.equal(sceneOf(mk("x", true)), null);
  assert.equal(sceneOf(withScene(true).l)?.where, "Au marché");
});

test("buildSession : une carte Scène après les cartes « Nouveau », non notée, sans changer le nombre d'exercices notés", () => {
  for (let seed = 1; seed < 15; seed++) {
    const { course: c, l } = withScene(true);
    const steps = buildSession(c, l, new Set(), rng(seed));
    const scenes = steps.filter(s => s.kind === "scene");
    assert.equal(scenes.length, 1);
    assert.equal(scenes[0].lesson, "s");
    const at = steps.indexOf(scenes[0]);
    assert.ok(steps.findLastIndex(s => s.kind === "new") < at, "après les cartes Nouveau");
    assert.equal(isGraded(scenes[0]), false);
    assert.equal(graded(steps).length, GRADED);
    assert.equal(runScore(createRun(steps)).total, GRADED);
  }
});

test("buildSession : pas de scène si elle n'est pas relue, ni si la leçon est déjà réussie", () => {
  const a = withScene(false);
  assert.ok(!buildSession(a.course, a.l, new Set(), rng(2)).some(s => s.kind === "scene"));
  const b = withScene(true);
  assert.ok(!buildSession(b.course, b.l, new Set(["s"]), rng(2)).some(s => s.kind === "scene"));
});

test("runFits : une étape Scène garde la sauvegarde valable, même si la scène n'est plus montrable", () => {
  const { course: c, l } = withScene(true);
  const run = createRun(buildSession(c, l, new Set(), rng(4)));
  assert.ok(runFits(run, c));
  l.scene.verified = false;
  assert.ok(runFits(run, c));
  assert.equal(sceneFor(c, "s"), null);
  l.scene.verified = true;
  assert.ok(sceneFor(c, "s"));
  assert.equal(sceneFor(c, "inconnue"), null);
});

// ---------- Prononciation : la carte « À toi de dire » (non notée) ----------
test("buildSession : nouvelle leçon, pas de carte « À toi de dire » (on répète sur les cartes « Nouveau »)", () => {
  for (let seed = 1; seed < 15; seed++)
    assert.ok(!buildSession(course, course.lessons[0], new Set(), rng(seed)).some(s => s.kind === "say"));
});

test("buildSession : leçon déjà réussie, une carte « À toi de dire » en tête de chaque paquet, non notée", () => {
  for (let seed = 1; seed < 15; seed++) {
    const steps = buildSession(course, course.lessons[0], new Set(["a"]), rng(seed));
    const says = steps.filter(s => s.kind === "say");
    assert.equal(says.length, 2);
    assert.equal(steps[0].kind, "say");
    for (const s of says) { assert.equal(isGraded(s), false); assert.ok(canTile(s.item)); }
    assert.equal(graded(steps).length, GRADED);
    assert.equal(runScore(createRun(steps)).total, GRADED);
    assert.deepEqual(steps.map(s => s.id), steps.map((_, i) => i));
  }
});

test("buildSession : les phrases de 3 mots ou plus d'abord ; pas de carte sans phrase qui a sa voix", () => {
  const short = { id: "s", verified: true, title: "", explain: "", breakdown: [], items: [item("a b", "x"), item("c d e", "y"), item("f", "z"), item("g h", "w")] };
  const c = { lessons: [short] };
  for (let seed = 1; seed < 10; seed++) {
    const says = buildSession(c, short, new Set(["s"]), rng(seed)).filter(s => s.kind === "say");
    assert.ok(says.some(s => s.item.t === "c d e"));
  }
  const solo = { id: "o", verified: true, title: "", explain: "", breakdown: [], items: [item("seul", "x"), item("mot", "y")] };
  assert.ok(!buildSession({ lessons: [solo] }, solo, new Set(["o"]), rng(1)).some(s => s.kind === "say"));
});

test("buildReview : une carte « À toi de dire » au début, hors mémoire de révision", () => {
  const steps = buildReview(course, new Set(["a", "b"]), blank, 0, rng(7));
  assert.equal(steps[0].kind, "say");
  assert.equal(steps.filter(s => s.kind === "say").length, 1);
  assert.deepEqual(stepItems(steps[0]), []);
});

test("advance garde la note de prononciation ; runFits accepte une carte « À toi de dire »", () => {
  const steps = buildSession(course, course.lessons[0], new Set(["a"]), rng(1));
  let run = { ...createRun(steps), speech: { 3: 8 } };
  run = advance(run, true, sessionPool(course, course.lessons[0], new Set()));
  assert.deepEqual(run.speech, { 3: 8 });
  const at = steps.findIndex(s => s.kind === "say");
  assert.ok(runFits(JSON.parse(JSON.stringify({ ...createRun(steps), pos: at })), course));
  const gone = JSON.parse(JSON.stringify(createRun(steps)));
  gone.queue[at].item.t = "phrase disparue";
  assert.equal(runFits(gone, course), false);
});

// ---------- Chapitres ----------
const inChapter = (id, verified, chapter) => ({ ...mk(id, verified), ...(chapter ? { chapter } : {}) });

test("lessonPlace : chapitre (1 par défaut), rang et total parmi les leçons visibles du chapitre", () => {
  const c = { lessons: [inChapter("a", true), inChapter("b", true), inChapter("c", true, 2), inChapter("d", false, 2), inChapter("e", true, 2)] };
  assert.deepEqual(lessonPlace(c, c.lessons[1]), { chapter: 1, index: 2, total: 2 });
  assert.deepEqual(lessonPlace(c, c.lessons[4]), { chapter: 2, index: 2, total: 2 }); // d pas relue : ne compte pas
});

test("isUpToDate : tout le visible est réussi ; une leçon ajoutée ensuite redevient la leçon en cours", () => {
  const c = { lessons: [inChapter("a", true), inChapter("b", true), inChapter("d", false, 2)] };
  assert.equal(isUpToDate(c, new Set(["a"])), false);
  assert.equal(isUpToDate(c, new Set(["a", "b"])), true); // d pas relue : on est à jour
  c.lessons[2].verified = true;
  assert.equal(isUpToDate(c, new Set(["a", "b"])), false);
  assert.equal(currentLesson(c, new Set(["a", "b"])).id, "d");
  assert.equal(isUpToDate({ lessons: [mk("x", false)] }, new Set()), false); // rien de visible : « en préparation »
});

test("vrai contenu : chaque leçon, relue ou non, donne une session complète", () => {
  for (const real of Object.values(COURSES)) {
    const all = { ...real, lessons: real.lessons.map(l => ({ ...l, verified: true })) };
    for (const l of all.lessons) for (let seed = 1; seed < 6; seed++) {
      const steps = buildSession(all, l, new Set(), rng(seed));
      assert.equal(graded(steps).length, GRADED, l.id);
      assert.ok(steps.filter(s => s.kind === "tiles").length >= 2, l.id);
      for (const s of steps) if (s.kind === "qcm") assert.equal(new Set(s.choices).size, 4, l.id);
    }
  }
});

test("vitrine de fin de leçon : 3 phrases qui ont leur voix, les plus longues d'abord, toutes différentes", () => {
  for (const key of ["espagnol", "lingala", "anglais"]) for (const lesson of visibleLessons(COURSES[key])) {
    const s = showcase(lesson);
    assert.equal(s.length, 3, lesson.id);
    assert.equal(new Set(s.map(i => i.t)).size, s.length);
    for (const it of s) assert.ok(lesson.items.includes(it) && hasVoice(it), `${lesson.id} : ${it.t}`);
  }
  const l = visibleLessons(COURSES.espagnol)[1], s = showcase(l);
  assert.ok(s.every(canTile));
  assert.ok(tileWords(s[0].t).length >= tileWords(s[s.length - 1].t).length);
});

test("vitrine complétée : les phrases d'abord, puis les mots qui ont leur voix, les plus longs d'abord", () => {
  const l = { items: [item("uno", "1"), item("veinte", "20"), item("Malamu / bien", "bien"), item("tres", "3"), item("Tengo dos", "J'en ai deux")] };
  assert.deepEqual(showcase(l).map(i => i.t), ["Tengo dos", "veinte", "tres"]);
});

test("déroulé gardé : une leçon 7 jours, une révision le jour même seulement", () => {
  const at = (d, h) => new Date(2026, 11, d, h).getTime();
  assert.equal(runFresh("es-hola", at(20, 9), at(24, 9)), true);
  assert.equal(runFresh("es-hola", at(10, 9), at(24, 9)), false);
  for (const id of ["review", "review:es-hola"]) {
    assert.equal(runFresh(id, at(24, 9), at(24, 22)), true);
    assert.equal(runFresh(id, at(23, 23), at(24, 1)), false);
  }
});
