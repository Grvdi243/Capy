// Les modèles des compagnons, en ligne : fichiers brouillés dans l'espace privé « modeles » de Supabase, lus seulement
// connecté (migration 030, js/coffre.js). Gardés brouillés sur l'appareil : chaque modèle n'est téléchargé qu'une fois.
import { supabase } from './supabase'
import { FICHIERS } from '../../js/modeles-fichiers.js'
import { dechiffrer, ouvrirCle } from '../../js/coffre.js'
import { precharger, setModelesProteges } from '../../js/models3d.js'
import { preparerMatieres } from '../../js/matieres.js'

export const ARMOIRE = 'capy-modeles'
let cle: Promise<CryptoKey> | null = null
function laCle() {
  cle ??= (async () => {
    const { data, error } = await supabase.rpc('model_key')
    if (error) throw error
    if (!data) throw new Error('clé des modèles absente')
    return ouvrirCle(data as string)
  })()
  cle.catch(() => { cle = null }) // coupure réseau : nouvel essai la prochaine fois
  return cle
}

// Navigation privée ou stockage plein : pas d'armoire, on télécharge
const armoire = () => ('caches' in window ? caches.open(ARMOIRE).catch(() => null) : Promise.resolve(null))
const adresse = (nom: string) => `${import.meta.env.BASE_URL}modeles-proteges/${nom}` // nom de rangement, pas une vraie page

async function lire(look: string) {
  const nom = (FICHIERS as Record<string, string>)[look]
  const range = await armoire()
  const garde = await range?.match(adresse(nom))
  if (garde) {
    try { return await dechiffrer(await garde.arrayBuffer(), await laCle()) }
    catch (e) { if (!(e instanceof DOMException)) throw e; await range?.delete(adresse(nom)) } // copie abîmée : on la reprend
  }
  const { data, error } = await supabase.storage.from('modeles').download(nom)
  if (error) throw error
  const boite = await data.arrayBuffer()
  const glb = await dechiffrer(boite, await laCle())
  await range?.put(adresse(nom), new Response(boite)).catch(() => {})
  return glb
}

// Les modèles remplacés par une version plus récente ne prennent plus de place
async function menage() {
  const range = await armoire()
  const utiles = new Set(Object.values(FICHIERS).map(n => new URL(adresse(n), location.href).href))
  for (const r of await range?.keys() ?? []) if (!utiles.has(r.url)) await range!.delete(r)
}

// Préparer l'animal et sa pièce avant que l'accueil en ait besoin. Le dernier vu est retenu : à l'ouverture suivante,
// tout se télécharge pendant que le logo s'écrit, sans attendre la réponse du serveur.
const DERNIER = 'dernier_animal'
let chaud = '', enRoute: Promise<unknown> = Promise.resolve()
/** Tenue quand ce que prechauffer a demandé est arrivé (ou a échoué). */
export const pieceArrivee = () => enRoute
export function prechauffer(species: string, look: string) {
  const cle = `${species}:${look}`
  if (chaud === cle) return
  chaud = cle
  try { localStorage.setItem(DERNIER, cle) } catch { /* navigation privée */ }
  enRoute = Promise.allSettled([precharger(species, look || null), preparerMatieres(species)])
}
function prechaufferDernier() {
  const [species, look = ''] = (localStorage.getItem(DERNIER) ?? '').split(':')
  if (['chat', 'chien', 'capybara'].includes(species)) prechauffer(species, look)
}

// En développement, les modèles d'origine sont sur l'ordinateur (public/models/compagnons, hors git)
export function initModeles() {
  // VITE_MODELES_OUVERTS : version d'essai sur le Wi-Fi de la maison (http : le navigateur refuse d'y déchiffrer)
  if (!import.meta.env.DEV && !import.meta.env.VITE_MODELES_OUVERTS) {
    setModelesProteges(lire)
    void menage().catch(() => {})
  }
  try { prechaufferDernier() } catch { /* navigation privée */ }
}
