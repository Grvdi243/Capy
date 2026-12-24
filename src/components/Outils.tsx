// Les boutons posés sur la scène, sous le pouce : un objet dessiné sur un carton de
// couleur, son nom dessous. Partagés par l'accueil (Home) et Espionner (SpyActions).
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { motion } from 'motion/react'
import { playSfx } from '../../js/sfx.js'
import { cx } from './ui'
import s from './Outils.module.css'

export const Outils = ({ children, nombre }: { children: ReactNode; nombre?: number }) => <div className={cx(s.outils, nombre === 4 && s.quatre)}>{children}</div>

type Ton = 'blanc' | 'soleil' | 'bleu' | 'foret' | 'tomate' | 'rose' | 'menthe'
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  nom: string
  ton: Ton
  dessin: ReactNode
  badge?: ReactNode     // pastille : portions, trousses, prix
  point?: 'enligne' | 'alerte' // pastille : l'autre a l'app ouverte, ou son animal a besoin d'attention
  vide?: boolean        // il n'en reste plus : pastille tomate
  appelle?: boolean     // c'est ce qu'il lui faut maintenant : l'objet sautille
  rang?: number
}
export function Outil({ nom, ton, dessin, badge, point, vide, appelle, rang = 0, onClick, className, ...rest }: Props) {
  return (
    <motion.div className={s.place} initial={{ opacity: 0, x: 46, scale: .7 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ delay: .12 + rang * .06, type: 'spring', stiffness: 380, damping: 20 }}>
      <button type="button" className={cx(s.outil, s[ton], appelle && s.appelle, className)} onClick={e => { playSfx('tap'); onClick?.(e) }} {...rest}>
        <span className={s.dessin}>{dessin}</span>
        <span className={s.nom}>{nom}</span>
        {badge !== undefined && <span className={cx(s.badge, vide && s.vide)} aria-hidden>{badge}</span>}
        {point && <span className={cx(s.point, s[point])} aria-hidden />}
      </button>
    </motion.div>
  )
}
