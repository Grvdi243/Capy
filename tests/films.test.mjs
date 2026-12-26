// Les films de l'inscription (public/film, tournés par design/conversation/film.py) : les dix apparences, entiers et légers
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { COMPAGNONS } from "../js/compagnons.js";

const ici = f => new URL(`../public/film/${f}`, import.meta.url), looks = Object.keys(COMPAGNONS);
const debut = (f, n) => readFileSync(ici(f)).subarray(0, n).toString("latin1");

test("chaque apparence dort, parle, et a ses trois images", () => {
  assert.equal(looks.length, 10);
  for (const l of looks) {
    for (const s of ["dort", "parle"]) assert.equal(debut(`${l}-${s}.mp4`, 12).slice(4, 8), "ftyp", `${l}-${s}`);
    for (const s of ["dort", "parle", "debout"]) assert.match(debut(`${l}-${s}.webp`, 12), /^RIFF.{4}WEBP$/s, `${l}-${s}`);
  }
});
test("cinq mégaoctets au plus par animal : on ne télécharge que celui qu'on regarde", () => {
  for (const l of looks) {
    const mo = ["dort.mp4", "parle.mp4", "dort.webp", "parle.webp", "debout.webp"].reduce((n, f) => n + statSync(ici(`${l}-${f}`)).size, 0) / 1e6;
    assert.ok(mo <= 5, `${l} : ${mo.toFixed(1)} Mo`);
  }
});
