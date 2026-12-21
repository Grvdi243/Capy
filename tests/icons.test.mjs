// Chaque thème a son icône et son manifeste (tools/icons.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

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
