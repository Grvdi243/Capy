import { test } from "node:test";
import assert from "node:assert/strict";
import { leconDuJour } from "../js/course.js";

const midi = new Date(2026, 11, 24, 12).getTime(), H = 36e5;
test("la leçon réussie aujourd'hui, et plus rien le lendemain", () => {
  assert.equal(leconDuJour({ id: "es-estar", at: midi }, midi + 2 * H), "es-estar");
  assert.equal(leconDuJour({ id: "es-estar", at: midi }, midi + 13 * H), null); // 1 h du matin : un autre jour
  for (const rien of [null, undefined, {}, "abc", { id: 3, at: midi }]) assert.equal(leconDuJour(rien, midi), null);
});
