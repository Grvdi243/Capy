// Scène Mbayo ↔ Abi (docs/superpowers/specs/2026-12-18-scenes-design.md) : un court dialogue en
// situation, après les cartes « Nouveau » d'une leçon. Non notée. Chaque réplique dans la voix de
// son personnage ; rien ne se joue tout seul : chaque message se joue par son propre bouton
// (re-toucher : pause), il n'y a pas de « tout écouter » (choix de Glady).
// Deux présentations : « vocal » (bulle de message vocal : lecture, forme d'onde, durée ; le texte
// et son sens sont cachés, le petit œil les montre juste en dessous : on écoute
// d'abord) ou « texte » (bulle de BD).
import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Eye, EyeOff, MessagesSquare, Pause, Play } from 'lucide-react'
import { VOICES, fnv1a, phraseUrl, playSequence, stopVoice, voiceProgress, warm } from '../../js/voice.js'
import { Button, cx } from './ui'
import s from './Scene.module.css'

export interface SceneLine { who: string; t: string; tr: string }
export interface SceneData { where: string; lines: SceneLine[] }
export type SceneLook = 'voice' | 'text'

interface Props {
  scene: SceneData
  course: string           // la langue apprise (dossier des voix)
  muted: boolean
  look?: SceneLook
  labels: { badge: string; next: string; showText: string; hideText: string }
  onNext?: () => void      // sans : pas de bouton « Suivant » (page de relecture)
  textOpen?: boolean       // texte des vocaux affiché d'emblée (page de relecture) ; caché par défaut
  cast?: Record<string, string> // prénom du personnage de chaque voix (COURSES[langue].cast) ; jamais le nom de la voix
}

// La forme d'onde : des barres tirées du texte (toujours les mêmes pour une réplique)
const BARS = 26
function bars(text: string) {
  let h = parseInt(fnv1a(text), 16)
  return Array.from({ length: BARS }, (_, i) => {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0
    const envelope = Math.sin(Math.PI * (i + .5) / BARS) * .55 + .45 // plus haut au milieu
    return .18 + .82 * envelope * ((h % 1000) / 1000 * .7 + .3)
  })
}
// Typographie française : « ? » ou « ! » jamais seul en début de ligne
const fr = (text: string) => text.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const clock = (sec: number) => `0:${String(Math.max(1, Math.round(sec))).padStart(2, '0')}`

export function Scene({ scene, course, muted, look = 'voice', labels, onNext, textOpen = false, cast = {} }: Props) {
  const [speaking, setSpeaking] = useState(-1)
  const [progress, setProgress] = useState(0)
  const [durations, setDurations] = useState<number[]>([])
  const [shown, setShown] = useState<Set<number>>(() => new Set(textOpen ? scene.lines.map((_, i) => i) : [])) // bulles dont on a affiché le texte
  const toggleText = (i: number) => setShown(prev => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const voices: { id: string; name: string }[] = VOICES[course as keyof typeof VOICES] ?? []
  const nameOf = (who: string) => cast[who] ?? voices.find(v => v.id === who)?.name ?? who
  const first = scene.lines[0]?.who        // le premier à parler est à gauche
  const urls = scene.lines.map(l => phraseUrl(course, l.t, l.who))

  // Tout précharger (iPhone : la réplique suivante doit être prête quand la précédente finit),
  // et lire la durée de chaque vocal
  useEffect(() => {
    warm(urls)
    const audios = urls.map((u, i) => {
      const a = new Audio()
      a.preload = 'metadata'
      a.onloadedmetadata = () => setDurations(d => { const n = [...d]; n[i] = a.duration; return n })
      a.src = u
      return a
    })
    return () => audios.forEach(a => { a.onloadedmetadata = null; a.removeAttribute('src') })
  }, [course, scene]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stopVoice, [])           // on quitte la carte : la scène s'arrête

  // Voix coupée pendant la scène (setMuted l'arrête) : plus rien ne parle
  const now = muted ? -1 : speaking
  const playing = now >= 0

  // La conversation défile dans la carte (comme une messagerie) : la bulle qui parle reste visible
  const items = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    if (now >= 0) items.current[now]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [now])

  // La forme d'onde avance pendant la lecture
  const frame = useRef(0)
  useEffect(() => {
    if (!playing || look !== 'voice') return
    const tick = () => { setProgress(voiceProgress()); frame.current = requestAnimationFrame(tick) }
    frame.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.current)
  }, [playing, now, look])

  const playLine = (i: number) => {
    if (now === i) { stopVoice(); return } // re-toucher le vocal qui parle : pause
    setProgress(0)
    playSequence([urls[i]], (k: number) => setSpeaking(k < 0 ? -1 : i))
  }

  return (
    <motion.div className={s.card} initial={{ scale: .94, rotate: 1 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
      <span className={s.badge}><MessagesSquare size={14} strokeWidth={2.75} aria-hidden /> {labels.badge}</span>
      <p className={s.where}>{fr(scene.where)}</p>
      <ol className={s.lines}>
        {scene.lines.map((l, i) => {
          const named = scene.lines.findIndex(x => x.who === l.who) === i
          return (
            <li key={i} ref={el => { items.current[i] = el }} className={cx(s.line, l.who === first ? s.left : s.right)}>
              {/* Le prénom à la première réplique seulement : ensuite, le côté et la couleur suffisent */}
              {named && <span className={s.who}>{nameOf(l.who)}</span>}
              {look === 'voice' ? (
                <div className={cx(s.note, now === i && s.speaking)}>
                  <button type="button" className={s.play} aria-label={`${nameOf(l.who)} : ${l.t}`} onClick={() => playLine(i)}>
                    {now === i ? <Pause size={15} strokeWidth={3} aria-hidden /> : <Play size={15} strokeWidth={3} aria-hidden />}
                  </button>
                  <span className={s.wave} aria-hidden>
                    {bars(l.t).map((h, k) => (
                      <i key={k} style={{ height: `${Math.round(h * 100)}%` }} className={now === i && k / BARS < progress ? s.done : undefined} />
                    ))}
                  </span>
                  <span className={s.time}>{durations[i] ? clock(durations[i]) : '0:0·'}</span>
                  <button type="button" className={cx(s.textToggle, shown.has(i) && s.textOn)} aria-expanded={shown.has(i)}
                    aria-label={shown.has(i) ? labels.hideText : labels.showText} onClick={() => toggleText(i)}>
                    {shown.has(i) ? <EyeOff size={18} strokeWidth={2.5} aria-hidden /> : <Eye size={18} strokeWidth={2.5} aria-hidden />}
                  </button>
                  {shown.has(i) && (
                    <motion.span className={s.caption} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .15 }}>
                      <span className={s.target}>{fr(l.t)}</span>
                      <span className={s.meaning}>{fr(l.tr)}</span>
                    </motion.span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  className={cx(s.bubble, now === i && s.speaking)}
                  aria-label={`${nameOf(l.who)} : ${l.t}, ${l.tr}`}
                  onClick={() => playLine(i)}
                >
                  <span className={s.target}>{fr(l.t)}</span>
                  <span className={s.meaning}>{fr(l.tr)}</span>
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {onNext && <Button className={s.next} onClick={onNext}>{labels.next}</Button>}
    </motion.div>
  )
}
