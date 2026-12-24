// Forme des données renvoyées par les RPC (supabase/schema.sql + migrations/003_duel.sql, 004_shop.sql)

export type Learning = 'lingala' | 'espagnol' | 'anglais'
export type Species = 'capybara' | 'chat' | 'chien' // le lieu : lagune, salon, prairie (boutique, jouets, farces)
export type Animal = 'chat' | 'renard' | 'alpaga' | 'lemur' | 'canard' // ce qu'on voit (js/compagnons.js animalDe)

export interface Pet {
  species: Species
  look?: string | null // apparence (js/compagnons.js) ; null : ancien animal, à choisir ; absent : base d'avant la migration 028
  salon?: string // couleurs du salon (js/matieres.js) ; absent : base d'avant la migration 029
  name?: string | null // donné par celui qui l'a reçu (name_pet), null tant qu'il n'en a pas
  hunger: number
  love: number
  xp: number
  xp_avant?: number | null // son xp quand la croissance est arrivée ; null : né après ; absent : base d'avant la migration 043
  sick: boolean
  health?: number // 0 à 100 (absent avant la migration 024 : lire `?? 100`)
  illness?: Illness | null
  healed?: Healed | null
}

export type IllnessKind = 'fever' | 'paw' | 'cold' | 'sting' | 'plant' | 'hairball' | 'swallowed' | 'thorn' | 'river_water' | 'sunburn'
export interface Illness { id: string; kind: IllnessKind; cause: 'neglect' | 'urgency' | 'random'; started_at: string }
export interface Healed { kind: IllnessKind; cured_at: string; reward: number }

export interface GameEvent {
  name: string
  kind: 'feed' | 'pet' | 'choose' | 'join' | 'buy' | 'eat'
  species: Species | null
  created_at: string
  mine: boolean
}

export type DuelGame = 'tug' | 'bomb'
export interface Duel {
  id: string
  game?: DuelGame // absent avant la migration 038 : tir à la corde
  // La Bombe : my_score / their_score sont des vies. mine : elle est chez moi ; last : comment le tour d'avant a fini
  bomb?: { mine: boolean; turn: number; starts: string; ends: string; passes: number; last: 'ok' | 'wrong' | 'time' | 'quit' | null } | null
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
  kind: 'food' | 'care' | 'toy' | 'decor' | 'wear' | 'jewel' // wear, jewel : à porter (js/garde-robe.js, migration 033)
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
  used?: boolean      // porté ou sorti ; false = rangé (033) ; absent = base d'avant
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
  social?: Social | null // farces et gentillesses (migration 010) ; null tant qu'on n'est pas relié
  event?: PetEvent | null // mon urgence en cours (migration 013)
  partner_event?: { kind: EventKind; deadline: string } | null // celle de l'autre (Espionner)
  event_news?: EventNews[] // urgences ratées pas encore vues (« Pendant ton absence »)
}

// Urgences (migration 013) : une par jour au plus, 3 h pour agir (au moins 30 min une fois vue)
export type EventKind = 'rain' | 'croc' | 'river_toy' | 'curtain' | 'yarn' | 'sofa_toy' | 'wasps' | 'escape' | 'buried_toy'
export interface PetEvent { id: string; kind: EventKind; started_at: string; deadline: string }
export interface EventNews { kind: EventKind; penalty: number; at: string }

export type MessLevel = 1 | 2 | 3
export interface Mess {
  id: string
  item: string | null
  level?: MessLevel // absents des réponses antérieures à la migration 027
  price?: number
  created_at: string
}

// Farces et gentillesses entre vous deux
export interface Social {
  shield: boolean // une leçon réussie dans les 24 h protège de la prochaine farce
  mess: (Mess & { expires_at: string }) | null // le bazar chez moi
  partner_mess: Mess | null // le bazar chez l'autre
  news: SocialNews[] // pas encore vu (feuille « Pendant ton absence »)
  // Lettres en avion (041 ; absentes avant)
  letters?: Letter[] // reçues, pas encore ouvertes, de la plus ancienne à la plus récente
  letters_read?: number // celles de la boîte à lettres
  letters_out?: Letter[] // les miennes, pas encore ouvertes par l'autre
}
export interface SocialNews {
  type: 'mess' | 'blocked' | 'mess_end' | 'gift'
  item: string | null
  how: 'quiz' | 'coins' | 'expired' | 'shield' | null // fin d'une farce que j'ai faite
  qty: number | null
  at: string
}
// meaning : seulement les anciens mots doux (avant 041), écrits dans la langue que l'autre apprend
export interface Letter { id: string; body: string; created_at: string; meaning?: string | null; opened?: boolean }

// La mémoire d'une phrase (js/memoire.js, migrations 042 et 047) : niveau 1 à 5, dates en ms, erreurs, traces des réponses
export type MemoryRow = { l: number; due: number; seen: number; m: number; h?: string[] }
export type Memory = Record<string, MemoryRow>
export type MemoryNote = { k: string; ok: boolean; kind: 'see' | 'build' | 'seed' | 'fix'; at: number; from?: string; x?: string; r?: number }

export interface LessonProgress {
  lesson_id: string
  passed: boolean
  best: number
  // Migration 046 : note sur 15, erreurs, exercices faits par sorte
  note?: number | null
  misses?: string[]
  exos?: Record<string, number>
  noted_at?: string | null
}
// Le niveau d'une leçon (js/notes.js) ; ici : pas encore reçue par le serveur
export type Note = { n: number; e: string[]; t: Record<string, number>; at: number; ici?: boolean }
export type Notes = Record<string, Note>
