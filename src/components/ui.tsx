// Composants de base, partagés par tous les écrans
import { type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type Ref, useEffect, useId, useRef, useState } from 'react'
import { CapyLogo } from './Logo'
import { LeaveSheet } from './LeaveSheet'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, BellOff, Eye, EyeOff, LogOut, Menu, MessageCircleHeart, MessageCircleOff, Store, UserMinus, Volume2, VolumeX, X } from 'lucide-react'
import { disablePush, enablePush, needsInstall, pushDenied, pushEnabled, pushSupported } from '../lib/push'
import { musicEnabled, musicVolume, setMusicEnabled, setMusicVolume } from '../../js/music.js'
import { playSfx, setSfxEnabled, setSfxVolume, sfxEnabled, sfxVolume } from '../../js/sfx.js'
import { useApp } from '../app/context'
import { getTheme, setTheme, THEMES } from '../lib/theme'
import s from './ui.module.css'

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

// Un écran : en avançant, il entre par la droite et sort par la gauche ; en revenant, l'inverse (navDir)
const slide = {
  enter: (dir: number) => ({ opacity: 0, x: 28 * dir }),
  center: { opacity: 1, x: 0, transition: { duration: .3, ease: [.2, .8, .2, 1] as const } },
  exit: (dir: number) => ({ opacity: 0, x: -28 * dir, transition: { duration: .18, ease: 'easeIn' as const } }),
}
// palmes : motif signature dans un coin, sur les pages calmes seulement (jamais derrière un exercice)
export function Screen({ children, className, palmes }: { children: ReactNode; className?: string; palmes?: 'haut' | 'bas' }) {
  const { navDir } = useApp()
  return (
    <motion.main className={cx(s.screen, className)} data-palmes={palmes} custom={navDir} variants={slide} initial="enter" animate="center" exit="exit">
      {children}
    </motion.main>
  )
}

export const Spacer = () => <div className={s.spacer} />

export function Brand() {
  return <CapyLogo className={s.brand} />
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

// onOpen : toucher ses pièces ouvre la boutique
export function Coins({ coins, label, openLabel, onOpen }: { coins: number; label: string; openLabel?: string; onOpen?: () => void }) {
  const inside = <><span className={s.coinDot}><CoinIcon /></span>{coins}</>
  if (!onOpen) return <span className={s.coins} aria-label={`${coins} ${label}`}>{inside}</span>
  return (
    <button className={cx(s.coins, s.coinsBtn)} aria-label={`${coins} ${label}. ${openLabel}`} onClick={() => { playSfx('tap'); onOpen() }}>
      {inside}<Store size={18} strokeWidth={2.5} aria-hidden />
    </button>
  )
}

// Une fois connecté, le menu (en haut à gauche) remplace le choix de langue de la barre
// title : le titre de l'écran sur la ligne du menu (gagne une ligne)
export function TopBar({ coins, title }: { coins?: number; title?: string }) {
  const { t, state, screen, view, setView } = useApp()
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false) // fiche « Se délier »
  const from = view?.kind === 'games' || view?.kind === 'spy' || view?.kind === 'pet' ? view.kind : undefined
  const openShop = () => setView({ kind: 'shop', from })
  const withMenu = Boolean(state) && screen !== 'auth' // juste après la déconnexion, l'état n'est pas encore vidé
  return (
    <header className={s.topbar}>
      {withMenu && (
        <IconButton label={t.menu} aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={22} strokeWidth={2.75} />
        </IconButton>
      )}
      {title && <h1 className={s.topbarTitle}>{title}</h1>}
      <div className={s.topbarEnd}>
        {coins !== undefined && <Coins coins={coins} label={t.coins} openLabel={t.shop} onOpen={view?.kind === 'shop' ? undefined : openShop} />}
        {!withMenu && <LangSwitch />}
      </div>
      {withMenu && <SideMenu open={open} onClose={() => setOpen(false)} onLeave={() => setLeaving(true)} />}
      {withMenu && <LeaveSheet open={leaving} onClose={() => setLeaving(false)} />}
    </header>
  )
}

