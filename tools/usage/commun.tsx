// Ce que partagent la page et ses graphiques
import type { ReactNode } from 'react'
import { Pagne } from '../../src/components/Pagne'
import { COULEURS, animalDe, lookDe } from '../../js/compagnons.js'
import { visibleLessons } from '../../js/course.js'
import { COURSES } from '../../js/lessons.js'
import type { Learning } from '../../src/lib/types'
import type { resume } from './analyse.mjs'
import s from './usage.module.css'

export interface Personne { id: string; nom: string; langue: string; tz: string; look: string | null; espece: string | null }
export interface Bilan extends Personne { actif: number; visites: number; familles: Record<string, number>; derniere: number | null }
export type Resume = Omit<ReturnType<typeof resume>, 'personnes'> & { personnes: Bilan[] }
export interface Donnees { personnes: Personne[]; visites: object[]; sans_reponse: number; refus: number; demo?: boolean }
export interface Filtre { jour?: string; lentes?: boolean; visites?: string[] }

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
