# Des animaux libres : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** l'animal a ses propres envies (chasser ce qui vole, courir pour le plaisir, flâner), vient vers nous de lui-même (bonjour, invitation à jouer) et notre présence lui donne de l'entrain.

**Architecture:** les envies sont de nouvelles activités de la vie actuelle de l'animal. Ce qui se décide (poids, entrain, trajet de la course, vol de la proie, bonjour) est pur et testé dans `js/behavior.js` et un nouveau `js/envies.js` ; `js/animals.js` ne fait que le jouer, avec la carte de marche et les collisions existantes. `js/rooms.js` désigne la proie de chaque lieu.

**Tech Stack:** JavaScript (modules ES), Three.js 0.170, `node --test`, Playwright (Python) pour le contrôle à l'écran.

**Spec:** `docs/superpowers/specs/2026-12-23-animaux-libres-design.md`

## Global Constraints

- Rien côté serveur, aucune migration, aucun nouveau modèle 3D, aucun nouveau son.
- Aucun matériau nouveau ajouté à la scène après son apparition : les proies sont celles déjà créées par `js/rooms.js`.
- Toute course passe par `headFor` et les collisions (`pushBody`) : rien ne se traverse.
- Malade, ventre < 35 ou amour < 35 : aucune envie. Mouvements réduits (`calm`) : aucune.
- Jamais pendant une urgence, une farce, un repas, une caresse, Aménager, le soin, une promenade (`away` / `trip`), un coup de folie.
- Un toucher sur l'animal l'interrompt toujours (il passe en `attention`).
- Bonjour et invitation : seulement son propre animal (`roam === true && !stranger`).
- Commentaires et noms dans le style du fichier touché ; textes en français.
- Commits locaux à chaque tâche, jamais de push.

## Review Focus

1. Lieu encombré, aucun endroit joignable : la course et la chasse renoncent sans rien montrer d'étrange (pas d'animal figé). Test : `planZoom` sur une carte minuscule renvoie `[]` (tâche 2) ; `envie()` renvoie `false` (tâche 4).
2. La proie disparaît en pleine chasse (la nuit tombe, la plume du salon se pose) : la chasse s'arrête proprement. Test : contrôle à l'écran de la tâche 3 (`proie.la = false` pendant `hunt` → l'activité change en moins de 1 s).
3. On touche l'animal en pleine course ou chasse : il s'arrête et se laisse caresser. Test : contrôle à l'écran des tâches 3 et 4 (clic sur l'animal → `inspect().act === "attention"`).
4. La scène gardée d'un écran à l'autre et le double montage de React : pas de deuxième bonjour. Test : `greetKind` avec un écart de moins de 300 s renvoie `null` (tâche 2).
5. Téléphone lent (grandes images) : la proie ne se téléporte pas et reste dans ses bornes. Test : 60 s de vol à `dt = 0.05`, jamais plus de `PREY_SPEED * dt` par image, toujours dans `bounds` (tâche 2).

---

### Task 0 : préparer la branche de travail

**Files:** aucun fichier suivi.

- [ ] **Step 1 :** dans `.worktrees/animaux-libres`, relier ce qui est hors git depuis le dépôt principal (`C:/Users/Grvdi/Documents/Projets_Perso/Capy`) : jonctions `node_modules` et `public/models/compagnons`, copie de `.env`.
- [ ] **Step 2 :** `npm test` → tout passe (état de départ noté).

### Task 1 : les poids des envies

**Files:**
- Modify: `js/behavior.js` (`ACTIONS`, `actionWeights`, `energyRate`, `walkSpeed`)
- Test: `tests/behavior.test.mjs`

**Interfaces:**
- Produces: `ACTIONS` contient en plus `"hunt"`, `"zoom"`, `"explore"`, `"offer"`.
- Produces: `actionWeights(mood, { …, envies = false, prey = false, mine = false, fetchToy = false, pep = false })`. Sans `envies`, les quatre valent 0 (les appels existants ne changent pas).
- Produces: `energyRate("hunt") === -0.009`, `energyRate("zoom") === -0.03` ; `walkSpeed({ zoom: true }) === 3`.

Valeurs (avant modificateurs) :

| | hunt | zoom | explore | offer |
|---|---|---|---|---|
| malade ou triste | 0 | 0 | 0 | 0 |
| heureux | 2.5 | 1.2 | 1.5 | 1.2 |
| entre les deux | 1.2 | 0.3 | 1.2 | 0.4 |

