// Prononciation notée (à part : ni réussite de la leçon ni pièces) : on écoute la phrase, on la dit
// (toucher pour commencer, toucher pour arrêter), ElevenLabs Scribe la transcrit (Edge Function `speech`),
// la note vient de js/speech.js : chaque mot vert ou rouge. 3 essais, la meilleure note est gardée (onScore).
//   SayPanel : le micro et le résultat, posé dans une carte « Nouveau » (micro facultatif) ;
//   Say : la carte « À toi de dire » (révision, leçon déjà réussie : là où il n'y a pas de cartes « Nouveau »).
// Spec : docs/superpowers/specs/2026-12-20-prononciation-design.md
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LoaderCircle, Mic, Square } from 'lucide-react'
import { useApp } from '../app/context'
import { scoreSpeech } from '../../js/speech.js'
import { phraseUrls, sayPhrase, stopVoice, warm } from '../../js/voice.js'
import { duckMusic } from '../../js/music.js'
import { playSfx } from '../../js/sfx.js'
import { acceptSpeech, askMic, blockSpeech, pauseSpeech, speechAccepted, SpeechQuota, startRecording, transcribe, type Recording } from '../lib/speech'
import { fr } from '../lib/typo'
import { Button, Spacer, cx } from './ui'
import { Carte, Ecouter, Phrase, Recto, Suite, Verso } from './Carte'
import { Sheet, sheetStyles } from './Sheet'
import { PrivacyLink } from './Privacy'
import type { TileItem } from './Tiles'
import s from './Say.module.css'

export const SAY_TRIES = 3

type Phase = 'idle' | 'starting' | 'rec' | 'wait'
interface Result { score: number; words: { w: string; ok: boolean }[]; heard: string }

/**
 * Le micro et le résultat. onLater : « Je ne peux pas parler maintenant » / « Pas maintenant »
 * (les cartes sont coupées 15 min). askFirst : la fiche d'accord s'ouvre d'elle-même (sinon au 1er toucher).
 */
