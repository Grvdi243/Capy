// ============================================================
//  Les passages d'un sol à l'autre : aucun ne doit se voir comme une ligne (demande de Glady, 25/12/2026).
//  Prairie : la pelouse continue dans le pré du fond (même matière, mêmes couleurs au raccord), et ses brins se raréfient.
//  Lagune : la rive serpente, et le sable descend doucement sous l'eau.
//  Pur (sans three.js), testé par tests/lisieres.test.mjs.
// ============================================================
const borne = t => Math.min(1, Math.max(0, t));
export const doux = (a, b, t) => { t = borne((t - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- La prairie ----------
export const RACCORD = 8.7; // distance où s'arrêtent les dalles de pelouse (-LAND.chien.far)

/** Hauteur du pré à x, à la distance d. Même formule que meadow_height de tools/paysages_blender.py (le test les compare). */
export function hauteurPre(x, d) {
  return doux(RACCORD, RACCORD + 4.5, d) * (.17 + .27*Math.sin(.39*x + d*.6) + .14*Math.sin(x*.75 - d*.6)
    + Math.min(1, Math.abs(x/6)) * (.48 + .38*Math.cos(.83*x + d*.5)));
}
/** Le milieu du sentier, à la distance d (trail de tools/paysages_blender.py). */
export const sentier = d => 2.45*Math.sin(.71*d - .8) + .64*Math.cos(1.5*d);

const FIN = 20; // plus aucun brin au-delà
/** Part des brins gardés : tous au raccord, de moins en moins ensuite, aucun sur le sentier. */
export function brins(x, d) {
  const chemin = doux(.1, .75, Math.abs(x - sentier(d)));
  return (1 - doux(RACCORD, FIN, d + 1.6*Math.sin(.5*x + 1))) * (1 - (1 - chemin) * doux(RACCORD, RACCORD + 2, d));
}

// ---------- La lagune ----------
export const RIVE = -6.24; // le plus près de nous que l'eau arrive ; les meubles et l'animal restent devant
/** Où l'eau commence, à x : une rive qui serpente, toujours du côté de l'eau. Même formule dans RIVE_GLSL. */
export const rive = x => RIVE - .72 - .42*Math.sin(.41*x + .6) - .2*Math.sin(.93*x - 1.1) - .09*Math.sin(2.17*x);
export const RIVE_GLSL = `float rive(float x){ return ${RIVE.toFixed(3)} - .72 - .42*sin(.41*x+.6) - .2*sin(.93*x-1.1) - .09*sin(2.17*x); }`;
/** Profondeur du sable sous l'eau, m mètres après la rive : une plage en pente douce. */
export const profondeur = m => .035*doux(-.25, .3, m) + .55*doux(.2, 5, m);
