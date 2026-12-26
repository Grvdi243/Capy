import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { COURSES } from "../js/lessons.js";
import { aDit, DIT, etapeApres, etapeReprise, avecNom, lisGarde, maReponse, NEUVES, SALUT, nouvelleOuverture, ouvre, paroleUrl, phraseDe, placeBulle, prochain, repond, secretDe, textesDits } from "../js/parole.js";

const H = 3600_000, S = 1000, T0 = 1_766_700_000_000;
const net = s => s.replace(/ \(.*\)/, "").toLowerCase();

test("il ne dit que des phrases de leçons relues, avec le sens de la leçon", () => {
  for (const [langue, dit] of Object.entries(DIT)) for (const { t, tr } of Object.values(dit)) {
    if (NEUVES[langue].includes(t)) continue;
    const item = COURSES[langue].lessons.filter(l => l.verified).flatMap(l => l.items).find(x => x.t === t);
    assert.ok(item, `${langue} : « ${t} » n'est dans aucune leçon relue`);
    assert.ok(net(item.tr).split(" / ").includes(tr.toLowerCase()), `${langue} : « ${t} » veut dire « ${item.tr} », pas « ${tr} »`);
  }
  const permises = { espagnol: ["Dame un nombre", "¡Me llamo…!", "Estoy contenta", "Estoy un poco enferma"], lingala: ["Pesa ngai kombo", "Kombo na ngai… !"], anglais: ["Give me a name", "My name is…!", "Come here"] };
  assert.deepEqual(NEUVES, permises, "aucune autre phrase sans l'accord de Glady");
});
test("chaque phrase a sa voix", () => {
  for (const langue of Object.keys(DIT)) for (const t of textesDits(langue)) assert.ok(existsSync(new URL(`../public/${paroleUrl(langue, t)}`, import.meta.url)), `${langue} : ${t}`);
});
test("chaque moment a une phrase dans les trois langues, accordée", () => {
  for (const langue of Object.keys(DIT)) for (const m of ["bonjour", "faim", "ennui", "merci", "bien", "malade", "contente", "secret", "salut", "quelnom", "monnom", "tonnom", "encore"]) assert.ok(phraseDe(langue, m).t, `${langue} ${m}`);
  assert.equal(phraseDe("espagnol", "malade", { femelle: true }).t, "Estoy un poco enferma");
  assert.equal(phraseDe("espagnol", "contente", { femelle: true }).tr, "Je suis contente");
  assert.equal(phraseDe("anglais", "malade", { femelle: true }).tr, "Je suis fatiguée");
  assert.deepEqual([6, 13, 21, 2].map(heure => phraseDe("espagnol", "bonjour", { heure }).t), ["Buenos días", "Buenas tardes", "Buenas noches", "Buenas noches"]);
  assert.deepEqual([6, 13, 18].map(heure => phraseDe("anglais", "bonjour", { heure }).t), ["Good morning", "Good afternoon", "Good evening"]);
  assert.equal(phraseDe("espagnol", "bonjour", { heure: 18 }).t, "Buenas tardes");
  assert.deepEqual([0, .99].map(r => phraseDe("lingala", "faim", { rand: () => r }).t), ["Nazali na nzala", "Nalingi kolia"]);
});
test("le bonjour d'abord, pas deux en moins de 4 h", () => {
  const s = ouvre(lisGarde(null), T0), vu = { maintenant: T0, faim: true, ennui: true };
  assert.equal(prochain(s, vu), "bonjour");
  aDit(s, "bonjour", T0);
  assert.equal(prochain(s, { ...vu, maintenant: T0 + 19 * S }), null, "20 s de silence après le bonjour");
  assert.equal(prochain(ouvre({ ...lisGarde(null), bonjour: T0 - 3.9 * H }, T0), vu), null, "déjà salué il y a moins de 4 h");
  assert.equal(prochain(ouvre({ ...lisGarde(null), bonjour: T0 - 4 * H }, T0), vu), "bonjour");
  assert.equal(prochain(ouvre({ ...lisGarde(null), bonjour: T0 + 9 * H }, T0), vu), "bonjour", "l'horloge du téléphone a reculé");
});
test("un seul besoin par ouverture, la faim avant l'ennui, aucun s'il est malade", () => {
  const s = ouvre(lisGarde(null), T0), plus = n => ({ maintenant: T0 + n * S, faim: true, ennui: true });
  aDit(s, "bonjour", T0);
  assert.equal(prochain(s, { ...plus(21), malade: true }), null);
  assert.equal(prochain(s, { ...plus(21), faim: false }), "ennui");
  assert.equal(prochain(s, plus(21)), "faim");
  aDit(s, "faim", T0 + 21 * S);
  assert.equal(prochain(s, plus(9999)), null);
});
test("il répond à un geste une fois toutes les 2 minutes", () => {
  const s = ouvre(lisGarde(null), T0);
  assert.ok(repond(s, T0));
  aDit(s, "merci", T0);
  assert.ok(!repond(s, T0 + 119 * S));
  assert.ok(repond(s, T0 + 120 * S));
});
test("la phrase secrète comprise passe avant un besoin ; pendant la rencontre, rien de tout cela", () => {
  const s = ouvre({ ...lisGarde(null), bonjour: T0 - H }, T0), vu = { maintenant: T0 + 30 * S, faim: true, secret: true };
  assert.equal(prochain(s, vu), "secret");
  assert.equal(prochain(s, { ...vu, rencontre: true }), null);
  aDit(s, "secret", T0 + 30 * S);
  assert.equal(prochain(s, { ...vu, secret: false, maintenant: T0 + 60 * S }), "faim", "elle ne compte pas comme un besoin");
});
test("cachée depuis une demi-heure, l'app se rouvre", () => {
  assert.ok(!nouvelleOuverture(T0, T0 + 29 * 60 * S));
  assert.ok(nouvelleOuverture(T0, T0 + 30 * 60 * S));
});
test("la phrase secrète : sa leçon, son sens le jour venu", () => {
  const lu = Object.fromEntries(Object.keys(DIT).map(l => [l, secretDe(l, COURSES[l])]));
  assert.deepEqual(Object.values(lu).map(x => [x.t, x.lecon]).sort(), [["I like your smile", 10], ["Nalingi yo", 5], ["Te quiero", 6]]);
  assert.equal(lu.espagnol.sens, "Je t'aime. Tu me comprends, maintenant.");
  assert.ok(COURSES.espagnol.lessons.some(l => l.id === lu.espagnol.id));
});
test("ce que l'appareil a gardé : illisible, il repart de zéro", () => {
  const vide = { bonjour: 0, annonce: false, secret: false, rencontre: null };
  for (const x of [null, "", "{", "[]", "3", '{"bonjour":"x","rencontre":12}']) assert.deepEqual(lisGarde(x), vide, String(x));
  assert.deepEqual(lisGarde('{"bonjour":5,"annonce":true,"secret":true,"rencontre":8}'), { bonjour: 5, annonce: true, secret: true, rencontre: 8 });
  assert.equal(lisGarde('{"rencontre":"finie"}').rencontre, "finie");
});

