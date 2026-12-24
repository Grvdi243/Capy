// La lumière qui déborde. Soleil, ciel, contre-jour et reflets s'additionnent : au-delà de 1, l'écran coupait net. Le volume
// disparaissait (pelage, sable, feuilles en aplats) et la teinte virait au blanc ou au jaune. Au-dessus de DOUX, la lumière
// est arrondie vers le blanc sans jamais l'atteindre ; les trois couleurs baissent ensemble, donc la teinte reste.
// En dessous, rien ne change. Vaut pour toutes les matières éclairées (MeshStandardMaterial) de toutes les scènes ;
// ni le ciel peint, ni les bulles, ni les images. Chargé par js/models3d.js, avant la première matière.
import * as THREE from "three";

export const DOUX = .72;
const RESTE = 1 - DOUX;
/** Le même calcul que la carte graphique, pour les tests. */
export const adoucir = l => (l <= DOUX ? l : DOUX + RESTE * (1 - Math.exp((DOUX - l) / RESTE)));

const SORTIE = "#include <opaque_fragment>", n = v => v.toFixed(4);
THREE.ShaderLib.physical.fragmentShader = THREE.ShaderLib.physical.fragmentShader.replace(SORTIE, `
  float fort = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
  if (fort > ${n(DOUX)}) outgoingLight *= (${n(DOUX)} + ${n(RESTE)} * (1. - exp((${n(DOUX)} - fort) / ${n(RESTE)}))) / fort;
  ${SORTIE}`);
