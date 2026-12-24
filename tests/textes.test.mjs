// Les mots montrés à l'écran (src/lib/i18n.ts, lu comme du texte : Node ne lit pas ce TypeScript).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const textes = readFileSync(new URL("../src/lib/i18n.ts", import.meta.url), "utf8");
const affiche = mot => new RegExp(`(['"\`])${mot}\\1`).test(textes);

test("« Grammaire » et « Contexte », jamais « La règle » ni « Scène » (demande de Glady, 24/12/2026)", () => {
  for (const mot of ["Scène", "Escena", "La règle", "La regla"]) assert.ok(!affiche(mot), `encore affiché : ${mot}`);
  for (const mot of ["Contexte", "Contexto", "Grammaire", "Gramática"]) assert.ok(affiche(mot), `absent : ${mot}`);
});

test("Les trois onglets d'une leçon du carnet, en français et en espagnol", () => {
  assert.ok(textes.includes("notebookTabs: { phrases: 'Phrases', grammar: 'Grammaire', context: 'Contexte' }"));
  assert.ok(textes.includes("notebookTabs: { phrases: 'Frases', grammar: 'Gramática', context: 'Contexto' }"));
});
