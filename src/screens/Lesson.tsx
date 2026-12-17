// Leçon (explication), quiz en escalier (~15 exercices notés, js/course.js) et fin de quiz.
// La progression et le repas sont enregistrés côté serveur à la fin du quiz.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Flame, Heart, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { useApp } from '../app/context'
import { api, COINS_PER_WORD } from '../lib/supabase'
import { COURSES } from '../../js/lessons.js'
import { advance, buildReview, buildSession, canTile, createRun, currentLesson, currentStep, notePractice, reviewPool, runDone, runScore, scoreOn10, sessionPool, stepItems, tauntDue, tileWords, visibleLessons } from '../../js/course.js'
import { loadPractice, savePractice } from '../lib/practice'
import { isMuted, phraseUrl, sayPhrase, sayWord, setMuted, warm } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, IconButton, Screen, Spacer, cx } from '../components/ui'
import { Flag } from '../components/Flag'
import { Tiles, type TileItem } from '../components/Tiles'
import { Pairs } from '../components/Pairs'
import { Taunt, type TauntHandle } from '../components/Taunt'
import s from './Lesson.module.css'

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

// ---------------- Quiz : une leçon en escalier (js/course.js buildSession) ----------------
// Cartes « Nouveau » (non notées) → reconnaître → comment dit-on → associer les paires →
// construire dans sa langue → transformer → construire dans la langue apprise. Les erreurs
// reviennent à la fin (au plus 2 fois) ; la note ne compte que la première tentative.
type Step =
  | { id: number; retry?: boolean; kind: 'new'; item: TileItem }
  | { id: number; retry?: boolean; kind: 'qcm'; reverse: boolean; prompt: string; answer: string; choices: string[]; item: TileItem }
  | { id: number; retry?: boolean; kind: 'drill'; prompt: string; answer: string; choices: string[] }
  | { id: number; retry?: boolean; kind: 'tiles'; native: boolean; prompt: string; item: TileItem; source?: TileItem; tiles: string[] }
  | { id: number; retry?: boolean; kind: 'pairs'; pairs: { id: number; t: string; tr: string }[]; left: number[]; right: number[] }
interface Run { queue: Step[]; pos: number; first: Record<number, boolean>; tries: Record<number, number> }

// La voix d'une phrase de la langue apprise, si elle a un fichier (phrase à étiquettes, ou un seul mot)
const hasVoice = (it: TileItem) => canTile(it) || tileWords(it.t).length === 1
function speak(learning: string, it: TileItem) {
  if (canTile(it)) sayPhrase(learning, it.t)
  else if (tileWords(it.t).length === 1) sayWord(learning, it.t)
}

