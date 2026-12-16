// Composants de base, partagés par tous les écrans
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, BellOff, LogOut, Menu, Volume2, VolumeX, X } from 'lucide-react'
import { musicEnabled, setMusicEnabled } from '../../js/music.js'
import { playSfx, setSfxEnabled, sfxEnabled } from '../../js/sfx.js'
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
  return <span className={s.brand}>Ca<span>py</span></span>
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

// Une fois connecté, le menu (en haut à gauche) remplace le choix de langue de la barre
export function TopBar({ coins }: { coins?: number }) {
  const { t, state } = useApp()
  const [open, setOpen] = useState(false)
  const withMenu = Boolean(state)
  return (
    <header className={s.topbar}>
      {withMenu && (
        <IconButton label={t.menu} aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={22} strokeWidth={2.75} />
        </IconButton>
      )}
      <div className={s.topbarEnd}>
        {coins !== undefined && <Coins coins={coins} label={t.coins} />}
        {!withMenu && <LangSwitch />}
      </div>
      {withMenu && <SideMenu open={open} onClose={() => setOpen(false)} />}
    </header>
  )
}

// Menu latéral : glisse depuis la gauche, par-dessus l'écran (portail : hors des transformations de l'écran)
function SideMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, state, logout } = useApp()
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    closeBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="menu" className={s.menuLayer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className={s.backdrop} onClick={onClose} />
          <motion.nav
            className={s.drawer} role="dialog" aria-modal="true" aria-label={t.menu}
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <div className={s.drawerHead}>
              <Brand />
              <IconButton ref={closeBtn} label={t.close} onClick={onClose}><X size={22} strokeWidth={2.75} /></IconButton>
            </div>
            {state?.me && <p className={s.drawerHello}>{t.hello(state.me.name)}</p>}
            <div className={s.drawerRow}>
              <span>{t.language}</span>
              <LangSwitch />
            </div>
            <MusicRow />
            <SfxRow />
            <div className={s.spacer} />
            <button className={s.drawerItem} onClick={() => { onClose(); logout() }}>
              <LogOut size={20} strokeWidth={2.5} aria-hidden /> {t.logout}
            </button>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

// Musique d'ambiance (js/music.js) : haut-parleur = elle joue, barré = coupée (choix mémorisé)
function MusicRow() {
  const { t } = useApp()
  const [on, setOn] = useState(musicEnabled)
  const toggle = () => { setMusicEnabled(!on); setOn(!on) }
  return (
    <div className={s.drawerRow}>
      <span>{t.music}</span>
      <IconButton label={on ? t.musicOff : t.musicOn} aria-pressed={!on} className={cx(!on && s.musicOff)} onClick={toggle}>
        {on ? <Volume2 size={22} strokeWidth={2.5} /> : <VolumeX size={22} strokeWidth={2.5} />}
      </IconButton>
    </div>
  )
}

// Bruitages (js/sfx.js) : cloche = actifs, barrée = coupés (choix mémorisé, indépendant de la musique)
function SfxRow() {
  const { t } = useApp()
  const [on, setOn] = useState(sfxEnabled)
  const toggle = () => { setSfxEnabled(!on); setOn(!on); if (!on) playSfx('good') }
  return (
    <div className={s.drawerRow}>
      <span>{t.sfx}</span>
      <IconButton label={on ? t.sfxOff : t.sfxOn} aria-pressed={!on} className={cx(!on && s.musicOff)} onClick={toggle}>
        {on ? <Bell size={22} strokeWidth={2.5} /> : <BellOff size={22} strokeWidth={2.5} />}
      </IconButton>
    </div>
  )
}

type BtnProps =ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost'
  loading?: boolean
  selected?: boolean
}
// Petit « toc » de papier à chaque bouton (bruitage discret, js/sfx.js)
const withTap = <E,>(onClick?: (e: E) => void) => (e: E) => { playSfx('tap'); onClick?.(e) }

export function Button({ variant = 'primary', loading, selected, className, children, disabled, onClick, ...rest }: BtnProps) {
  return (
    <button
      className={cx(s.btn, s[variant], selected && s.selected, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={withTap(onClick)}
      {...rest}
    >
      {loading ? <span className={s.spinner} aria-hidden /> : children}
    </button>
  )
}

export function IconButton({ label, className, children, ref, onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button ref={ref} className={cx(s.iconBtn, className)} aria-label={label} title={label} onClick={withTap(onClick)} {...rest}>
      {children}
    </button>
  )
}

// hideLabel : l'étiquette reste lue par VoiceOver mais n'est pas affichée (la question est ailleurs, ex. bulle)
export function Field({ label, hideLabel, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hideLabel?: boolean }) {
  const id = useId()
  return (
    <div className={s.field}>
      <label className={hideLabel ? s.srOnly : s.label} htmlFor={id}>{label}</label>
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
