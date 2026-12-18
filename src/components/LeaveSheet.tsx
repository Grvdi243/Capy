// Se délier : fiche de confirmation, ouverte depuis le menu. La paire est dissoute (leave_pair, migration 020) :
// chacun garde son animal, ses pièces et ses leçons.
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import { Button } from './ui'
import { Sheet, sheetStyles as s } from './Sheet'

export function LeaveSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, state, route, toast } = useApp()
  const { busy, run } = useAction()
  const name = state?.partner?.name ?? ''
  const leave = () => run(async () => {
    route(await api.leavePair())
    onClose()
    toast(t.left(name))
  })
  return (
    <Sheet open={open} onClose={onClose} label={t.leaveTitle(name)}>
      <div className={s.form}>
        <p className={s.title}>{t.leaveTitle(name)}</p>
        <p className={s.text}>{t.leaveText}</p>
        <Button variant="accent" loading={busy} onClick={leave}>{t.leaveConfirm}</Button>
        <Button variant="ghost" onClick={onClose}>{t.cancel}</Button>
      </div>
    </Sheet>
  )
}
