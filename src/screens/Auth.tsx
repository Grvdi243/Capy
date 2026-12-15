// Inscription / connexion
import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { useApp, useAction } from '../app/context'
import { signIn, signUp } from '../lib/supabase'
import type { Learning } from '../lib/types'
import { Button, Field, LangSwitch, Screen, Spacer } from '../components/ui'
import { Flag } from '../components/Flag'
import s from './screens.module.css'

export function LearningChoice({ value, onChange }: { value: Learning | null; onChange: (l: Learning) => void }) {
  const { t } = useApp()
  return (
    <div className={s.form} role="radiogroup" aria-label={t.learnQ}>
      <p className={s.question}>{t.learnQ}</p>
      <div className={s.row}>
        {(['lingala', 'espagnol'] as const).map(l => (
          <Button key={l} type="button" variant="secondary" selected={value === l} role="radio" aria-checked={value === l} onClick={() => onChange(l)}>
            <Flag of={l} /> {t[l]}
          </Button>
        ))}
      </div>
    </div>
  )
}

export function AuthScreen() {
  const { t, toast, afterLogin, learningChoice } = useApp()
  const { busy, run } = useAction()
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [learning, setLearning] = useState<Learning | null>(null)

  const pick = (l: Learning) => { setLearning(l); learningChoice(l) }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      if (mode === 'signup') {
        if (!learning) throw new Error(t.learnQ)
        localStorage.setItem('pending_profile', JSON.stringify({ name: name.trim(), learning }))
        const hasSession = await signUp(email.trim(), password)
        if (!hasSession) { setMode('login'); toast(t.checkMail); return }
      } else {
        await signIn(email.trim(), password)
      }
      await afterLogin()
    })
  }

  return (
    <Screen>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><LangSwitch /></div>
      <div className={s.hero}>
        <h1 className={s.heroTitle}>
          <motion.span initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}>Mboté</motion.span>
          <motion.span initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20, delay: .1 }}>¡Hola!</motion.span>
        </h1>
        <p className={s.heroText}>{t.welcome}</p>
      </div>
      <form className={s.form} onSubmit={submit}>
        {mode === 'signup' && (
          <>
            <Field label={t.name} value={name} onChange={e => setName(e.target.value)} maxLength={20} autoComplete="given-name" required />
            <LearningChoice value={learning} onChange={pick} />
          </>
        )}
        <Field label={t.email} type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
        <Field
          label={t.password} type="password" value={password} onChange={e => setPassword(e.target.value)}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required
        />
        <Button type="submit" loading={busy}>{mode === 'signup' ? t.signup : t.login}</Button>
      </form>
      <Button variant="ghost" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
        {mode === 'signup' ? t.haveAccount : t.noAccount}
      </Button>
      <Spacer />
    </Screen>
  )
}
