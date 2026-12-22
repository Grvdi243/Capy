// Connexion / inscription. Capy (le capybara 3D) accueille et pose les questions dans sa bulle :
// connexion = email + mot de passe ; inscription = prénom → langue → email + mot de passe.
import { useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { sendPasswordReset, signIn, signUp, updatePassword } from '../lib/supabase'
import type { Learning } from '../lib/types'
import { Brand, Button, Field, LangSwitch, Screen, cx } from '../components/ui'
import { PetStage, type PetStageHandle } from '../components/PetStage'
import { Flag } from '../components/Flag'
import { isNight } from '../../js/behavior.js'
import s from './screens.module.css'
import h from './Home.module.css'

export function LearningChoice({ value, onChange }: { value: Learning | null; onChange: (l: Learning) => void }) {
  const { t } = useApp()
  return (
    <div className={s.form} role="radiogroup" aria-label={t.learnQ}>
      <p className={s.question}>{t.learnQ}</p>
      <LearningButtons value={value} onChange={onChange} />
    </div>
  )
}

function LearningButtons({ value, onChange }: { value: Learning | null; onChange: (l: Learning) => void }) {
  const { t } = useApp()
  return (
    <div className={s.row}>
      {(['lingala', 'espagnol'] as const).map(l => (
        <Button key={l} type="button" variant="secondary" selected={value === l} role="radio" aria-checked={value === l} onClick={() => onChange(l)}>
          <Flag of={l} /> {t[l]}
        </Button>
      ))}
    </div>
  )
}

type Step = 'login' | 'name' | 'learn' | 'account' | 'forgot' | 'reset'
const SIGNUP: Step[] = ['name', 'learn', 'account']
const HAPPY = { hunger: 95, love: 95 } // Capy va bien : il sautille et joue
// Hauteur du panneau du bas à chaque étape (champs 54, bouton 56, ligne retour 44, écarts 10) :
// la scène de Capy prend le reste et grandit en douceur quand il y a moins à remplir
const PANEL_H: Record<Step, number> = { login: 270, name: 176, learn: 112, account: 240, forgot: 176, reset: 120 }

// Les étapes glissent : vers la gauche quand on avance, vers la droite quand on revient
const slide = {
  enter: (dir: number) => ({ x: 40 * dir, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: .25, ease: [.2, .8, .2, 1] as const } },
  exit: (dir: number) => ({ x: -40 * dir, opacity: 0, transition: { duration: .15 } }),
}

// recovery : arrivé par le lien « mot de passe oublié » (session de récupération ouverte)
export function AuthScreen({ recovery = false }: { recovery?: boolean }) {
  const { t, toast, afterLogin, endRecovery } = useApp()
  const { busy, run } = useAction()
  const [step, setStep] = useState<Step>(recovery ? 'reset' : 'login')
  const [dir, setDir] = useState(1)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [learning, setLearning] = useState<Learning | null>(null)
  const stage = useRef<PetStageHandle>(null)

  // Changer d'étape : Capy se tourne vers nous avec un petit rebond
  const go = (next: Step, d = 1) => { setDir(d); setStep(next); stage.current?.call() }
  const back = () => go(step === 'name' || step === 'forgot' ? 'login' : SIGNUP[SIGNUP.indexOf(step) - 1], -1)

  const bubble = {
    login: t.capyHello,
    name: t.capyName,
    learn: t.capyLearn(name.trim()),
    account: t.capyAccount,
    forgot: t.capyForgot,
    reset: t.capyReset,
  }[step]

  const pick = (l: Learning) => {
    setLearning(l)
    window.setTimeout(() => go('account'), 250) // le temps de voir la coche
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (step === 'name') { if (name.trim()) go('learn'); return }
    run(async () => {
      if (step === 'forgot') {
        // L'email n'a pas pu partir (serveur d'envoi de Supabase) : un message clair plutôt que l'erreur brute
        try { await sendPasswordReset(email.trim()) } catch (e) { console.warn(e); toast(t.mailFailed); return }
        toast(t.linkSent)
        go('login', -1)
        return
      }
      if (step === 'reset') {
        await updatePassword(password)
        toast(t.passwordChanged)
        await endRecovery()
        return
      }
      if (step === 'account') {
        if (!learning) { go('learn', -1); return }
        localStorage.setItem('pending_profile', JSON.stringify({ name: name.trim(), learning }))
        const hasSession = await signUp(email.trim(), password)
        if (!hasSession) { go('login', -1); toast(t.checkMail); return }
      } else {
        await signIn(email.trim(), password)
      }
      await afterLogin()
    })
  }

  const signupIndex = SIGNUP.indexOf(step)

  return (
    <Screen className={cx(s.auth, isNight() && s.authNight)}>
      <header className={s.authTop}>
        <Brand />
        <LangSwitch />
      </header>

      <PetStage ref={stage} className={s.authStage} species="capybara" mood={HAPPY} zoom={1.25} shiftUp={-0.1}>
        <span className={s.authShore} aria-hidden />
        <div className={cx(h.top, s.authSay)}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={bubble}
              className={cx(h.bubble, s.authBubble)}
              aria-live="polite"
              initial={{ scale: .6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 18 } }}
              exit={{ scale: .85, opacity: 0, transition: { duration: .1 } }}
            >
              {bubble}
            </motion.p>
          </AnimatePresence>
        </div>
      </PetStage>

      <div className={s.authPanel} style={{ height: PANEL_H[step] }}>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.form
            key={step}
            className={s.authForm}
            onSubmit={submit}
            custom={dir} variants={slide} initial="enter" animate="center" exit="exit"
          >
            {step === 'login' && (
              <>
                <Field label={t.email} hideLabel placeholder={t.email} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
                <Field label={t.passwordShort} hideLabel placeholder={t.passwordShort} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" minLength={6} required />
                <Button type="submit" loading={busy}>{t.login}</Button>
                <button type="button" className={s.authSwitch} onClick={() => go('name')}>
                  {t.newHere} <strong>{t.signupLink}</strong>
                </button>
                <button type="button" className={cx(s.authSwitch, s.authForgot)} onClick={() => go('forgot')}>{t.forgotLink}</button>
              </>
            )}

            {step === 'forgot' && (
              <>
                <Field label={t.email} hideLabel placeholder={t.email} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" autoFocus required />
                <Button type="submit" loading={busy}>{t.sendLink}</Button>
                <div className={s.authNav}>
                  <button type="button" className={s.authBack} onClick={back}>
                    <ChevronLeft size={20} strokeWidth={2.75} aria-hidden /> {t.back}
                  </button>
                </div>
              </>
            )}

            {step === 'reset' && (
              <>
                <Field label={t.newPassword} hideLabel placeholder={t.newPassword} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={6} autoFocus required />
                <Button type="submit" loading={busy}>{t.savePassword}</Button>
              </>
            )}

            {step === 'name' && (
              <>
                <Field label={t.name} hideLabel placeholder={t.namePlaceholder} value={name} onChange={e => setName(e.target.value)} maxLength={20} autoComplete="given-name" autoFocus required />
                <Button type="submit" disabled={!name.trim()}>{t.next}</Button>
              </>
            )}

            {step === 'learn' && (
              <div role="radiogroup" aria-label={t.learnQ}>
                <LearningButtons value={learning} onChange={pick} />
              </div>
            )}

            {step === 'account' && (
              <>
                <Field label={t.email} hideLabel placeholder={t.email} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" autoFocus required />
                <Field label={t.password} hideLabel placeholder={t.password} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={6} required />
                <Button type="submit" loading={busy}>{t.letsGo}</Button>
              </>
            )}

            {signupIndex >= 0 && (
              <div className={s.authNav}>
                <button type="button" className={s.authBack} onClick={back}>
                  <ChevronLeft size={20} strokeWidth={2.75} aria-hidden /> {t.back}
                </button>
                <span className={s.authDots} role="img" aria-label={t.step(signupIndex + 1, SIGNUP.length)}>
                  {SIGNUP.map((st, i) => <span key={st} data-on={i <= signupIndex || undefined} />)}
                </span>
              </div>
            )}
          </motion.form>
        </AnimatePresence>
      </div>
    </Screen>
  )
}
