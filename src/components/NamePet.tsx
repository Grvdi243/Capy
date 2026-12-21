// Donner un nom à son animal : une fiche qui monte du bas, par-dessus l'écran.
// À l'arrivée de l'animal (pas encore de nom) et depuis le crayon du cadre agrandi (renommer).
import { useState, type FormEvent } from 'react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import { animalOf } from '../lib/game'
import type { Pet } from '../lib/types'
import { Button, Field } from './ui'
import { Sheet, sheetStyles as s } from './Sheet'

export function NamePetSheet({ open, pet, onClose }: { open: boolean; pet: Pet; onClose: () => void }) {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} label={t.nameLabel}>
      <NameForm pet={pet} onClose={onClose} />
    </Sheet>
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
    <form className={s.form} onSubmit={submit}>
      <p className={s.title}>{pet.name ? t.nameRename(pet.name) : t.nameArrived(animalOf(pet))}</p>
      {!pet.name && <p className={s.text}>{t.nameAsk}</p>}
      <Field
        label={t.nameLabel} hideLabel placeholder={t.nameLabel} value={name} onChange={e => setName(e.target.value)}
        maxLength={20} autoComplete="off" autoCapitalize="words" enterKeyHint="done" autoFocus
      />
      <Button type="submit" loading={busy} disabled={!clean || clean === pet.name}>{t.nameSave}</Button>
      <Button type="button" variant="ghost" onClick={onClose}>{pet.name ? t.cancel : t.nameLater}</Button>
    </form>
  )
}
