// Composants de base, partagés par tous les écrans
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useId } from 'react'
import { motion } from 'motion/react'
import { Coins, Languages } from 'lucide-react'
import { useApp } from '../app/context'
import s from './ui.module.css'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

// Un écran : entre par la droite, sort vers la gauche (navigation vers l'avant)
export function Screen({ children, centered, className }: { children: ReactNode; centered?: boolean; className?: string }) {
  return (
    <motion.main
      className={cx(s.screen, centered && s.centered, className)}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0, transition: { duration: .28, ease: [.2, .8, .2, 1] } }}
      exit={{ opacity: 0, x: -24, transition: { duration: .18, ease: 'easeIn' } }}
    >
      {children}
    </motion.main>
  )
}

export const Spacer = () => <div className={s.spacer} />

export function Brand() {
  return <h1 className={s.brand}>Mboté <span>¡Hola!</span></h1>
}

export function LangButton() {
  const { lang, setLang } = useApp()
  const other = lang === 'fr' ? 'es' : 'fr'
  return (
    <button className={s.pill} onClick={() => setLang(other)} aria-label={other === 'es' ? 'Español' : 'Français'}>
      <Languages size={18} aria-hidden /> {other.toUpperCase()}
    </button>
  )
}

export function CoinsPill({ coins }: { coins: number }) {
  return (
    <span className={cx(s.pill, s.coins)}>
      <Coins size={18} aria-hidden /> {coins}
    </span>
  )
}

export function TopBar({ coins, title = true }: { coins?: number; title?: boolean }) {
  return (
    <header className={s.topbar}>
      {title && <Brand />}
      <div className={s.topbarEnd}>
        {coins !== undefined && <CoinsPill coins={coins} />}
        <LangButton />
      </div>
    </header>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  loading?: boolean
  selected?: boolean
}
export function Button({ variant = 'primary', loading, selected, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      className={cx(s.btn, s[variant], selected && s.selected, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-pressed={selected}
      {...rest}
    >
      {loading ? <span className={s.spinner} aria-hidden /> : children}
    </button>
  )
}

export function Field({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const id = useId()
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{label}</label>
      <input id={id} className={cx(s.input, className)} {...rest} />
    </div>
  )
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx(s.card, className)}>{children}</section>
}

export function Toast({ message }: { message: string }) {
  return (
    <motion.div
      className={s.toast}
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 30, x: '-50%' }}
      animate={{ opacity: 1, y: 0, x: '-50%' }}
      exit={{ opacity: 0, y: 30, x: '-50%', transition: { duration: .18 } }}
    >
      {message}
    </motion.div>
  )
}
