// Supprimer son compte : ce qui sera perdu, puis le mot de passe à retaper (une bêtise, un téléphone prêté).
// Ouverte depuis le menu. Immédiat et définitif : src/lib/compte.ts.
import { useState, type FormEvent } from 'react'
import { useApp, useAction } from '../app/context'
import { MauvaisMotDePasse, supprimeCompte } from '../lib/compte'
import { fr } from '../lib/typo'
import { Button, Field } from './ui'
import { Sheet, sheetStyles as s } from './Sheet'

export function DeleteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useApp()
  const { busy, run } = useAction()
  // Une fois partie, la suppression ne s'annule plus : la fiche reste ouverte, sinon on croirait l'avoir arrêtée
  const close = () => { if (!busy) onClose() }
  return (
    <Sheet open={open} onClose={close} label={t.deleteTitle}>
      <DeleteForm busy={busy} run={run} onClose={close} />
    </Sheet>
  )
}

// Monté à chaque ouverture : le mot de passe ne reste pas dans le champ
function DeleteForm({ busy, run, onClose }: ReturnType<typeof useAction> & { onClose: () => void }) {
  const { t, state } = useApp()
  const [password, setPassword] = useState('')
  const [faux, setFaux] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      try { await supprimeCompte(password) } catch (err) {
        if (!(err instanceof MauvaisMotDePasse)) throw err
        setFaux(true)
      }
    })
  }
  return (
    <form className={s.form} onSubmit={submit}>
      <p className={s.title}>{t.deleteTitle}</p>
      <ul className={s.points}>
        {t.deletePoints(state?.my_pet?.name, state?.partner?.name).map(line => <li key={line}>{line}</li>)}
      </ul>
      <p className={s.text}>{t.deleteAsk}</p>
      <Field
        label={t.passwordShort} hideLabel placeholder={t.passwordShort} type="password" value={password}
        onChange={e => { setPassword(e.target.value); setFaux(false) }} autoComplete="current-password" required
      />
      <p className={s.erreur} role="alert">{faux && fr(t.deleteWrong)}</p>
      <Button type="submit" variant="danger" loading={busy} disabled={!password}>{t.deleteConfirm}</Button>
      <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>{t.cancel}</Button>
    </form>
  )
}
