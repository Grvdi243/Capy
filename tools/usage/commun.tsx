// Ce que partagent la page et ses graphiques
import type { ReactNode } from 'react'
import { Pagne } from '../../src/components/Pagne'
import { COULEURS, animalDe, lookDe } from '../../js/compagnons.js'
import { visibleLessons } from '../../js/course.js'
import { COURSES } from '../../js/lessons.js'
import type { Learning } from '../../src/lib/types'
import type { GOUTS, resume } from './analyse.mjs'
import s from './usage.module.css'

export interface Personne { id: string; nom: string; langue: string; tz: string; look: string | null; espece: string | null; seul?: boolean; accord?: boolean }
export type Gout = keyof typeof GOUTS
export interface Plait { id: Gout; secondes: number; visites: number; sur: number; part: number }
export interface Ignore { id: Gout; pourquoi: 'seul' | 'avant' | 'vite' | 'jamais'; at?: number; fois?: number }
export interface Blocage { quoi: 'absent' | 'ouverture' | 'relance' | 'vite' | 'sortie'; id?: string; fois: number; sur?: number; jours?: number; secondes?: number; gens: string[]; visites: string[] }
export interface Bilan extends Personne { actif: number; visites: number; gouts: Plait[]; ignore: Ignore[] | null; derniere: number | null; dernierTz: string | null; dernierLieu: { pays: string; ville: string | null } | null; dernierSupport: { sorte: string; nom: string } | null }
export type Resume = Omit<ReturnType<typeof resume>, 'personnes' | 'gouts' | 'bloque'> & { personnes: Bilan[]; gouts: Plait[]; bloque: Blocage[] }
export interface Donnees { personnes: Personne[]; visites: object[]; demo?: boolean }

const LECONS = new Map<string, { titre: string; langue: Learning }>()
for (const [langue, c] of Object.entries(COURSES as Record<string, unknown>)) for (const l of visibleLessons(c) as { id: string; title: string }[]) LECONS.set(l.id, { titre: l.title, langue: langue as Learning })
export const nomLecon = (id: string) => LECONS.get(id)?.titre ?? id
export const langueDe = (id: string) => LECONS.get(id)?.langue

export function Portrait({ p, grand }: { p: Personne; grand?: boolean }) {
  const look = lookDe(p.espece, p.look), c = COULEURS[animalDe({ species: p.espece, look: p.look }) as keyof typeof COULEURS]
  return (
    <span className={grand ? s.medaillon : s.portrait} style={{ background: c.fond }} aria-hidden>
      {grand && <Pagne clair={c.clair} sombre={c.sombre} className={s.rosace} />}
      <img src={`${import.meta.env.BASE_URL}compagnons/${look}.webp`} alt="" />
    </span>
  )
}

export function Bloc({ id, titre, sous, outil, large, children }: { id?: string; titre: string; sous?: ReactNode; outil?: ReactNode; large?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={s.bloc} data-large={large || undefined}>
      <header className={s.blocTete}><div><h2>{titre}</h2>{sous && <p>{sous}</p>}</div>{outil}</header>
      {children}
    </section>
  )
}
