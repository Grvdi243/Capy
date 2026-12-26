// Le début de l'inscription : cinq maisons côte à côte, chacun dort dans la sienne. On glisse, on choisit qui réveiller
// (chacun a son double, femelle ou mâle), on le touche, il ouvre les yeux. Le même film continue du sommeil au réveil.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { COMPAGNONS, FAMILLES } from '../../js/compagnons.js'
import { createFx } from '../../js/fx.js'
import { playSfx, prepareSfx } from '../../js/sfx.js'
import { useApp } from '../app/context'
import { CADRE, PREMIER, film, image, imageLa, precharge, rends, tete, type Film } from '../lib/films'
import { EASE_OUT } from '../lib/mouvement'
import { fr } from '../lib/typo'
import type { Animal } from '../lib/types'
import { vibre } from './moteurFleur'
import { Button, IconButton, cx } from './ui'
import { portrait } from './Welcome'
import s from '../screens/Conversation.module.css'

const ANIMAUX = Object.keys(FAMILLES) as Animal[]
const attends = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms))
export const petales = () => {
  const c = getComputedStyle(document.documentElement)
  return ['--fleur-1', '--fleur-3', '--fleur-4', '--fleur-2', '--forest'].map(v => c.getPropertyValue(v).trim())
}
export const estFemelle = (look: string) => COMPAGNONS[look].sexe === 'f'

