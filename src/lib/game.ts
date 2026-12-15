// Petites règles d'affichage, alignées avec le SQL
import type { Pet } from './types'

export type StatusKey = 'sick' | 'starving' | 'hungry' | 'lonely' | 'happy' | 'ok'

export function statusKey(p: Pet): StatusKey {
  if (p.sick) return 'sick'
  if (p.hunger < 15) return 'starving'
  if (p.hunger < 35) return 'hungry'
  if (p.love < 35) return 'lonely'
  if (p.hunger > 75 && p.love > 75) return 'happy'
  return 'ok'
}

export const levelOf = (xp: number) => 1 + Math.floor(xp / 20)
export const growthOf = (xp: number) => 0.8 + Math.min(0.45, xp / 500)
