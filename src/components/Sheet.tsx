// Une fiche qui monte du bas, par-dessus l'écran (portail), au-dessus d'un fond assombri.
// Retour (Android), Échap ou toucher le fond la referme. Le contenu est monté à chaque ouverture.
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useRetour } from '../lib/retour'
import { FICHE } from '../../js/retour.js'
import s from './Sheet.module.css'

export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  useRetour(open, onClose, FICHE)

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="sheet" className={s.layer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className={s.backdrop} onClick={onClose} />
          <motion.div
            className={s.sheet} role="dialog" aria-modal="true" aria-label={label}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export const sheetStyles = s
