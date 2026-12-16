// Donner un nom à son animal : une fiche qui monte du bas, par-dessus l'écran (portail).
// À l'arrivée de l'animal (pas encore de nom) et depuis le crayon du cadre agrandi (renommer).
import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import type { Pet } from '../lib/types'
import { Button, Field } from './ui'
import s from './NamePet.module.css'

export function NamePetSheet({ open, pet, onClose }: { open: boolean; pet: Pet; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="name" className={s.layer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className={s.backdrop} onClick={onClose} />
          <NameForm pet={pet} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

// Monté à chaque ouverture : le champ repart du nom actuel
function NameForm({ pet, onClose }: { pet: Pet; onClose: () => void }) {
  const { t, route } = useApp()
  const { busy, run } = useAction()
  const [name, setName] = useState(pet.name ?? '')
  const clean = name.trim().replace(/\s+/g, ' ')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!clean) return
    run(async () => { route(await api.namePet(clean)); onClose() })
  }
  return (
    <motion.form
      className={s.sheet} onSubmit={submit} role="dialog" aria-modal="true" aria-label={t.nameLabel}
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
    >
      <p className={s.title}>{pet.name ? t.nameRename(pet.name) : t.nameArrived(pet.species)}</p>
      {!pet.name && <p className={s.ask}>{t.nameAsk}</p>}
      <Field
        label={t.nameLabel} hideLabel placeholder={t.nameLabel} value={name} onChange={e => setName(e.target.value)}
        maxLength={20} autoComplete="off" autoCapitalize="words" enterKeyHint="done" autoFocus
      />
      <Button type="submit" loading={busy} disabled={!clean || clean === pet.name}>{t.nameSave}</Button>
      <Button type="button" variant="ghost" onClick={onClose}>{pet.name ? t.cancel : t.nameLater}</Button>
    </motion.form>
  )
}
