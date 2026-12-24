// « Je peux t'appeler ? » : l'animal propose les notifications sur l'accueil quand cet appareil n'en a pas
// (nouveau joueur, icône supprimée puis remise). Le menu garde l'interrupteur. Règle : js/notifs.js.
import { useApp, useAction } from '../app/context'
import { enablePush, laterPush, pushDenied } from '../lib/push'
import { Button } from './ui'
import { Sheet, sheetStyles as s } from './Sheet'

export function NotifySheet({ open, petName, onClose }: { open: boolean; petName: string; onClose: () => void }) {
  const { t, lang, toast } = useApp()
  const { busy, run } = useAction()
  const later = () => { laterPush(); onClose() }
  const enable = () => run(async () => {
    const on = await enablePush(lang) // permission demandée tout de suite (geste, règle iPhone)
    if (!on) laterPush()
    toast(on ? t.notifyDone : pushDenied() ? t.notifyDenied : t.notifyMenu)
    onClose()
  })
  return (
    <Sheet open={open} onClose={later} label={t.notifyAsk}>
      <div className={s.form}>
        <p className={s.title}>{t.notifyAsk}</p>
        <p className={s.text}>{t.notifyWhy(petName)}</p>
        <Button loading={busy} onClick={enable}>{t.notifyYes}</Button>
        <Button variant="ghost" onClick={later}>{t.nameLater}</Button>
      </div>
    </Sheet>
  )
}
