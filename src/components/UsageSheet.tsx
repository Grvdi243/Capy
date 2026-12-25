// « Tu m'aides à m'améliorer ? » : l'accord pour le suivi d'usage (src/lib/usage.ts), lieu et appareil compris. À qui avait dit
// oui quand la question n'en parlait pas, seulement « Une question de plus ? » : son non ne coupe pas le reste.
// Même taille et même place pour les deux ; le oui prend la couleur du thème choisi (demande de Glady). Le menu permet de changer d'avis.
import { useState } from 'react'
import { useApp, useAction } from '../app/context'
import { plusTardUsage, repondsUsage, useAccords } from '../lib/usage'
import { fr } from '../lib/typo'
import { Button } from './ui'
import { PrivacyLink } from './Privacy'
import { Sheet, sheetStyles as s } from './Sheet'

export function UsageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={() => { plusTardUsage(); onClose() }} label={t.usageAsk}>
      <Question onClose={onClose} />
    </Sheet>
  )
}

function Question({ onClose }: { onClose: () => void }) {
  const { t, toast } = useApp()
  const { busy, run } = useAction()
  const accords = useAccords()
  const [suite] = useState(accords.ok === true) // gardé : la réponse ne doit pas changer le texte sous les yeux
  const reponds = (ok: boolean) => run(async () => { await repondsUsage(ok); onClose(); toast(ok ? t.usageThanks : suite ? t.usageLieuNon : t.usageNever) })
  return (
    <div className={s.form}>
      <p className={s.title}>{fr(suite ? t.usageLieuAsk : t.usageAsk)}</p>
      <p className={s.text}>{fr(suite ? t.usageLieuWhy : t.usageWhy)}</p>
      <ul className={s.points}>{(suite ? t.usageLieuPoints : t.usagePoints).map(p => <li key={p}>{fr(p)}</li>)}</ul>
      <div className={s.choix}>
        <Button variant="secondary" disabled={busy} onClick={() => reponds(false)}>{t.usageNo}</Button>
        <Button disabled={busy} onClick={() => reponds(true)}>{t.usageYes}</Button>
      </div>
      <PrivacyLink className={s.lien} label={t.privacyMore} />
    </div>
  )
}
