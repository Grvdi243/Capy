import { test } from "node:test";
import assert from "node:assert/strict";
import { farceSounds } from "../js/bazar-sons.js";
import { animalDe } from "../js/compagnons.js";
import { SOUNDS } from "../js/sfx.js";

function scene(species, level, calm = false) {
  const events = [];
  let enabled = false, time = 0;
  const mix = farceSounds(species, level, calm, 1, {
    ready: () => enabled,
    prepare: () => {},
    play(id, options) {
      assert.ok(SOUNDS[id], id);
      const event = { id, time, ...options };
      events.push(event);
      return { stop() { event.stopped = true; } };
    },
  });
  return { events, mix, run(seconds, on = true) {
    enabled = on;
    for (let i=0; i<seconds*20; i++) {
      time += .05;
      mix.tick(calm ? 10.1 : time);
    }
  } };
}

test("Coussins : les miaulements deviennent étouffés sous la pile", () => {
  const { events, run } = scene("chat", 2);
  run(22);
  const meows = events.filter(e => e.id === "hello_chat");
  assert.ok(meows.some(e => !e.lowpass && e.time < 6));
  assert.ok(meows.filter(e => e.time > 6 && e.lowpass < 1100).length >= 2);
  assert.ok(events.some(e => e.id === "thump" && e.time < 1.7));
  assert.ok(!events.some(e => e.id === "thump" && e.time > 8));
});

test("Les neuf farces ont une voix, une ambiance et un arrêt au rangement", () => {
  for (const [pet, effects] of Object.entries({
    chat: ["vacuum", "thump", "squeak"], chien: ["buzz", "growl", "rattle"], capybara: ["splash", "gust", "gust"],
  })) effects.forEach((effect, i) => {
    const { events, mix, run } = scene(pet, i+1);
    run(15);
    assert.ok(events.some(e => e.id === effect), effect);
    assert.ok(events.some(e => e.id.endsWith("_"+animalDe({ species: pet }))), pet);
    assert.ok(events.length < 45 && events.some(e => e.time > 9), effect);
    mix.stop();
    assert.ok(events.every(e => e.stopped));
  });
});

test("Le déverrouillage tardif ne rejoue pas les chocs, le moteur s’arrête à la coupure", () => {
  const { events, run, mix } = scene("chat", 1);
  run(6, false);
  assert.equal(events.length, 0);
  run(1);
  assert.equal(events.filter(e => e.loop).length, 1);
  assert.ok(!events.some(e => e.id === "rattle"));
  run(1, false);
  assert.ok(events.every(e => e.stopped));
  run(1);
  assert.equal(events.filter(e => e.loop).length, 2);
  mix.stop();
});

test("En mouvement réduit, une seule réaction discrète et aucun déluge d’impacts", () => {
  const { events, run } = scene("chat", 2, true);
  run(15);
  assert.equal(events.length, 1);
  assert.ok(events[0].lowpass);
});
