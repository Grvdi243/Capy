// L'âge qu'on a vu à son animal en dernier, sur cet appareil : à l'accueil, il grandit sous nos yeux depuis celui-là.
const CLE = 'age_vu' // « <apparence>:<âge> » ; un autre animal repart de zéro

/** A-t-on déjà vu cet animal grandir sur cet appareil ? */
export const dejaVu = (look: string | null | undefined) => localStorage.getItem(CLE)?.split(':')[0] === String(look)
/** Jamais plus que son âge (il ne rapetisse pas) ; rien de noté : son âge, donc rien à fêter. */
export function lisAge(look: string | null | undefined, age: number): number {
  const [qui, vu] = (localStorage.getItem(CLE) ?? '').split(':')
  return qui === String(look) && Number.isFinite(Number(vu)) && vu ? Math.min(Number(vu), age) : age
}
export const noteAge = (look: string | null | undefined, age: number) => localStorage.setItem(CLE, `${look}:${age}`)
