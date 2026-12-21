import { test } from "node:test";
import assert from "node:assert/strict";
import { moodOf } from "../js/ambiances.js";
import { createSpring } from "../js/source.js";

test("aucun voile jaune : le bleu ne passe jamais sous le rouge dans les lumières et la brume du jour", () => {
  for (const species of ["capybara", "chat", "chien"]) {
    const mood = moodOf(species, false);
    for (const key of ["ambient", "sun", "rim", "fog"]) {
      assert.ok((mood[key] & 255) >= (mood[key] >> 16), `${species} ${key}`);
    }
  }
});

test("source chaude : les méduses ne sortent que la nuit et ne gênent aucun geste", () => {
  const spring = createSpring({ shore: -6.24, far: -21, span: 126, halo: null });
  spring.setNight(false);
  assert.equal(spring.tick(3), null);
  spring.setNight(true);
  assert.ok(spring.tick(3).y > .8, "au-dessus de l'eau");
  spring.root.traverse(o => { const hits = []; o.raycast(null, hits); assert.equal(hits.length, 0); });
});
