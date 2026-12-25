// Petites règles d'affichage, alignées avec le SQL
import type { Animal, Duel, GameState, Pet, Species } from './types'
import type { Lang, Texts } from './i18n'
import type { Bete } from '../components/moteurFleur'
import { FOOD, itemName } from '../../js/catalog.js'
import { platsDe } from '../../js/plats.js'
import { animalDe, mangeFruits } from '../../js/compagnons.js'
import { tenueDe } from '../../js/garde-robe.js'
import { ageDe } from '../../js/croissance.js'

export type StatusKey = 'sick' | 'starving' | 'hungry' | 'lonely' | 'happy' | 'ok'

export function statusKey(p: Pet): StatusKey {
  if (p.illness || p.sick) return 'sick'
  if (p.hunger < 15) return 'starving'
  if (p.hunger < 35) return 'hungry'
  if (p.love < 35) return 'lonely'
  if (p.hunger > 75 && p.love > 75) return 'happy'
  return 'ok'
}

// L'animal qu'on voit (« renard »), et ce qu'il mange dans la boutique (croquettes ou fruits)
export const animalOf = (p: Pet) => animalDe(p) as Animal
export const eatsAs = (p: Pet): Species => (mangeFruits(p.species, p.look) ? 'capybara' : p.species === 'capybara' ? 'chien' : p.species)

// Ce que chaque animal porte ou a sorti : les objets rangés (used: false, migration 033) ne se voient pas
export const myOut = (st: GameState) => (st.inventory ?? []).filter(i => i.used !== false)
export const myTenue = (st: GameState): string[] => tenueDe(myOut(st).map(i => i.id), st.my_pet?.look)
export const partnerTenue = (st: GameState): string[] =>
  tenueDe((st.partner_items ?? []).map(i => (typeof i === 'string' ? i : i.id)), st.partner_pet?.look)

// Ce qu'il y a à lui donner : ses plats, et les portions ordinaires (offertes, gagnées, ou d'avant les plats)
export const reserveOf = (st: GameState) => [FOOD, ...platsDe(animalOf(st.my_pet!))]
  .map(id => ({ id, qty: st.inventory?.find(i => i.id === id)?.qty ?? 0 })).filter(f => f.qty > 0)

export const levelOf = (xp: number) => 1 + Math.floor(xp / 20)
// Son âge, de 0 (bébé) à 1 (adulte) : sa forme et sa taille en découlent (js/croissance.js)
export const ageOf = (p: Pet) => ageDe(p.xp, p.xp_avant)

// Le cadeau du tir à la corde, en une phrase : « Et en cadeau : Pastèque ! » pour le gagnant,
// « Glady remporte aussi : Pastèque » pour l'autre. null s'il n'y en a pas (égalité, déjà eu dans les 20 h).
export function giftText(d: Duel, t: Texts, lang: Lang, mySpecies: string | undefined, theirSpecies: string | undefined, partner: string) {
  const r = d.reward
  if (!r) return null
  const species = r.mine ? mySpecies : theirSpecies
  const what = r.item === 'coins' ? t.giftCoins(r.qty)
    : `${r.qty > 1 ? `${r.qty} × ` : ''}${itemName(r.item, species, lang)}`
  return r.mine ? t.duelGift(what) : t.duelTheirGift(partner, what)
}

// Un animal tel que le montre la petite scène 3D de la leçon et du chemin (js/scene-fleur.js)
export const bete = (p: Pet | null | undefined, tenue: string[]): Bete | null =>
  p ? { species: p.species, look: p.look, age: ageOf(p), tenue, malade: Boolean(p.illness) } : null
