// Leçon (explication), quiz (10 exercices dont 3 en révision) et fin de quiz.
// La progression et le repas sont enregistrés côté serveur à la fin du quiz.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Flame, Heart, Volume2, VolumeX, X } from 'lucide-react'
import { useApp } from '../app/context'
import { api, COINS_PER_WORD } from '../lib/supabase'
import { COURSES } from '../../js/lessons.js'
import { buildSession, currentLesson, visibleLessons } from '../../js/course.js'
import { isMuted, phraseUrl, sayPhrase, setMuted, warm } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, IconButton, Screen, Spacer, cx } from '../components/ui'
import { Flag } from '../components/Flag'
import { Tiles, type TileItem } from '../components/Tiles'
import s from './Lesson.module.css'

type Question =
  | { kind: 'qcm'; reverse: boolean; prompt: string; answer: string; choices: string[] }
  | { kind: 'drill'; prompt: string; answer: string; choices: string[] }
  | { kind: 'tiles'; prompt: string; item: TileItem; tiles: string[] }

function useLesson() {
  const { state, passed } = useApp()
  const learning = state!.me!.learning
  const course = COURSES[learning]
  const lesson = currentLesson(course, passed)
  const vis = visibleLessons(course)
  return { learning, course, lesson, index: lesson ? vis.indexOf(lesson) + 1 : 0, total: vis.length }
}

// ---------------- Explication ----------------
export function LessonScreen() {
  const { t, setView } = useApp()
  const { learning, lesson, index, total } = useLesson()
  if (!lesson) return null
  return (
    <Screen>
      <div className={s.head}>
        <span className={s.kicker}><Flag of={learning} /> {t.lessonOf(index, total)}</span>
        <Spacer />
        <IconButton label={t.quit} onClick={() => setView(null)}><X size={22} strokeWidth={2.75} /></IconButton>
      </div>
      <h1 className={s.title}>{lesson.title}</h1>
      <div className={s.cards} aria-label={t.breakdown}>
        {lesson.breakdown.map(([word, gloss]: [string, string], i: number) => (
          <motion.div
            key={word + i} className={s.word}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: .08 * i + .1, type: 'spring', stiffness: 300, damping: 22 }}
          >
            <b>{word}</b><small>{gloss}</small>
          </motion.div>
        ))}
      </div>
      <p className={s.explain}>{lesson.explain}</p>
      <Spacer />
      <Button onClick={() => setView({ kind: 'quiz' })}>{t.start}</Button>
    </Screen>
  )
}

