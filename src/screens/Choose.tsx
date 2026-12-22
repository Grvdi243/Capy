// Choisir son compagnon : une vitrine. Un animal et son double, vivants (js/vitrine.js), devant un pagne à leurs
// couleurs. On glisse, on touche une vignette ou les flèches pour passer à un autre animal ; toucher le double, ou
// sa carte, le fait passer devant. Adopté, il saute de joie et on lui donne son nom au même endroit.
// ChooseScreen : l'écran de l'app. Un animal d'avant les compagnons passe aussi par ici, une fois : il choisit parmi
// ceux de son lieu et garde tout le reste. Choose : la vitrine seule (aussi dans design/apercu-choix.html).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react'
import { createVitrine } from '../../js/vitrine.js'
import { COMPAGNONS, COULEURS, FAMILLES } from '../../js/compagnons.js'
import { playSfx } from '../../js/sfx.js'
import { useApp } from '../app/context'
import { api } from '../lib/supabase'
import { Button, Field, Screen, TopBar, cx } from '../components/ui'
import { Pagne } from '../components/Pagne'
import type { Animal, GameState } from '../lib/types'
import s from './Choose.module.css'

const ANIMALS = Object.keys(FAMILLES) as Animal[]
const picture = (look: string) => `${import.meta.env.BASE_URL}models/compagnons/${look}.webp`

