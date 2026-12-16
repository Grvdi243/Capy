// Forme des données renvoyées par les RPC (supabase/schema.sql + migrations/003_duel.sql, 004_shop.sql)

export type Learning = 'lingala' | 'espagnol'
export type Species = 'capybara' | 'chat' | 'chien'

export interface Pet {
  species: Species
  name?: string | null // donné par celui qui l'a reçu (name_pet), null tant qu'il n'en a pas
  hunger: number
  love: number
  xp: number
  sick: boolean
}

export interface GameEvent {
  name: string
  kind: 'feed' | 'pet' | 'choose' | 'join' | 'buy' | 'eat'
  species: Species | null
  created_at: string
  mine: boolean
}

export interface Duel {
  id: string
  status: 'pending' | 'live' | 'done' | 'declined' | 'cancelled' | string
  stake: number
  challenger: boolean
  my_score: number
  their_score: number
  created_at: string
  starts_at: string | null
  ends_at: string | null
  result: 'win' | 'lose' | 'draw' | null
  // Cadeau tiré au hasard pour le gagnant (au plus un par 20 h) : id de la boutique, ou 'coins'
  reward?: { item: string; qty: number; mine: boolean } | null
  server_now: string
  received_at?: number // ajouté côté client
}

// Un objet de la boutique (prix et déblocage décidés par le serveur ; noms dans js/catalog.js)
export interface ShopItem {
  id: string
  kind: 'food' | 'toy' | 'decor'
  price: number
  need_lessons: number
  max_qty: number
}

export interface InventoryLine {
  id: string
  qty: number
  x?: number | null   // place de la déco dans la pièce (006) ; null = place par défaut
  z?: number | null
  rot?: number | null
}

// Un objet posé chez l'autre : id seul avant la migration 006, avec sa place ensuite
export type PlacedItem = { id: string; x?: number | null; z?: number | null; rot?: number | null }

export interface GameState {
  me: { name: string; learning: Learning; coins: number } | null
  pair?: { code: string | null; code_expires_at: string | null } | null
  partner?: { name: string; learning: Learning } | null
  my_pet?: Pet | null
  partner_pet?: Pet | null
  events?: GameEvent[]
  duel_topic?: string | null
  duel_max_stake?: number
  duel?: Duel | null
  lessons_passed?: number
  inventory?: InventoryLine[]
  partner_toys?: string[] // avant la migration 005
  partner_items?: (string | PlacedItem)[] // jouets et déco de l'autre (005, avec leur place depuis 006)
  shop?: ShopItem[]
}

export interface LessonProgress {
  lesson_id: string
  passed: boolean
}