// Menu latéral : glisse depuis la gauche, par-dessus l'écran (portail : hors des transformations de l'écran)
function SideMenu({ open, onClose, onLeave }: { open: boolean; onClose: () => void; onLeave: () => void }) {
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
            <ThemeRow />
            <MusicRow />
            <SfxRow />
            <NotifyRow />
            <div className={s.spacer} />
            {state?.partner && (
              <button className={s.drawerItem} onClick={() => { onClose(); onLeave() }}>
                <UserMinus size={20} strokeWidth={2.5} aria-hidden /> {t.leave(state.partner.name)}
              </button>
            )}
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

// Thème de couleur : une pastille par thème (papier + encre principale, data-swatch
// dans global.css) ; celle choisie est enfoncée, comme un autocollant pressé.
function ThemeRow() {
  const { t } = useApp()
  const [theme, setCurrent] = useState(getTheme)
  return (
    <div className={cx(s.drawerRow, s.volumeRow)}>
      <div className={s.volumeHead}>
        <span>{t.theme}</span>
        <span className={s.themeName}>{t.themeNames[theme]}</span>
      </div>
      <div className={s.swatches} role="group" aria-label={t.theme}>
        {THEMES.map(id => (
          <button
            key={id} type="button" data-swatch={id} aria-label={t.themeNames[id]} aria-pressed={theme === id}
            className={s.swatch}
            onClick={() => { if (id === theme) return; playSfx('tap'); setTheme(id); setCurrent(id) }}
          />
        ))}
      </div>
    </div>
  )
}

// Un réglage de son : bouton couper / remettre, et curseur de volume (tous deux mémorisés).
// Le curseur reste utilisable son coupé, mais grisé ; le bouton dit l'état (barré = coupé).
function VolumeRow({ label, on, volume, onToggle, onVolume, offLabel, onLabel, icon, iconOff }: {
  label: string; on: boolean; volume: number; onToggle: () => void; onVolume: (v: number) => void
  offLabel: string; onLabel: string; icon: ReactNode; iconOff: ReactNode
}) {
  const { t } = useApp()
  return (
    <div className={cx(s.drawerRow, s.volumeRow)}>
      <div className={s.volumeHead}>
        <span>{label}</span>
        <IconButton label={on ? offLabel : onLabel} aria-pressed={!on} className={cx(!on && s.musicOff)} onClick={onToggle}>
          {on ? icon : iconOff}
        </IconButton>
      </div>
      <input
        type="range" min={0} max={100} step={5} value={Math.round(volume * 100)}
        className={cx(s.slider, !on && s.sliderOff)} aria-label={`${label} : ${t.volume}`}
        style={{ '--fill': `${Math.round(volume * 100)}%` } as CSSProperties}
        onChange={e => onVolume(Number(e.target.value) / 100)}
      />
    </div>
  )
}

// Musique d'ambiance (js/music.js) : haut-parleur = elle joue, barré = coupée
function MusicRow() {
  const { t } = useApp()
  const [on, setOn] = useState(musicEnabled)
  const [vol, setVol] = useState(musicVolume)
  return (
    <VolumeRow
      label={t.music} on={on} volume={vol} offLabel={t.musicOff} onLabel={t.musicOn}
      icon={<Volume2 size={22} strokeWidth={2.5} />} iconOff={<VolumeX size={22} strokeWidth={2.5} />}
      onToggle={() => { setMusicEnabled(!on); setOn(!on) }}
      onVolume={v => { setMusicVolume(v); setVol(v) }}
    />
  )
}

// Bruitages (js/sfx.js) : cloche = actifs, barrée = coupés (indépendant de la musique).
// En bougeant le curseur, un petit carillon fait entendre le nouveau niveau.
function SfxRow() {
  const { t } = useApp()
  const [on, setOn] = useState(sfxEnabled)
  const [vol, setVol] = useState(sfxVolume)
  return (
    <VolumeRow
      label={t.sfx} on={on} volume={vol} offLabel={t.sfxOff} onLabel={t.sfxOn}
      icon={<Bell size={22} strokeWidth={2.5} />} iconOff={<BellOff size={22} strokeWidth={2.5} />}
      onToggle={() => { setSfxEnabled(!on); setOn(!on); if (!on) playSfx('good') }}
      onVolume={v => { setSfxVolume(v); setVol(v); playSfx('tile', { every: 0.15 }) }}
    />
  )
}

// Notifications (src/lib/push.ts) : interrupteur de cet appareil. Sur iPhone dans Safari, l'explication
// pour ajouter Capy à l'écran d'accueil (seul moyen d'avoir les notifications sur iOS).
function NotifyRow() {
  const { t, lang, fail } = useApp()
  const [on, setOn] = useState(pushEnabled)
  const [busy, setBusy] = useState(false)
  const [denied, setDenied] = useState(pushDenied)
  const hint = needsInstall() ? t.notifyInstall : !pushSupported() ? t.notifyUnsupported : denied ? t.notifyDenied : null
  const toggle = () => {
    if (busy) return
    setBusy(true)
    const done = on ? disablePush().then(() => false) : enablePush(lang) // permission demandée tout de suite (geste)
    done.then(v => { setOn(v); setDenied(pushDenied()) }, fail).finally(() => setBusy(false))
  }
  return (
    <div className={cx(s.drawerRow, s.volumeRow)}>
      <div className={s.volumeHead}>
        <span>{t.notify}</span>
        {!hint && (
          <IconButton label={on ? t.notifyOff : t.notifyOn} aria-pressed={on} className={cx(!on && s.musicOff)} onClick={toggle} disabled={busy}>
            {on ? <MessageCircleHeart size={22} strokeWidth={2.5} /> : <MessageCircleOff size={22} strokeWidth={2.5} />}
          </IconButton>
        )}
      </div>
      {hint && <p className={s.drawerHint}>{hint}</p>}
    </div>
  )
}

type BtnProps =ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger'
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
// Un mot de passe (type="password") a un œil à droite pour voir ce qu'on tape
export function Field({ label, hideLabel, className, type, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hideLabel?: boolean }) {
  const { t } = useApp()
  const id = useId()
  const [shown, setShown] = useState(false)
  const secret = type === 'password'
  return (
    <div className={s.field}>
      <label className={hideLabel ? s.srOnly : s.label} htmlFor={id}>{label}</label>
      {secret ? (
        <div className={s.inputWrap}>
          <input id={id} type={shown ? 'text' : 'password'} className={cx(s.input, s.inputSecret, className)} {...rest} />
          <button
            type="button" className={s.eye} aria-controls={id} aria-pressed={shown}
            aria-label={shown ? t.hidePassword : t.showPassword} title={shown ? t.hidePassword : t.showPassword}
            onPointerDown={e => e.preventDefault()} // le champ garde le focus (et le clavier reste ouvert)
            onClick={() => setShown(v => !v)}
          >
            {shown ? <EyeOff size={22} strokeWidth={2.5} aria-hidden /> : <Eye size={22} strokeWidth={2.5} aria-hidden />}
          </button>
        </div>
      ) : (
        <input id={id} type={type} className={cx(s.input, className)} {...rest} />
      )}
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
