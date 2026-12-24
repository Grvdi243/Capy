// « Confidentialité » : un lien discret, et le texte de la page publique (confidentialite.html) dans une fiche.
// Une fiche et pas la page elle-même : l'ouvrir rechargerait Capy, et l'inscription ou la leçon en cours serait perdue.
import { useState } from 'react'
import { X } from 'lucide-react'
import page from '../../confidentialite.html?raw'
import { useApp } from '../app/context'
import { playSfx } from '../../js/sfx.js'
import '../styles/confidentialite.css'
import { IconButton } from './ui'
import { Sheet, sheetStyles } from './Sheet'

const texte = page.slice(page.indexOf('>', page.indexOf('<main')) + 1, page.indexOf('</main>'))

export function PrivacyLink({ className, label }: { className?: string; label?: string }) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <button type="button" className={className} onClick={() => { playSfx('tap'); setOpen(true) }}>{label ?? t.privacy}</button>
      <Sheet open={open} onClose={close} label={t.privacy}>
        <div className={sheetStyles.lecture}>
          <span className={sheetStyles.croix}><IconButton label={t.close} onClick={close}><X size={22} strokeWidth={2.75} /></IconButton></span>
          {/* Notre propre page, écrite dans le projet : rien de ce que tapent les joueurs n'y entre */}
          <div className="confidentialite" lang="fr" dangerouslySetInnerHTML={{ __html: texte }} />
        </div>
      </Sheet>
    </>
  )
}