export function SayPanel({ item, learning, onScore, onLater, askFirst = false, tapLabel }: {
  item: TileItem; learning: string
  onScore: (score: number) => void; onLater: () => void
  askFirst?: boolean; tapLabel?: string
}) {
  const { t } = useApp()
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<Result | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [tries, setTries] = useState(0)
  const [ended, setEnded] = useState(false) // micro refusé, quota, panne : plus d'essai ici
  const [consent, setConsent] = useState(() => askFirst && !speechAccepted())
  const rec = useRef<Recording | null>(null)
  const alive = useRef(true) // carte quittée pendant l'envoi : la note ne compte plus

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; rec.current?.cancel(); rec.current = null; duckMusic(false) }
  }, [])

  const stop = async () => {
    const r = rec.current
    if (!r) return
    rec.current = null
    setPhase('wait')
    const audio = await r.stop()
    duckMusic(false)
    if (!alive.current) return
    if (!audio) { setMsg(t.sayShort); setPhase('idle'); return }
    try {
      const { text, words } = await transcribe(learning, audio)
      if (!alive.current) return
      const sc = scoreSpeech(learning, text, item.t, item.alt ?? [], words)
      setTries(n => n + 1)
      setResult({ ...sc, heard: text.trim() })
      onScore(sc.score)
      playSfx(sc.score >= 7 ? 'good' : 'bad')
    } catch (e) {
      if (e instanceof SpeechQuota) { blockSpeech(); setMsg(e.reason === 'all' ? t.sayQuotaAll : t.sayQuota) }
      else setMsg(t.sayError)
      setEnded(true)
    }
    setPhase('idle')
  }

  const start = async () => {
    if (!speechAccepted()) { setConsent(true); return }
    stopVoice(); setMsg(null); setPhase('starting'); duckMusic(true)
    try {
      const r = await startRecording(() => setPhase('rec'), () => { void stop() })
      if (alive.current) rec.current = r; else r.cancel()
    } catch {
      duckMusic(false); blockSpeech(); setMsg(t.sayDenied); setEnded(true); setPhase('idle')
    }
  }

  const toggle = () => { if (phase === 'rec') void stop(); else if (phase === 'idle') void start() }

  const agree = async () => {
    acceptSpeech()
    setConsent(false)
    if (!(await askMic())) { blockSpeech(); setMsg(t.sayDenied); setEnded(true) }
  }
  const later = () => { setConsent(false); pauseSpeech(); onLater() }

  const canTry = !ended && tries < SAY_TRIES
  const hint = phase === 'rec' ? t.sayStop : phase === 'wait' ? t.sayWait : result ? t.sayRetry : tapLabel ?? t.sayTap

  return (
    <div className={s.panel}>
      <AnimatePresence>
        {result && (
          <motion.div key={tries} className={s.result} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="status">
            <p className={s.verdict}><b className={result.score >= 7 ? s.good : s.bad}>{result.score}/10</b> {t.sayVerdict(result.score)}</p>
            <p className={s.words}>{result.words.map((w, i) => <span key={i} className={w.ok ? s.ok : s.ko}>{w.w}</span>)}</p>
            <p className={s.heard}>{result.heard ? <>{t.sayHeard} « {result.heard} »</> : t.sayNothing}</p>
          </motion.div>
        )}
      </AnimatePresence>
      {msg && <p className={s.msg} role="status">{msg}</p>}
      {canTry && (
        <div className={s.micZone}>
          {/* Pas le « toc » des boutons : le micro l'enregistrerait */}
          <button type="button" className={cx(s.mic, phase === 'rec' && s.recording)} onClick={toggle}
            disabled={phase === 'starting' || phase === 'wait'} aria-label={hint}>
            {phase === 'rec' ? <Square size={24} strokeWidth={2.75} fill="currentColor" />
              : phase === 'wait' || phase === 'starting' ? <LoaderCircle size={26} strokeWidth={2.75} className={s.spin} />
              : <Mic size={28} strokeWidth={2.5} />}
          </button>
          <span className={s.hint}>{hint}</span>
        </div>
      )}
      {learning === 'lingala' && (result || phase !== 'idle') && <p className={s.approx}>{t.sayApprox}</p>}
      {!result && canTry && phase === 'idle' && <button type="button" className={s.cant} onClick={later}>{t.sayCant}</button>}

      <Sheet open={consent} onClose={() => setConsent(false)} label={t.sayConsentTitle}>
        <div className={sheetStyles.form}>
          <p className={sheetStyles.title}>{t.sayConsentTitle}</p>
          <p className={sheetStyles.text}>{t.sayConsentText} <PrivacyLink className={s.savoirPlus} label={t.privacyMore} /></p>
          <Button onClick={() => { void agree() }}>{t.sayConsentOk}</Button>
          <Button variant="secondary" onClick={later}>{t.sayConsentLater}</Button>
        </div>
      </Sheet>
    </div>
  )
}

/** La carte « À toi de dire » : la phrase, son sens, le micro, puis « Suivant ». */
export function Say({ item, learning, onScore, onNext }: {
  item: TileItem; learning: string
  onScore: (score: number) => void; onNext: () => void
}) {
  const { t } = useApp()
  const [scored, setScored] = useState(false)
  useEffect(() => { warm(phraseUrls(learning, item.t)) }, [learning, item.t])
  return (
    <>
      <Spacer />
      <Carte icone={Mic} titre={t.sayBadge}>
        <Recto ton="appris">
          <Phrase>{item.t}</Phrase>
          <Ecouter label={t.listen} onPlay={() => sayPhrase(learning, item.t)} />
        </Recto>
        <Verso>
          <p className={s.meaning}>{fr(item.tr)}</p>
          <SayPanel item={item} learning={learning} askFirst onLater={onNext}
            onScore={n => { setScored(true); onScore(n) }} />
        </Verso>
      </Carte>
      <Spacer />
      <Suite rang={3} className={s.next}><Button className={s.wide} variant={scored ? 'primary' : 'secondary'} onClick={onNext}>{t.next}</Button></Suite>
    </>
  )
}