export function QuizScreen({ review = false }: { review?: boolean }) {
  const { t, state, passed, setView, setProgress, route, fail } = useApp()
  const { learning, course, lesson } = useLesson()
  const rival = state?.partner_pet?.species // son animal vient narguer quand on se trompe
  // Révision : toutes les leçons réussies, les phrases ratées ou pas vues depuis longtemps d'abord
  const pool = useMemo(() => (review ? reviewPool(course, passed) : lesson ? sessionPool(course, lesson, passed) : []), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [run, setRun] = useState<Run>(() => createRun(
    review ? buildReview(course, passed, loadPractice(learning)) : lesson ? buildSession(course, lesson, passed) : [],
  ) as Run)
  const [streak, setStreak] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean; answer: string } | null>(null)
  const [muted, setMutedState] = useState(isMuted())
  const timer = useRef<number | undefined>(undefined)
  const taunt = useRef<TauntHandle>(null)
  const wrong = useRef({ count: 0, lastTaunt: 0, timer: undefined as number | undefined })
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(wrong.current.timer) }, [])

  const ex = currentStep(run) as Step | null
  useEffect(() => {
    if (!ex) return
    if (ex.kind === 'new' && canTile(ex.item)) warm([phraseUrl(learning, ex.item.t)])
    if (ex.kind === 'tiles' && !ex.native) warm([phraseUrl(learning, ex.item.t)])
  }, [ex, learning])
  if ((!lesson && !review) || !ex) return null

  const finish = (done: Run) => {
    const { good, total } = runScore(done)
    if (review) { // pas de progression de leçon : seulement les pièces (plafond et anti-spam du serveur)
      setView({ kind: 'end', good, total, lessonId: '', review: true })
      api.feed(scoreOn10({ good, total })).then(route, fail)
      return
    }
    if (!lesson) return
    setView({ kind: 'end', good, total, lessonId: lesson.id })
    // Enregistrer la leçon, puis gagner les pièces sur 10 (l'économie ne dépend pas du nombre d'exercices)
    api.completeLesson(lesson.id, good, total).then(setProgress, fail)
      .then(() => api.feed(scoreOn10({ good, total }))).then(route, fail)
  }
  const next = (ok: boolean) => {
    const after = advance(run, ok, pool) as Run
    if (runDone(after)) return finish(after)
    setRun(after); setPicked(null); setFeedback(null)
  }

  const answer = (ok: boolean, correct: string, choice: string | null, slow: boolean) => {
    if (feedback) return
    if (review && ex.kind !== 'new') savePractice(learning, notePractice(loadPractice(learning), stepItems(ex), ok))
    setPicked(choice)
    setFeedback({ ok, answer: correct })
    if (ok) setStreak(n => n + 1); else setStreak(0)
    // L'animal de l'autre vient narguer (à la 2e erreur, puis de temps en temps : js/course.js tauntDue)
    if (!ok) {
      const w = wrong.current
      w.count += 1
      if (tauntDue(w.count, w.lastTaunt)) {
        w.lastTaunt = w.count
        w.timer = window.setTimeout(() => taunt.current?.play(), 350)
      }
    }
    // Bruitage : carillon (un plus riche toutes les 3 bonnes réponses d'affilée), ou deux notes graves
    playSfx(ok ? ((streak + 1) % 3 === 0 ? 'streak' : 'good') : 'bad')
    // Étiquettes : le temps d'entendre la phrase relue
    const wait = ok ? (slow ? 1800 : 700) : slow ? 2500 : 1600
    timer.current = window.setTimeout(() => next(ok), wait)
  }

  const label = ex.kind === 'new' ? t.newLabel
    : ex.kind === 'pairs' ? t.pairsLabel
    : ex.kind === 'tiles' ? (ex.native ? t.translateTiles : t.build)
    : ex.kind === 'drill' ? t.transform : ex.reverse ? t.howSay : t.whatMeans
  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }
  const progress = run.pos / run.queue.length
  // La phrase de la langue apprise affichée en question (pour le bouton « écouter »)
  const spoken: TileItem | null = ex.kind === 'new' ? ex.item
    : ex.kind === 'tiles' ? (ex.native ? ex.source ?? null : ex.item)
    : ex.kind === 'qcm' && !ex.reverse ? ex.item : null

  return (
    <Screen>
      <div className={s.head}>
        <IconButton label={t.quit} onClick={() => setView(null)}><X size={22} strokeWidth={2.75} /></IconButton>
        <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <motion.span className={s.barFill} animate={{ width: `${Math.max(4, progress * 100)}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
        </div>
        <IconButton label={muted ? t.unmute : t.mute} onClick={toggleMute}>
          {muted ? <VolumeX size={20} strokeWidth={2.5} /> : <Volume2 size={20} strokeWidth={2.5} />}
        </IconButton>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={ex.id}
          style={{ display: 'grid', gap: 18 }}
          initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}
          transition={{ duration: .22, ease: 'easeOut' }}
        >
          <p className={s.label}>{ex.retry && <span className={s.retryTag}><RotateCcw size={14} strokeWidth={3} aria-hidden /> {t.retryTag}</span>} {label}</p>

          {ex.kind === 'new' ? (
            <motion.div className={s.newCard} initial={{ scale: .9, rotate: -2 }} animate={{ scale: 1, rotate: -1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
              <span className={s.newBadge}><Sparkles size={14} strokeWidth={2.75} aria-hidden /> {t.newBadge}</span>
              <div className={s.promptRow}>
                <p className={s.newTarget}>{ex.item.t}</p>
                {hasVoice(ex.item) && <IconButton label={t.listen} onClick={() => speak(learning, ex.item)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>}
              </div>
              <p className={s.newMeaning}>{ex.item.tr}</p>
            </motion.div>
          ) : ex.kind !== 'pairs' && (
            <div className={s.promptRow}>
              <p className={s.prompt}>{ex.prompt}</p>
              {spoken && hasVoice(spoken) && (
                <IconButton label={t.listen} onClick={() => speak(learning, spoken)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>
              )}
            </div>
          )}
          {streak >= 2 && ex.kind !== 'new' && <span className={s.streak}><Flame size={16} strokeWidth={2.5} aria-hidden /> {t.streak(streak)}</span>}

          {ex.kind === 'new' ? (
            <Button onClick={() => next(true)}>{t.next}</Button>
          ) : ex.kind === 'pairs' ? (
            // Une erreur de paire est permise ; au-delà, l'exercice revient à la fin
            <Pairs pairs={ex.pairs} left={ex.left} right={ex.right} voice={learning}
              onDone={m => answer(m <= 1, '', null, false)} />
          ) : ex.kind === 'tiles' ? (
            <>
              <Tiles item={ex.item} words={ex.tiles} locked={Boolean(feedback)} voice={ex.native ? undefined : learning} showSolution={false}
                onAnswer={ok => answer(ok, ex.item.t, null, !ex.native)} />
              {!ex.native && <p className={s.credit}>Voix : ElevenLabs</p>}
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
            {feedback.ok ? t.good : feedback.answer ? <>{t.answerWas} <span>{feedback.answer}</span></> : t.pairsAgain}
          </motion.div>
        )}
      </AnimatePresence>
      {rival && <Taunt ref={taunt} species={rival} />}
    </Screen>
  )
}

// ---------------- Fin du quiz ----------------
export function EndScreen({ good, total, lessonId, review = false }: { good: number; total: number; lessonId: string; review?: boolean }) {
  const { t, passed, setView } = useApp()
  const { course } = useLesson()
  // Le verdict n'est connu qu'au retour du serveur (complete_lesson met à jour la progression)
  const [initial] = useState(passed)
  const on10 = scoreOn10({ good, total }) // comme le serveur : réussie à 8/10
  const settled = review || passed !== initial // révision : rien à attendre du serveur
  const ok = review ? on10 >= 8 : passed.has(lessonId)
  // Bruitage du verdict, une fois connu ; puis les pièces gagnées
  useEffect(() => {
    if (!settled) return
    playSfx(ok ? 'lesson_win' : 'lesson_fail')
    if (good > 0) playSfx('coins', { delay: ok ? 1.6 : 1 })
  }, [settled]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = currentLesson(course, passed)
  const ringColor = on10 >= 8 ? 'var(--mint)' : on10 >= 5 ? 'var(--sun-soft)' : 'var(--tomato-soft)'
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
          <span className={s.reward}><CoinIcon size={16} /> +{on10 * COINS_PER_WORD}</span>
        ) : (
          <span className={s.reward}><Heart size={18} strokeWidth={2.5} aria-hidden /> {t.fed(0)}</span>
        )}
      </div>
      {settled && (
        <motion.p className={s.verdict} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {review ? t.reviewDone : ok ? t.passed(next && next.id !== lessonId ? next.title : undefined) : t.retry}
        </motion.p>
      )}
      <Spacer />
      <Button onClick={() => setView(null)}>{t.back}</Button>
    </Screen>
  )
}
