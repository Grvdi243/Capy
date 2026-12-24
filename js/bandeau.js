// L'accueil n'a qu'un bandeau, au-dessus de la leçon, pour ce que les jauges ne disent pas. Lequel passe devant :
//  - malade sans trousse, on ne peut rien faire tout de suite : la farce, qu'on peut arrêter, passe devant ;
//  - un défi (30 s pour répondre) derrière un autre bandeau : son bouton Duels appelle quand même (Home.tsx).
/** @returns {"urgence" | "fievre" | "farce" | "defi" | "grandi" | "caresse" | null} */
export function bandeauDe({ urgence = false, malade = false, trousses = 0, farce = false, defi = false, grandi = false, triste = false } = {}) {
  if (urgence) return "urgence";
  if (malade && (trousses > 0 || !farce)) return "fievre";
  if (farce) return "farce";
  if (defi) return "defi";
  if (grandi) return "grandi";
  return triste ? "caresse" : null;
}
