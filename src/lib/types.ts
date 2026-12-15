// Forme des données renvoyées par les RPC (supabase/schema.sql + migrations/003_duel.sql)

export type Learning = 'lingala' | 'espagnol'
export type Species = 'capybara' | 'chat' | 'chien'

export interface Pet {
  species: Species
  hunger: number
  love: number
  xp: number
  sick: boolean
}

export interface GameEvent {
  name: string
  kind: 'feed' | 'pet' | 'choose' | 'join'
  species: Species | null
  created_at: string
  mine: boolean
}

export interface Duel {
  id: string
  status: 'pending' | 'active' | 'done' | 'declined' | 'cancelled' | string
  stake: number
  challenger: boolean
  my_score: number
  their_score: number
  created_at: string
  starts_at: string | null
  ends_at: string | null
  result: 'win' | 'lose' | 'draw' | null
  server_now: string
  received_at?: number // ajouté côté client
}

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
}

export interface LessonProgress {
  lesson_id: string
  passed: boolean
}
