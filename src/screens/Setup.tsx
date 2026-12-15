// Écrans de mise en place : profil manquant, liaison du couple, choix de l'animal, attente
import { useState, type FormEvent } from 'react'
import { Gift } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import type { Learning, Species } from '../lib/types'
import { SPECIES } from '../../js/animals.js'
import { Button, Card, Field, Screen, Spacer, TopBar } from '../components/ui'
import { PetStage } from '../components/PetStage'
import { LearningChoice } from './Auth'
import s from './screens.module.css'

export function ProfileScreen() {
  const { t, route, learningChoice } = useApp()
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
        <LearningChoice value={learning} onChange={l => { setLearning(l); learningChoice(l) }} />
        <Button type="submit" loading={busy}>OK</Button>
      </form>
      <Spacer />
    </Screen>
  )
}

function Waiting({ text }: { text: string }) {
  return (
    <span className={s.waitingLine}>
      <span className={s.dot} /> {text}
    </span>
  )
}

export function PairScreen() {
  const { t, state, route, logout } = useApp()
  const create = useAction()
  const join = useAction()
  const [code, setCode] = useState('')
  const current = state?.pair?.code
  const expired = Boolean(state?.pair && !current)

  return (
    <Screen>
      <TopBar />
      <Spacer />
      <h2 className={s.title}>{t.pairTitle}</h2>
      <p className={s.help}>{t.pairHelp}</p>
      {current ? (
        <Card className={s.codeCard}>
          <p className={s.codeLabel}>{t.yourCode}</p>
          <p className={s.code}>{current}</p>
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
      <Button variant="ghost" onClick={logout}>{t.logout}</Button>
    </Screen>
  )
}

export function ChooseScreen() {
  const { t, lang, state, route } = useApp()
  const { busy, run } = useAction()
  const [chosen, setChosen] = useState<Species>('capybara')
  const partner = state!.partner!.name
  return (
    <Screen>
      <TopBar title={false} />
      <h2 className={s.title}>{t.chooseTitle(partner)}</h2>
      <PetStage className={s.chooseStage} species={chosen} mood={{ hunger: 90, love: 90 }} />
      <div className={s.species} role="radiogroup">
        {(Object.entries(SPECIES) as [Species, { emoji: string; fr: string; es: string }][]).map(([key, sp]) => (
          <Button
            key={key} variant="secondary" className={s.speciesBtn} selected={key === chosen}
            role="radio" aria-checked={key === chosen} onClick={() => setChosen(key)}
          >
            <span className={s.speciesEmoji} aria-hidden>{sp.emoji}</span>
            {sp[lang]}
          </Button>
        ))}
      </div>
      <p className={s.help}>{t.chooseHelp}</p>
      <Spacer />
      <Button loading={busy} onClick={() => run(async () => route(await api.choosePet(chosen)))}>
        <Gift size={22} aria-hidden /> {t.give(partner, chosen)}
      </Button>
    </Screen>
  )
}

export function WaitingScreen() {
  const { t, state, logout } = useApp()
  return (
    <Screen>
      <TopBar />
      <Spacer />
      <div className={s.gift}>
        <div className={s.giftBubble}><Gift size={56} aria-hidden /></div>
      </div>
      <h2 className={s.title}>{t.waitingPet(state!.partner!.name)}</h2>
      <Spacer />
      <Button variant="ghost" onClick={logout}>{t.logout}</Button>
    </Screen>
  )
}
