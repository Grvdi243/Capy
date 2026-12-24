// Les notes des leçons dans l'app : js/notes-sync.js, branché sur Supabase et le stockage de l'appareil
import { api, sessionUserId } from './supabase'
import { createNotes } from '../../js/notes-sync.js'
import type { LessonProgress, Notes } from './types'

const notes = createNotes({
  sessionUserId, noteLessons: api.noteLessons,
  // Lu au moment de s'en servir : en navigation privée, l'accès même à localStorage peut échouer
  storage: {
    getItem: (key: string) => localStorage.getItem(key),
    setItem: (key: string, value: string) => localStorage.setItem(key, value),
  },
})
export const lisNotes = notes.lis as (user: string) => Notes
export const gardeNotes = notes.garde as (user: string, n: Notes) => Notes
export const recoisNotes = notes.recois as (user: string, rows: LessonProgress[]) => Notes
export const envoieNotes = notes.envoie as (user: string) => Promise<LessonProgress[] | null>
