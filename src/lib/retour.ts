// La touche Retour d'Android dans React (règles : js/retour.js)
import { useEffect, useEffectEvent } from 'react'
import { createRetour } from '../../js/retour.js'

type Watcher = new () => { onclose: (() => void) | null; destroy: () => void }
const CloseWatcher = (window as unknown as { CloseWatcher?: Watcher }).CloseWatcher
const retour = createRetour(CloseWatcher)
// Navigateur sans CloseWatcher : Échap au moins (avec lui, Échap y passe déjà)
if (!CloseWatcher) window.addEventListener('keydown', e => { if (e.key === 'Escape') retour.revenir() })

/** Tant que `actif`, Retour (ou Échap) appelle `fn`. rang : VUE, ECRAN ou FICHE (js/retour.js). */
export function useRetour(actif: boolean, fn: () => void, rang: number) {
  const onRetour = useEffectEvent(fn)
  useEffect(() => (actif ? retour.ajoute(() => onRetour(), rang) : undefined), [actif, rang])
}
