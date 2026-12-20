// La carte « À toi de dire » (prononciation notée, non comptée dans la leçon) :
// on écoute la phrase, on la dit (toucher pour commencer, toucher pour arrêter), ElevenLabs Scribe
// la transcrit (Edge Function `speech`), la note vient de js/speech.js : chaque mot vert ou rouge.
// 3 essais par carte, la meilleure note est gardée (onScore). Spec : docs/superpowers/specs/2026-12-20-prononciation-design.md
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LoaderCircle, Mic, Square, Volume2 } from 'lucide-react'
import { useApp } from '../app/context'
import { scoreSpeech } from '../../js/speech.js'
import { phraseUrls, sayPhrase, stopVoice, warm } from '../../js/voice.js'
import { duckMusic } from '../../js/music.js'
import { playSfx } from '../../js/sfx.js'
import { acceptSpeech, askMic, blockSpeech, pauseSpeech, speechAccepted, SpeechQuota, startRecording, transcribe, type Recording } from '../lib/speech'
import { Button, IconButton, cx } from './ui'
import { Sheet, sheetStyles } from './Sheet'
import type { TileItem } from './Tiles'
import s from './Say.module.css'

export const SAY_TRIES = 3

type Phase = 'idle' | 'starting' | 'rec' | 'wait'
interface Result { score: number; words: { w: string; ok: boolean }[]; heard: string }

export function Say({ item, learning, onScore, onNext }: {
  item: TileItem; learning: string
  onScore: (score: number) => void; onNext: () => void
}) {
  const { t } = useApp()
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<Result | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [tries, setTries] = useState(0)
  const [ended, setEnded] = useState(false) // micro refusé, quota, panne : plus d'essai sur cette carte
  const [consent, setConsent] = useState(() => !speechAccepted())
  const rec = useRef<Recording | null>(null)

  useEffect(() => {
    warm(phraseUrls(learning, item.t))
    return () => { rec.current?.cancel(); rec.current = null; duckMusic(false) }
  }, [learning, item.t])

  const stop = async () => {
    const r = rec.current
    if (!r) return
    rec.current = null
    setPhase('wait')
    const audio = await r.stop()
    duckMusic(false)
    if (!audio) { setMsg(t.sayShort); setPhase('idle'); return }
    try {
      const { text } = await transcribe(learning, audio)
      const sc = scoreSpeech(learning, text, item.t, item.alt ?? [])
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
      rec.current = await startRecording(() => setPhase('rec'), () => { void stop() })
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
  const later = () => { setConsent(false); pauseSpeech(); onNext() }

  const canTry = !ended && tries < SAY_TRIES
  const hint = phase === 'rec' ? t.sayStop : phase === 'wait' ? t.sayWait : result ? t.sayRetry : t.sayTap

  return (
    <>
      <motion.div className={s.card} initial={{ scale: .9, rotate: 2 }} animate={{ scale: 1, rotate: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
        <span className={s.badge}><Mic size={14} strokeWidth={2.75} aria-hidden /> {t.sayBadge}</span>
        <div className={s.row}>
          <p className={s.target}>{item.t}</p>
          <IconButton label={t.listen} disabled={phase === 'rec'} onClick={() => sayPhrase(learning, item.t)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>
        </div>
        <p className={s.meaning}>{item.tr}</p>
        <AnimatePresence>
          {result && (
            <motion.div key={tries} className={s.result} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} role="status">
              <p className={s.verdict}><b className={result.score >= 7 ? s.good : s.bad}>{result.score}/10</b> {t.sayVerdict(result.score)}</p>
              <p className={s.words}>{result.words.map((w, i) => <span key={i} className={w.ok ? s.ok : s.ko}>{w.w}</span>)}</p>
              <p className={s.heard}>{result.heard ? <>{t.sayHeard} « {result.heard} »</> : t.sayNothing}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {msg && <p className={s.msg} role="status">{msg}</p>}

      {canTry && (
        <div className={s.micZone}>
          {/* Pas le « toc » des boutons : le micro l'enregistrerait */}
          <button type="button" className={cx(s.mic, phase === 'rec' && s.recording)} onClick={toggle}
            disabled={phase === 'starting' || phase === 'wait'} aria-label={hint}>
            {phase === 'rec' ? <Square size={28} strokeWidth={2.75} fill="currentColor" />
              : phase === 'wait' || phase === 'starting' ? <LoaderCircle size={30} strokeWidth={2.75} className={s.spin} />
              : <Mic size={32} strokeWidth={2.5} />}
          </button>
          <span className={s.hint}>{hint}</span>
        </div>
      )}
      {learning === 'lingala' && <p className={s.approx}>{t.sayApprox}</p>}

      <Button variant={result || !canTry ? 'primary' : 'secondary'} disabled={phase === 'rec' || phase === 'wait'} onClick={onNext}>{t.next}</Button>
      {!result && canTry && phase === 'idle' && <button type="button" className={s.cant} onClick={later}>{t.sayCant}</button>}

      <Sheet open={consent} onClose={() => setConsent(false)} label={t.sayConsentTitle}>
        <div className={sheetStyles.form}>
          <p className={sheetStyles.title}>{t.sayConsentTitle}</p>
          <p className={sheetStyles.text}>{t.sayConsentText}</p>
          <Button onClick={() => { void agree() }}>{t.sayConsentOk}</Button>
          <Button variant="secondary" onClick={later}>{t.sayConsentLater}</Button>
        </div>
      </Sheet>
    </>
  )
}
