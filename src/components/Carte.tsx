// La carte d'exercice : une vraie carte tirée d'un paquet (les suivantes dépassent dessous), avec un onglet
// qui dit quoi faire. Ce qu'on LIT est une carte ; ce qu'on TOUCHE est un autocollant posé à côté.
// Couleur = langue : <Recto ton="appris"> (encre du thème) pour la langue apprise, ton="connu" (bleu) pour le
// français ; <Verso> : le papier, dessous (sens, lignes d'écriture, micro).
// Mouvements : la carte se pose, « Nouveau » se retourne (le dos change avec le thème) ; juste, elle s'envole ; ratée, elle
// repart sous le paquet (elle reviendra à la fin). Ils suivent les variantes ENTRE / LA / SORT de l'écran.
// Pendant une leçon (<CartesSimples>, dans la fleur) : une carte blanche, sa consigne en haut, sans paquet ni onglet ; c'est la
// couleur de la fleur qui fête la réponse. « Nouveau » garde son dos et son retournement.
import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Volume2, type LucideIcon } from 'lucide-react'
import { fr } from '../lib/typo'
import { EASE_OUT } from '../lib/mouvement'
import { CapyLogo } from './Logo'
import { Pagne } from './Pagne'
import { IconButton, cx } from './ui'
import s from './Carte.module.css'

const SORTIE = .34 // secondes
export const ETAPE = { initial: 'entre', animate: 'la', exit: 'sort' } as const
// L'exercice qui part passe au-dessus du suivant, déjà en place (juste), ou en dessous (raté)
export const etape: Variants = {
  entre: { zIndex: 1 }, la: { zIndex: 1 },
  sort: (ok: boolean) => ({ zIndex: ok ? 2 : 0, pointerEvents: 'none', transition: { duration: SORTIE, zIndex: { duration: 0 }, pointerEvents: { duration: 0 } } }),
}
// Le fondu seulement à la fin : on voit la carte partir
const part = { duration: SORTIE, ease: [.5, 0, .8, .4] as const, opacity: { delay: SORTIE - .12, duration: .12 } }

/** Dans la fleur : l'exercice monte en place, l'ancien s'efface vite. */
export const etapeSimple: Variants = { entre: {}, la: {}, sort: { opacity: 0, y: -10, pointerEvents: 'none', transition: { duration: .12, pointerEvents: { duration: 0 } } } }
const simpleDevant: Variants = { entre: { opacity: 0, y: 22 }, la: { opacity: 1, y: 0, transition: { duration: .3, ease: EASE_OUT } }, sort: {} }
const simpleSuite: Variants = { entre: { opacity: 0, y: 22 }, la: (i: number) => ({ opacity: 1, y: 0, transition: { delay: .045 * i, duration: .3, ease: EASE_OUT } }), sort: {} }
const Simple = createContext(false)
export const CartesSimples = ({ children }: { children: ReactNode }) => <Simple.Provider value={true}>{children}</Simple.Provider>

const devant: Variants = {
  // Elle prend la place de celle du dessous, qui était déjà là
  entre: { opacity: 0, x: 0, y: 8, rotate: 1.5, scale: .97 },
  la: { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, transition: { type: 'spring', stiffness: 340, damping: 22, opacity: { duration: .1 } } },
  // custom (AnimatePresence) : true = juste, la carte s'envole ; false = ratée, elle repart sous le paquet
  sort: (ok: boolean) => (ok
    ? { opacity: 0, x: 260, y: -120, rotate: 18, transition: part }
    : { opacity: 0, x: 0, y: 90, rotate: -6, scale: .84, transition: part }),
}
const dessous = (angle: number): Variants => ({
  entre: { opacity: 0, rotate: 0 },
  la: { opacity: 1, rotate: angle, transition: { delay: .12, type: 'spring', stiffness: 200, damping: 16 } },
  sort: { opacity: 0, rotate: 0, transition: { duration: SORTIE } },
})
const onglet: Variants = {
  entre: { y: 26 },
  la: { y: 0, transition: { delay: .16, type: 'spring', stiffness: 420, damping: 20 } },
}
// Ce qui suit la carte (réponses, étiquettes) : arrive après elle, l'un après l'autre
const suite: Variants = {
  entre: { opacity: 0, y: 18 },
  la: (i: number) => ({ opacity: 1, y: 0, transition: { delay: .14 + .055 * i, type: 'spring', stiffness: 420, damping: 28 } }),
  sort: { opacity: 0, y: 10, transition: { duration: .16 } },
}
export function Suite({ rang = 0, className, children }: { rang?: number; className?: string; children: ReactNode }) {
  const simple = useContext(Simple)
  return <motion.div className={className} variants={simple ? simpleSuite : suite} custom={rang}>{children}</motion.div>
}

