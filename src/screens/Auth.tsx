// Inscription / connexion
import { useState, type FormEvent } from 'react'
import { useApp, useAction } from '../app/context'
import { signIn, signUp } from '../lib/supabase'
import type { Learning } from '../lib/types'
import { Button, Field, Screen, Spacer, TopBar } from '../components/ui'
import s from './screens.module.css'

export function LearningChoice({ value, onChange }: { value: Learning | null; onChange: (l: Learning) => void }) {
  const { t } = useApp()
  return (
    <>
      <p className={s.question}>{t.learnQ}</p>
      <div className={s.row}>
        <Button type="button" variant="secondary" selected={value === 'lingala'} onClick={() => onChange('lingala')}>
          <span className={s.flag} aria-hidden>🇨🇩</span> {t.lingala}
        </Button>
        <Button type="button" variant="secondary" selected={value === 'espagnol'} onClick={() => onChange('espagnol')}>
          <span className={s.flag} aria-hidden>🇪🇸</span> {t.espagnol}
        </Button>
      </div>
    </>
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
      <TopBar title={false} />
      <Spacer />
      <div className={s.hero}>
        <h1 className={s.heroTitle}>Mboté <span>¡Hola!</span></h1>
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