Modificateurs, dans cet ordre : énergie < 0.3 → hunt 0, zoom 0, offer × 0.2 ; énergie > 0.75 → hunt × 1.5, zoom × 2 ; nuit → hunt 0, zoom × 0.2, offer × 0.3, explore × 0.5 ; `pep` → hunt, zoom et play × 1.6 ; `!prey` → hunt 0 ; `!(mine && fetchToy)` → offer 0 ; `calm` ou `!envies` → les quatre à 0.

- [ ] **Step 1 : tests qui échouent** dans `tests/behavior.test.mjs` :

```js
const joyeux = { hunger: 90, love: 90 }, tout = { envies: true, prey: true, mine: true, fetchToy: true, energy: 0.6 };
test("envies : rien sans l'option, rien si malade, triste ou mouvements réduits", () => {
  for (const w of [actionWeights(joyeux), actionWeights({ ...joyeux, sick: true }, tout), actionWeights({ hunger: 20, love: 90 }, tout), actionWeights(joyeux, { ...tout, calm: true })])
    assert.deepEqual([w.hunt, w.zoom, w.explore, w.offer], [0, 0, 0, 0]);
});
test("envies : heureux, il chasse, court, flâne et invite", () => {
  const w = actionWeights(joyeux, tout);
  assert.deepEqual([w.hunt, w.zoom, w.explore, w.offer], [2.5, 1.2, 1.5, 1.2]);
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
test("envies : la course coûte cher, elle va vite", () => {
  assert.equal(energyRate("zoom"), -0.03);
  assert.equal(energyRate("hunt"), -0.009);
  assert.equal(walkSpeed({ zoom: true }), 3);
});
```

- [ ] **Step 2 :** `node --test tests/behavior.test.mjs` → ces 6 tests échouent, les anciens passent.
- [ ] **Step 3 :** modifier `actionWeights`, `ACTIONS`, `energyRate`, `walkSpeed` (`zoom` testé avant `flee`).
- [ ] **Step 4 :** `node --test tests/behavior.test.mjs` → tout passe.
- [ ] **Step 5 :** commit « Envies : les poids de la chasse, de la course, de la flânerie et de l'invitation ».

### Task 2 : la logique pure des envies (`js/envies.js`)

**Files:**
- Create: `js/envies.js`
- Test: `tests/envies.test.mjs`

**Interfaces:**
- Consumes: `findRoute`, `pickTarget` de `js/behavior.js`.
- Produces:
  - `PEP_SECONDS = 180`, `OFFER_WAIT = 8`, `GREET_AGAIN = 300`, `PREY_SPEED = 4`.
  - `planZoom(map, from, rnd = Math.random) → {x, z}[]` : 3 à 5 points praticables, chacun à 2,2 unités ou plus du précédent et joignable (`findRoute` non vide ou ligne dégagée) ; tirés par `pickTarget(map, at, rnd, { min: 2.2, max: 5 })` ; moins de 2 points trouvés → `[]`.
  - `huntBouts(rnd = Math.random) → 2 | 3 | 4`.
  - `greetKind({ gap, asleep, sick, calm, urgent, hunger, love }) → "run" | "walk" | null` : `null` si `gap < GREET_AGAIN`, endormi, malade, `calm` ou urgence ; `"walk"` si ventre < 35 ou amour < 35 ; sinon `"run"`.
  - `createPrey({ bounds: { minX, maxX, minZ, maxZ }, floor }) → prey` avec :
    - `prey.pos` : `{ x, y, z }` (mis à jour par `tick`) ;
    - `prey.mode` : `"libre" | "taquine" | "fuite"` ;
    - `prey.tick(dt, home)` : `home` = `{ x, y, z }` où elle volerait seule. `libre` : elle rejoint `home`. `taquine` : elle volette autour du point donné à `lure`, à `floor + 0.45` (± 0.12). `fuite` : elle file vers le point d'esquive, à `floor + 1.1`, puis repasse en `taquine` une fois arrivée (à moins de 0.15). Dans tous les modes, jamais plus de `PREY_SPEED * dt` de déplacement par appel, et `x`, `z` bornés à `bounds` hors du mode `libre` ;
    - `prey.lure(point)` → `taquine` autour de `point` ;
    - `prey.dodge(hunter, rnd = Math.random)` → `fuite` vers un point à 1,4 à 2,2 unités de `hunter`, du côté opposé à lui (± 1 rad), borné à `bounds` ; renvoie ce point ;
    - `prey.release()` → `libre` ;
    - `prey.ground()` → `{ x, z }` sous elle.

