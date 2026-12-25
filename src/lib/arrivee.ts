// L'arrivée dans l'app (demande de Glady, 25/12/2026). Après l'écriture du mot, la caméra plonge du ciel vers le lieu de vie
// de l'animal et se pose sur le cadrage de l'accueil. Ce module relie l'ouverture (Splash, App) à la pièce 3D
// (MyPetStage) : la pièce dit quand elle est prête, l'ouverture dit quand elle s'efface.
type Fn = () => void
const pretes = new Set<Fn>()
const entres = new Set<Fn>()

export const arrivee = {
  enCours: true,      // jusqu'à ce que la plongée ait joué : les montages suivants de la pièce n'en font pas
  piecePrete: false,  // la pièce 3D de l'accueil est chargée et visible
  /** La pièce de l'accueil est prête (montrer de js/animals.js). */
  prete() { if (this.piecePrete) return; this.piecePrete = true; for (const f of pretes) f() },
  onPrete(f: Fn) { pretes.add(f); return () => { pretes.delete(f) } },
  /** L'ouverture s'efface : la caméra peut plonger. */
  entre() { this.enCours = false; for (const f of entres) f() },
  onEntre(f: Fn) { entres.add(f); return () => { entres.delete(f) } },
}
