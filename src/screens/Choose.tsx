// Choisir son compagnon : une vitrine. Un animal et son double, vivants (js/vitrine.js), devant un pagne à leurs
// couleurs. On glisse, on touche une vignette ou les flèches pour passer à un autre animal ; toucher le double, ou
// sa carte, le fait passer devant. Adopté, il saute de joie et on lui donne son nom au même endroit.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react'
import { createVitrine } from '../../js/vitrine.js'
import { COMPAGNONS, FAMILLES } from '../../js/compagnons.js'
import { playSfx } from '../../js/sfx.js'
import { Button, Field, Screen, cx } from '../components/ui'
import type { Animal } from '../lib/types'
import s from './Choose.module.css'

// fond / clair / sombre : le pagne ; trait : contour du grand nom ; noms : « Adopter … »
const VITRINE: Record<Animal, { fond: string; clair: string; sombre: string; trait: string; noms: [string, string]; caractere: string; lieu: string }> = {
  chat:   { fond: '#d9573f', clair: '#e97a5f', sombre: '#b53d29', trait: '#7d2517', noms: ["l'angora blanc", "le chat gris"], caractere: 'Câlin, un peu diva.', lieu: 'Vit dans un salon.' },
  renard: { fond: '#2f7f69', clair: '#4b9c83', sombre: '#1f5f4d', trait: '#123a2b', noms: ["le renard vanille", "le renard roux"], caractere: 'Malin et joueur.', lieu: 'Vit dans la prairie.' },
  alpaga: { fond: '#d46a8c', clair: '#e58ea9', sombre: '#b24a6d', trait: '#74203f', noms: ["l'alpaga beige", "l'alpaga noir"], caractere: 'Zen, jamais pressé.', lieu: 'Vit dans la prairie.' },
  lemur:  { fond: '#eeb03a', clair: '#f8cb70', sombre: '#d3911c', trait: '#7a4a08', noms: ["le lémur cendré", "le lémur roux"], caractere: 'Curieux de tout.', lieu: 'Vit dans la prairie.' },
  canard: { fond: '#3f8fb5', clair: '#66acce', sombre: '#2b6f92', trait: '#163f56', noms: ["le petit cygne", "le caneton"], caractere: 'Petit, mais bavard.', lieu: "Vit au bord de l'eau." },
}
const ANIMALS = Object.keys(FAMILLES) as Animal[]
const picture = (look: string) => `${import.meta.env.BASE_URL}models/compagnons/${look}.webp`

