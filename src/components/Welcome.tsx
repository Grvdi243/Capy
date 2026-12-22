// L'accueil avant la connexion : les cinq compagnons en portrait devant un pagne. Pas de 3D ici : les modèles ne sont
// donnés qu'une fois connecté (src/lib/modeles.ts). hop change : le caneton, qui parle, sautille.
import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { COULEURS } from '../../js/compagnons.js'
import { cx } from './ui'
import { Pagne } from './Pagne'
import s from './Welcome.module.css'

const AMIS = ['alpaga-beige', 'lemur-cendre', 'chat-blanc', 'renard-roux']
export const portrait = (look: string) => `${import.meta.env.BASE_URL}compagnons/${look}.webp`

export function Welcome({ hop, className, children }: { hop: string; className?: string; children?: ReactNode }) {
  const calm = useReducedMotion()
  const c = COULEURS.canard
  return (
    <div className={cx(s.stage, className)} style={{ background: c.fond }}>
      <Pagne clair={c.clair} sombre={c.sombre} />
      <div className={s.group} aria-hidden>
        {AMIS.map((look, i) => <img key={look} className={s.friend} data-place={i} src={portrait(look)} alt="" draggable={false} />)}
        <motion.div key={hop} className={s.host} initial={false} animate={calm ? undefined : { y: [0, -34, 0, -12, 0], scaleY: [.94, 1.05, .95, 1.02, 1] }} transition={{ duration: .75, ease: 'easeOut' }}>
          <img src={portrait('caneton')} alt="" draggable={false} />
        </motion.div>
      </div>
      {children}
    </div>
  )
}
