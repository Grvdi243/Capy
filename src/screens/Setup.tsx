// Écrans de mise en place : profil manquant, choix de son animal, invitation (liaison, depuis l'accueil)
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Heart } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import type { Animal, Learning, Species } from '../lib/types'
import { COMPAGNONS, FAMILLES } from '../../js/compagnons.js'
import { Button, Card, Field, Screen, Spacer, TopBar } from '../components/ui'
import { Sheet } from '../components/Sheet'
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

  // L'autre a saisi mon code (ou j'ai saisi le sien) : retour à l'accueil
  useEffect(() => {
    if (partner) { toast(t.linked(partner)); setView(null) }
  }, [partner, t, toast, setView])

  return (
    <Screen>
      <PageHead title={t.pairTitle} />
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
    </Screen>
  )
}

type Family = { fr: string; es: string; lieu: Species; looks: string[] }
const ANIMALS = Object.entries(FAMILLES) as [Animal, Family][]
const picture = (look: string) => `${import.meta.env.BASE_URL}models/compagnons/${look}.webp`

// Les deux versions d'un animal, puis le bouton qui confirme
function Versions({ animal, family, go }: { animal: Animal; family: Family; go: string }) {
  const { t, lang, route, state } = useApp()
  const { busy, run } = useAction()
  const [look, setLook] = useState<string | null>(null)
  return (
    <>
      <h3 className={s.whichTitle}>{t.chooseWhich(family[lang])}</h3>
      <div className={s.versions} role="radiogroup" aria-label={t.chooseWhich(family[lang])}>
        {family.looks.map(id => {
          const c = COMPAGNONS[id]
          return (
            <Button key={id} variant="secondary" className={s.animalCard} selected={id === look} role="radio" aria-checked={id === look} onClick={() => setLook(id)}>
              <img src={picture(id)} alt="" width={320} height={320} />
              <span>{c[lang]}</span>
              <small>{c.sexe === 'f' ? t.female : t.male}</small>
            </Button>
          )
        })}
      </div>
      <Button data-animal={animal} disabled={!look} loading={busy}
        onClick={() => run(async () => route(await (state?.my_pet ? api.chooseLook(look!) : api.choosePet(family.lieu, look!))))}>
        <Heart size={22} aria-hidden /> {go}
      </Button>
    </>
  )
}

// Choisir son animal, puis l'une de ses deux versions dans une fiche. Un animal d'avant les compagnons
// passe aussi par ici, une fois : il choisit parmi ceux de son lieu et garde tout le reste.
export function ChooseScreen() {
  const { t, lang, state } = useApp()
  const old = state?.my_pet
  const animals = old ? ANIMALS.filter(([, f]) => f.lieu === old.species) : ANIMALS
  const [open, setOpen] = useState<Animal | null>(null)
  const [shown, setShown] = useState<Animal>(animals[0][0]) // reste affiché pendant que la fiche se referme
  const close = useCallback(() => setOpen(null), [])
  const goText = (a: Animal) => (old ? t.newLookGo : t.adopt(a))
  const [only, onlyFamily] = animals[0]
  return (
    <Screen>
      <TopBar />
      <h2 className={s.title}>{old ? t.newLookTitle : t.chooseTitle}</h2>
      <p className={s.help}>{old ? t.newLookHelp : t.chooseHelp}</p>
      {animals.length === 1 ? <Versions animal={only} family={onlyFamily} go={goText(only)} /> : (
        <div className={s.animals}>
          {animals.map(([a, f]) => (
            <Button key={a} variant="secondary" className={s.animalCard} aria-haspopup="dialog" onClick={() => { setShown(a); setOpen(a) }}>
              <img src={picture(f.looks[0])} alt="" width={320} height={320} />
              <span>{f[lang]}</span>
            </Button>
          ))}
        </div>
      )}
      <Spacer />
      <Sheet open={open !== null} onClose={close} label={t.chooseTitle}>
        <Versions key={shown} animal={shown} family={FAMILLES[shown as keyof typeof FAMILLES] as Family} go={goText(shown)} />
        <Button variant="ghost" onClick={close}>{t.back2animals}</Button>
      </Sheet>
    </Screen>
  )
}
