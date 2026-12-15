// Composants de base, partagés par tous les écrans
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useId } from 'react'
import { motion } from 'motion/react'
import { useApp } from '../app/context'
import s from './ui.module.css'

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

// Un écran : entre par la droite, sort vers la gauche (navigation vers l'avant)
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.main
      className={cx(s.screen, className)}
      initial={{ opacity: 0, x: 28 }}
      animate={{ opacity: 1, x: 0, transition: { duration: .3, ease: [.2, .8, .2, 1] } }}
      exit={{ opacity: 0, x: -28, transition: { duration: .18, ease: 'easeIn' } }}
    >
      {children}
    </motion.main>
  )
}

export const Spacer = () => <div className={s.spacer} />

export function Brand() {
  return <span className={s.brand}>Mboté <span>¡Hola!</span></span>
}

export function LangSwitch() {
  const { lang, setLang } = useApp()
  return (
    <div className={s.segment} role="group" aria-label="Langue · Idioma">
      <button aria-pressed={lang === 'fr'} onClick={() => setLang('fr')}>FR</button>
      <button aria-pressed={lang === 'es'} onClick={() => setLang('es')}>ES</button>
    </div>
  )
}

export function CoinIcon({ size = 14 }: { size?: number }) {
  // Un jeton : cercle + petit losange, dessiné pour l'app (pas d'emoji)
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <path d="M8 3.5 12.5 8 8 12.5 3.5 8Z" fill="currentColor" />
    </svg>
  )
}

export function Coins({ coins, label }: { coins: number; label: string }) {
  return (
    <span className={s.coins} aria-label={`${coins} ${label}`}>
      <span className={s.coinDot}><CoinIcon /></span>
      {coins}
    </span>
  )
}

export function TopBar({ coins, brand = true }: { coins?: number; brand?: boolean }) {
  const { t } = useApp()
  return (
    <header className={s.topbar}>
      {brand && <Brand />}
      <div className={s.topbarEnd}>
        {coins !== undefined && <Coins coins={coins} label={t.coins} />}
        <LangSwitch />
      </div>
    </header>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost'
  loading?: boolean
  selected?: boolean
}
export function Button({ variant = 'primary', loading, selected, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      className={cx(s.btn, s[variant], selected && s.selected, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className={s.spinner} aria-hidden /> : children}
    </button>
  )
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button className={cx(s.iconBtn, className)} aria-label={label} title={label} {...rest}>
      {children}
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