type Phase = 'dort' | 'ouvre' | 'parle' | 'connu'
interface Props {
  look?: string                      // celui qu'on avait choisi
  reveil: boolean                    // choisi : il reste à le toucher
  onChoisi: (look: string) => void
  onReveille: () => void
}
export function Reveil({ look: depart, reveil, onChoisi, onReveille }: Props) {
  const { t, lang } = useApp(), c = t.conv
  const calme = useReducedMotion()
  const [rang, setRang] = useState(() => Math.max(0, ANIMAUX.indexOf(COMPAGNONS[depart ?? PREMIER].famille as Animal)))
  const [versions, setVersions] = useState<Record<string, number>>(() => ({
    chat: 0, renard: 1, alpaga: 0, lemur: 0, canard: 1, ...(depart && { [COMPAGNONS[depart].famille]: estFemelle(depart) ? 0 : 1 }),
  }))
  const animal = ANIMAUX[rang], lookDe = (a: Animal) => FAMILLES[a].looks[versions[a]], look = lookDe(animal)
  const double = FAMILLES[animal].looks[1 - versions[animal]]
  const [phase, setPhase] = useState<Phase>('dort')
  const [part, setPart] = useState(false)
  const rail = useRef<HTMLDivElement>(null), vue = useRef<HTMLDivElement>(null)
  const boites = useRef<Record<string, HTMLDivElement | null>>({})
  const acteur = useRef<Film | null>(null)
  const fx = useRef<ReturnType<typeof createFx> | null>(null)
  const vit = useRef(true)
  useEffect(() => {
    vit.current = true
    fx.current = createFx()
    return () => { vit.current = false; fx.current?.dispose(); fx.current = null }
  }, [])

  // Son film ne se charge que si on s'arrête chez lui ; celui d'avant est rendu
  const [pose, setPose] = useState(look)
  useEffect(() => {
    if (pose === look) return
    const id = setTimeout(() => setPose(look), reveil ? 0 : 450)
    return () => clearTimeout(id)
  }, [look, pose, reveil])
  useEffect(() => {
    const b = boites.current[pose]
    if (!b) return
    rends(pose)
    const f = film(b, pose, 'dort')
    acteur.current = f
    // Le film se pose sur l'image quand il est prêt : pas de trou entre les deux
    void f.charge.then(() => { b.dataset.la = '' })
    return () => { f.arrete(); b.replaceChildren(); delete b.dataset.la; if (acteur.current === f) acteur.current = null }
  }, [pose])
  useEffect(() => { if (reveil) { void imageLa(look, 'debout'); void precharge(look, 'parle').catch(() => {}); void prepareSfx(`hello_${animal}`) } }, [reveil, look, animal])

  // Le rail : le doigt fait glisser, la page se cale toute seule. Taille changée : on reste chez le même
  const rangRef = useRef(rang)
  useEffect(() => { rangRef.current = rang })
  useLayoutEffect(() => {
    const r = rail.current!
    const cale = () => { r.scrollLeft = rangRef.current * r.clientWidth }
    cale()
    const o = new ResizeObserver(cale)
    o.observe(r)
    return () => o.disconnect()
  }, [])
  const vers = (i: number) => {
    const r = rail.current!, n = Math.max(0, Math.min(ANIMAUX.length - 1, i))
    r.scrollTo({ left: n * r.clientWidth, behavior: calme ? 'auto' : 'smooth' })
  }
  const defile = () => {
    if (reveil) return
    const r = rail.current!, i = Math.round(r.scrollLeft / r.clientWidth)
    if (i !== rang) setRang(i)
  }
  const echange = () => { playSfx('zip'); setVersions(v => ({ ...v, [animal]: 1 - v[animal] })) }

  // Où est sa tête à l'écran, pour y poser sa bulle (l'image remplit le cadre : object-fit cover)
  const placeTete = (): CSSProperties => {
    const r = rail.current!, v = vue.current!.getBoundingClientRect(), b = r.getBoundingClientRect()
    const e = Math.max(b.width / CADRE.l, b.height / CADRE.h), p = parseFloat(getComputedStyle(r).getPropertyValue('--cadre')) / 100
    const [, y] = tete(look)
    return { bottom: Math.max(8, v.bottom - (b.top + y * CADRE.h * e - (CADRE.h * e - b.height) * p) + 14) }
  }
  const [bulle, setBulle] = useState<CSSProperties | null>(null)

  const touche = async (e: MouseEvent) => {
    if (phase !== 'dort') return
    setPhase('ouvre')
    const b = vue.current!.getBoundingClientRect()
    const x = e.clientX || b.left + b.width / 2, y = e.clientY || b.top + b.height * .7 // au clavier : sur lui
    vibre(12)
    fx.current?.anneau(x, y, '#ffffff', { r0: 10, r1: 110, t: 9, vie: .8 })
    playSfx('huff', { volume: .45, delay: .35 })
    const f = acteur.current
    if (f) {
      const la = await Promise.race([f.charge.then(() => true), attends(1500).then(() => false)])
      if (!vit.current) return
      if (la) await Promise.race([f.joue('reveil'), attends(5200)])
      else f.image() // réseau lent : on ne fait pas attendre le doigt
    }
    if (!vit.current) return
    const la = placeTete()
    setBulle(la); setPhase('parle')
    void f?.joue('joie')
    playSfx(`hello_${animal}`, { volume: .6 })
    const v = vue.current!.getBoundingClientRect()
    fx.current?.burst(v.left + v.width / 2, v.bottom - Number(la.bottom) + 60, { n: 26, forme: 'petale', couleurs: petales(), v: [120, 420], poids: 300, t: [8, 15], vie: [.9, 1.4] })
    await attends(1500)
    if (vit.current) setPhase('connu')
  }
  const suite = async () => { setPart(true); await attends(calme ? 0 : 200); if (vit.current) onReveille() }

  const f = estFemelle(look)
  const [trait, lieu] = c.trait(animal, f).split('\n')
  const cle = !reveil ? 'choix' : phase === 'dort' ? 'dort' : phase === 'connu' ? 'connu' : ''
  return (
    <>
      <div ref={rail} className={s.maisons} data-fige={reveil || undefined} data-part={part || undefined} onScroll={defile} tabIndex={-1}>
        {ANIMAUX.map((a, i) => (
          <div key={a} className={s.maison} aria-hidden={i !== rang}>
            {FAMILLES[a].looks.map(l => (Math.abs(i - rang) <= 1 || l === lookDe(a)) && (
              <img key={l} src={image(l, 'dort')} alt={l === look ? `${COMPAGNONS[l][lang]}, ${c.asleep}` : ''} data-la={l === lookDe(a) || undefined} draggable={false} decoding="async" />
            ))}
            {pose === lookDe(a) && <div key={`film-${pose}`} ref={b => { boites.current[pose] = b }} className={s.film} />}
          </div>
        ))}
      </div>

      <div ref={vue} className={s.vue}>
        {!reveil && (
          <button className={s.double} aria-label={`${c.twin} : ${COMPAGNONS[double][lang]}`} onClick={echange}>
            <span className={s.portrait}><AnimatePresence initial={false} mode="popLayout">
              <motion.img key={double} src={portrait(double)} alt="" draggable={false}
                initial={{ opacity: 0, rotate: calme ? 0 : -50, scale: .7 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: .1 } }} transition={{ duration: .3, ease: EASE_OUT }} />
            </AnimatePresence></span>
            {c.double}
          </button>
        )}
        {reveil && phase === 'dort' && <button className={s.dormeur} aria-label={c.touch(f)} onClick={touche} />}
        {bulle && (
          <motion.p className={cx(s.parole)} style={bulle} role="status"
            initial={{ opacity: 0, scale: .6 }} animate={{ opacity: part ? 0 : 1, scale: 1 }} transition={part ? { duration: .16 } : { type: 'spring', stiffness: 380, damping: 20 }}>
            {fr(c.firstWords)}
          </motion.p>
        )}
      </div>

      <section className={s.bas} data-vide={!cle || undefined} data-part={part || undefined}>
        <motion.div key={cle || 'dort'} className={s.dedans} initial={{ opacity: 0, y: 16 }} animate={{ opacity: cle ? 1 : 0, y: 0 }} transition={{ duration: .3, ease: EASE_OUT }} inert={!cle}>
          {(cle === 'dort' || !cle) && <><h1>{fr(c.hush(f))}</h1><p className={s.aide}>{c.touch(f)}</p></>}
          {cle === 'connu' && <><h1>{c.firstFace(f)}</h1><Button autoFocus onClick={() => void suite()}>{c.meet}</Button></>}
          {cle === 'choix' && (
            <>
              <div className={s.titre}>
                <h1>{fr(c.wake)}</h1>
                <IconButton label={t.prevAnimal} disabled={rang === 0} onClick={() => vers(rang - 1)}><ChevronLeft size={24} strokeWidth={2.75} /></IconButton>
                <IconButton label={t.nextAnimal} disabled={rang === ANIMAUX.length - 1} onClick={() => vers(rang + 1)}><ChevronRight size={24} strokeWidth={2.75} /></IconButton>
              </div>
              <p className={s.aide} aria-live="polite">{COMPAGNONS[look][lang]}. {trait}<br />{lieu}</p>
              <div className={s.visages} role="radiogroup" aria-label={t.chooseAnimals}>
                {ANIMAUX.map((a, i) => (
                  <button key={a} role="radio" aria-checked={i === rang} aria-label={FAMILLES[a][lang]} onClick={() => { playSfx('tap'); vers(i) }}>
                    <img src={portrait(lookDe(a))} alt="" draggable={false} />
                  </button>
                ))}
              </div>
              <Button onClick={() => { rail.current!.scrollLeft = rang * rail.current!.clientWidth; onChoisi(look) }}>{c.chooseIt(f)}</Button>
              <p className={s.petit}>{c.forever}</p>
            </>
          )}
        </motion.div>
      </section>
    </>
  )
}