interface Props {
  animals?: Animal[]
  change?: boolean                                      // un ancien animal change d'apparence (textes)
  askName?: boolean                                     // sinon, onDone tout seul après la fête
  onAdopt: (look: string) => Promise<boolean>           // false : raté, on reste là
  onDone: (name: string | null) => Promise<unknown>     // null : « Plus tard »
}
export function Choose({ animals = ANIMALS, change = false, askName = true, onAdopt, onDone }: Props) {
  const { t, lang } = useApp()
  const calm = useReducedMotion()
  const [animal, setAnimal] = useState<Animal>(animals.includes('renard') ? 'renard' : animals[0])
  const [coat, setCoat] = useState<Record<Animal, number>>({ chat: 0, renard: 1, alpaga: 0, lemur: 0, canard: 1 })
  const [dir, setDir] = useState(1)
  const [adopted, setAdopted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const vitrine = useRef<ReturnType<typeof createVitrine> | null>(null)
  const v = COULEURS[animal]
  const many = animals.length > 1
  const doneRef = useRef(onDone)
  useEffect(() => { doneRef.current = onDone })
  const look = FAMILLES[animal].looks[coat[animal]]
  const twin = FAMILLES[animal].looks[1 - coat[animal]]
  const first = useRef([look, twin] as const)
  const pick = (i: number) => { if (busy || adopted || i === coat[animal]) return; playSfx('zip'); setCoat(c => ({ ...c, [animal]: i })) }
  const pickRef = useRef(pick)
  useEffect(() => { pickRef.current = pick })

  useEffect(() => {
    const it = createVitrine(box.current!, {
      onTouch: f => playSfx(`hello_${f}`, { every: 1.2 }),
      onDouble: l => pickRef.current(FAMILLES[COMPAGNONS[l].famille as Animal].looks.indexOf(l)),
    })
    vitrine.current = it
    // Les autres se préparent pendant qu'on regarde le premier
    it.show(...first.current).then(() => it.prepare(animals.flatMap(a => FAMILLES[a].looks)))
    return () => { it.dispose(); vitrine.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- une seule vitrine, montée une fois
  useEffect(() => { vitrine.current?.show(look, twin, dir) }, [look]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((to: Animal, d: number) => {
    if (adopted || busy || to === animal) return
    playSfx('tap'); setDir(d); setAnimal(to)
  }, [adopted, busy, animal])
  const step = useCallback((d: number) => go(animals[(animals.indexOf(animal) + d + animals.length) % animals.length], d), [animals, animal, go])

  // Glisser d'un doigt : animal suivant ou précédent
  const start = useRef<{ x: number; y: number } | null>(null)
  const swipe = (x: number, y: number) => {
    const from = start.current
    start.current = null
    if (from && Math.abs(x - from.x) > 45 && Math.abs(x - from.x) > Math.abs(y - from.y) * 1.3) step(x < from.x ? 1 : -1)
  }

  const adopt = async () => {
    setBusy(true)
    const ok = await onAdopt(look)
    setBusy(false)
    if (!ok) return
    setAdopted(true)
    vitrine.current?.fete()
    playSfx('lesson_win'); playSfx(`hello_${animal}`, { delay: .5 })
  }
  // Il a déjà un nom : on le regarde faire la fête, puis on rentre
  useEffect(() => {
    if (!adopted || askName) return
    const id = window.setTimeout(() => { void doneRef.current(null) }, 2600)
    return () => clearTimeout(id)
  }, [adopted, askName])
  const clean = name.trim().replace(/\s+/g, ' ')
  const finish = async (n: string | null) => { setBusy(true); await onDone(n); setBusy(false) }
  const submit = (e: FormEvent) => { e.preventDefault(); if (clean) void finish(clean) }

  const reveal = useMemo(() => calm
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : { initial: { clipPath: `circle(0% at ${dir > 0 ? 100 : 0}% 70%)` }, animate: { clipPath: `circle(150% at ${dir > 0 ? 100 : 0}% 70%)` } }, [calm, dir])

  return (
    <Screen className={s.screen}>
      <TopBar title={adopted ? (change ? t.newLookDone : t.adopted) : change ? t.newLookTitle : t.chooseTitle} />
      {change && !adopted && <p className={s.trait}>{t.newLookHelp}</p>}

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
              {FAMILLES[animal][lang]}
            </motion.p>
          </motion.div>
        </AnimatePresence>
        <div ref={box} className={s.scene} />
        {!adopted && many && (
          <>
            <button className={cx(s.arrow, s.prev)} aria-label={t.prevAnimal} onClick={() => step(-1)}><ChevronLeft size={26} strokeWidth={2.75} /></button>
            <button className={cx(s.arrow, s.next)} aria-label={t.nextAnimal} onClick={() => step(1)}><ChevronRight size={26} strokeWidth={2.75} /></button>
          </>
        )}
      </div>

      {adopted ? askName && (
        <motion.form className={s.form} onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: .5 } }}>
          <Field label={t.nameAsk} placeholder={t.nameLabel} value={name} onChange={e => setName(e.target.value)} maxLength={20} autoComplete="off" autoCapitalize="words" enterKeyHint="done" />
          <Button type="submit" loading={busy} disabled={!clean}>{t.nameSave}</Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => { void finish(null) }}>{t.nameLater}</Button>
        </motion.form>
      ) : (
        <>
          <p className={s.trait} aria-live="polite">{t.about(animal)}</p>
          {many && <div className={s.row} role="radiogroup" aria-label={t.chooseAnimals}>
            {animals.map((a, i) => (
              <button key={a} className={s.thumb} role="radio" aria-checked={a === animal} aria-label={FAMILLES[a][lang]}
                style={{ '--fond': COULEURS[a].fond } as CSSProperties} onClick={() => go(a, i > animals.indexOf(animal) ? 1 : -1)}>
                <img src={picture(FAMILLES[a].looks[coat[a]])} alt="" draggable={false} />
              </button>
            ))}
          </div>}
          <div className={s.pair}>
            <p className={s.which} id="lequel">{t.chooseWhich}</p>
            <div className={s.twins} role="radiogroup" aria-labelledby="lequel">
              {FAMILLES[animal].looks.map((l, i) => (
                <button key={l} className={s.twin} role="radio" aria-checked={l === look} onClick={() => pick(i)} style={{ '--fond': v.fond } as CSSProperties}>
                  <span className={s.face}><img src={picture(l)} alt="" draggable={false} /></span>
                  <span className={s.twinName}>{COMPAGNONS[l][lang]}<small>{COMPAGNONS[l].sexe === 'f' ? t.female : t.male}</small></span>
                </button>
              ))}
            </div>
          </div>
          <div className={s.form}>
            <Button loading={busy} onClick={adopt}><Heart size={22} aria-hidden /> {change ? t.newLookGo : t.adopt(look)}</Button>
            <p className={s.once}>{t.chooseHelp}</p>
          </div>
        </>
      )}
    </Screen>
  )
}

export function ChooseScreen() {
  const { state, route, fail } = useApp()
  const [old] = useState(state?.my_pet ?? null) // un animal d'avant les compagnons
  // La réponse du serveur est gardée jusqu'au nom : la donner tout de suite à l'app ouvrirait l'accueil sous la fête
  const next = useRef<GameState | null>(null)
  const adopt = async (look: string) => {
    try {
      next.current = await (old ? api.chooseLook(look) : api.choosePet(COMPAGNONS[look].species, look))
      return true
    } catch (e) { fail(e); return false }
  }
  const done = async (name: string | null) => {
    try {
      if (name) next.current = await api.namePet(name)
      else if (!old?.name) sessionStorage.setItem('name_later', '1') // la fiche du nom ne se rouvre pas aussitôt
      if (next.current) route(next.current)
    } catch (e) { fail(e) }
  }
  return (
    <Choose animals={old ? ANIMALS.filter(a => FAMILLES[a].lieu === old.species) : ANIMALS}
      change={Boolean(old)} askName={!old?.name} onAdopt={adopt} onDone={done} />
  )
}
