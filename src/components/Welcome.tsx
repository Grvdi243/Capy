// L'accueil avant la connexion : un seul compagnon à la fois, en grand devant son pagne (demande de Glady : jamais
// tous les animaux d'un coup). Pas de 3D ici : les modèles ne sont donnés qu'une fois connecté (src/lib/modeles.ts).
import { useEffect, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { COULEURS } from '../../js/compagnons.js'
import { cx } from './ui'
import { Pagne } from './Pagne'
import s from './Welcome.module.css'

export const portrait = (look: string) => `${import.meta.env.BASE_URL}compagnons/${look}.webp`

// Portraits en grand (python tools/compagnons_portraits.py --grand)
const HOTES = [
  { famille: 'canard', look: 'caneton' },
  { famille: 'chat', look: 'chat-blanc' },
  { famille: 'renard', look: 'renard-roux' },
  { famille: 'alpaga', look: 'alpaga-beige' },
  { famille: 'lemur', look: 'lemur-cendre' },
] as const
const grand = (look: string) => portrait(`grand/${look}`)

// Couleur de la page derrière la barre d'état : iOS voile le haut de l'écran avec elle (Welcome.module.css)
const HAUT = '--haut'
const LOGO = '--logo-haut'

/** n : numéro de l'hôte ; il change quand n change (une étape = un animal). */
export function Welcome({ n, className, children }: { n: number; className?: string; children?: ReactNode }) {
  const calm = useReducedMotion()
  const { famille, look } = HOTES[n % HOTES.length]
  const c = COULEURS[famille]

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty(HAUT, c.fond)
    root.style.setProperty(LOGO, famille === 'lemur' ? c.trait : 'var(--card)') // sur le jaune, un logo clair serait illisible
    return () => { root.style.removeProperty(HAUT); root.style.removeProperty(LOGO) }
  }, [c, famille])

  // Le suivant est prêt avant qu'on change d'étape
  useEffect(() => { new Image().src = grand(HOTES[(n + 1) % HOTES.length].look) }, [n])

  return (
    <div className={cx(s.stage, className)} style={{ background: c.fond }}>
      <Pagne clair={c.clair} sombre={c.sombre} />
      <AnimatePresence initial={false}>
        <motion.div
          key={look} className={s.hote} aria-hidden
          initial={calm ? { opacity: 0 } : { y: '105%' }}
          animate={calm ? { opacity: 1 } : { y: 0, transition: { type: 'spring', stiffness: 260, damping: 20, delay: .12 } }}
          exit={calm ? { opacity: 0 } : { y: '105%', transition: { duration: .2, ease: 'easeIn' } }}
        >
          <img src={grand(look)} alt="" draggable={false} />
        </motion.div>
      </AnimatePresence>
      {children}
    </div>
  )
}
