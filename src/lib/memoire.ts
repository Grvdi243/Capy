// La mémoire des phrases dans l'app : js/memoire-sync.js, branché sur Supabase et le stockage de l'appareil
import { api, sessionUserId } from './supabase'
import { DUE_SHOWN, summary } from '../../js/memoire.js'
import { createMemoire } from '../../js/memoire-sync.js'
import { loadPractice } from './practice'
import type { Memory, MemoryNote } from './types'

const memoire = createMemoire({
  api, sessionUserId, loadPractice,
  // Lu au moment de s'en servir : en navigation privée, l'accès même à localStorage peut échouer
  storage: {
    getItem: (key: string) => localStorage.getItem(key),
    setItem: (key: string, value: string) => localStorage.setItem(key, value),
  },
})

export const loadMemory = memoire.load as (user: string, learning: string) => Memory
export const queueNotes = memoire.queue as (user: string, learning: string, notes: MemoryNote[]) => Memory
// Le bilan des leçons réussies, à l'instant (accueil et carnet) ; phrases à revoir : jamais tout le retard
export function bilan(learning: string, known: unknown[], memory: Memory) {
  const { total, solid, due } = summary(learning, known, memory, Date.now())
  return { total, solid, due: Math.min(due, DUE_SHOWN) }
}
export const syncMemory = memoire.sync as (user: string, learning: string, lessons: unknown[]) => Promise<Memory>
