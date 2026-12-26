// Connexion et mot de passe oublié. Le renard joue dans sa prairie (un film) et parle dans sa bulle.
// L'inscription est à part : on choisit son animal, et c'est lui qui pose les questions (Conversation.tsx).
import { useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { EASE_OUT } from '../lib/mouvement'
import { ChevronLeft } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { sendPasswordReset, signIn, updatePassword } from '../lib/supabase'
import type { Learning } from '../lib/types'
import { useRetour } from '../lib/retour'
import { ECRAN } from '../../js/retour.js'
import { playSfx } from '../../js/sfx.js'
import { Brand, Button, Field, LangSwitch, Screen, cx } from '../components/ui'
import { Welcome } from '../components/Welcome'
import { Salut } from '../components/Salut'
import { Flag } from '../components/Flag'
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
    <div className={cx(s.row, s.langues)}>
      {(['lingala', 'espagnol', 'anglais'] as const).map(l => (
        <Button key={l} type="button" variant="secondary" selected={value === l} role="radio" aria-checked={value === l} onClick={() => onChange(l)}>
          <Flag of={l} size={28} /> {t[l]}
        </Button>
      ))}
    </div>
  )
}

type Step = 'login' | 'forgot' | 'reset'
// Hauteur du panneau du bas à chaque étape (champs 57, bouton 56, ligne retour 44, écarts 10), jamais plus petite que
// son contenu : Safari ne l'agrandit pas, le champ du haut passerait sous la vague (tools/connexion_check.py).
// L'image prend le reste et grandit en douceur quand il y a moins à remplir
const PANEL_H: Record<Step, number> = { login: 284, forgot: 180, reset: 126 }

// Les étapes glissent : vers la gauche quand on avance, vers la droite quand on revient
const slide = {
  enter: (dir: number) => ({ x: 40 * dir, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: .24, ease: EASE_OUT } },
  exit: (dir: number) => ({ x: -40 * dir, opacity: 0, transition: { duration: .12, ease: EASE_OUT } }),
}

// deja : monté sous l'ouverture, déjà en place (le mot vient se poser sur son logo : Splash.tsx)
// recovery : arrivé par le lien « mot de passe oublié » (session de récupération ouverte)
export function AuthScreen({ recovery = false, deja }: { recovery?: boolean; deja?: boolean }) {
  const { t, toast, afterLogin, endRecovery, inscris } = useApp()
  const { busy, run } = useAction()
  const [step, setStep] = useState<Step>(recovery ? 'reset' : 'login')
  const [dir, setDir] = useState(1)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const film = useRef<HTMLVideoElement>(null)

  const go = (next: Step, d = 1) => { setDir(d); setStep(next) }
  const back = () => go('login', -1)
  useRetour(step === 'forgot', back, ECRAN)

  const bubble = {
    login: t.capyHello,
    forgot: t.capyForgot,
    reset: t.capyReset,
  }[step]

  const submit = (e: FormEvent) => {
    e.preventDefault()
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
      await signIn(email.trim(), password)
      localStorage.removeItem('inscription') // il a déjà un compte : ce qu'on avait commencé à répondre ici n'est pas pour lui
      await afterLogin()
    })
  }

  return (
    <Screen className={s.auth} deja={deja}>
      <header className={s.authTop}>
        <Brand />
        <LangSwitch />
      </header>

      <Welcome className={s.authStage} video={film}>
        <span className={s.authShore} aria-hidden />
        <div className={cx(h.top, s.authSay)} data-bulle>
          <AnimatePresence mode="wait" initial={false}>
            {step === 'login' ? <Salut key="salut" film={film} /> : <motion.p
              key={bubble}
              className={cx(h.bubble, s.authBubble)}
              aria-live="polite"
              initial={{ scale: .6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 18 } }}
              exit={{ scale: .85, opacity: 0, transition: { duration: .1 } }}
            >
              {bubble}
            </motion.p>}
          </AnimatePresence>
        </div>
      </Welcome>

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
                <button type="button" className={s.authSwitch} onClick={() => { playSfx('tap'); inscris() }}>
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
                <Field label={t.newPassword} hideLabel placeholder={t.newPassword} type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={8} autoFocus required />
                <Button type="submit" loading={busy}>{t.savePassword}</Button>
              </>
            )}
          </motion.form>
        </AnimatePresence>
      </div>
    </Screen>
  )
}
