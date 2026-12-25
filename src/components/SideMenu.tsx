// Menu latéral : une feuille qui glisse depuis la gauche, par-dessus l'écran (portail : hors des transformations
// de l'écran). En haut, qui on est (son animal devant son pagne) ; au milieu, une seule carte de réglages, une
// ligne par réglage, avec de vrais interrupteurs ; en bas, ce qui fait partir (se délier, se déconnecter).
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, MotionConfig, type Variants } from 'motion/react'
import { Bell, Check, Download, Footprints, Languages, LogOut, Music, Palette, Pencil, UserMinus, Volume2, X, type LucideIcon } from 'lucide-react'
import { useApp } from '../app/context'
import { animalOf, statusKey } from '../lib/game'
import { disablePush, enablePush, needsInstall, pushDenied, pushEnabled, pushSupported } from '../lib/push'
import { installer, useLigneInstaller } from '../lib/installer'
import { coupeUsage, useAccords } from '../lib/usage'
import { useRetour } from '../lib/retour'
import { ajuste } from '../lib/ajuste'
import { APPARENCES, getApparence, getTheme, setApparence, setTheme, THEMES } from '../lib/theme'
import { musicEnabled, musicVolume, setMusicEnabled, setMusicVolume } from '../../js/music.js'
import { playSfx, setSfxEnabled, setSfxVolume, sfxEnabled, sfxVolume } from '../../js/sfx.js'
import { FICHE } from '../../js/retour.js'
import { COULEURS, lookDe } from '../../js/compagnons.js'
import { CapyLogo } from './Logo'
import { Pagne } from './Pagne'
import { PrivacyLink } from './Privacy'
import { IconButton, LangSwitch, cx } from './ui'
import { portrait } from './Welcome'
import s from './SideMenu.module.css'

// La feuille arrive, puis son contenu, une ligne après l'autre
const feuille: Variants = {
  ferme: { x: '-102%', transition: { type: 'spring', stiffness: 420, damping: 42 } },
  ouvert: { x: 0, transition: { type: 'spring', stiffness: 360, damping: 34, delayChildren: .08, staggerChildren: .035 } },
}
const ligne: Variants = {
  ferme: { opacity: 0, x: -22 },
  ouvert: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 420, damping: 30 } },
}
const animal: Variants = {
  ferme: { y: '70%' },
  ouvert: { y: 0, transition: { type: 'spring', stiffness: 300, damping: 15, delay: .2 } },
}

