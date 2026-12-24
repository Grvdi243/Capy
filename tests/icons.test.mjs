// Chaque thème a son icône et son manifeste (tools/icons.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";

const at = p => new URL(`../${p}`, import.meta.url);
const themes = readFileSync(at("src/lib/theme.ts"), "utf8").match(/THEMES = \[([^\]]+)\]/)[1].match(/\w+/g);
const css = readFileSync(at("src/styles/global.css"), "utf8");

for (const theme of themes) test(`icône et manifeste du thème ${theme}`, () => {
  for (const size of [180, 192, 512]) assert.ok(existsSync(at(`public/icons/${theme}-${size}.png`)), `${theme}-${size}.png`);
  const m = JSON.parse(readFileSync(at(`public/manifest${theme === "carnet" ? "" : `-${theme}`}.json`), "utf8"));
  for (const i of m.icons) assert.ok(existsSync(at(`public/${i.src}`)), i.src);
  const paper = css.match(new RegExp(`\\[data-swatch="${theme}"\\]\\s*\\{[^}]*--paper:\\s*(#[0-9a-f]{6})`))[1];
  assert.equal(m.background_color, paper, "couleur changée : relancer node tools/icons.mjs");
});

// Le logo officiel (Glady, 25/12/2026) : le mot à la couleur du thème, sur blanc ; jamais l'inverse
for (const theme of themes) test(`icône du thème ${theme} : le mot en couleur sur fond blanc`, async () => {
  const encre = css.match(new RegExp(`\\[data-swatch="${theme}"\\]\\s*\\{[^}]*--forest:\\s*#([0-9a-f]{6})`))[1];
  const { data, info } = await sharp(readFileSync(at(`public/icons/${theme}-512.png`))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const vus = {};
  for (let i = 0; i < data.length; i += info.channels) { const c = data.subarray(i, i + 3).toString("hex"); vus[c] = (vus[c] ?? 0) + 1; }
  assert.equal(data.subarray(0, 3).toString("hex"), "ffffff", "fond blanc");
  const [fond, mot] = Object.entries(vus).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  assert.deepEqual([fond, mot], ["ffffff", encre], "relancer node tools/icons.mjs");
});

// Android ne garde que la forme du badge des notifications : une image pleine donne un carré blanc
test("badge des notifications : le logo en silhouette", async () => {
  const { data, info } = await sharp(readFileSync(at("public/icons/badge.png"))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [96, 96]);
  const alpha = data.filter((_, i) => i % 4 === 3);
  const plein = alpha.filter(a => a > 200).length / alpha.length;
  assert.equal(alpha[0], 0, "coin transparent");
  assert.ok(plein > .08 && plein < .5, `part dessinée : ${plein}`);
  assert.match(readFileSync(at("public/sw.js"), "utf8"), /badge: base \+ "icons\/badge\.png"/);
});
