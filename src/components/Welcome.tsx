// L'accueil avant la connexion : un seul compagnon à la fois, en grand devant un pagne aux couleurs du thème (demandes
// de Glady : jamais tous les animaux d'un coup, et des couleurs accordées à la page). Pas de 3D ici : les modèles ne
// sont donnés qu'une fois connecté (src/lib/modeles.ts). Trois images superposables suffisent à lui donner vie.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { playSfx } from '../../js/sfx.js'
import { cx } from './ui'
import { Pagne } from './Pagne'
import s from './Welcome.module.css'

export const portrait = (look: string) => `${import.meta.env.BASE_URL}compagnons/${look}.webp`

// Portraits en grand (python tools/compagnons_portraits.py --grand)
const HOTES = [
  { famille: 'canard', look: 'caneton' },
  { famille: 'chat', look: 'chat-blanc' },
  { famille: 'renard', look: 'renard-roux' },
  { famille: 'alpaga', look: 'alpaga-beige' },
  { famille: 'lemur', look: 'lemur-cendre' },
] as const
type Vue = '' | '-joie' | '-penche' // au repos ; yeux fermés ; tête penchée de l'autre côté
const VUES: Vue[] = ['', '-joie', '-penche']
const grand = (look: string, vue: Vue = '') => portrait(`grand/${look}${vue}`)

/** n : numéro de l'hôte ; il change quand n change (une étape = un animal). */
export function Welcome({ n, className, children }: { n: number; className?: string; children?: ReactNode }) {
  const calm = useReducedMotion()
  const { famille, look } = HOTES[n % HOTES.length]

  // Le suivant est prêt avant qu'on change d'étape
  useEffect(() => { new Image().src = grand(HOTES[(n + 1) % HOTES.length].look) }, [n])

  return (
    <div className={cx(s.stage, className)}>
      <Pagne clair="var(--pagne-clair)" sombre="var(--pagne-sombre)" />
      <AnimatePresence initial={false}>
        <motion.div
          key={look} className={s.hote} aria-hidden
          initial={calm ? { opacity: 0 } : { y: '105%' }}
          animate={calm ? { opacity: 1 } : { y: 0, transition: { type: 'spring', stiffness: 260, damping: 20, delay: .12 } }}
          exit={calm ? { opacity: 0 } : { y: '105%', transition: { duration: .2, ease: 'easeIn' } }}
        >
          <Vivant look={look} famille={famille} calm={Boolean(calm)} />
        </motion.div>
      </AnimatePresence>
      {children}
    </div>
  )
}

// L'animal vit sa vie : il cligne, penche la tête, se balance, sautille. On le touche : il saute de joie et répond.
// La tête change de côté pendant que les yeux sont fermés, on ne voit pas le passage d'une image à l'autre.
function Vivant({ look, famille, calm }: { look: string; famille: string; calm: boolean }) {
  const [corps, animate] = useAnimate<HTMLDivElement>()
  const [vue, setVue] = useState<Vue>('')
  const tour = useRef(0) // une nouvelle action (toucher, départ) arrête celle d'avant

  const vivre = useCallback(async (touche: boolean) => {
    const moi = ++tour.current
    const la = () => moi === tour.current
    const attendre = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms))
    const voir = async (v: Vue, ms: number) => { if (la()) { setVue(v); await attendre(ms) } }
    const cligner = async (vers: Vue) => { await voir('-joie', 120); await voir(vers, 0) }
    const bouger = async (pose: Record<string, (number | string)[]>, duration: number) => { if (la()) await animate(corps.current, pose, { duration, ease: 'easeInOut' }) }
    const sauter = (haut: number) => bouger({
      y: ['0%', '0%', `-${haut}%`, '0%', '0%'],
      scaleY: [1, .92, 1.05, .94, 1], scaleX: [1, 1.05, .97, 1.04, 1], skewX: [0, 0, 0, 0, 0],
    }, .62)

    if (touche) {
      setVue('-joie')
      await sauter(9)
      await sauter(5)
      await voir('', 0)
    }
    const actions = [
      async () => { await cligner(''); await attendre(130); await cligner('') },
      async () => {
        await cligner('-penche')
        await bouger({ skewX: [0, 3.5, 2.5], y: [0, 0, 0] }, .5)
        await attendre(900)
        await cligner('-penche')
        await attendre(900)
        await cligner('')
        await bouger({ skewX: [2.5, -1, 0] }, .5)
      },
      async () => { await sauter(6) },
      async () => { await bouger({ skewX: [0, -4, 4, -3, 2, 0], scaleY: [1, .985, 1, .985, 1, 1] }, 1.9) },
    ]
    for (let i = touche ? 0 : 1; la(); i++) {
      await attendre(700 + 900 * Math.random())
      if (la()) await actions[i % actions.length]()
    }
  }, [animate, corps])

  useEffect(() => {
    if (calm) return
    void vivre(false)
    const t = tour
    return () => { t.current++ }
  }, [calm, vivre])

  const toucher = () => {
    playSfx(`hello_${famille}`, { every: 1 })
    if (!calm) void vivre(true)
  }

  return (
    <div ref={corps} className={s.corps} onPointerDown={toucher}>
      <div className={s.souffle}>
        {(calm ? VUES.slice(0, 1) : VUES).map(v => (
          <img key={v} src={grand(look, v)} alt="" draggable={false} data-vue={v === vue || undefined} />
        ))}
      </div>
    </div>
  )
}