export function SideMenu({ open, onClose, onLeave, onDelete, onRename, onUsage }: { open: boolean; onClose: () => void; onLeave: () => void; onDelete: () => void; onRename: () => void; onUsage: () => void }) {
  const { t, state, logout } = useApp()
  const closeBtn = useRef<HTMLButtonElement>(null)
  useRetour(open, onClose, FICHE)
  useEffect(() => { if (open) closeBtn.current?.focus() }, [open])
  const pet = state?.my_pet?.look ? state.my_pet : null
  const teinte = pet && COULEURS[animalOf(pet)]

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div key="menu" className={s.layer} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className={s.backdrop} onClick={onClose} />
            <motion.nav ref={ajuste} className={s.drawer} role="dialog" aria-modal="true" aria-label={t.menu} variants={feuille} initial="ferme" animate="ouvert" exit="ferme">
              <header className={s.head}>
                <div className={s.headBar}>
                  <CapyLogo className={s.logo} />
                  <IconButton ref={closeBtn} label={t.close} onClick={onClose}><X size={22} strokeWidth={2.75} /></IconButton>
                </div>
                {state?.me && (
                  <div className={s.who}>
                    {pet && teinte && (
                      <span className={s.medal} style={{ background: teinte.fond }} aria-hidden>
                        <Pagne clair={teinte.clair} sombre={teinte.sombre} className={s.medalPagne} />
                        <motion.img src={portrait(lookDe(pet.species, pet.look))} alt="" draggable={false} variants={animal} />
                      </span>
                    )}
                    <div className={s.whoText}>
                      <p className={s.hello}>{t.hello(state.me.name)}</p>
                      {pet?.name && <p className={s.petName}>{pet.illness ? t.illnessStatus(pet.illness.kind, pet.name) : `${pet.name} ${t.status[statusKey(pet)]}`}</p>}
                      {pet && <button className={s.rename} onClick={() => { playSfx('tap'); onClose(); onRename() }}><Pencil size={15} strokeWidth={2.75} aria-hidden /> {t.nameEdit}</button>}
                    </div>
                  </div>
                )}
              </header>

              <div className={s.settings}>
                <InstallRow />
                <Row icon={Languages} label={t.language} end={<LangSwitch />} />
                <ThemeRow />
                <MusicRow />
                <SfxRow />
                <NotifyRow />
                <UsageRow onAsk={() => { onClose(); onUsage() }} />
              </div>

              <motion.div className={s.leave} variants={ligne}>
                {state?.partner && (
                  <button className={cx(s.link, s.linkDanger)} onClick={() => { playSfx('tap'); onClose(); onLeave() }}>
                    <UserMinus size={20} strokeWidth={2.5} aria-hidden /> {t.leave(state.partner.name)}
                  </button>
                )}
                <button className={s.link} onClick={() => { playSfx('tap'); onClose(); logout() }}>
                  <LogOut size={20} strokeWidth={2.5} aria-hidden /> {t.logout}
                </button>
                <div className={s.pied}>
                  <PrivacyLink />
                  <button onClick={() => { playSfx('tap'); onClose(); onDelete() }}>{t.deleteLink}</button>
                </div>
              </motion.div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  )
}

// Une ligne de réglage : icône, nom, et à droite ce qui le change ; dessous, ce qui le précise (volume, explication)
function Row({ icon: Icon, label, end, children, install }: { icon: LucideIcon; label: string; end?: ReactNode; children?: ReactNode; install?: boolean }) {
  return (
    <motion.div className={s.row} data-install={install} variants={ligne}>
      <div className={s.rowHead}>
        <Icon size={21} strokeWidth={2.4} className={s.rowIcon} aria-hidden />
        <span className={s.rowLabel}>{label}</span>
        {end}
      </div>
      {children}
    </motion.div>
  )
}

/** Interrupteur : à droite et coloré = allumé. label dit ce que le toucher va faire. */
function Switch({ on, label, onToggle, disabled }: { on: boolean; label: string; onToggle: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx(s.switch, on && s.switchOn)} disabled={disabled} onClick={() => { playSfx('tap'); onToggle() }}>
      <span className={s.knob}>{on && <Check size={14} strokeWidth={4} aria-hidden />}</span>
    </button>
  )
}

// Android : mettre Capy sur l'écran d'accueil (src/lib/installer.ts). Le navigateur ne sait pas faire : on explique.
function InstallRow() {
  const { t, fail } = useApp()
  const ligne = useLigneInstaller()
  if (!ligne) return null
  return (
    <Row install icon={Download} label={t.install} end={ligne === 'bouton' && (
      <button type="button" className={s.go} aria-label={t.install} onClick={() => { playSfx('tap'); installer().catch(fail) }}>{t.installGo}</button>
    )}>
      {ligne === 'consigne' && <p className={s.hint}>{t.installHow}</p>}
    </Row>
  )
}

