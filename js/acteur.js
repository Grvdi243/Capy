// ============================================================
//  Le jeu d'acteur de l'animal quand il se passe n'importe quoi : aussi perdu que nous (js/folies.js, js/visiteurs.js).
//  Chaque fonction, pure, donne ce qui s'ajoute à son jeu à l'instant e (secondes) :
//   choc (0 à 1)    yeux écarquillés, oreilles dressées, il ne cligne plus     cligne (0 à 1) paupières
//   saut, recul, tremble, vacille : son corps, posé par « avant » de js/folies.js
// ============================================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const entre = (e, a, b) => clamp((e - a) / (b - a), 0, 1);
const doux = k => k * k * (3 - 2 * k);
const bosse = (e, a, b) => Math.sin(Math.PI * entre(e, a, b));

/** « Hein ?! » : il sursaute, recule la tête, tremble, reste bouche bée, puis cligne deux fois des yeux pour être sûr. */
export function hein(e, t, tenue = 2.8) {
  return {
    choc: entre(e, t, t + .07) * (1 - doux(entre(e, t + tenue, t + tenue + .4))),
    saut: .24 * bosse(e, t, t + .3),
    recul: .24 * doux(entre(e, t, t + .12)) * (1 - doux(entre(e, t + .9, t + 1.3))),
    tremble: bosse(e, t + .3, t + .95),
    cligne: Math.max(bosse(e, t + 1.45, t + 1.65), bosse(e, t + 1.75, t + 1.95)),
  };
}
/** Le tournis : il tangue en rond, les yeux dans le vague, de moins en moins. */
export function tournis(e, t, duree = 3) {
  const k = entre(e, t, t + .25) * (1 - doux(entre(e, t + duree * .55, t + duree))), a = (e - t) * 4.6;
  return { vacille: k, yaw: .5 * k * Math.cos(a), penche: .5 * k * Math.sin(a), pitch: .12 * k * Math.sin(a * .5), cligne: .5 * k * (.6 + .4 * Math.sin(a * .7)) };
}
/** De 0 à 1 : il nous prend à témoin entre a et b. */
export const temoin = (e, a, b) => doux(entre(e, a, a + .18)) * (1 - doux(entre(e, b - .2, b)));
