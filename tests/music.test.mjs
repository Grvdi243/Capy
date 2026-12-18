// Musique d'ambiance : le morceau est bien là où l'app le cherche
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { TRACK } from "../js/music.js";

test("le morceau est bien là où l'app le cherche, et sa boucle est plausible", () => {
  assert.ok(existsSync(`public/${TRACK.url}`), `public/${TRACK.url} manquant`);
  assert.ok(TRACK.loop > 5 && TRACK.loop < 600);
  assert.ok(TRACK.gain > 0 && TRACK.gain <= 1);
});

test("le morceau est en MP3 (Safari sur iPhone ne décode pas l'Opus)", () => {
  assert.ok(TRACK.url.endsWith(".mp3"));
  const head = readFileSync(`public/${TRACK.url}`).subarray(0, 3);
  const id3 = head.toString("latin1") === "ID3";
  const frame = head[0] === 0xff && (head[1] & 0xe0) === 0xe0;
  assert.ok(id3 || frame, "pas un vrai MP3");
});