// Clair, sombre ou comme le téléphone, puis le thème de couleur : trois petites cartes (l'encre au-dessus, le papier dessous, data-swatch dans global.css)
function ThemeRow() {
  const { t } = useApp()
  const [theme, setCurrent] = useState(getTheme)
  const [apparence, setMode] = useState(getApparence)
  const modes = (
    <div className={s.modes} role="group" aria-label={t.apparence}>
      {APPARENCES.map(a => (
        <button key={a} type="button" aria-pressed={apparence === a} aria-label={a === 'auto' ? t.apparenceAuto : undefined}
          onClick={() => { if (a === apparence) return; playSfx('tap'); setApparence(a); setMode(a) }}>{t.apparences[a]}</button>
      ))}
    </div>
  )
  return (
    <Row icon={Palette} label={t.theme} end={modes}>
      <div className={s.themes} role="group" aria-label={t.theme}>
        {THEMES.map(id => (
          <button key={id} type="button" aria-pressed={theme === id} className={s.theme}
            onClick={() => { if (id === theme) return; playSfx('tap'); setTheme(id); setCurrent(id) }}>
            <span className={s.themeCard} data-swatch={id}>{theme === id && <span className={s.themeCheck}><Check size={13} strokeWidth={4} aria-hidden /></span>}</span>
            {t.themeNames[id]}
          </button>
        ))}
      </div>
    </Row>
  )
}

// Un réglage de son : interrupteur, et curseur de volume tant qu'il est allumé (tous deux mémorisés)
function VolumeRow({ icon, label, on, volume, onToggle, onVolume, offLabel, onLabel }: {
  icon: LucideIcon; label: string; on: boolean; volume: number; onToggle: () => void; onVolume: (v: number) => void; offLabel: string; onLabel: string
}) {
  const { t } = useApp()
  return (
    <Row icon={icon} label={label} end={<Switch on={on} label={on ? offLabel : onLabel} onToggle={onToggle} />}>
      <AnimatePresence initial={false}>
        {on && (
          <motion.div className={s.volume} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .22, ease: [.2, .8, .2, 1] }}>
            <input
              type="range" min={0} max={100} step={5} value={Math.round(volume * 100)}
              className={s.slider} aria-label={`${label} : ${t.volume}`}
              style={{ '--fill': `${Math.round(volume * 100)}%` } as CSSProperties}
              onChange={e => onVolume(Number(e.target.value) / 100)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </Row>
  )
}

// Musique d'ambiance (js/music.js)
function MusicRow() {
  const { t } = useApp()
  const [on, setOn] = useState(musicEnabled)
  const [vol, setVol] = useState(musicVolume)
  return (
    <VolumeRow
      icon={Music} label={t.music} on={on} volume={vol} offLabel={t.musicOff} onLabel={t.musicOn}
      onToggle={() => { setMusicEnabled(!on); setOn(!on) }}
      onVolume={v => { setMusicVolume(v); setVol(v) }}
    />
  )
}

// Bruitages (js/sfx.js), indépendants de la musique. En bougeant le curseur, un petit son fait entendre le niveau.
function SfxRow() {
  const { t } = useApp()
  const [on, setOn] = useState(sfxEnabled)
  const [vol, setVol] = useState(sfxVolume)
  return (
    <VolumeRow
      icon={Volume2} label={t.sfx} on={on} volume={vol} offLabel={t.sfxOff} onLabel={t.sfxOn}
      onToggle={() => { setSfxEnabled(!on); setOn(!on); if (!on) playSfx('good') }}
      onVolume={v => { setSfxVolume(v); setVol(v); playSfx('tile', { every: 0.15 }) }}
    />
  )
}

// Le suivi d'usage : changer d'avis. Allumer passe par la fiche, qui dit ce qui est noté ; couper efface tout. Rien si la base ne le connaît pas.
function UsageRow({ onAsk }: { onAsk: () => void }) {
  const { t, fail, toast } = useApp()
  const { ok } = useAccords()
  const [busy, setBusy] = useState(false)
  if (ok === undefined) return null
  const on = ok === true
  const change = () => { if (!on) { onAsk(); return } setBusy(true); coupeUsage().then(() => toast(t.usageNever), fail).finally(() => setBusy(false)) }
  return <Row icon={Footprints} label={t.usage} end={<Switch on={on} label={on ? t.usageOff : t.usageOn} onToggle={change} disabled={busy} />} />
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
    <Row icon={Bell} label={t.notify} end={!hint && <Switch on={on} label={on ? t.notifyOff : t.notifyOn} onToggle={toggle} disabled={busy} />}>
      {hint && <p className={s.hint}>{hint}</p>}
    </Row>
  )
}
