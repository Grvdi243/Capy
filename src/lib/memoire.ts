// La mémoire des phrases sur cet appareil (la règle : js/memoire.js) : ce qu'on sait (cache) et les réponses
// pas encore reçues par le serveur (file). Sans serveur (migration 042 pas appliquée, pas de réseau), l'app
// vit sur le cache : aucune erreur montrée, rien ne l'attend.
import { api } from './supabase'
import { applyNotes, chunks, mergeRemote, seedNotes } from '../../js/memoire.js'
import { loadPractice } from './practice'
import type { Memory, MemoryNote } from './types'

const QUEUE_MAX = 600 // au-delà, les plus anciennes tombent
const BATCH = 80      // limite de note_phrases
const cacheKey = (learning: string) => `memoire_${learning}`
const queueKey = (learning: string) => `memoire_file_${learning}`

function read<T>(key: string, empty: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? empty } catch { return empty }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* stockage plein ou privé : tant pis */ }
}
const readQueue = (learning: string) => read<MemoryNote[]>(queueKey(learning), [])
const writeQueue = (learning: string, queue: MemoryNote[]) => write(queueKey(learning), queue.slice(-QUEUE_MAX))

export const loadMemory = (learning: string) => read<Memory>(cacheKey(learning), {})

// Une réponse : appliquée tout de suite ici, gardée pour le serveur
export function queueNotes(learning: string, notes: MemoryNote[]): Memory {
  const memory = applyNotes(loadMemory(learning), notes, Date.now()) as Memory
  write(cacheKey(learning), memory)
  writeQueue(learning, [...readQueue(learning), ...notes])
  return memory
}

const idOf = (n: MemoryNote) => `${n.k}|${n.at}|${n.kind}|${n.ok}`

async function sync(learning: string, lessons: unknown[]): Promise<Memory> {
  let memory = loadMemory(learning)
  let online = false
  try {
    const remote = await api.getMemory()
    // File relue après l'attente : on a pu répondre entre-temps
    memory = mergeRemote(remote, readQueue(learning), Date.now()) as Memory
    online = true
  } catch { /* on garde la mémoire de l'appareil */ }

  // Amorçage des leçons déjà réussies. Sans le serveur, on ne sait pas ce qu'il connaît déjà : les lignes
  // restent sur l'appareil, sans file (un « raté » de l'ancienne mémoire ferait reculer une ligne du compte)
  const seeds = seedNotes(learning, lessons, memory, loadPractice(learning), Date.now()) as MemoryNote[]
  memory = applyNotes(memory, seeds, Date.now()) as Memory
  write(cacheKey(learning), memory)
  if (!online) return memory
  if (seeds.length) writeQueue(learning, [...readQueue(learning), ...seeds])

  try {
    for (const batch of chunks(readQueue(learning), BATCH) as MemoryNote[][]) {
      const remote = await api.notePhrases(batch)
      // Seul un lot reçu quitte la file ; ce qui s'est ajouté pendant l'envoi reste
      const sent = new Set(batch.map(idOf))
      const rest = readQueue(learning).filter(n => !sent.has(idOf(n)))
      writeQueue(learning, rest)
      memory = mergeRemote(remote, rest, Date.now()) as Memory
      write(cacheKey(learning), memory)
    }
  } catch { /* l'envoi reprendra à la prochaine synchro, rien n'est perdu */ }
  return memory
}

// Une synchro à la fois : deux en même temps, et la réponse la plus ancienne écraserait la plus récente
let running: Promise<unknown> = Promise.resolve()
export function syncMemory(learning: string, lessons: unknown[]): Promise<Memory> {
  const next = running.then(() => sync(learning, lessons)).catch(() => loadMemory(learning))
  running = next
  return next
}