// ---------------- Quiz ----------------
export function QuizScreen() {
  const { t, passed, setView, setProgress, route, fail } = useApp()
  const { learning, course, lesson } = useLesson()
  const questions = useMemo<Question[]>(() => (lesson ? buildSession(course, lesson, passed) : []), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [streak, setStreak] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean; answer: string } | null>(null)
  const [muted, setMutedState] = useState(isMuted())
  const goodRef = useRef(0)
  const [results, setResults] = useState<boolean[]>([])
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const ex = questions[i]
  useEffect(() => { if (ex?.kind === 'tiles') warm([phraseUrl(learning, ex.item.t)]) }, [ex, learning])
  if (!lesson || !ex) return null

  const finish = (score: number) => {
    const total = questions.length
    setView({ kind: 'end', good: score, total, lessonId: lesson.id })
    // Enregistrer la leçon, puis gagner les pièces (l'écran de fin se met à jour tout seul)
    api.completeLesson(lesson.id, score, total).then(setProgress, fail)
      .then(() => api.feed(score)).then(route, fail)
  }

  const answer = (ok: boolean, correct: string, choice: string | null, tiles: boolean) => {
    if (feedback) return
    setPicked(choice)
    setFeedback({ ok, answer: correct })
    setResults(r => [...r, ok])
    if (ok) { goodRef.current++; setStreak(n => n + 1) } else setStreak(0)
    // Bruitage : carillon (un plus riche toutes les 3 bonnes réponses d'affilée), ou deux notes graves
    playSfx(ok ? ((streak + 1) % 3 === 0 ? 'streak' : 'good') : 'bad')
    // Étiquettes : le temps d'entendre la phrase relue
    const wait = ok ? (tiles ? 1800 : 700) : tiles ? 2500 : 1600
    timer.current = window.setTimeout(() => {
      if (i + 1 >= questions.length) return finish(goodRef.current)
      setI(i + 1); setPicked(null); setFeedback(null)
    }, wait)
  }

  const label = ex.kind === 'tiles' ? t.build : ex.kind === 'drill' ? t.transform : ex.reverse ? t.howSay : t.whatMeans
  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }

  return (
    <Screen>
      <div className={s.head}>
        <IconButton label={t.quit} onClick={() => setView(null)}><X size={22} strokeWidth={2.75} /></IconButton>
        <div className={s.progress} role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={i} aria-label={t.question(i + 1, questions.length)}>
          {questions.map((_, k) => <span key={k} className={cx(s.seg, results[k] === true && s.segDone, results[k] === false && s.segMiss, k === i && results[k] === undefined && s.segNow)} />)}
        </div>
        <IconButton label={muted ? t.unmute : t.mute} onClick={toggleMute}>
          {muted ? <VolumeX size={20} strokeWidth={2.5} /> : <Volume2 size={20} strokeWidth={2.5} />}
        </IconButton>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          style={{ display: 'grid', gap: 18 }}
          initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}
          transition={{ duration: .22, ease: 'easeOut' }}
        >
          <p className={s.label}>{label}</p>
          <div className={s.promptRow}>
            <p className={s.prompt}>{ex.prompt}</p>
            {ex.kind === 'tiles' && (
              <IconButton label={t.listen} onClick={() => sayPhrase(learning, ex.item.t)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>
            )}
          </div>
          {streak >= 2 && <span className={s.streak}><Flame size={16} strokeWidth={2.5} aria-hidden /> {t.streak(streak)}</span>}

          {ex.kind === 'tiles' ? (
            <>
              <Tiles item={ex.item} words={ex.tiles} locked={Boolean(feedback)} voice={learning} showSolution={false} onAnswer={ok => answer(ok, ex.item.t, null, true)} />
              <p className={s.credit}>Voix : ElevenLabs</p>
            </>
          ) : (
            <div className={s.choices}>
              {ex.choices.map(c => (
                <Button
                  key={c} variant="secondary"
                  className={cx(s.choice, feedback && c === ex.answer && s.choiceGood, feedback && picked === c && c !== ex.answer && s.choiceBad)}
                  onClick={() => answer(c === ex.answer, ex.answer, c, false)}
                  disabled={Boolean(feedback) && c !== ex.answer && picked !== c}
                >
                  {c}
                </Button>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {feedback && (
          <motion.div
            className={cx(s.feedback, feedback.ok ? s.feedbackGood : s.feedbackBad)}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            role="status"
          >
            {feedback.ok ? <Check size={24} strokeWidth={3} aria-hidden /> : <X size={24} strokeWidth={3} aria-hidden />}
            {feedback.ok ? t.good : <>{t.answerWas} <span>{feedback.answer}</span></>}
          </motion.div>
        )}
      </AnimatePresence>
    </Screen>
  )
}

// ---------------- Fin du quiz ----------------
export function EndScreen({ good, total, lessonId }: { good: number; total: number; lessonId: string }) {
  const { t, passed, setView } = useApp()
  const { course } = useLesson()
  // Le verdict n'est connu qu'au retour du serveur (complete_lesson met à jour la progression)
  const [initial] = useState(passed)
  const settled = passed !== initial
  const ok = passed.has(lessonId)
  // Bruitage du verdict, une fois connu ; puis les pièces gagnées
  useEffect(() => {
    if (!settled) return
    playSfx(ok ? 'lesson_win' : 'lesson_fail')
    if (good > 0) playSfx('coins', { delay: ok ? 1.6 : 1 })
  }, [settled]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = currentLesson(course, passed)
  const ringColor = good >= 8 ? 'var(--mint)' : good >= 5 ? 'var(--sun-soft)' : 'var(--tomato-soft)'
  return (
    <Screen>
      <div className={s.score}>
        <motion.div
          className={s.scoreRing} style={{ background: ringColor }}
          initial={{ scale: .4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        >
          <span>{good}<small>/{total}</small></span>
        </motion.div>
      </div>
      <div className={s.rewards}>
        {good > 0 ? (
          <span className={s.reward}><CoinIcon size={16} /> +{good * COINS_PER_WORD}</span>
        ) : (
          <span className={s.reward}><Heart size={18} strokeWidth={2.5} aria-hidden /> {t.fed(0)}</span>
        )}
      </div>
      {settled && (
        <motion.p className={s.verdict} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {ok ? t.passed(next && next.id !== lessonId ? next.title : undefined) : t.retry}
        </motion.p>
      )}
      <Spacer />
      <Button onClick={() => setView(null)}>{t.back}</Button>
    </Screen>
  )
}