- [ ] **Step 1 : tests qui échouent** dans `tests/envies.test.mjs` (carte de test : même diorama que `tests/behavior.test.mjs`, `buildWalkMap(heightAt, { floor: 0.3, radius: 3 })`) :

```js
test("planZoom : 3 à 5 longues traversées praticables", () => {
  for (let i = 0; i < 20; i++) {
    const route = planZoom(map, { x: -1, z: 0 });
    assert.ok(route.length === 0 || (route.length >= 2 && route.length <= 5));
    let at = { x: -1, z: 0 };
    for (const p of route) { assert.ok(map.walkable(p.x, p.z)); assert.ok(Math.hypot(p.x - at.x, p.z - at.z) >= 2.2 - 1e-9); at = p; }
  }
});
test("planZoom : lieu trop petit → il renonce", () => {
  const petit = buildWalkMap(() => 0.3, { floor: 0.3, radius: 0.8 });
  assert.deepEqual(planZoom(petit, { x: 0, z: 0 }), []);
});
test("greetKind : pas deux bonjours de suite, pas endormi, pas malade", () => {
  const ok = { gap: Infinity, asleep: false, sick: false, calm: false, urgent: false, hunger: 90, love: 90 };
  assert.equal(greetKind(ok), "run");
  assert.equal(greetKind({ ...ok, love: 20 }), "walk");
  for (const k of [{ gap: 299 }, { asleep: true }, { sick: true }, { calm: true }, { urgent: true }]) assert.equal(greetKind({ ...ok, ...k }), null);
});
test("la proie : seule, elle suit son vol ; jamais de téléportation", () => {
  const prey = createPrey({ bounds: B, floor: 0 });
  const home = t => ({ x: 2 * Math.cos(t), y: 1 + 0.2 * Math.sin(3 * t), z: -2 + Math.sin(2 * t) });
  let last = { ...prey.pos };
  for (let t = 0; t < 60; t += 0.05) {
    if (Math.abs(t - 10) < 0.02) prey.lure({ x: 0.5, z: 0.5 });
    if (Math.abs(t - 20) < 0.02) prey.dodge({ x: 0.5, z: 0.2 });
    if (Math.abs(t - 40) < 0.02) prey.release();
    prey.tick(0.05, home(t));
    if (t > 1) assert.ok(Math.hypot(prey.pos.x - last.x, prey.pos.y - last.y, prey.pos.z - last.z) <= PREY_SPEED * 0.05 + 1e-9);
    if (prey.mode !== "libre") assert.ok(prey.pos.x >= B.minX && prey.pos.x <= B.maxX && prey.pos.z >= B.minZ && prey.pos.z <= B.maxZ);
    last = { ...prey.pos };
  }
});
test("la proie : appâtée elle vole bas, esquivée elle s'écarte du chasseur", () => {
  const prey = createPrey({ bounds: B, floor: 0 });
  prey.lure({ x: 0, z: 0 });
  for (let i = 0; i < 100; i++) prey.tick(0.05, { x: 3, y: 2, z: -3 });
  assert.ok(prey.pos.y < 0.7 && Math.hypot(prey.pos.x, prey.pos.z) < 0.5);
  const to = prey.dodge({ x: 0, z: -0.3 });
  assert.ok(Math.hypot(to.x, to.z + 0.3) >= 1.4 - 1e-9);
  for (let i = 0; i < 40; i++) prey.tick(0.05, { x: 3, y: 2, z: -3 });
  assert.equal(prey.mode, "taquine");
  assert.ok(Math.hypot(prey.pos.x, prey.pos.z + 0.3) > 1);
});
```

avec `const B = { minX: -3, maxX: 3, minZ: -3, maxZ: 1 };`.

- [ ] **Step 2 :** `node --test tests/envies.test.mjs` → échec (module absent).
- [ ] **Step 3 :** écrire `js/envies.js`.
- [ ] **Step 4 :** `node --test tests/envies.test.mjs` → passe.
- [ ] **Step 5 :** commit « Envies : trajet de la course, vol de la proie, bonjour (logique pure) ».

### Task 3 : la chasse

