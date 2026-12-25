// Supprimer son compte (delete_account, migration 049), et oublier sur cet appareil tout ce qui venait de lui.
import { api, compteDisparu, MauvaisMotDePasse, sessionUserId, signOut, verifiePassword } from './supabase'
import { fermeUsage } from './usage'
import { ARMOIRE } from './modeles'
import { oublie } from '../../js/oubli.js'

export { compteDisparu, MauvaisMotDePasse }

const ADIEU = 'compte_supprime' // posé juste avant de recharger : le message s'affiche sur l'écran de connexion

export async function supprimeCompte(password: string) {
  await verifiePassword(password)
  await api.deleteAccount()
  await oublieAppareil()
}

/** Le compte n'existe plus : session, notifications et tout ce qui parlait de lui ici s'effacent, puis Capy repart de zéro. */
export async function oublieAppareil() {
  fermeUsage() // sinon il réécrirait derrière nous
  const user = await sessionUserId().catch(() => null)
  // Chacun son tour, et un échec n'arrête pas les suivants : le compte, lui, est déjà effacé
  for (const etape of [
    signOut,
    async () => { oublie(localStorage, user); oublie(sessionStorage, user); sessionStorage.setItem(ADIEU, '1') },
    () => caches.delete(ARMOIRE),
    async () => { // le serveur a déjà oublié cet appareil : il reste à résilier ici
      const reg = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL)
      await (await reg?.pushManager.getSubscription())?.unsubscribe()
    },
  ]) try { await etape() } catch (e) { console.warn(e) }
  location.replace(import.meta.env.BASE_URL) // recharger : ce que l'app garde en mémoire part aussi
}

/** Vient-on de supprimer son compte ? Une seule fois. */
export function adieu() {
  const oui = sessionStorage.getItem(ADIEU) === '1'
  sessionStorage.removeItem(ADIEU)
  return oui
}
