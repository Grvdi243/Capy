// La rencontre, ce qu'on voit (le déroulé : src/lib/useRencontre.ts). Un calque de l'accueil, pas un écran : la pièce et l'animal
// sont les vrais, rien n'est rechargé à la fin. Sur la scène : sa bulle, et de quoi arrêter le doigt sauf quand on le caresse.
// En bas, sous le pouce, d'une hauteur fixe pour que la vue ne bouge pas : une phrase et ce qu'on peut faire.
import { useEffect, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from 'react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { Hand } from 'lucide-react'
import { CATALOG, itemImage } from '../../js/catalog.js'
import { COULEURS } from '../../js/compagnons.js'
import { playSfx } from '../../js/sfx.js'
import { useApp } from '../app/context'
import { EASE_OUT } from '../lib/mouvement'
import { fr } from '../lib/typo'
import type { Animal, Species } from '../lib/types'
import type { Bas, Rencontre as Deroule } from '../lib/useRencontre'
import { FoodIcon } from './FoodIcon'
import { Pagne } from './Pagne'
import { Bulle } from './Parole'
import type { Marges, PetStageHandle } from './PetStage'
import { cx } from './ui'
import s from './Rencontre.module.css'

// Un seul se mange : deux objets de son lieu, de part et d'autre
const OBJETS: Record<Species, [string, string]> = {
  chat: ['chat-balle-grelot', 'chat-panier-osier'], chien: ['chien-ballon-pagne', 'chien-coussin-pagne'], capybara: ['capybara-ballon-pagne', 'capybara-parasol'],
}

/** Posé dans la scène (PetStage) : ses couleurs jusqu'à ce que la pièce soit prête, puis sa bulle. */
export function RencontreScene({ stage, marges, animal, prete, deroule }: { stage: RefObject<PetStageHandle | null>; marges: Marges | null; animal: Animal; prete: boolean; deroule: Deroule }) {
  const { t } = useApp()
  const { etat, geste, onDit, femelle } = deroule
  const v = COULEURS[animal], quoi = etat?.bas?.quoi
  // N'importe où : le réveiller, ou passer à la suite quand il n'y a rien d'autre à faire
  const partout = (etat?.bas?.quoi === 'dort' && etat.bas.pret) || quoi === 'bien' || quoi === 'secret'
  return (
    <>
      {etat && quoi !== 'caresse' && (partout
        ? <button type="button" className={cx(s.garde)} aria-label={quoi === 'dort' ? t.meetWake(femelle) : t.meetNext} onClick={() => geste()} />
        : <div className={cx(s.garde)} />)}
      <AnimatePresence>
        {etat && !prete && (
          <motion.div key="voile" className={s.voile} style={{ '--fond': v.fond } as CSSProperties} initial={false} exit={{ opacity: 0, transition: { duration: .55, ease: 'easeOut' } }}>
            <Pagne clair={v.clair} sombre={v.sombre} />
          </motion.div>
        )}
      </AnimatePresence>
      {etat?.dite && <Bulle key={etat.dite.id} stage={stage} marges={marges} dite={etat.dite} sens={etat.sens} fois={etat.fois} sort={etat.sort} onDit={onDit} />}
    </>
  )
}

/** Posé sur l'écran : « Passer » en haut, et le bas. repere : l'écran mesure la place que ça prend (js/marges.js). */
export function RencontreEcran({ stage, repere, espece, mange, deroule }: { stage: RefObject<PetStageHandle | null>; repere: Ref<HTMLDivElement>; espece: Species; mange: Species; deroule: Deroule }) {
  const { t } = useApp()
  const { etat, passer, geste, femelle } = deroule
  const bas = etat?.bas ?? null
  return (
    <>
      <div ref={repere} className={s.haut} data-bord="haut">
        <button type="button" className={s.passer} onClick={() => { playSfx('tap'); passer() }}>{t.meetSkip}</button>
      </div>
      <div className={s.vide} />
      <div className={s.bas} data-bord="bas" data-plein={bas ? '' : undefined} aria-live="polite">
        <AnimatePresence initial={false}>
          {bas && <Panneau key={bas.quoi === 'moi' ? 'reponds' : bas.quoi}><Contenu f={femelle} bas={bas} espece={espece} mange={mange} stage={stage} geste={geste} /></Panneau>}
        </AnimatePresence>
      </div>
    </>
  )
}

// Ce qui part file ; ce qui arrive suit, de bas en haut
function Panneau({ children }: { children: ReactNode }) {
  const la = useIsPresent()
  return (
    <motion.section className={s.panneau} inert={!la} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, transition: { duration: .34, delay: .1, ease: EASE_OUT } }} exit={{ opacity: 0, y: 8, transition: { duration: .12 } }}>
      {children}
    </motion.section>
  )
}
function Dire({ titre, children }: { titre: string; children?: ReactNode }) {
  return <div className={s.dire}><h2>{fr(titre)}</h2>{children && <p>{children}</p>}</div>
}

