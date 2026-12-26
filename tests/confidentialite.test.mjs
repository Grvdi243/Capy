// La page de confidentialité : lisible par tous sans JavaScript, et vraie. Un nouveau service qui reçoit des données
// des joueurs doit y être nommé (src/lib/supabase.ts, supabase/functions/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const lis = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const page = lis("confidentialite.html");
const texte = page.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");

test("elle dit qui, quoi, où, combien de temps, et comment partir", () => {
  for (const mot of ["capy.lappli@gmail.com", "Supabase", "Irlande", "ElevenLabs", "GitHub", "Google", "Apple",
    "mot de passe", "lettres", "voix", "13 ans", "Supprimer mon compte", "30 jours", "Autorité de protection des données"]) assert.ok(texte.includes(mot), `absent : ${mot}`);
  assert.doesNotMatch(page, /Glady/, "Capy parle en son nom (demande de Glady, 25/12/2026)");
  assert.doesNotMatch(texte, /\bjeux?\b/i, "Capy est une application, pas un jeu (demande de Glady, 25/12/2026)");
});

test("elle dit ce que deviennent les réponses de l'inscription", () => {
  assert.match(texte, /tranche d'âge et ton niveau restent sur ton appareil/); assert.match(texte, /la leçon où tu commences est gardée/);
});

test("rien à compléter, aucun script dans la page elle-même", () => {
  assert.doesNotMatch(texte, /TODO|XXX|\[[^\]]*\]|à compléter/i);
  assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)/);
});

test("l'app relit le même texte : un seul <main>, et la page fait partie du site construit", () => {
  assert.equal(page.split("<main").length, 2); assert.equal(page.split("</main>").length, 2);
  assert.match(lis("vite.config.ts"), /confidentialite\.html/);
});

test("la fiche du micro dit qu'ElevenLabs garde la voix", () => {
  const t = lis("src/lib/i18n.ts");
  assert.match(t, /sayConsentText: '[^']*ElevenLabs[^']*la conserve/);
  assert.match(t, /sayConsentText: '[^']*ElevenLabs[^']*la conserva/);
});