interface Props {
  icone?: LucideIcon
  titre?: string
  onglets?: ReactNode   // à la place de l'icône et du titre : de vrais onglets, qui changent la page (carnet)
  coin?: ReactNode      // second onglet, à droite (série, « on réessaie »)
  encore?: string | null // dans une leçon, sous la consigne : « encore un essai », « on réessaie »
  secoue?: boolean      // réponse ratée : la carte dit non
  pile?: number         // cartes qui restent dessous (2 au plus se voient)
  haute?: boolean       // carte presque aussi haute que l'écran : le paquet penche moins, il ne déborde pas sur les côtés
  retourne?: boolean    // arrive de dos et se retourne
  className?: string
  children: ReactNode
}
export function Carte({ icone: Icone, titre, onglets, coin, encore, secoue, pile = 2, haute = false, retourne = false, className, children }: Props) {
  const calme = useReducedMotion()
  const simple = useContext(Simple)
  const [deDos, setDeDos] = useState(retourne && !calme)
  return (
    <motion.section className={cx(s.carte, simple && s.simple, className)} variants={simple ? simpleDevant : devant}>
      {!simple && pile > 1 && <motion.span aria-hidden className={cx(s.dessous, s.fond)} variants={dessous(haute ? -.7 : -2.2)} />}
      {!simple && pile > 0 && <motion.span aria-hidden className={s.dessous} variants={dessous(haute ? .5 : 1.5)} />}
      {!simple && <motion.div className={s.onglets} variants={onglet}>
        {onglets ?? <p className={s.onglet}>{Icone && <Icone size={17} strokeWidth={2.5} aria-hidden />} {titre}</p>}
        {coin}
      </motion.div>}
      <motion.div
        className={cx(s.pivot, deDos && s.pivote)}
        initial={deDos ? { rotateY: 180 } : false}
        animate={{ rotateY: 0, x: secoue ? [0, -9, 8, -5, 3, 0] : 0 }}
        transition={{ rotateY: { delay: .16, duration: .55, ease: [.3, .1, .2, 1] }, x: { duration: .4 } }}
        // Le dos s'en va quand la carte est de profil : compter sur backface-visibility le laissait voir à l'envers sous WebKit
        onUpdate={v => { if (deDos && Number(v.rotateY) < 90) setDeDos(false) }}
      >
        <div className={s.face}>
          {simple && titre && <p className={s.consigne} role="status">{titre}{encore && <b key={encore}>{encore}</b>}</p>}
          {children}
        </div>
        {deDos && (
          <div className={s.dos} aria-hidden>
            <div className={s.filet}><Pagne clair="var(--dos-clair)" sombre="var(--dos-sombre)" /></div>
            <CapyLogo className={s.logo} />
          </div>
        )}
      </motion.div>
    </motion.section>
  )
}

export function Recto({ ton, className, children }: { ton: 'appris' | 'connu'; className?: string; children: ReactNode }) {
  return <div className={cx(s.recto, s[ton], className)}>{children}</div>
}
export function Verso({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx(s.verso, className)}>{children}</div>
}
/** La phrase de la carte ; une longue phrase est écrite plus petit, elle reste sur 3 lignes au plus. */
export function Phrase({ children }: { children: string }) {
  return <p className={cx(s.phrase, children.length > 34 ? s.longue : children.length > 20 ? s.moyenne : children.length <= 12 && s.courte)}>{fr(children)}</p>
}
export function Coin({ icone: Icone, ton, children }: { icone: LucideIcon; ton: 'serie' | 'encore'; children: ReactNode }) {
  return (
    <motion.span className={cx(s.coin, s[ton])} initial={{ scale: .4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 15 }}>
      <Icone size={15} strokeWidth={2.75} aria-hidden /> {children}
    </motion.span>
  )
}

/** Écouter : au toucher, des ronds partent du bouton comme des ondes. */
export function Ecouter({ label, onPlay }: { label: string; onPlay: () => void }) {
  const [n, setN] = useState(0)
  return (
    <span className={s.ecouter}>
      {n > 0 && <span key={n} className={s.ondes} aria-hidden><i /><i /></span>}
      <IconButton label={label} onClick={() => { setN(x => x + 1); onPlay() }}><Volume2 size={24} strokeWidth={2.5} /></IconButton>
    </span>
  )
}

// Éclats de papier d'une bonne réponse : les losanges, pétales et points du pagne. force : plus nombreux (série, leçon réussie)
const COULEURS = ['var(--sun)', 'var(--tomato)', 'var(--forest)', 'var(--rose)', 'var(--contrast)']
export function Eclats({ force = false }: { force?: boolean }) {
  const n = force ? 26 : 14
  return (
    <span className={s.eclats} aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * Math.PI + (i % 3) * .2, d = (force ? 105 : 62) + (i * 37) % 46
        return <i key={i} className={s[`eclat${i % 3}`]} style={{
          '--x': `${Math.round(Math.cos(a) * d * 1.35)}px`, '--y': `${Math.round(Math.sin(a) * d)}px`, '--r': `${(i * 97) % 360}deg`,
          background: COULEURS[i % COULEURS.length], animationDelay: `${(i % 4) * 18}ms`,
        } as CSSProperties} />
      })}
    </span>
  )
}
