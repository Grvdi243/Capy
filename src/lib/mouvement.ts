// La courbe des mouvements de l'interface : la même que --ease-out (global.css). Vif au départ, doux à l'arrivée.
// Jamais « easeIn » : il démarre lentement, au moment précis où on regarde.
export const EASE_OUT = [.2, .8, .2, 1] as const
