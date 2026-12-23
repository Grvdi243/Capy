// Installer Capy sur Android, depuis le menu (SideMenu.tsx). Chrome prévient qu'il sait l'installer par
// `beforeinstallprompt`, parfois avant que le menu existe : on l'écoute dès le démarrage (main.tsx).
import { useSyncExternalStore } from 'react'
import { ligneInstaller } from '../../js/installer.js'
import { isAndroid, standalone } from './appareil'

type Invite = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
const KEY = 'installee' // '1' : installée sur cet appareil ; effacé si le navigateur la repropose
let invite: Invite | null = null
const ecoute = new Set<() => void>()
const change = () => ecoute.forEach(fn => fn())

export function initInstaller() {
  window.addEventListener('beforeinstallprompt', e => {
    if (!isAndroid()) return
    e.preventDefault() // pas de bandeau du navigateur : c'est notre bouton qui ouvre la demande
    invite = e as Invite
    localStorage.removeItem(KEY)
    change()
  })
  window.addEventListener('appinstalled', () => { invite = null; localStorage.setItem(KEY, '1'); change() })
}

// À appeler dans le toucher. La demande ne sert qu'une fois : refusée, le menu explique comment faire.
export async function installer() {
  const demande = invite
  if (!demande) return
  invite = null
  try { await demande.prompt() } finally { change() }
}

const ligne = () =>
  ligneInstaller({ appli: standalone(), android: isAndroid(), invite: Boolean(invite), deja: localStorage.getItem(KEY) === '1' })
const abonne = (fn: () => void) => { ecoute.add(fn); return () => { ecoute.delete(fn) } }
export const useLigneInstaller = () => useSyncExternalStore(abonne, ligne)
