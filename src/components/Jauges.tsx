// Ventre, amour, santé : le nom de chacune et une barre fine dessous, à même la scène, sans fond. Sobre exprès :
// de gros objets dessinés (gamelle, cœur, croix) ont été essayés puis refusés par Glady (« trop osé », 23/12/2026).
import { useLayoutEffect, useRef, type Ref } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useApp } from '../app/context'
import { EASE_OUT, GAIN_MS } from '../lib/mouvement'
import type { Pet } from '../lib/types'
import { cx } from './ui'
import s from './Jauges.module.css'

const BAS = 35 // comme « a faim » et « se sent délaissé » (src/lib/game.ts)

type Arrivee = { plein?: Ref<HTMLSpanElement>; attente?: number }

function Jauge({ nom, valeur, sorte, plein, attente }: { nom: string; valeur: number; sorte: 'ventre' | 'amour' | 'sante' } & Arrivee) {
  const calme = useReducedMotion()
  const niveau = Math.round(valeur), pleine = niveau >= 100
  const barre = useRef<HTMLSpanElement>(null)
  // Une jauge déjà pleine au montage ne fête ni l'ouverture ni les rafraîchissements.
  const dejaPleine = useRef(pleine)
  useLayoutEffect(() => {
    if (!pleine || calme) {
      dejaPleine.current = pleine
      barre.current?.classList.remove(s.fete)
    }
  }, [pleine, calme])

  const arrivee = () => {
    if (!pleine || dejaPleine.current || calme) return
    dejaPleine.current = true
    barre.current?.classList.add(s.fete)
  }
  return (
    <div className={cx(s.jauge, s[sorte], valeur < BAS && s.bas)} role="meter" aria-label={nom} aria-valuemin={0} aria-valuemax={100} aria-valuenow={niveau}>
      <span className={s.nom} aria-hidden>{nom}</span>
      <span ref={barre} className={s.barre}>
        {/* Elle glisse dans la barre au lieu de changer de largeur : rien à recalculer pendant que la 3D tourne */}
        <motion.span ref={plein} className={s.plein} initial={{ x: '-100%' }} animate={{ x: pleine ? '0%' : `${Math.max(6, valeur) - 100}%` }}
          transition={calme ? { duration: 0 } : { duration: attente === undefined ? .7 : GAIN_MS / 1000, delay: attente ?? 0, ease: EASE_OUT }}
          onAnimationComplete={arrivee} />
      </span>
      <svg className={s.rayons} viewBox="0 0 32 32" aria-hidden>
        <path d="M12 12 9 5 M20 13 25 6 M23 20 30 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export function Jauges({ pet, ...amour }: { pet: Pet } & Arrivee) {
  const { t } = useApp()
  return (
    <div className={s.jauges}>
      <Jauge nom={t.belly} valeur={pet.hunger} sorte="ventre" />
      <Jauge nom={t.love} valeur={pet.love} sorte="amour" {...amour} />
      <Jauge nom={t.health} valeur={pet.health ?? 100} sorte="sante" />
    </div>
  )
}
