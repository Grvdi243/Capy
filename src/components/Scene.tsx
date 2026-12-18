// Scène Mbayo ↔ Abi (docs/superpowers/specs/2026-12-18-scenes-design.md) : un court dialogue en
// situation, après les cartes « Nouveau » d'une leçon. Non notée. Chaque réplique dans la voix de
// son personnage ; rien ne se joue tout seul ; toucher une bulle la rejoue.
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { MessagesSquare, Square, Volume2 } from 'lucide-react'
import { VOICES, phraseUrl, playSequence, stopVoice, warm } from '../../js/voice.js'
import { Button, cx } from './ui'
import s from './Scene.module.css'

export interface SceneLine { who: string; t: string; tr: string }
export interface SceneData { where: string; lines: SceneLine[] }

interface Props {
  scene: SceneData
  course: string           // la langue apprise (dossier des voix)
  muted: boolean
  labels: { badge: string; listen: string; stop: string; next: string }
  onNext?: () => void      // sans : pas de bouton « Continuer » (page de relecture)
}

export function Scene({ scene, course, muted, labels, onNext }: Props) {
  const [speaking, setSpeaking] = useState(-1)
  const voices: { id: string; name: string }[] = VOICES[course as keyof typeof VOICES] ?? []
  const nameOf = (who: string) => voices.find(v => v.id === who)?.name ?? who
  const first = scene.lines[0]?.who        // le premier à parler est à gauche
  const urls = scene.lines.map(l => phraseUrl(course, l.t, l.who))

  // Tout précharger (iPhone : la réplique suivante doit être prête quand la précédente finit)
  useEffect(() => { warm(urls) }, [course, scene]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stopVoice, [])           // on quitte la carte : la scène s'arrête
  // Voix coupée pendant la scène (setMuted l'arrête) : plus rien ne parle
  const now = muted ? -1 : speaking
  const playing = now >= 0
  return (
    <motion.div className={s.card} initial={{ scale: .94, rotate: 1 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
      <span className={s.badge}><MessagesSquare size={14} strokeWidth={2.75} aria-hidden /> {labels.badge}</span>
      <p className={s.where}>{scene.where}</p>
      <ol className={s.lines}>
        {scene.lines.map((l, i) => (
          <li key={i} className={cx(s.line, l.who === first ? s.left : s.right)}>
            {/* Le prénom à la première réplique seulement : ensuite, le côté et la couleur suffisent */}
            {scene.lines.findIndex(x => x.who === l.who) === i && <span className={s.who}>{nameOf(l.who)}</span>}
            <button
              type="button"
              className={cx(s.bubble, now === i && s.speaking)}
              aria-label={`${nameOf(l.who)} : ${l.t}, ${l.tr}`}
              onClick={() => playSequence([urls[i]], (k: number) => setSpeaking(k < 0 ? -1 : i))}
            >
              <span className={s.target}>{l.t}</span>
              <span className={s.meaning}>{l.tr}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className={s.actions}>
        {!muted && (playing ? (
          <Button variant="secondary" onClick={() => { stopVoice(); setSpeaking(-1) }}>
            <Square size={18} strokeWidth={2.75} /> {labels.stop}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => playSequence(urls, setSpeaking)}>
            <Volume2 size={20} strokeWidth={2.5} /> {labels.listen}
          </Button>
        ))}
        {onNext && <Button onClick={onNext}>{labels.next}</Button>}
      </div>
    </motion.div>
  )
}