// ---------- La place de la bulle ----------
const ecran = { l: 390, h: 664, haut: 130, bas: 200, boutons: [{ x: 300, y: 250, l: 74, h: 80 }, { x: 300, y: 344, l: 74, h: 80 }], bulle: { l: 200, h: 70 } };
const croise = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
test("au-dessus de sa tête, sa pointe vers lui", () => {
  const p = placeBulle({ ...ecran, tete: { x: 190, y: 330, haut: 290, r: 40 } });
  assert.equal(p.cote, "dessus");
  assert.ok(p.y + 70 <= 290 && p.y >= 130);
  assert.ok(Math.abs(p.x + p.pointe - 190) < 1);
});
test("pas la place au-dessus : à côté, loin des boutons", () => {
  const p = placeBulle({ ...ecran, bulle: { l: 150, h: 70 }, tete: { x: 230, y: 200, haut: 160, r: 40 } });
  assert.equal(p.cote, "gauche");
  assert.ok(p.x + 150 <= 190);
});
test("aucune place, ou il est sorti du cadre : il se tait", () => {
  assert.equal(placeBulle({ ...ecran, bulle: { l: 330, h: 70 }, tete: { x: 195, y: 180, haut: 140, r: 40 } }), null);
  assert.equal(placeBulle({ ...ecran, tete: { x: -30, y: 330, haut: 290, r: 40 } }), null);
});
test("la rencontre : huit étapes ; il ne redemande pas un nom qu'il connaît", () => {
  const suite = nom => { const l = [1]; while (typeof l.at(-1) === "number") l.push(etapeApres(l.at(-1), { nom })); return l; };
  assert.deepEqual(suite(""), [1, 2, 3, 4, 5, 6, 7, 8, "finie"]);
  assert.deepEqual(suite("Biscuit"), [1, 2, 3, 4, 5, 8, "finie"]);
});
test("la rencontre quittée en route reprend où elle en était", () => {
  assert.equal(etapeReprise(4, { nom: "" }), 4);
  assert.equal(etapeReprise(6, { nom: "" }), 6);
  assert.equal(etapeReprise(6, { nom: "Biscuit" }), 7, "le nom est parti, l'étape n'a pas eu le temps d'être notée");
  assert.equal(etapeReprise(7, { nom: "" }), 6, "le nom ne s'est pas enregistré : il le redemande");
  assert.equal(etapeReprise("finie", { nom: "" }), null);
  assert.equal(etapeReprise(null, { nom: "" }), null, "un compte d'avant n'a pas de rencontre");
});
test("un nom dans sa phrase, à la place des points", () => {
  assert.deepEqual(avecNom("¡Me llamo…!", "Biscuit"), { avant: "¡Me llamo", nom: "Biscuit", apres: "!" });
  assert.deepEqual(avecNom("Kombo na ngai… !", "Lélo"), { avant: "Kombo na ngai", nom: "Lélo", apres: " !" });
  assert.deepEqual(avecNom("Hola", "Ana"), { avant: "Hola,", nom: "Ana", apres: "" });
});
test("la rencontre : ce qu'on lui répond, et son bonjour avec notre prénom", () => {
  assert.deepEqual(["espagnol", "lingala", "anglais"].map(l => maReponse(l, "Glady")), ["Me llamo Glady", "Kombo na ngai Glady", "My name is Glady"]);
  for (const langue of Object.keys(DIT)) {
    const { seul, avec } = SALUT[langue], { avant, nom, apres } = avecNom(avec, "Ana");
    assert.equal(seul.replace(/[¡! ]/g, ""), DIT[langue].salut.t, "la voix dit bien ce mot");
    assert.equal(avant.replace(/[¡,]/g, ""), DIT[langue].salut.t);
    assert.equal(nom, "Ana");
    assert.match(apres, /!$/);
  }
});
test("en dernier recours, sous sa tête : iPhone SE, texte à 130 %, grand cygne, le sens ouvert", () => {
  const cas = { l: 375, h: 667, haut: 133, bas: 230, boutons: [{ x: 288, y: 220, l: 77, h: 70 }], tete: { x: 199, y: 255, haut: 219, r: 53 }, bulle: { l: 240, h: 100 } };
  assert.equal(placeBulle(cas), null);
  const p = placeBulle({ ...cas, sous: true });
  assert.equal(p.cote, "dessous");
  assert.ok(p.y >= 255 + 53 && p.y + 100 <= 667 - 230);
  assert.ok(!croise({ ...p, ...cas.bulle }, cas.boutons[0]));
  assert.ok(Math.abs(p.x + p.pointe - 199) < 60);
  assert.equal(placeBulle({ ...cas, sous: true, bas: 300 }), null, "pas la place non plus : il se tait");
});
test("où qu'il soit : entière, jamais sur sa tête ni sur un bouton", () => {
  let vues = 0;
  for (const sous of [false, true]) for (const [l, h, haut, bas] of [[375, 667, 128, 190], [390, 664, 130, 200], [430, 932, 170, 210], [360, 640, 126, 190], [540, 390, 90, 16], [900, 768, 120, 16]])
    for (const bulle of [{ l: 160, h: 64 }, { l: 300, h: 64 }, { l: 330, h: 120 }]) for (let x = 0; x <= l; x += 30) for (let y = 60; y <= h; y += 24) {
      const boutons = [{ x: l - 90, y: h - bas - 180, l: 74, h: 80 }, { x: l - 90, y: h - bas - 90, l: 74, h: 80 }], tete = { x, y, haut: y - 36, r: 38 };
      const p = placeBulle({ l, h, haut, bas, boutons, tete, bulle, sous });
      if (!p) continue;
      vues++;
      const b = { ...p, ...bulle }, ou = JSON.stringify({ l, h, tete, p, bulle });
      assert.ok(p.x >= 8 && p.x + bulle.l <= l - 8 && p.y >= haut && p.y + bulle.h <= h - bas, ou);
      assert.ok(!croise(b, { x: x - 38, y: y - 36, l: 76, h: 74 }), "sur sa tête " + ou);
      for (const z of boutons) assert.ok(!croise(b, z), "sur un bouton " + ou);
    }
  assert.ok(vues > 1500, String(vues));
});