**Files:**
- Modify: `js/rooms.js` (désigner la proie), `js/animals.js`
- Create: `tools/envies_check.py` (contrôle à l'écran)

**Interfaces:**
- Consumes: `createPrey`, `huntBouts` (tâche 2) ; `actionWeights` avec `envies`, `prey` (tâche 1).
- Produces (`js/rooms.js`) : `habitat.userData.proie = { obj, maison: THREE.Vector3, la: boolean, pilote: boolean }`. Le `tick` du lieu calcule `maison` (où elle volerait seule) et `la` (visible, de jour) ; il ne pose `obj.position` lui-même que si `pilote` est faux. Prairie : le papillon `visitor`. Salon : la plume (`la` = `plume.visible`). Lagune : le papillon bleu `azure`. `interest` continue de pointer la proie quand elle est là.
- Produces (`js/animals.js`) :
  - `envie(nom) → boolean` dans l'objet renvoyé par `createAnimal`, et `window.__scene.envie` en dev : lance tout de suite `"hunt" | "zoom" | "explore" | "greet" | "offer"` ; `false` si ce n'est pas possible ici. Dans cette tâche : `"hunt"` seulement, les autres renvoient `false`.
  - `inspect().envie` : `"hunt" | "zoom" | "explore" | "greet" | "offer" | null`.
  - `enviesOk(t)` : vrai si aucune des situations interdites des Global Constraints n'est en cours et `!inside` ; `nextAction` passe `envies: enviesOk(t)` à `chooseAction`.

Déroulé de `hunt` (`act = { kind: "hunt", phase, bouts, start, until, emoted: true }`) :
1. Début : bulle « ! » (`bang`), `prey.lure(p)` avec `p = pickTarget(walkMap, here(), Math.random, { min: 1.2, max: 2.6 })` (aucun point : pas de chasse). `bouts = huntBouts()`.
2. `stalk` (0,9 à 1,4 s, et tant que la proie n'est pas arrivée près de `p`, 4 s au plus) : tourné vers elle, à moitié assis (`sitTarget` 0.5), tête basse, l'arrière qui remue (roulis ± 0.06 à 14 rad/s).
3. `pounce` : petit saut (`bounceStart = t`), il fonce vers le sol sous la proie à 2,6 unités/s par `headFor`, 0,45 s ; à mi-course `prey.dodge(here())`.
4. `chase` : il court vers `prey.ground()` à 2,2 unités/s par `headFor`, jusqu'à 0,5 unité d'elle ou 2,5 s ; puis `bouts - 1` : retour en 2, ou fin.
5. Fin : `prey.release()`, bulle `note`, puis `{ kind: "look", until: t + 2.5 }` (il la regarde partir : le regard existant `interest`).
- La chasse s'arrête aussitôt (`afterActivity`) si `!proie.la`, si `stuck(t)` en phase 3 ou 4, ou si `enviesOk` devient faux.
- Chaque image : `if (act.kind !== "hunt" && prey.mode !== "libre") prey.release()` ; `prey.tick(dt, proie.maison)` puis `proie.obj.position` copié de `prey.pos` (la proie est pilotée dès que la pièce est prête, `proie.pilote = true`).
- Ajouter `"hunt"` à `unfitWhenSick` et à la liste des activités qu'une farce interrompt. Caméra : comme pendant une balade (rien à changer).
- `bounds` de la proie : ± 3 en x, de `backLimit(shownSpecies) + 0.6` à 1 en z.

- [ ] **Step 1 :** `js/rooms.js` : exposer `proie` dans les trois lieux, sans changer ce qu'on voit quand personne ne chasse.
- [ ] **Step 2 :** `js/animals.js` : `enviesOk`, la proie pilotée, l'activité `hunt`, `envie("hunt")`, `inspect().envie`.
- [ ] **Step 3 :** écrire `tools/envies_check.py` : ouvre `design/apercu-lieux.html?grand=<lieu>` (serveur `npx vite --config tools/vite-apercu.config.mjs`), au format 390 × 844, attend la pièce, appelle `scenes.big.envie(<nom>)`, relève `scenes.big.inspect()` toutes les 200 ms pendant la durée donnée, et échoue si : `envie()` renvoie `false`, l'envie ne se termine pas dans le délai, l'animal n'a pas bougé d'au moins la distance attendue, ou une erreur de console apparaît. Options : `--lieu chien|chat|capybara`, `--envie`, `--moteur chromium|webkit`, `--toucher` (clique sur l'animal à mi-parcours et exige `act === "attention"`), `--sans-proie` (met `proie.la = false` à mi-parcours et exige la fin en moins de 1 s), `--capture <fichier>`.
- [ ] **Step 4 :** `python tools/envies_check.py --envie hunt --lieu chien`, puis `--lieu chat`, `--lieu capybara`, `--toucher`, `--sans-proie`, `--moteur webkit` → tous verts ; regarder une capture par lieu.
- [ ] **Step 5 :** `npm test` puis commit « Envies : il chasse le papillon (la plume au salon) ».

### Task 4 : la course folle et la flânerie

**Files:**
- Modify: `js/animals.js`

**Interfaces:**
- Consumes: `planZoom` (tâche 2), `walkSpeed({ zoom })`, `energyRate("zoom")` (tâche 1), `envie`, `enviesOk` (tâche 3).
- Produces: `envie("zoom")`, `envie("explore")` ; `inspect().envie` les signale.

`zoom` : c'est une marche (`{ ...stroll(planZoom(walkMap, here())), zoom: true, emoted: true }`) : son `zip`, bulle `star`. Dans la branche `walk` : avec `act.zoom`, il avance dès que l'écart de cap est sous 1.2 rad (il dérape dans les virages au lieu de s'arrêter pour tourner), pas d'arrêt pour renifler entre deux étapes, et arrivé au bout : `{ kind: "sit", pant: true, until: t + 4 }` (essoufflé : respiration rapide, `breathPhase` × 2.5 tant que `act.pant`). L'énergie compte `"zoom"` pendant cette marche. La caméra recule comme pendant une promenade (`distant`). `planZoom` vide : `envie` renvoie `false`, `nextAction` se rabat sur une balade. `libreDeRire` : faux pendant `act.zoom`.

`explore` : `act = { kind: "explore", how, start, until }`, `how` tiré parmi ceux possibles, jamais deux fois le même de suite :
- `"roll"` (3 à 5 s) : couché (`lieTarget` 1), il se roule sur le dos : roulis `ROLL * sin((t - start) * 2.2)` ; bulle `note`.
- `"birds"` (5 à 8 s, de jour seulement) : assis, tête levée (`pitch` −0.35), le regard qui balaie lentement le ciel (`yaw` ± 0.5 à 0.5 rad/s) ; bulle `question` au début.
- `"stretch"` (2,2 s) : tête basse (`pitch` 0.35), le corps allongé de 10 % dans sa longueur et abaissé de 7 % (échelle), en sinus sur la durée.
Ajouter `"explore"` aux activités qu'une farce interrompt.

- [ ] **Step 1 :** la course dans `nextAction`, la branche `walk`, l'énergie, la caméra, `libreDeRire`, `envie("zoom")`.
- [ ] **Step 2 :** `python tools/envies_check.py --envie zoom` pour les trois lieux (déplacement attendu : 5 unités au moins au total), `--toucher`, puis avec un lieu meublé (`&maison=chien-niche-rouge`) → verts ; vérifier sur les relevés qu'aucun point n'est à l'intérieur d'un meuble (le script le calcule à partir de `inspect()` si la tâche ajoute `solids` à `inspect`, sinon capture à regarder).
- [ ] **Step 3 :** `explore` et `envie("explore")` ; `python tools/envies_check.py --envie explore` trois fois par lieu, captures regardées (jamais sous le sol, jamais dans un meuble).
- [ ] **Step 4 :** `npm test` puis commit « Envies : la course folle et la flânerie ».

### Task 5 : le bonjour, l'invitation à jouer, l'entrain

**Files:**
- Modify: `js/animals.js`

**Interfaces:**
- Consumes: `greetKind`, `OFFER_WAIT`, `PEP_SECONDS` (tâche 2), `actionWeights` avec `mine`, `fetchToy`, `pep` (tâche 1).
- Produces: `envie("greet")`, `envie("offer")` ; le champ `pep` (secondes restantes) dans l'instantané `MEMORY`.

`greet` : seulement si `roam === true && !stranger`. Une `Map` de module `GREETED` (clé : `memory ?? lieu`) garde l'heure du dernier bonjour. Une fois la pièce montrée et la mémoire reprise, une seule fois par montage : `greetKind({ gap: maintenant − dernier, asleep: act.kind === "lie" && act.sleep, sick: sick(), calm, urgent: Boolean(urgency || mess || ending), ...mood })`. `"run"` : `{ kind: "walk", to: giveSpot(), then: null, hurry: true, emoted: true, next: { kind: "attention", greet: true, until: +2.5 } }` ; `"walk"` : pareil sans `hurry`. À l'arrivée (`attention` avec `greet`) : `"run"` → saut, `hello_<animal>`, bulle `heart` ; `"walk"` → bulle `hungry` (ventre < 35) ou `sad`, sans saut. `GREETED` est noté dès que le bonjour part. `reprendre()` (scène gardée) ne refait pas de bonjour.

`offer` : il choisit un jouet à lancer (`toy.fetch`, ni en vol ni porté) joignable ; `act = { kind: "fetch", toy, phase: "chase", offer: true }` (le rapport existant). Au moment où il le pose devant nous, avec `act.offer` : `{ kind: "offer", toy, start: t, until: t + OFFER_WAIT, emoted: true }`, bulle `bang`, le jouet sursaute (`toy.hopAt`) ; assis, tourné vers nous, la tête qui va du jouet à nous (toutes les 1,5 s). On prend le jouet : le lancer existant (rien à changer). Délai passé (`afterActivity`) : bulle et son `huff`, puis il joue avec, seul (`{ kind: "play", toy, bouts: 2, … }` comme `goPlay`). Ajouter `"offer"` à `unfitWhenSick` et aux activités qu'une farce interrompt.

Entrain : `pepUntil = t + PEP_SECONDS` à chaque caresse comptée (là où `onStroke` est appelé), à chaque jouet lancé (`releaseToy` avec `moved`) et à chaque repas (`serveMeal`) ; jamais chez un inconnu. `nextAction` passe `pep: t < pepUntil`, `mine`, `fetchToy`. L'instantané garde `pep` (secondes restantes, diminuées du temps passé au retour).

- [ ] **Step 1 :** le bonjour ; `python tools/envies_check.py --envie greet --lieu chien` (il finit en `attention` à moins de 0,3 unité de `giveSpot`) ; recharger la page deux fois de suite dans le script : le second chargement, lancé sans `envie()`, ne montre pas de bonjour spontané dans les 5 premières secondes (`GREETED` est par page : vérifier plutôt, dans la même page, qu'un second `envie("greet")` forcé marche mais que le bonjour spontané ne repart pas après `ranger` / `reprendre`).
- [ ] **Step 2 :** l'invitation ; `python tools/envies_check.py --envie offer --lieu chien` avec un jouet à lancer (`&jouets=` de l'aperçu ; lire le fichier pour l'option exacte) : `fetch` → `offer` → après 8 s `play`.
- [ ] **Step 3 :** l'entrain et l'instantané.
- [ ] **Step 4 :** `npm test` puis commit « Envies : il dit bonjour, propose son jouet, et notre présence lui donne de l'entrain ».

### Task 6 : la vraie app, la fenêtre de triche, la documentation

**Files:**
- Modify: `tools/triche/panneau.js` (une ligne de boutons « Envies » : chasse, course, flânerie, bonjour, invitation, par `window.__scene?.envie(nom)`, à côté des coups de folie)
- Modify: `CLAUDE.md` (paragraphe « Envies » après « Coups de folie » : fichiers, règles, aperçu, contrôle), `FUTUR_FEATURES.md`

- [ ] **Step 1 :** les boutons de la fenêtre de triche ; `npm run triche`, chaque bouton essayé avec un animal heureux, puis malade (rien ne part).
- [ ] **Step 2 :** dans l'app en local avec le compte de test (`python tools/app_shot.py`), accueil et vue agrandie : 3 minutes d'observation relevées par `__scene` (`inspect()` chaque seconde) avec un animal heureux : au moins deux envies différentes vues, il se pose aussi (au moins 30 % du temps en `idle`, `sit`, `look`, `lie`, `sniff`), aucune erreur de console. Même contrôle dans Espionner (ni `greet` ni `offer`). iPhone SE (`--size 375x667`) et WebKit.
- [ ] **Step 3 :** `npx tsc -b`, `npx oxlint src`, `npm test`, `npm run build` → verts.
- [ ] **Step 4 :** `CLAUDE.md` et `FUTUR_FEATURES.md` à jour ; commit « Envies : fenêtre de triche et documentation ».
