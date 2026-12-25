// Les thèmes restent lisibles : contrastes mesurés (WCAG) sur les couleurs de src/styles/global.css
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COULEURS } from "../js/compagnons.js";

const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
const vars = block => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/g)].map(m => [m[1], m[2]]));
const base = vars(css.match(/:root \{([^}]*)\}/)[1]);
const theme = id => ({ ...base, ...vars(css.match(new RegExp(`\\[data-swatch="${id}"\\] \\{([^}]*)\\}`))[1]) });
// La version sombre : le bloc commun, puis celui du thème, par-dessus le thème clair
const nuit = id => {
  const bloc = sel => vars(css.match(new RegExp(`${sel.replace(/[[\]]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "");
  return { ...theme(id), ...bloc(':root[data-mode="sombre"]'), ...(id === "carnet" ? {} : bloc(`:root[data-mode="sombre"][data-theme="${id}"]`)) };
};
const lum = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };

for (const id of ["carnet", "rose", "corail"]) test(`thème ${id} : tout se lit`, () => {
  const c = theme(id);
  for (const [texte, fond, min] of [
    ["ink", "paper", 9], ["ink", "card", 9], ["ink", "sun", 7], ["ink", "mint", 7], ["ink", "sun-soft", 9],
    ["ink-soft", "paper", 5], ["ink-soft", "card", 5],
    ["forest", "paper", 4.5], ["forest", "card", 4.5], ["forest", "mint", 4.5],
    ["paper", "forest", 4.5], ["paper", "contrast", 4.5], ["paper", "tomato", 3.6], ["tomato-deep", "tomato-soft", 4.5],
  ]) assert.ok(contrast(c[texte], c[fond]) >= min, `${texte} sur ${fond} : ${contrast(c[texte], c[fond]).toFixed(2)} < ${min}`);
  // Le cadre d'un animal se détache du papier
  for (const [a, k] of Object.entries(COULEURS)) assert.ok(contrast(k.fond, c.paper) >= 1.55, `${a} sur ${id}`);
});

for (const id of ["carnet", "rose", "corail"]) test(`thème ${id}, sombre : tout se lit, rien n'éblouit`, () => {
  const c = nuit(id);
  for (const [texte, fond, min] of [
    ["ink", "paper", 9], ["ink", "card", 9], ["ink", "mint", 7], ["ink", "sun-soft", 7], ["ink", "tomato-soft", 7], ["ink", "paper-deep", 7], ["forest-texte", "paper-deep", 4.5], ["contrast-texte", "paper-deep", 4.5],
    ["ink-soft", "paper", 5], ["ink-soft", "card", 5], ["on-sun", "sun", 7], ["paper", "ink", 9],
    ["forest-texte", "paper", 4.5], ["forest-texte", "card", 4.5], ["forest-texte", "mint", 4.5], ["forest-texte", "sun-soft", 4.5],
    ["contrast-texte", "paper", 4.5], ["contrast-texte", "card", 4.5],
    ["tomato-texte", "paper", 4.5], ["tomato-texte", "card", 4.5], ["tomato-texte", "tomato-soft", 4.5], ["tomato", "tomato-soft", 3],
    ["on-accent", "forest", 4.5], ["on-accent", "forest-deep", 4.5], ["on-accent", "contrast", 4.5], ["on-accent", "tomato", 3.6], ["on-accent", "tomato-deep", 4.5],
    ["etat-revoir", "card", 3], ["etat-solide", "card", 3], ["sun", "card", 3],
  ]) assert.ok(contrast(c[texte], c[fond]) >= min, `${texte} sur ${fond} : ${contrast(c[texte], c[fond]).toFixed(2)} < ${min}`);
  for (const fond of ["paper", "card", "paper-deep", "mint", "sun-soft", "tomato-soft"]) assert.ok(lum(c[fond]) < .06, `${fond} trop clair la nuit`);
  assert.ok(contrast(c.card, c.paper) >= 1.1, "une carte se détache du fond");
});

test("la barre du téléphone a la couleur du papier, clair ou sombre", () => {
  const barre = readFileSync(new URL("../src/lib/theme.ts", import.meta.url), "utf8");
  for (const id of ["carnet", "rose", "corail"])
    assert.deepEqual(barre.match(new RegExp(`${id}: \\['(#[0-9a-f]{6})', '(#[0-9a-f]{6})'\\]`))?.slice(1), [theme(id).paper, nuit(id).paper], id);
});

// Le dos des cartes d'exercice : chaque thème a le sien (Glady, 25/12/2026), aux couleurs du thème
const refs = block => Object.fromEntries([...block.matchAll(/--(dos-[\w-]+):\s*var\(--([\w-]+)\)/g)].map(m => [m[1], m[2]]));
const dos = id => ({ ...refs(css.match(/:root \{([^}]*)\}/)[1]), ...refs(css.match(new RegExp(`\\[data-swatch="${id}"\\] \\{([^}]*)\\}`))[1]) });
test("dos des cartes : un par thème, le logo se lit et la rosace se voit", () => {
  const fonds = ["carnet", "rose", "corail"].map(id => {
    const c = theme(id), d = dos(id);
    assert.ok(contrast(c[d["dos-logo"]], c[d["dos-clair"]]) >= 4.5, `logo sur ${id}`);
    assert.ok(Math.max(contrast(c[d["dos-clair"]], c[d["dos-fond"]]), contrast(c[d["dos-sombre"]], c[d["dos-fond"]])) >= 3, `rosace sur ${id}`);
    return d["dos-fond"];
  });
  assert.equal(new Set(fonds).size, 3);
});

// La leçon dans la fleur : ce qu'on lit et ce qu'on gagne se voit, dans les trois thèmes
test("la fleur : bouton lisible, parts colorées bien distinctes de la nuit", () => {
  for (const id of ["carnet", "rose", "corail"]) {
    const c = theme(id);
    for (const fond of ["fleur-fond", "fleur-nuit", "fleur-bord", "fleur-matin-2", "fleur-matin-3"]) assert.ok(contrast("#ffffff", c[fond]) >= 4.5, `blanc sur ${fond}, ${id}`);
    for (const k of [2, 3, 4]) assert.ok(contrast(c["fleur-encre"], c[`fleur-aube-${k}`]) >= 7, `la note au grand jour, ${k}, ${id}`);
    for (let k = 1; k <= 6; k++) assert.ok(contrast(c["fleur-encre"], c[`fleur-${k}`]) >= 4.5, `réponse à la couleur de la couronne ${k}, ${id}`);
    for (let k = 1; k <= 6; k++) assert.ok(contrast(c[`fleur-${k}`], c["fleur-nuit"]) >= 3, `couronne ${k}, ${id} : ${contrast(c[`fleur-${k}`], c["fleur-nuit"]).toFixed(2)}`);
    assert.equal(new Set([1, 2, 3, 4, 5, 6].map(k => c[`fleur-${k}`])).size, 6);
  }
});
