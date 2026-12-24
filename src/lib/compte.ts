// Supprimer son compte (delete_account, migration 049), et oublier sur cet appareil tout ce qui venait de lui.
import { api, compteDisparu, MauvaisMotDePasse, signOut, verifiePassword } from './supabase'
import { disablePush } from './push'

export { compteDisparu, MauvaisMotDePasse }

const ADIEU = 'compte_supprime' // posé juste avant de recharger : le message s'affiche sur l'écran de connexion

export async function supprimeCompte(password: string) {
  await verifiePassword(password)
  await api.deleteAccount()
  await oublieAppareil()
}

/** Le compte n'existe plus : notifications, session, réglages et modèles gardés ici s'effacent, puis Capy repart de zéro. */
export async function oublieAppareil() {
  // Chacun son tour, et un échec n'arrête pas les suivants : le compte, lui, est déjà effacé
  for (const etape of [
    disablePush,
    signOut,
    async () => { for (const nom of await caches.keys()) await caches.delete(nom) },
    async () => { localStorage.clear(); sessionStorage.clear(); sessionStorage.setItem(ADIEU, '1') },
  ]) await etape().catch(console.warn)
  location.replace(import.meta.env.BASE_URL) // recharger : ce que l'app garde en mémoire part aussi
}

/** Vient-on de supprimer son compte ? Une seule fois. */
export function adieu() {
  const oui = sessionStorage.getItem(ADIEU) === '1'
  sessionStorage.removeItem(ADIEU)
  return oui
}
