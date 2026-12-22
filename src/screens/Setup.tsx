// Écrans de mise en place : profil manquant, invitation (liaison, depuis l'accueil). Le choix de l'animal : Choose.tsx
import { useEffect, useState, type FormEvent } from 'react'
import { Copy, Share2 } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import type { Learning } from '../lib/types'
import { Button, Card, Field, Screen, Spacer, TopBar } from '../components/ui'
import { LearningChoice } from './Auth'
import { PageHead } from './Games'
import s from './screens.module.css'

export function ProfileScreen() {
  const { t, route } = useApp()
  const { busy, run } = useAction()
  const [name, setName] = useState('')
  const [learning, setLearning] = useState<Learning | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      if (!learning) throw new Error(t.learnQ)
      route(await api.register(name.trim(), learning))
    })
  }
  return (
    <Screen>
      <TopBar />
      <Spacer />
      <h2 className={s.title}>{t.profileTitle}</h2>
      <form className={s.form} onSubmit={submit}>
        <Field label={t.name} value={name} onChange={e => setName(e.target.value)} maxLength={20} required />
        <LearningChoice value={learning} onChange={setLearning} />
        <Button type="submit" loading={busy}>OK</Button>
      </form>
      <Spacer />
    </Screen>
  )
}

function Waiting({ text }: { text: string }) {
  return (
    <span className={s.waitingLine}>
      <span className={s.dots} aria-hidden><span /><span /><span /></span> {text}
    </span>
  )
}

export function InviteScreen() {
  const { t, state, route, setView, toast } = useApp()
  const create = useAction()
  const join = useAction()
  const [code, setCode] = useState('')
  const current = state?.pair?.code
  const expired = Boolean(state?.pair && !current)
  const partner = state?.partner?.name
  const copy = (c: string) => navigator.clipboard.writeText(c).then(() => toast(t.copied), () => toast(t.copyFailed))
  // Le menu de partage du téléphone (message, WhatsApp…) ; refermé sans rien envoyer : rien à dire
  const share = (c: string) => navigator.share({ text: t.shareText(c, location.origin + import.meta.env.BASE_URL) })
    .catch((e: unknown) => { if ((e as Error)?.name !== 'AbortError') void copy(c) })

  // L'autre a saisi mon code (ou j'ai saisi le sien) : retour à l'accueil
  useEffect(() => {
    if (partner) { toast(t.linked(partner)); setView(null) }
  }, [partner, t, toast, setView])

  return (
    <Screen palmes="bas">
      <PageHead title={t.pairTitle} />
      <p className={s.help}>{t.pairHelp}</p>
      {current ? (
        <Card className={s.codeCard}>
          <p className={s.codeLabel}>{t.yourCode}</p>
          <p className={s.code}>{current}</p>
          <div className={s.row}>
            {'share' in navigator && <Button onClick={() => share(current)}><Share2 size={20} strokeWidth={2.5} aria-hidden /> {t.share}</Button>}
            <Button variant="secondary" className={'share' in navigator ? undefined : s.wide} onClick={() => copy(current)}><Copy size={20} strokeWidth={2.5} aria-hidden /> {t.copy}</Button>
          </div>
          <Waiting text={t.waitingPartner} />
        </Card>
      ) : (
        <Button loading={create.busy} onClick={() => create.run(async () => route(await api.createPair()))}>
          {expired ? t.newCode : t.createCode}
        </Button>
      )}
      <p className={s.divider}>{t.or}</p>
      <form className={s.form} onSubmit={e => { e.preventDefault(); join.run(async () => route(await api.joinPair(code))) }}>
        <Field
          label={t.joinCode} className={s.codeInput} value={code} placeholder={t.codePh}
          onChange={e => setCode(e.target.value.toUpperCase())} maxLength={6} autoComplete="off" autoCapitalize="characters" required
        />
        <Button type="submit" variant="secondary" loading={join.busy}>{t.join}</Button>
      </form>
      <Spacer />
    </Screen>
  )
}
