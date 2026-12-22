import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { chiffrer, dechiffrer, ouvrirCle } from "../js/coffre.js";
import { FICHIERS } from "../js/modeles-fichiers.js";
import { COMPAGNONS } from "../js/compagnons.js";

const cle = () => randomBytes(32).toString("base64");
const glb = new TextEncoder().encode("glTF un petit modèle");

test("un modèle brouillé revient à l'identique avec sa clé, et ne se lit pas sans elle", async () => {
  const bonne = cle(), boite = await chiffrer(glb, await ouvrirCle(bonne));
  assert.ok(!Buffer.from(boite).includes("glTF"), "plus aucune trace du format 3D");
  assert.deepEqual(new Uint8Array(await dechiffrer(boite, await ouvrirCle(bonne))), glb);
  const autre = await ouvrirCle(cle());
  await assert.rejects(dechiffrer(boite, autre));
});

test("un fichier abîmé est refusé, pas affiché à moitié", async () => {
  const k = await ouvrirCle(cle()), boite = await chiffrer(glb, k);
  boite[boite.length - 3] ^= 1;
  await assert.rejects(dechiffrer(boite, k));
  await assert.rejects(dechiffrer(new Uint8Array(4), k));
});

test("chaque compagnon a son fichier protégé, et le modèle local est bien celui qu'on envoie", () => {
  assert.deepEqual(Object.keys(FICHIERS).sort(), Object.keys(COMPAGNONS).sort());
  for (const [look, nom] of Object.entries(FICHIERS)) {
    assert.match(nom, new RegExp(`^${look}\\.[0-9a-f]{12}\\.bin$`));
    const p = `public/models/compagnons/${look}.glb`; // hors git : absent sur GitHub
    if (existsSync(p)) assert.equal(nom.split(".")[1], createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 12), `${look} a changé : node tools/proteger_modeles.mjs`);
  }
});
