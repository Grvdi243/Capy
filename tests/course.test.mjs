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

test("buildSession : le plus dur après la pause (deux constructions, traduire, la grammaire) ; on commence par découvrir", () => {
  for (let s = 1; s < 20; s++) {
    const steps = buildSession(course, course.lessons[0], new Set(), rng(s));
    const pause = steps.findIndex(e => e.kind === "pause");
    assert.ok(pause > 0);
    const apres = steps.slice(pause + 1);
    assert.equal(apres.filter(e => e.kind === "tiles" && !e.native).length, 2);
    assert.equal(apres.filter(e => e.kind === "tiles" && e.native).length, 1);
    assert.equal(apres.filter(e => e.kind === "drill").length, 1);
    assert.equal(steps[0].kind, "new");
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

test("leçon : 3 constructions dans la langue apprise, 15 exercices notés", () => {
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
test("révision : on écoute aussi, une phrase à reconnaître sur deux, jamais une phrase sans voix", () => {
  const course = COURSES.espagnol, passed = new Set(visibleLessons(course).slice(0, 3).map(l => l.id));
  for (let seed = 1; seed < 15; seed++) {
    const steps = buildReview(course, passed, { urgency: () => 0, level: () => 0 }, Date.now(), rng(seed));
    const lues = steps.filter(s => s.kind === "qcm" && !s.reverse), ecoutees = steps.filter(s => s.kind === "ecoute");
    assert.ok(ecoutees.length >= 1 && ecoutees.length <= lues.length, `${ecoutees.length} écoutées, ${lues.length} lues`);
    assert.ok(ecoutees.every(s => hasVoice(s.item)));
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
import { errorSteps, runPlace, payOf, cheerDue } from "../js/course.js";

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
  assert.deepEqual(runPlace(run), { n: 8, total: GRADED }); // le rattrapage revient avant la pause : après les 7 de la première moitié
});

test("payOf : une séance courte paie ses bonnes réponses, pas une note sur 10", () => {
  assert.equal(payOf({ good: 15, total: 15 }), 10);
  assert.equal(payOf({ good: 3, total: 3 }, true), 3);
  assert.equal(payOf({ good: 15, total: 15 }, true), 10);
  assert.equal(payOf({ good: 0, total: 3 }, true), 0);
});

test("cheerDue : mon animal félicite toutes les 3 bonnes réponses d'affilée", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(cheerDue), [3, 6, 9]);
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
test("buildSession : une carte « À toi de dire » par moitié, nouvelle leçon ou leçon réussie, non notée", () => {
  for (let seed = 1; seed < 15; seed++) for (const passed of [new Set(), new Set(["a"])]) {
    const steps = buildSession(course, course.lessons[0], passed, rng(seed));
    const says = steps.filter(s => s.kind === "say");
    assert.equal(says.length, 2);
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

// ---------- Écouter, compléter, écrire ; la pause ; le demi-point (leçon en deux moitiés, 25/12/2026) ----------
const ES = COURSES.espagnol, ESTAR = ES.lessons.find(l => l.items.some(i => i.t === "Estoy en casa")), CASA = ESTAR.items.find(i => i.t === "Estoy en casa");
import { readFileSync, readdirSync } from "node:fs";
import { morceauxTrou, ACOMPTE_MAX, acompte, arrondi, dicteeOf, ecouteOf, peutCompleter, peutEcouter, peutEcrire, pointsDe, pratique, remplacant, resteDu, retryOf, sorteDe, trouOf } from "../js/course.js";

test("ecouteOf / trouOf / dicteeOf : la bonne réponse est dans des choix uniques ; le trou a 2 voisins qui ne donnent pas une réponse acceptée", () => {
  for (let s = 1; s < 20; s++) {
    const e = ecouteOf(CASA, ESTAR.items, rng(s));
    assert.deepEqual([e.kind, e.prompt, e.answer, e.item], ["ecoute", CASA.t, CASA.tr, CASA]);
    assert.ok(e.choices.includes(e.answer) && new Set(e.choices).size === e.choices.length && e.choices.length <= 4);
    const t = trouOf(CASA, ESTAR.items, rng(s));
    assert.equal(t.kind, "trou");
    assert.equal(tileWords(CASA.t)[t.pos], t.mot);
    assert.equal(t.answer, t.mot);
    assert.equal(t.choices.length, 3); assert.ok(t.choices.includes(t.mot) && new Set(t.choices).size === 3);
    for (const v of t.choices) if (v !== t.mot) assert.ok(!isCorrectTiles(tileWords(CASA.t).map((w, i) => (i === t.pos ? v : w)).join(" "), CASA), v);
  }
  assert.deepEqual(dicteeOf(CASA), { kind: "dictee", prompt: CASA.t, item: CASA });
  assert.equal(trouOf({ t: "Hola", tr: "Salut" }, ESTAR.items, rng(1)), null);
  assert.equal(peutEcouter({ t: "Two", tr: "Deux" }), false); assert.ok(peutEcouter(CASA));
  assert.equal(peutEcrire({ t: "Malamu / bien", tr: "Bien" }), false); assert.ok(peutEcrire({ t: "Hola", tr: "Salut" }));
  assert.ok(peutCompleter(CASA, ESTAR.items)); assert.equal(peutCompleter({ t: "Hola", tr: "Salut" }, ESTAR.items), false);
  assert.equal(sorteDe(ecouteOf(CASA, ESTAR.items)), "ecouter"); assert.equal(sorteDe(trouOf(CASA, ESTAR.items)), "completer");
  assert.equal(sorteDe(dicteeOf(CASA)), "ecrire"); assert.equal(sorteDe({ kind: "say", item: CASA }), "parler");
  for (const e of [ecouteOf(CASA, ESTAR.items), trouOf(CASA, ESTAR.items), dicteeOf(CASA)]) assert.deepEqual(stepItems(e), [CASA]);
});

test("remplacant : écouter devient que veut dire, écrire devient construire (ou comment dit-on pour un mot), id et root gardés", () => {
  const mot = { t: "Hola", tr: "Salut" }, pool = [...ESTAR.items, mot];
  const e = remplacant({ ...ecouteOf(CASA, pool), id: 4, root: 2, retry: true }, pool, ESTAR.items, rng(1));
  assert.deepEqual([e.kind, e.reverse, e.item, e.id, e.root, e.retry], ["qcm", false, CASA, 4, 2, true]);
  const d = remplacant({ ...dicteeOf(CASA), id: 5 }, pool, ESTAR.items, rng(1));
  assert.deepEqual([d.kind, d.native, d.item, d.id], ["tiles", false, CASA, 5]);
  const m = remplacant({ ...dicteeOf(mot), id: 6 }, pool, ESTAR.items, rng(1));
  assert.deepEqual([m.kind, m.reverse, m.item, m.id], ["qcm", true, mot, 6]);
  const t = { ...trouOf(CASA, ESTAR.items), id: 7 };
  assert.equal(remplacant(t, pool, ESTAR.items, rng(1)), t);
});

test("retryOf : écouter revient en lecture, écrire en « comment dit-on », compléter avec les mêmes mots", () => {
  const e = retryOf(ecouteOf(CASA, ESTAR.items), ESTAR.items, rng(1));
  assert.deepEqual([e.kind, e.reverse, e.item], ["qcm", false, CASA]);
  const d = retryOf(dicteeOf(CASA), ESTAR.items, rng(1));
  assert.deepEqual([d.kind, d.reverse, d.item], ["qcm", true, CASA]);
  const t = trouOf(CASA, ESTAR.items, rng(2)), r = retryOf(t, ESTAR.items, rng(3));
  assert.deepEqual([r.kind, r.mot, r.pos, [...r.choices].sort()], ["trou", t.mot, t.pos, [...t.choices].sort()]);
});

const q = (n, id) => ({ id, kind: "qcm", reverse: false, prompt: `f${n}`, answer: `p${n}`, choices: [`p${n}`], item: { t: `f${n}`, tr: `p${n}` } });
const file = (...steps) => steps.map((s, id) => ({ ...s, id }));

test("advance : un rattrapage revient avant la pause, pas à la fin de la leçon", () => {
  let run = createRun(file(q(1), q(2), { kind: "pause" }, q(3)));
  run = advance(run, false, [], rng(1));
  assert.deepEqual(run.queue.map(s => s.kind), ["qcm", "qcm", "qcm", "pause", "qcm"]);
  assert.ok(run.queue[2].retry && run.queue[2].root === 0 && run.queue[2].id === 4);
  run = advance(advance(run, true, []), true, []); // q2 juste, le rattrapage juste
  assert.equal(currentStep(run).kind, "pause");
  run = advance(run, true, []); // la pause ne se note pas
  assert.equal(currentStep(run).id, 3);
  run = advance(run, false, [], rng(1)); // après la pause : à la fin, comme avant
  assert.equal(run.queue.at(-1).root, 3);
  assert.deepEqual(Object.keys(run.first).map(Number).sort(), [0, 1, 3]);
});

test("demi-point : first reste vrai, demis garde la question ; 14,5 donne 14, 11,5 donne 12, 15 reste le sans-faute", () => {
  const joue = (n, justes, demis) => {
    let run = createRun(file(...Array.from({ length: n }, (_, i) => q(i))));
    for (let i = 0; i < n; i++) run = advance(run, i < justes, [], rng(1), i < demis);
    return run;
  };
  const r = joue(15, 15, 1);
  assert.deepEqual([r.first[0], r.demis], [true, [0]]);
  assert.deepEqual(pointsDe(r), { points: 14.5, total: 15 });
  assert.deepEqual(runScore(r), { good: 14, total: 15 });
  assert.deepEqual(runScore(joue(15, 12, 1)), { good: 12, total: 15 }); // 11,5 → 12
  assert.deepEqual(runScore(joue(15, 15, 0)), { good: 15, total: 15 });
  assert.deepEqual(runScore(joue(15, 10, 3)), { good: 9, total: 15 });  // 8,5 → 9
  assert.deepEqual([arrondi(14.5, 15), arrondi(11.5, 15), arrondi(15, 15), arrondi(0, 15), arrondi(2.5, 3)], [14, 12, 15, 0, 2]);
  // un demi sur un rattrapage, ou sur une réponse fausse : rien
  let run = createRun(file(q(1), q(2)));
  run = advance(run, false, [], rng(1), true); run = advance(run, true, [], rng(1), true); run = advance(run, true, [], rng(1), true);
  assert.deepEqual([run.first[0], run.first[1], run.demis], [false, true, [1]]);
  assert.ok(JSON.stringify(run).includes('"demis"'), "gardé dans la sauvegarde");
});

test("acompte et reste : 7 sur 7 à la pause → 5 unités ; fin 15/15 → reste 5 ; fin 7/15 → reste 0 ; sans acompte → tout", () => {
  let run = createRun(file(...Array.from({ length: 7 }, (_, i) => q(i)), { kind: "pause" }, ...Array.from({ length: 8 }, (_, i) => q(7 + i))));
  for (let i = 0; i < 7; i++) run = advance(run, true, []);
  assert.equal(ACOMPTE_MAX, 5);
  assert.equal(acompte(run), 5); // round(10 × 7 / 15) = 5
  run = { ...run, acompte: acompte(run) };
  const fin = ok => { let r = advance(run, true, []); for (let i = 0; i < 8; i++) r = advance(r, ok, []); return r; };
  assert.equal(resteDu(fin(true)), 5);
  assert.equal(resteDu(fin(false)), 0);
  assert.equal(resteDu({ ...fin(true), acompte: undefined }), 10);
  let peu = createRun(file(...Array.from({ length: 7 }, (_, i) => q(i)), { kind: "pause" }));
  for (let i = 0; i < 7; i++) peu = advance(peu, i < 3, []);
  assert.equal(acompte(peu), 4); // round(10 × 3 / 7) = 4 : jamais plus de ce qu'on a gagné
});

test("pratique : le compte par sorte de ce qui est fait, parler compris, rattrapages exclus", () => {
  let run = createRun(file(q(1), { kind: "say", item: CASA }, ecouteOf(CASA, ESTAR.items), dicteeOf(CASA), { kind: "pause" }));
  run = advance(run, false, ESTAR.items, rng(1)); run = advance(run, true, []); run = advance(run, true, []); run = advance(run, true, []);
  assert.equal(currentStep(run).retry, true); run = advance(run, true, []);
  assert.equal(currentStep(run).kind, "pause");
  assert.deepEqual(pratique(run), { sens: 1, parler: 1, ecouter: 1, ecrire: 1 });
});

test("runFits : pause et les trois sortes passent ; un ancien déroulé sans elles passe encore", () => {
  const neuf = createRun(file(ecouteOf(CASA, ESTAR.items), trouOf(CASA, ESTAR.items), { kind: "pause" }, dicteeOf(CASA)));
  assert.ok(runFits(JSON.parse(JSON.stringify(neuf)), ES));
  const ancien = createRun(buildSession(ES, ESTAR, new Set(), rng(1)).filter(s => !["pause", "ecoute", "trou", "dictee"].includes(s.kind)));
  assert.ok(runFits(JSON.parse(JSON.stringify(ancien)), ES));
  assert.ok(!runFits(JSON.parse(JSON.stringify(createRun(file({ kind: "trou", item: { t: "nulle part", tr: "x" }, mot: "nulle", pos: 0, choices: [] })))), ES));
});

test("explainMiss et errorSteps connaissent les trois sortes", () => {
  const e = explainMiss(ecouteOf(CASA, ESTAR.items), ESTAR.items[0].tr, ES);
  assert.equal(e.answer, CASA.tr); assert.deepEqual(e.means, [CASA.t, CASA.tr]);
  const t = trouOf(CASA, ESTAR.items, rng(1)), m = explainMiss(t, t.choices.find(c => c !== t.mot), ES);
  assert.equal(m.answer, CASA.t); assert.deepEqual(m.means, [CASA.t, CASA.tr]); assert.equal(m.rule, ESTAR.explain);
  const d = explainMiss(dicteeOf(CASA), "estoy casa", ES);
  assert.equal(d.answer, CASA.t); assert.deepEqual(d.diff.missing, ["en"]); assert.equal(d.rule, ESTAR.explain);
  const [bien, cansado] = ESTAR.items; // une phrase une seule fois : trois phrases différentes
  let run = createRun(file(ecouteOf(bien, ESTAR.items), trouOf(cansado, ESTAR.items, rng(1)), dicteeOf(CASA)));
  for (let i = 0; i < 6; i++) run = advance(run, false, ESTAR.items, rng(1));
  const errs = errorSteps(run, ESTAR.items, rng(2));
  assert.deepEqual(errs.map(s => s.kind), ["qcm", "trou", "dictee"]);
});

// ---------- La leçon en deux moitiés ----------
const TOUTES = Object.values(COURSES).flatMap(c => visibleLessons(c).map(l => [c, l]));
const sortes = steps => steps.filter(s => isGraded(s) || s.kind === "say").map(sorteDe);
const moities = steps => { const p = steps.findIndex(s => s.kind === "pause"); return p < 0 ? [steps] : [steps.slice(0, p), steps.slice(p + 1)]; };
const phrasesDe = s => stepItems(s).map(i => i.t);

test("deux moitiés : 15 notés, 7 avant la pause et 8 après ; chaque moitié fait écouter et écrire ; une carte parler par moitié", () => {
  for (const [c, l] of TOUTES) for (let seed = 1; seed <= 5; seed++) {
    const steps = buildSession(c, l, new Set(), rng(seed)), [m1, m2] = moities(steps);
    assert.equal(steps.filter(s => s.kind === "pause").length, 1, l.id);
    assert.equal(graded(m1).length, 7, l.id); assert.equal(graded(m2).length, 8, l.id);
    for (const m of [m1, m2]) {
      const so = sortes(m);
      assert.ok(so.includes("ecouter") && so.includes("ecrire"), `${l.id} : ${so.join(" ")}`);
      assert.equal(so.filter(x => x === "parler").length, 1, l.id);
    }
  }
});

test("jamais deux fois de suite la même sorte (parler compris) ; écrire jamais à côté de construire ni de dire", () => {
  for (const [c, l] of TOUTES) for (const passed of [new Set(), new Set([l.id])]) {
    const so = sortes(buildSession(c, l, passed, rng(3)));
    so.forEach((x, i) => {
      if (i) assert.notEqual(x, so[i - 1], `${l.id} : ${so.join(" ")}`);
      if (x === "ecrire") for (const v of [so[i - 1], so[i + 1]]) assert.ok(!["construire", "dire"].includes(v), `${l.id} : ${so.join(" ")}`);
    });
  }
});

test("on ne pratique que ce qu'on a découvert ; chaque phrase sert au moins une fois ; la scène vient après la pause et les dernières cartes Nouveau", () => {
  for (const [c, l] of TOUTES) {
    const steps = buildSession(c, l, new Set(), rng(2)), vues = new Set(), pratiquees = new Set();
    for (const s of steps) {
      if (s.kind === "new") { vues.add(s.item.t); continue; }
      for (const t of phrasesDe(s)) { assert.ok(vues.has(t), `${l.id} : ${t} pratiquée avant d'être découverte`); if (isGraded(s)) pratiquees.add(t); }
    }
    for (const it of l.items) assert.ok(pratiquees.has(it.t), `${l.id} : ${it.t} jamais pratiquée`);
    const pause = steps.findIndex(s => s.kind === "pause"), scene = steps.findIndex(s => s.kind === "scene");
    if (scene >= 0) { assert.ok(scene > pause); assert.ok(steps.findLastIndex(s => s.kind === "new") < scene); }
    assert.ok(steps.findLastIndex(s => s.kind === "new") > pause, "la deuxième moitié découvre le reste");
  }
});

test("leçon réussie : mêmes 15 notés, sans Nouveau, ni scène, ni pause", () => {
  for (const [c, l] of TOUTES) {
    const steps = buildSession(c, l, new Set([l.id]), rng(4));
    assert.equal(graded(steps).length, GRADED, l.id);
    assert.ok(!steps.some(s => ["new", "scene", "pause"].includes(s.kind)), l.id);
    assert.deepEqual(steps.map(s => s.id), steps.map((_, i) => i));
  }
});

test("leçon de 2 phrases : jamais deux exercices de suite sur la même phrase", () => {
  const deux = { id: "deux", verified: true, title: "", explain: "", breakdown: [], items: [item("uno dos tres", "un deux trois"), item("cuatro cinco seis", "quatre cinq six")],
    drills: [{ q: "q", a: "a", wrong: ["w1", "w2"] }] };
  const c = { lessons: [deux] };
  for (let seed = 1; seed < 20; seed++) {
    const steps = buildSession(c, deux, new Set(), rng(seed)), notes = graded(steps).filter(s => s.kind !== "pairs" && s.kind !== "drill");
    assert.equal(graded(steps).length, GRADED);
    notes.forEach((s, i) => { if (i) assert.notDeepEqual(phrasesDe(s), phrasesDe(notes[i - 1]), sortes(steps).join(" ")); });
  }
});

test("sans aucune voix : 15 notés quand même, les sortes à l'oreille remplacées, l'adjacence tenue", () => {
  const muet = mk("muet", true);
  muet.items = muet.items.map(it => ({ ...it, t: it.t.replace(" fin", " / fin") })); // « a / b » : pas de voix, pas d'étiquettes
  const c = { lessons: [muet] };
  for (let seed = 1; seed < 10; seed++) {
    const steps = buildSession(c, muet, new Set(), rng(seed)), so = sortes(steps);
    assert.equal(graded(steps).length, GRADED);
    assert.ok(!so.some(x => ["ecouter", "ecrire", "completer", "construire", "parler"].includes(x)), so.join(" "));
    so.forEach((x, i) => { if (i) assert.notEqual(x, so[i - 1], so.join(" ")); });
  }
});

test("compléter : le trou tombe sur le bon mot, dans toutes les phrases des trois langues", () => {
  for (const c of Object.values(COURSES)) for (const l of c.lessons) for (const it of l.items.filter(canTile)) {
    const words = tileWords(it.t);
    words.forEach((mot, pos) => {
      const m = morceauxTrou(it.t, pos);
      assert.equal(m.filter(x => x.trou).length, 1, it.t); assert.ok(m.find(x => x.trou).m.includes(mot), `${it.t} : ${mot}`);
    });
  }
});

test("aucune expression que Safari d'avant 16.4 refuse : une seule empêcherait toute l'app de s'ouvrir", () => {
  const lis = d => readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? lis(`${d}/${f.name}`) : /\.(js|ts|tsx)$/.test(f.name) ? [`${d}/${f.name}`] : []);
  assert.deepEqual([...lis("js"), ...lis("src")].filter(f => /\(\?<[=!]/.test(readFileSync(f, "utf8"))), []);
});

test("une leçon ne redemande pas le même exercice sur la même phrase tant qu'une autre convient", () => {
  const c = COURSES.espagnol, l = c.lessons.find(x => x.id === "es-quiero");
  for (let i = 1; i <= 200; i++) {
    const vus = buildSession(c, l, new Set(), rng(i * 7919)).filter(s => s.kind === "tiles" && !s.native).map(s => s.item.t);
    assert.equal(new Set(vus).size, vus.length, `graine ${i} : ${vus}`);
  }
});
