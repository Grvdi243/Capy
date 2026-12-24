// Espionner : ce qui est posé sur l'image de la caméra cachée (js/cameras.js, spec 2026-12-24-camera-cachee-design.md).
//  - L'intrusion, à l'ouverture : l'écran grésille (« Chut… »), le temps que la pièce soit prête ; l'image s'allume et
//    la caméra cherche l'animal.
//  - Un très court grésillement quand on passe d'une caméra à l'autre.
//  - Les bords de l'objectif, les repères autour de l'animal, le nom de la caméra et l'heure.
// Que du CSS et un petit canvas : rien de plus à calculer sur l'image 3D (l'iPhone peine déjà sur le nombre de points).
import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from 'react'
import { useApp } from '../app/context'
import type { Species } from '../lib/types'
import { NUMERO } from '../../js/cameras.js'
import type { CameraEvent, PetStageHandle, Visee } from './PetStage'
import { cx } from './ui'
import s from './Camera.module.css'

export interface CameraHandle { evenement: (e: CameraEvent) => void; vise: (v: Visee) => void }
type Phase = 'chut' | 'allume' | 'image'

const CHUT = 1300        // ms : le mot a le temps d'être lu, même si la pièce est déjà prête
const TARD = 12000       // ms : la pièce tarde trop, on montre ce qu'il y a
const ALLUME = 450, COUPE = 320, TROUVE = 1400
const REGARDE = 'spy_look' // il a déjà tourné la caméra du doigt : plus besoin de le lui dire
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** De la neige d'écran, redessinée une quinzaine de fois par seconde (une seule fois en mouvements réduits). */
function Neige({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d')!, image = c.createImageData(96, 150), points = new Uint32Array(image.data.buffer)
    const dessine = () => {
      for (let i = 0; i < points.length; i++) { const v = 30 + Math.random() * 150; points[i] = 0xff000000 | (v * .95) << 16 | v << 8 | v * .9 }
      c.putImageData(image, 0, 0)
    }
    dessine()
    if (calme()) return
    const id = setInterval(dessine, 70)
    return () => clearInterval(id)
  }, [])
  return <canvas ref={ref} className={cx(s.neige, className)} width={96} height={150} aria-hidden />
}

/** intrusion : jouer l'ouverture (pas quand on revient d'écrire une lettre). */
export function Camera({ ref, stage, species, partner, intrusion, onEntre }: {
  ref: Ref<CameraHandle>; stage: RefObject<PetStageHandle | null>; species: Species; partner: string; intrusion: boolean; onEntre: () => void
}) {
  const { t } = useApp()
  const [phase, setPhase] = useState<Phase>(intrusion ? 'chut' : 'image')
  const [prete, setPrete] = useState(false)
  const [trouve, setTrouve] = useState(!intrusion)
  const [coupe, setCoupe] = useState(0) // le numéro du changement en cours (0 : aucun)
  const [vue, setVue] = useState<string | null>(null)
  const [heure, setHeure] = useState(() => new Date())
  const [aide, setAide] = useState(() => !localStorage.getItem(REGARDE))
  const repere = useRef<HTMLSpanElement>(null)
  const debut = useRef(0)

  useImperativeHandle(ref, () => ({
    evenement(e) {
      if (e.type === 'prete') setPrete(true)
      else if (e.type === 'coupe') setCoupe(n => n + 1)
      else if (e.nom) setVue(e.nom)
    },
    vise(v) { // à chaque image : hors de React
      const el = repere.current
      if (!el) return
      el.style.opacity = v ? '' : '0'
      if (v) el.style.transform = `translate(${v.x.toFixed(1)}px, ${v.y.toFixed(1)}px) scale(${Math.min(1.7, Math.max(.45, v.taille * 1.35 / 120)).toFixed(2)})`
    },
  }), [])

  useEffect(() => { const id = setInterval(() => setHeure(new Date()), 1000); return () => clearInterval(id) }, [])
  useEffect(() => { if (!coupe) return; const id = setTimeout(() => setCoupe(0), COUPE); return () => clearTimeout(id) }, [coupe])

  // L'intrusion : le mot, puis l'image s'allume et la caméra cherche
  const entre = useRef(onEntre)
  useEffect(() => { entre.current = onEntre }, [onEntre])
  useEffect(() => {
    if (phase !== 'chut') return
    debut.current ||= performance.now()
    const passe = performance.now() - debut.current
    const id = setTimeout(() => { stage.current?.cherche(); entre.current(); setPhase(calme() ? 'image' : 'allume') }, Math.max(0, (prete ? CHUT : TARD) - passe))
    return () => clearTimeout(id)
  }, [phase, prete, stage])
  useEffect(() => { if (phase !== 'allume') return; const id = setTimeout(() => setPhase('image'), ALLUME); return () => clearTimeout(id) }, [phase])
  useEffect(() => { if (phase !== 'image' || trouve) return; const id = setTimeout(() => setTrouve(true), TROUVE); return () => clearTimeout(id) }, [phase, trouve])

  // Dès qu'on a fait glisser l'image une fois, l'aide disparaît pour de bon
  const calque = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!aide) return
    const cadre = calque.current!.parentElement!
    let x = 0, y = 0, tenu = false
    const bas = (e: PointerEvent) => { tenu = e.target instanceof HTMLCanvasElement; x = e.clientX; y = e.clientY }
    const bouge = (e: PointerEvent) => { if (tenu && Math.hypot(e.clientX - x, e.clientY - y) > 40) { localStorage.setItem(REGARDE, '1'); setAide(false) } }
    const haut = () => { tenu = false }
    cadre.addEventListener('pointerdown', bas); cadre.addEventListener('pointermove', bouge); cadre.addEventListener('pointerup', haut); cadre.addEventListener('pointercancel', haut)
    return () => { cadre.removeEventListener('pointerdown', bas); cadre.removeEventListener('pointermove', bouge); cadre.removeEventListener('pointerup', haut); cadre.removeEventListener('pointercancel', haut) }
  }, [aide])

  const numero = NUMERO[(vue ?? (species === 'capybara' ? 'gauche' : 'droite')) as keyof typeof NUMERO]
  return (
    <>
      <div ref={calque} className={cx(s.objectif, phase === 'allume' && s.allume)} aria-hidden>
        <span ref={repere} className={cx(s.repere, trouve && phase === 'image' && s.trouve)} />
        {coupe > 0 && <Neige key={coupe} />}
      </div>
      <p className={s.infos}>
        <span>{t.spyCam(numero, species)} · {heure.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
        {aide && trouve && <span className={s.aide}>{t.spyLook}</span>}
      </p>
      {phase !== 'image' && (
        <div className={cx(s.chut, phase === 'allume' && s.part)}>
          <Neige />
          {phase === 'chut' && <p role="status">{t.spyHush(partner)}</p>}
        </div>
      )}
    </>
  )
}