function Contenu({ f, bas, espece, mange, stage, geste }: { f: boolean; bas: Bas; espece: Species; mange: Species; stage: RefObject<PetStageHandle | null>; geste: (v?: string) => void }) {
  const { t } = useApp()
  const suite = <button type="button" className={s.btn} onClick={() => { playSfx('tap'); geste() }}>{t.meetNext}</button>
  switch (bas.quoi) {
    case 'dort': return <Dire titre={t.meetSleeps(f)}><span className={s.ensuite} data-la={bas.pret || undefined}>{t.meetWake(f)}</span></Dire>
    case 'devine': return (
      <>
        <Dire titre={t.meetGuess(f)} />
        <div className={s.trois}>
          {bas.choix.map(c => {
            const juste = c === bas.juste
            return <button key={c} type="button" disabled={bas.rates.includes(c)} data-juste={juste || undefined} data-passe={(bas.juste && !juste) || undefined} onClick={() => { if (!bas.juste) geste(c) }}>{c}</button>
          })}
        </div>
      </>
    )
    case 'reponds': case 'moi': return <Reponse bas={bas} geste={geste} />
    case 'objets': return <Objets f={f} rates={bas.rates} espece={espece} mange={mange} stage={stage} geste={geste} />
    case 'compris': return <Dire titre={t.meetGotIt}>{fr(t.meetMeans(bas.phrase, bas.sens))}</Dire>
    case 'caresse': return <><Hand className={s.main} size={54} strokeWidth={2} aria-hidden /><Dire titre={t.meetPet(f)}>{t.meetPetHow(f)}</Dire></>
    case 'bien': return <><Dire titre={t.meetAndNow}>{t.meetTapBubble}</Dire>{suite}</>
    case 'nom': return <Dire titre={t.meetNoName(f)}>{t.meetWriteName(f)}</Dire>
    case 'enfin': return <Dire titre={t.meetHeard(f)} />
    case 'connus': return <Dire titre={t.meetFriends} />
    case 'secret': return <><Dire titre={t.meetSecret}>{t.meetSecretWhen(bas.lecon, f)}</Dire>{suite}</>
  }
}

// Ce qu'on lui dit : le bouton devient notre bulle, du même geste
function Reponse({ bas, geste }: { bas: Extract<Bas, { quoi: 'reponds' | 'moi' }>; geste: (v?: string) => void }) {
  const { t } = useApp()
  const dit = bas.quoi === 'moi'
  return (
    <>
      <div className={s.dire} data-passe={dit || undefined}><h2>{fr(bas.demande ? t.meetYou : t.meetAnswer)}</h2>{bas.demande && <p>{t.meetYourName(bas.demande)}</p>}</div>
      <motion.button type="button" layout className={cx(s.btn, s.reponse, dit && s.moi)} style={{ borderRadius: 20 }} transition={{ layout: { duration: .42, ease: EASE_OUT } }} disabled={dit} onClick={() => geste()}>
        <motion.span layout="position" transition={{ layout: { duration: .42, ease: EASE_OUT } }}>{fr(bas.texte)}</motion.span>
      </motion.button>
    </>
  )
}

function Objets({ f, rates, espece, mange, stage, geste }: { f: boolean; rates: string[]; espece: Species; mange: Species; stage: RefObject<PetStageHandle | null>; geste: (v?: string) => void }) {
  const { t, lang } = useApp()
  const calme = useReducedMotion()
  const [parti, setParti] = useState(false)
  const [un, deux] = OBJETS[espece]
  const nom = (id: string) => (CATALOG as unknown as Record<string, { fr: string; es: string }>)[id][lang]
  // Donné : il s'envole jusqu'à ses pattes, là où la portion tombe
  const donne = (bouton: HTMLElement) => {
    if (parti) return
    setParti(true)
    playSfx('zip', { volume: .6 })
    const objet = bouton.firstElementChild as HTMLElement, scene = document.querySelector('main [data-mien]')?.getBoundingClientRect(), tete = stage.current?.tete(), r = objet.getBoundingClientRect()
    if (scene && tete && !calme) {
      const dx = scene.left + tete.x - r.left - r.width / 2, dy = scene.top + tete.y + tete.r * 1.5 - r.top - r.height / 2
      objet.animate(Array.from({ length: 21 }, (_, i) => {
        const p = i / 20, k = p * p * (3 - 2 * p)
        return { transform: `translate(${dx * k}px, ${dy * k - 90 * 4 * k * (1 - k)}px) scale(${1 - .5 * k})`, opacity: p > .85 ? (1 - p) / .15 : 1 }
      }), { duration: 460, fill: 'forwards' })
    }
    geste('repas')
  }
  return (
    <>
      <Dire titre={t.meetWants(f)}>{(rates.length ? t.meetNotThat : t.meetLook)(f)}</Dire>
      <div className={cx(s.trois, s.objets)} data-parti={parti || undefined}>
        {[un, 'repas', deux].map(id => (id === 'repas'
          ? <button key={id} type="button" className={s.repas} aria-label={t.meetFood} onClick={e => donne(e.currentTarget)}><FoodIcon eats={mange} /></button>
          : <button key={id} type="button" disabled={rates.includes(id)} aria-label={nom(id)} onClick={() => { if (!parti) geste(id) }}><img src={itemImage(id) ?? ''} alt="" draggable={false} /></button>))}
      </div>
    </>
  )
}

/** La pièce est-elle prête ? (son animal chargé et visible) */
export function usePiecePrete(stage: RefObject<PetStageHandle | null>, guette: boolean) {
  const [prete, setPrete] = useState(false)
  useEffect(() => {
    if (!guette || prete) return
    const debut = Date.now(), id = window.setInterval(() => { if (stage.current?.moteur() || Date.now() - debut > 25_000) { clearInterval(id); setPrete(true) } }, 80)
    return () => clearInterval(id)
  }, [stage, guette, prete])
  return prete
}
