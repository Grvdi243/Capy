// Une séance : l'exercice puis sa fin, dans la même fleur (src/components/Fleur.tsx). Les deux écrans se remplacent, la
// fleur et les animaux restent : une seule scène 3D du premier exercice à la fin, et « Refaire mes erreurs » la retrouve.
// view vient en propriété, pas du contexte : elle reste celle de la séance pendant que l'écran s'en va.
import { useState } from 'react'
import { motion } from 'motion/react'
import { useApp, type View } from '../app/context'
import { ageOf, myTenue, partnerTenue } from '../lib/game'
import type { GameState, Pet } from '../lib/types'
import { Fleur } from '../components/Fleur'
import type { Bete } from '../components/moteurFleur'
import { EndScreen, QuizScreen } from './Lesson'
import s from './Lesson.module.css'

const bete = (p: Pet | null | undefined, tenue: string[]): Bete | null =>
  p ? { species: p.species, look: p.look, age: ageOf(p), tenue, malade: Boolean(p.illness) } : null
// Le mien, même malade (il reste couché au centre) ; celui de l'autre ne vient pas se moquer s'il est malade
const betes = (st: GameState) => ({ moi: bete(st.my_pet, myTenue(st)), autre: st.partner_pet?.illness ? null : bete(st.partner_pet, partnerTenue(st)) })

export function SeanceScreen({ view }: { view: Extract<View, { kind: 'quiz' | 'end' }> }) {
  const { state } = useApp()
  const [premiere] = useState(view) // on arrive par elle ; les suivantes s'enchaînent sur place
  const [eux] = useState(() => betes(state!)) // figés : la leçon payée change l'xp, donc l'âge
  return (
    <motion.div className={s.seance} exit={{ opacity: 0, transition: { duration: .12 } }}>
      <Fleur {...eux}>
        {view.kind === 'quiz'
          ? <QuizScreen key={view.review ? `review${view.reviewOf ?? ''}` : 'quiz'} review={view.review} reviewOf={view.reviewOf} erreurs={view.erreurs} notee={view.notee} origine={view.fleur} avant={view.avant} deja={view !== premiere} />
          : <EndScreen key="end" good={view.good} total={view.total} lessonId={view.lessonId} review={view.review} coins={view.coins} speech={view.speech} settled={view.settled} hors={view.hors} erreurs={view.erreurs} notee={view.notee} refait={view.refait} fleur={view.fleur} avant={view.avant} avance={view.avance} recu={view.recu} paie={view.paie} />}
      </Fleur>
    </motion.div>
  )
}
