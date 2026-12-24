// Ventre, amour, santé : le nom de chacune et une barre fine dessous, à même la scène, sans fond. Sobre exprès :
// de gros objets dessinés (gamelle, cœur, croix) ont été essayés puis refusés par Glady (« trop osé », 23/12/2026).
import { motion, useReducedMotion } from 'motion/react'
import { useApp } from '../app/context'
import { EASE_OUT } from '../lib/mouvement'
import type { Pet } from '../lib/types'
import { cx } from './ui'
import s from './Jauges.module.css'

const BAS = 35 // comme « a faim » et « se sent délaissé » (src/lib/game.ts)

function Jauge({ nom, valeur, sorte }: { nom: string; valeur: number; sorte: 'ventre' | 'amour' | 'sante' }) {
  const calme = useReducedMotion()
  return (
    <div className={cx(s.jauge, s[sorte], valeur < BAS && s.bas)} role="meter" aria-label={nom} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(valeur)}>
      <span className={s.nom} aria-hidden>{nom}</span>
      <span className={s.barre}>
        {/* Elle glisse dans la barre au lieu de changer de largeur : rien à recalculer pendant que la 3D tourne */}
        <motion.span className={s.plein} initial={{ x: '-100%' }} animate={{ x: `${Math.max(6, valeur) - 100}%` }} transition={calme ? { duration: 0 } : { duration: .7, ease: EASE_OUT }} />
      </span>
    </div>
  )
}

export function Jauges({ pet }: { pet: Pet }) {
  const { t } = useApp()
  return (
    <div className={s.jauges}>
      <Jauge nom={t.belly} valeur={pet.hunger} sorte="ventre" />
      <Jauge nom={t.love} valeur={pet.love} sorte="amour" />
      <Jauge nom={t.health} valeur={pet.health ?? 100} sorte="sante" />
    </div>
  )
}
