// « Tu m'aides à m'améliorer ? » : l'accord pour le suivi d'usage (src/lib/usage.ts). Même taille et même place pour les deux ; le
// oui prend la couleur du thème choisi (demande de Glady). Le menu permet de changer d'avis.
import { useApp, useAction } from '../app/context'
import { plusTardUsage, repondsUsage } from '../lib/usage'
import { fr } from '../lib/typo'
import { Button } from './ui'
import { PrivacyLink } from './Privacy'
import { Sheet, sheetStyles as s } from './Sheet'

export function UsageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, toast } = useApp()
  const { busy, run } = useAction()
  const reponds = (ok: boolean) => run(async () => { await repondsUsage(ok); onClose(); toast(ok ? t.usageThanks : t.usageNever) })
  return (
    <Sheet open={open} onClose={() => { plusTardUsage(); onClose() }} label={t.usageAsk}>
      <div className={s.form}>
        <p className={s.title}>{fr(t.usageAsk)}</p>
        <p className={s.text}>{t.usageWhy}</p>
        <ul className={s.points}>{t.usagePoints.map(p => <li key={p}>{p}</li>)}</ul>
        <div className={s.choix}>
          <Button variant="secondary" disabled={busy} onClick={() => reponds(false)}>{t.usageNo}</Button>
          <Button disabled={busy} onClick={() => reponds(true)}>{t.usageYes}</Button>
        </div>
        <PrivacyLink className={s.lien} label={t.privacyMore} />
      </div>
    </Sheet>
  )
}
