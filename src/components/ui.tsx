// Composants de base, partagés par tous les écrans
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref, useId, useState } from 'react'
import { CapyLogo } from './Logo'
import { fr } from '../lib/typo'
import { LeaveSheet } from './LeaveSheet'
import { DeleteSheet } from './DeleteSheet'
import { UsageSheet } from './UsageSheet'
import { NamePetSheet } from './NamePet'
import { SideMenu } from './SideMenu'
import { motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, Eye, EyeOff, Menu, Store } from 'lucide-react'
import { playSfx } from '../../js/sfx.js'
import { useApp } from '../app/context'
import { ajuste } from '../lib/ajuste'
import { EASE_OUT } from '../lib/mouvement'
import s from './ui.module.css'

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

// Le nouvel écran est déjà lisible en entrant. La sortie reste courte car AnimatePresence
// attend la libération de la scène précédente avant de monter la suivante.
const course = () => Math.min(160, Math.round(window.innerWidth / 3))
const slide = {
  enter: (dir: number) => ({
    opacity: dir ? .62 : 0, x: course() * dir, scale: dir ? .965 : 1,
  }),
  center: (dir: number) => ({
    opacity: 1, x: 0, scale: 1,
    transition: { duration: dir ? .42 : .16, ease: [.22, .72, .2, 1] as const, opacity: { duration: .16 } },
  }),
  exit: (dir: number | 'tuile') => dir === 'tuile'
    ? { opacity: 0, x: 0, scale: 1, transition: { delay: .33, duration: .13 } }
    : { opacity: 0, x: -course() * dir * .4, scale: dir ? .95 : 1, transition: { duration: .12, ease: EASE_OUT } },
}
// palmes : motif signature dans un coin, sur les pages calmes seulement (jamais derrière un exercice)
// deja : il prend la suite d'un autre au même endroit (la leçon et sa fin), sans arriver en glissant
export function Screen({ children, className, palmes, deja }: { children: ReactNode; className?: string; palmes?: 'haut' | 'bas'; deja?: boolean }) {
  const { navDir, view } = useApp()
  const calme = useReducedMotion() // mouvements réduits : un fondu, sans glisser (App.tsx fait pareil pour la sortie)
  return (
    <motion.main ref={ajuste} inert={!deja && view?.kind === 'lesson' && !!view.depart} className={cx(s.screen, className)} data-palmes={palmes} custom={calme ? 0 : navDir} variants={slide} initial={deja ? 'center' : 'enter'} animate="center" exit="exit">
      {children}
    </motion.main>
  )
}

export const Spacer = () => <div className={s.spacer} />

export function Brand() {
  return <CapyLogo className={s.brand} logo /> // l'ouverture y pose le mot (Splash.tsx)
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
// onBack : une flèche de retour à la place du menu, tout tient sur une ligne (boutique)
export function TopBar({ coins, title, onBack }: { coins?: number; title?: string; onBack?: () => void }) {
  const { t, state, screen, view, setView } = useApp()
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false) // fiche « Se délier »
  const [aiding, setAiding] = useState(false) // fiche « Aider Capy »
  const [deleting, setDeleting] = useState(false) // fiche « Supprimer mon compte »
  const [naming, setNaming] = useState(false) // changer le nom de son animal
  const from = view?.kind === 'spy' ? { ...view, write: false } : view ?? undefined // au retour, la feuille ne se rouvre pas
  const openShop = () => setView({ kind: 'shop', from })
  const withMenu = Boolean(state) && screen !== 'auth' // juste après la déconnexion, l'état n'est pas encore vidé
  return (
    <header className={s.topbar}>
      {onBack && <IconButton label={t.back} onClick={onBack}><ChevronLeft size={24} strokeWidth={2.75} /></IconButton>}
      {withMenu && !onBack && (
        <IconButton label={t.menu} aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={22} strokeWidth={2.75} />
        </IconButton>
      )}
      {title && <h1 className={s.topbarTitle}>{title}</h1>}
      <div className={s.topbarEnd}>
        {coins !== undefined && <Coins coins={coins} label={t.coins} openLabel={t.shop} onOpen={view?.kind === 'shop' ? undefined : openShop} />}
        {!withMenu && <LangSwitch />}
      </div>
      {withMenu && <SideMenu open={open} onClose={() => setOpen(false)} onLeave={() => setLeaving(true)} onDelete={() => setDeleting(true)} onRename={() => setNaming(true)} onUsage={() => setAiding(true)} />}
      {withMenu && <UsageSheet open={aiding} onClose={() => setAiding(false)} />}
      {withMenu && <LeaveSheet open={leaving} onClose={() => setLeaving(false)} />}
      {withMenu && <DeleteSheet open={deleting} onClose={() => setDeleting(false)} />}
      {withMenu && state?.my_pet && <NamePetSheet open={naming} pet={state.my_pet} onClose={() => setNaming(false)} />}
    </header>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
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
  const bas = useReducedMotion() ? 0 : 30
  return (
    <motion.div
      className={s.toast}
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: bas, x: '-50%' }}
      animate={{ opacity: 1, y: 0, x: '-50%' }}
      exit={{ opacity: 0, y: bas, x: '-50%', transition: { duration: .18, ease: EASE_OUT } }}
    >
      {fr(message)}
    </motion.div>
  )
}
