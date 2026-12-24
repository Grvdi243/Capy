// Une fiche qui monte du bas, par-dessus l'écran (portail), au-dessus d'un fond assombri.
// Retour (Android), Échap, toucher le fond ou tirer la poignée vers le bas la referme. Le contenu est monté à chaque ouverture.
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { animate, AnimatePresence, motion, useDragControls, useMotionValue, useReducedMotion, useTransform, type PanInfo } from 'motion/react'
import { useRetour } from '../lib/retour'
import { EASE_OUT } from '../lib/mouvement'
import { FICHE } from '../../js/retour.js'
import s from './Sheet.module.css'

interface Props { onClose: () => void; label: string; children: ReactNode }

export function Sheet({ open, ...rest }: Props & { open: boolean }) {
  useRetour(open, rest.onClose, FICHE)
  return createPortal(<AnimatePresence>{open && <Fiche key="sheet" {...rest} />}</AnimatePresence>, document.body)
}

function Fiche({ onClose, label, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const poignee = useDragControls()
  const tire = useMotionValue(0) // de combien le doigt l'a descendue : le fond s'éclaircit d'autant
  const fond = useTransform(tire, [0, 400], [1, .25])
  const bas = useReducedMotion() ? 0 : '100%' // mouvements réduits : elle ne traverse pas l'écran, elle apparaît en fondu

  // Le clavier et VoiceOver entrent dans la fiche, puis reviennent au bouton qui l'a ouverte
  useEffect(() => {
    const fiche = box.current!, avant = document.activeElement
    if (!fiche.contains(avant)) fiche.focus({ preventScroll: true }) // un champ a pu prendre le focus tout seul
    return () => {
      const la = document.activeElement
      if (avant instanceof HTMLButtonElement && avant.isConnected && (!la || la === document.body || fiche.contains(la))) avant.focus({ preventScroll: true })
    }
  }, [])

  // Lâchée : un geste vif ou assez long la ferme, sinon elle remonte (dragConstraints)
  const lache = (_: unknown, { offset, velocity }: PanInfo) => {
    if (velocity.y > 500 || (velocity.y > -100 && offset.y > box.current!.offsetHeight * .35)) onClose()
    else animate(tire, 0, { duration: .2 })
  }

  return (
    <motion.div className={s.layer} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .2 } }} exit={{ opacity: 0, transition: { duration: .2 } }}>
      <motion.div className={s.backdrop} style={{ opacity: fond }} onClick={onClose} />
      <motion.div
        ref={box} className={s.sheet} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
        initial={{ y: bas }} animate={{ y: 0 }} exit={{ y: bas, transition: { duration: .2, ease: EASE_OUT } }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
        drag="y" dragListener={false} dragControls={poignee} dragMomentum={false}
        dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: .05, bottom: 1 }} dragTransition={{ bounceStiffness: 500, bounceDamping: 42 }}
        onDrag={(_, { offset }) => tire.set(Math.max(0, offset.y))} onDragEnd={lache}
      >
        <div className={s.poignee} onPointerDown={e => poignee.start(e)} aria-hidden />
        <div className={s.contenu}>{children}</div>
      </motion.div>
    </motion.div>
  )
}

export const sheetStyles = s
