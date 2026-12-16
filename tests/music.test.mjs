// Musique d'ambiance : le morceau est bien là où l'app le cherche
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { TRACK } from "../js/music.js";

test("le morceau est bien là où l'app le cherche, et sa boucle est plausible", () => {
  assert.ok(existsSync(`public/${TRACK.url}`), `public/${TRACK.url} manquant`);
  assert.ok(TRACK.loop > 5 && TRACK.loop < 600);
  assert.ok(TRACK.gain > 0 && TRACK.gain <= 1);
});
