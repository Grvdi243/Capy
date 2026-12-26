// La partie de test de `npm run triche` (tools/triche/base.mjs) : chaque bouton, contre les vraies règles du serveur.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { creerPartie } from "../tools/triche/base.mjs";
import { COMPAGNONS } from "../js/compagnons.js";

let p, cher; // cher : l'objet qui demande le plus de leçons
before(async () => {
  p = await creerPartie();
  cher = (await p.rpc("get_state")).shop.toSorted((a, b) => b.need_lessons - a.need_lessons)[0];
});

test("départ : deux joueurs liés, un animal chacun", async () => {
  const s = await p.rpc("get_state");
  assert.equal(s.me.coins, 100); assert.ok(s.partner_pet); assert.equal(s.my_pet.look, "chat-gris");
});
test("pièces : ajouter, puis zéro sans passer dessous", async () => {
  assert.equal((await p.agir("pieces", 1000)).pieces, 1100);
  assert.equal((await p.agir("pieces", -1000000)).pieces, 0);
});
test("leçons : n réussies, bornées, dans la langue choisie", async () => {
  assert.equal((await p.agir("lecons", 3)).lecons, 3);
  const tout = await p.agir("lecons", 999); assert.equal(tout.lecons, tout.total);
  assert.equal((await p.agir("lecons", -1)).lecons, 0);
  assert.equal((await p.agir("langue", "lingala")).lecons, 0);
  assert.equal((await p.agir("lecons", 1)).lecons, 1);
  await p.agir("langue", "espagnol"); await p.agir("lecons", 0);
});
test("départ : commencer plus loin ne réussit rien, borné au plus haut", async () => {
  await p.agir("lecons", 4);
  assert.equal((await p.agir("depart", 7)).lecons, 0);
  assert.equal(await p.rpc("mon_depart"), "es-tengo");
  await p.agir("depart", 99); assert.equal(await p.rpc("mon_depart"), "es-precios");
  await p.agir("lecons", 0); assert.equal(await p.rpc("mon_depart"), null);
});
test("cadenas : on achète sans leçon, puis ils se referment", async () => {
  await p.agir("pieces", 1000);
  await assert.rejects(p.rpc("buy_item", { p_item: cher.id }), /débloqué/);
  assert.equal((await p.agir("cadenas", true)).cadenas, true);
  const s = await p.rpc("buy_item", { p_item: cher.id });
  assert.ok(s.inventory.some(i => i.id === cher.id));
  assert.equal((await p.agir("cadenas", false)).cadenas, false);
});
test("tout avoir : toute la boutique de son animal ; vider", async () => {
  await p.agir("toutAvoir");
  const s = await p.rpc("get_state");
  assert.equal(s.inventory.length, s.shop.length);
  await p.agir("viderSac"); assert.equal((await p.rpc("get_state")).inventory.length, 0);
});
test("jauges, fièvre, guérison", async () => {
  for (const nom of ["ventre", "amour", "sante"]) for (const valeur of [50, 100]) assert.equal((await p.agir("jauge", { nom, valeur }))[nom], valeur);
  let e = await p.agir("fievre"); assert.equal(e.malade, true); assert.equal(e.sante, 20);
  e = await p.agir("guerir"); assert.equal(e.malade, false); assert.equal(e.sante, 100);
});
test("urgence et farce, relançables, puis arrêtées", async () => {
  await p.agir("urgence"); assert.equal((await p.agir("urgence")).urgence, "curtain");
  await p.agir("farce", 1); assert.equal((await p.agir("farce", 3)).farce, 3);
  const e = await p.agir("calme"); assert.equal(e.urgence, null); assert.equal(e.farce, null);
});
test("mémoire : « + 3 jours » rend la phrase à revoir", async () => {
  // Comme l'app : la note part en tableau, sans passer par JSON.stringify
  await p.rpc("note_phrases", { p_notes: [{ k: "espagnol:p0000abcd", ok: true, kind: "build", at: Date.now() }] });
  const lire = async () => (await p.rpc("get_memory"))[0];
  const avant = await lire();
  assert.ok(Date.parse(avant.due) > Date.now());
  await p.agir("memoire", 3);
  const apres = await lire();
  assert.ok(Date.parse(apres.due) < Date.now());
  for (const champ of ["due", "seen"]) assert.equal(Date.parse(avant[champ]) - Date.parse(apres[champ]), 3 * 864e5);
});
test("chaque animal, puis recommencer", async () => {
  for (const look of Object.keys(COMPAGNONS)) assert.equal((await p.agir("animal", look)).animal, look);
  const e = await p.agir("recommencer"); assert.equal(e.pieces, 100); assert.equal(e.animal, "chat-gris");
});
test("droits : les fonctions internes et les noms bricolés sont refusés", async () => {
  await assert.rejects(p.rpc("_spawn_event", { p_owner: "00000001-1111-1111-1111-111111111111" }), /permission denied/);
  await assert.rejects(p.rpc("get_state();drop"), /invalide/);
  await assert.rejects(p.agir("constructor"), /inconnue/);
});
test("âge : les deux animaux changent d'étape, une leçon de plus les fait grandir", async () => {
  await p.agir("age", 50);
  let s = await p.rpc("get_state"); assert.equal(s.my_pet.xp, 50); assert.equal(s.my_pet.xp_avant, null); assert.equal(s.partner_pet.xp, 50);
  assert.equal((await p.agir("session")).xp, 60);
});
test("l'autre me défie, puis je me retrouve seul", async () => {
  await p.agir("recommencer"); await p.agir("defi"); await p.agir("defi"); // relançable
  const s = await p.rpc("get_state"); assert.equal(s.duel.status, "pending"); assert.equal(s.duel.challenger, false); assert.equal(s.duel.game, "bomb");
  await p.agir("seul"); const seul = await p.rpc("get_state"); assert.equal(seul.partner, null); assert.ok(seul.my_pet);
  await p.agir("recommencer"); assert.ok((await p.rpc("get_state")).partner);
});
test("inscription : plus personne, on se crée un compte comme un nouvel arrivant, seul", async () => {
  await p.agir("recommencer"); assert.equal(await p.agir("inscription"), null); assert.equal(await p.agir("inscription"), null); // relançable
  assert.equal((await p.rpc("get_state")).me, null);
  await p.rpc("register", { p_name: "Camille", p_learning: "lingala" });
  await p.rpc("choose_pet", { p_species: "chat", p_look: "chat-blanc" });
  const s = await p.rpc("name_pet", { p_name: "Bis" });
  assert.equal(s.me.name, "Camille"); assert.equal(s.my_pet.name, "Bis"); assert.equal(s.partner, null);
  assert.equal((await p.agir("recommencer")).langue, "espagnol");
});