// Un pagne rond, dessiné : des couronnes de pétales, de points et de losanges qui tournent en sens contraires
function Pagne({ clair, sombre }: { clair: string; sombre: string }) {
  const ring = (n: number, draw: (i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => <g key={i} style={{ animation: 'none' }} transform={`rotate(${(360 / n) * i})`}>{draw(i)}</g>)
  return (
    <svg className={s.pagne} viewBox="-320 -320 640 640" aria-hidden>
      <circle r="128" fill={clair} />
      <g>{ring(24, i => <path d="M0-134 L15-176 L0-196 L-15-176Z" fill={i % 2 ? sombre : clair} />)}</g>
      <g>{ring(36, i => <circle cy="-212" r={i % 3 ? 5 : 8} fill={clair} />)}</g>
      <g>{ring(18, () => <path d="M0-226 C30-246 30-290 0-316 C-30-290-30-246 0-226Z" fill={sombre} />)}</g>
      <g>{ring(18, () => <path d="M0-244 C13-256 13-282 0-298 C-13-282-13-256 0-244Z" fill={clair} />)}</g>
      <circle r="128" fill="none" stroke={sombre} strokeWidth="7" />
    </svg>
  )
}

export function Choose({ onAdopt, onName }: { onAdopt: (look: string) => Promise<unknown>; onName: (name: string | null) => Promise<unknown> }) {
  const calm = useReducedMotion()
  const [animal, setAnimal] = useState<Animal>('renard')
  const [coat, setCoat] = useState<Record<Animal, number>>({ chat: 0, renard: 1, alpaga: 0, lemur: 0, canard: 1 })
  const [dir, setDir] = useState(1)
  const [adopted, setAdopted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const vitrine = useRef<ReturnType<typeof createVitrine> | null>(null)
  const v = VITRINE[animal]
  const look = FAMILLES[animal].looks[coat[animal]]
  const twin = FAMILLES[animal].looks[1 - coat[animal]]
  const first = useRef([look, twin] as const)
  const pick = (i: number) => { if (i === coat[animal]) return; playSfx('zip'); setCoat(c => ({ ...c, [animal]: i })) }
  const pickRef = useRef(pick)
  useEffect(() => { pickRef.current = pick })

  useEffect(() => {
    const it = createVitrine(box.current!, {
      onTouch: f => playSfx(`hello_${f}`, { every: 1.2 }),
      onDouble: l => pickRef.current(FAMILLES[COMPAGNONS[l].famille as Animal].looks.indexOf(l)),
    })
    vitrine.current = it
    // Les autres se préparent pendant qu'on regarde le premier
    it.show(...first.current).then(() => it.prepare(ANIMALS.flatMap(a => FAMILLES[a].looks)))
    return () => { it.dispose(); vitrine.current = null }
  }, [])
  useEffect(() => { vitrine.current?.show(look, twin, dir) }, [look]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((to: Animal, d: number) => {
    if (adopted || to === animal) return
    playSfx('tap'); setDir(d); setAnimal(to)
  }, [adopted, animal])
  const step = useCallback((d: number) => go(ANIMALS[(ANIMALS.indexOf(animal) + d + ANIMALS.length) % ANIMALS.length], d), [animal, go])

  // Glisser d'un doigt : animal suivant ou précédent
  const start = useRef<{ x: number; y: number } | null>(null)
  const swipe = (x: number, y: number) => {
    const from = start.current
    start.current = null
    if (from && Math.abs(x - from.x) > 45 && Math.abs(x - from.x) > Math.abs(y - from.y) * 1.3) step(x < from.x ? 1 : -1)
  }

  const adopt = async () => {
    setBusy(true)
    try {
      await onAdopt(look)
      setAdopted(true)
      vitrine.current?.fete()
      playSfx('lesson_win'); playSfx(`hello_${animal}`, { delay: .5 })
    } finally { setBusy(false) }
  }
  const clean = name.trim().replace(/\s+/g, ' ')
  const submit = (e: FormEvent) => { e.preventDefault(); if (clean) onName(clean) }

  const reveal = useMemo(() => calm
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : { initial: { clipPath: `circle(0% at ${dir > 0 ? 100 : 0}% 70%)` }, animate: { clipPath: `circle(150% at ${dir > 0 ? 100 : 0}% 70%)` } }, [calm, dir])

  return (
    <Screen className={s.screen}>
      <div className={s.head}>
        <h1 className={s.title}>{adopted ? "C'est adopté !" : 'Choisis ton compagnon'}</h1>
      </div>

      <div
        className={s.stage}
        onPointerDown={e => { start.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={e => swipe(e.clientX, e.clientY)} onPointerCancel={() => { start.current = null }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={animal} className={s.back} style={{ '--fond': v.fond, '--trait': v.trait } as CSSProperties}
            {...reveal} exit={{ opacity: 1, transition: { duration: .7 } }} transition={{ duration: .7, ease: [.3, .7, .2, 1] }}
          >
            <Pagne clair={v.clair} sombre={v.sombre} />
            <motion.p className={s.word} aria-hidden initial={calm ? false : { y: 60, scale: .8 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16, delay: .12 }}>
              {FAMILLES[animal].fr}
            </motion.p>
          </motion.div>
        </AnimatePresence>
        <div ref={box} className={s.scene} />
        {!adopted && (
          <>
            <button className={cx(s.arrow, s.prev)} aria-label="Animal précédent" onClick={() => step(-1)}><ChevronLeft size={26} strokeWidth={2.75} /></button>
            <button className={cx(s.arrow, s.next)} aria-label="Animal suivant" onClick={() => step(1)}><ChevronRight size={26} strokeWidth={2.75} /></button>
          </>
        )}
      </div>

      {adopted ? (
        <motion.form className={s.form} onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: .5 } }}>
          <Field label="Comment veux-tu l'appeler ?" placeholder="Son nom" value={name} onChange={e => setName(e.target.value)} maxLength={20} autoComplete="off" autoCapitalize="words" enterKeyHint="done" />
          <Button type="submit" disabled={!clean}>C'est son nom</Button>
          <Button type="button" variant="ghost" onClick={() => onName(null)}>Plus tard</Button>
        </motion.form>
      ) : (
        <>
          <p className={s.trait}>{v.caractere} {v.lieu}</p>
          <div className={s.row} role="radiogroup" aria-label="Les animaux">
            {ANIMALS.map((a, i) => (
              <button key={a} className={s.thumb} role="radio" aria-checked={a === animal} aria-label={FAMILLES[a].fr}
                style={{ '--fond': VITRINE[a].fond } as CSSProperties} onClick={() => go(a, i > ANIMALS.indexOf(animal) ? 1 : -1)}>
                <img src={picture(FAMILLES[a].looks[coat[a]])} alt="" draggable={false} />
              </button>
            ))}
          </div>
          <div className={s.pair}>
            <p className={s.which} id="lequel">Ils sont deux : lequel préfères-tu ?</p>
            <div className={s.twins} role="radiogroup" aria-labelledby="lequel">
              {FAMILLES[animal].looks.map((l, i) => (
                <button key={l} className={s.twin} role="radio" aria-checked={l === look} onClick={() => pick(i)} style={{ '--fond': v.fond } as CSSProperties}>
                  <span className={s.face}><img src={picture(l)} alt="" draggable={false} /></span>
                  <span className={s.twinName}>{COMPAGNONS[l].fr}<small>{COMPAGNONS[l].sexe === 'f' ? 'Femelle' : 'Mâle'}</small></span>
                </button>
              ))}
            </div>
          </div>
          <div className={s.form}>
            <Button loading={busy} onClick={adopt}><Heart size={22} aria-hidden /> Adopter {v.noms[coat[animal]]}</Button>
            <p className={s.once}>Pour la vie : ce choix est définitif.</p>
          </div>
        </>
      )}
    </Screen>
  )
}
