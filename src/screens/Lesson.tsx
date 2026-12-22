// Leçon (explication), quiz en escalier (~15 exercices notés, js/course.js) et fin de quiz.
// La progression et le repas sont enregistrés côté serveur à la fin du quiz.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Flame, Heart, Mic, RotateCcw, Sparkles, Utensils, Volume2, VolumeX, X } from 'lucide-react'
import { useApp } from '../app/context'
import { api, FULL_BELLY } from '../lib/supabase'
import { COURSES } from '../../js/lessons.js'
import { advance, breakdownItem, buildReview, buildSession, canTile, folleFor, sceneFor, createRun, currentLesson, currentStep, explainMiss, isUpToDate, lessonPlace, normalize, notePractice, noteFirst, reviewPool, runDone, runScore, scoreOn10, sessionPool, stepItems, tauntDue, tileWords } from '../../js/course.js'
import { loadPractice, savePractice } from '../lib/practice'
import { animalOf, myTenue, partnerTenue } from '../lib/game'
import { clearRun, loadRun, saveRun } from '../lib/quizSave'
import { collectTexts, isMuted, phraseUrls, sayPhrase, sayWord, setMuted, warm } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, IconButton, Screen, Spacer, cx } from '../components/ui'
import { Flag } from '../components/Flag'
import { Tiles, type TileItem } from '../components/Tiles'
import { Pagne } from '../components/Pagne'
import { Pairs } from '../components/Pairs'
import { Scene, type SceneData } from '../components/Scene'
import { Say, SayPanel } from '../components/Say'
import { canSpeak } from '../lib/speech'
import { SPEECH_COURSES } from '../../js/speech.js'
import { Reaction, Taunt, type TauntHandle } from '../components/Taunt'
import { Folle, type FolleData } from '../components/Folle'
import s from './Lesson.module.css'

function useLesson() {
  const { state, passed } = useApp()
  const learning = state!.me!.learning
  const course = COURSES[learning]
  const lesson = currentLesson(course, passed)
  return { learning, course, lesson, place: lesson ? lessonPlace(course, lesson) : null }
}

// ---------------- Explication ----------------
export function LessonScreen() {
  const { t, setView } = useApp()
  const { learning, course, lesson, place } = useLesson()
  // Leçon quittée en cours : on la reprend là où on s'était arrêté (src/lib/quizSave.ts)
  const [saved] = useState(() => (lesson ? loadRun(learning, lesson.id, course) !== null : false))
  // Voix : chaque mot entier du mot à mot (pas les morceaux comme « zali »), et la phrase entière
  const audible = useMemo(() => new Set(collectTexts(course).words), [course])
  const example = lesson ? breakdownItem(lesson) : undefined
  if (!lesson || !place) return null
  const wordVoice = (w: string) => { const ws = tileWords(w); return ws.length === 1 && audible.has(normalize(ws[0])) }
  return (
    <Screen>
      <div className={s.head}>
        <span className={s.kicker}><Flag of={learning} /> {t.lessonOf(place.chapter, place.index, place.total)}</span>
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
            {wordVoice(word) ? (
              <button type="button" className={s.wordVoice} aria-label={`${t.listen} : ${word}`} onClick={() => sayWord(learning, word)}>
                <b>{word}</b><small>{gloss}</small>
              </button>
            ) : (<><b>{word}</b><small>{gloss}</small></>)}
          </motion.div>
        ))}
      </div>
      {example && canTile(example) && (
        <Button variant="secondary" className={s.listenAll} onClick={() => sayPhrase(learning, example.t)}>
          <Volume2 size={20} strokeWidth={2.5} /> {t.listen} : {example.t}
        </Button>
      )}
      <p className={s.explain}>{lesson.explain}</p>
      <Spacer />
      {saved ? (
        <>
          <Button onClick={() => setView({ kind: 'quiz' })}>{t.resume}</Button>
          <Button variant="secondary" onClick={() => { clearRun(learning, lesson.id); setView({ kind: 'quiz' }) }}>{t.restart}</Button>
        </>
      ) : (
        <Button onClick={() => setView({ kind: 'quiz' })}>{t.start}</Button>
      )}
    </Screen>
  )
}

// ---------------- Quiz : une leçon en escalier (js/course.js buildSession) ----------------
// Cartes « Nouveau » (non notées) → reconnaître → comment dit-on → associer les paires →
// construire dans sa langue → transformer → construire dans la langue apprise. Deux essais par
// exercice (QCM : le mauvais choix reste rouge ; étiquettes : les mots restent, à corriger), puis la
// correction expliquée (explainMiss) ; raté deux fois, l'exercice revient une fois à la fin.
// La note ne compte que le premier essai. Le déroulé est gardé à chaque exercice (quizSave) :
// une leçon quittée reprend là où on s'était arrêté.
type Step =
  | { id: number; retry?: boolean; kind: 'new'; item: TileItem }
  | { id: number; retry?: boolean; kind: 'qcm'; reverse: boolean; prompt: string; answer: string; choices: string[]; item: TileItem }
  | { id: number; retry?: boolean; kind: 'drill'; prompt: string; answer: string; choices: string[] }
  | { id: number; retry?: boolean; kind: 'tiles'; native: boolean; prompt: string; item: TileItem; source?: TileItem; tiles: string[] }
  | { id: number; retry?: boolean; kind: 'pairs'; pairs: { id: number; t: string; tr: string }[]; left: number[]; right: number[] }
  | { id: number; retry?: boolean; kind: 'scene'; lesson: string } // la scène est relue au moment de l'afficher (sceneFor)
  | { id: number; retry?: boolean; kind: 'folle'; lesson: string; ordre: number[] } // la phrase folle, non notée (folleFor)
  | { id: number; retry?: boolean; kind: 'say'; item: TileItem } // prononciation, non notée (src/components/Say.tsx)
// speech : meilleure note de prononciation par carte « À toi de dire » (id de l'étape → sur 10)
interface Run { queue: Step[]; pos: number; first: Record<number, boolean>; tries: Record<number, number>; speech?: Record<number, number> }

// La voix d'une phrase de la langue apprise, si elle a un fichier (phrase à étiquettes, ou un seul mot)
const hasVoice = (it: TileItem) => canTile(it) || tileWords(it.t).length === 1
function speak(learning: string, it: TileItem) {
  if (canTile(it)) sayPhrase(learning, it.t)
  else if (tileWords(it.t).length === 1) sayWord(learning, it.t)
}

export function QuizScreen({ review = false, reviewOf }: { review?: boolean; reviewOf?: string }) {
  const { t, state, passed, setView, setProgress, route, fail } = useApp()
  const { learning, course, lesson } = useLesson()
  const rival = state?.partner_pet?.illness ? undefined : state?.partner_pet // son animal vient narguer quand on se trompe (pas s'il est malade)
  // Révision : les leçons réussies (ou celle choisie), les phrases ratées ou pas vues depuis longtemps d'abord
  const scope = useMemo(() => (reviewOf && passed.has(reviewOf) ? new Set([reviewOf]) : passed), []) // eslint-disable-line react-hooks/exhaustive-deps
  const pool = useMemo(() => (review ? reviewPool(course, scope) : lesson ? sessionPool(course, lesson, passed) : []), []) // eslint-disable-line react-hooks/exhaustive-deps
  const saveId = review ? (reviewOf ? `review:${reviewOf}` : 'review') : lesson?.id ?? ''
  const [run, setRun] = useState<Run>(() => loadRun<Run>(learning, saveId, course) ?? createRun(
    review ? buildReview(course, scope, loadPractice(learning)) : lesson ? buildSession(course, lesson, passed) : [],
  ) as Run)
  const [streak, setStreak] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ ok: boolean } | null>(null)
  const [missed, setMissed] = useState(false)            // 1er essai raté : il en reste un
  const [wrongPicks, setWrongPicks] = useState<string[]>([]) // QCM : les choix déjà ratés
  const [correction, setCorrection] = useState<Miss | null>(null) // 2e essai raté : la correction
  // Rien n'est gardé tant qu'aucune réponse n'est donnée (ouvrir puis quitter ne laisse pas de leçon « en cours »)
  useEffect(() => { if (saveId && (run.pos > 0 || Object.keys(run.first).length)) saveRun(learning, saveId, run) }, [run, learning, saveId])
  const [muted, setMutedState] = useState(isMuted())
  const [, setSpeechTick] = useState(0) // « Je ne peux pas parler maintenant » : réafficher sans le micro
  const timer = useRef<number | undefined>(undefined)
  const taunt = useRef<TauntHandle>(null)
  const reaction = useRef<TauntHandle>(null)
  const wrong = useRef({ count: 0, lastTaunt: 0, timer: undefined as number | undefined })
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(wrong.current.timer) }, [])

  const ex = currentStep(run) as Step | null
  useEffect(() => {
    if (!ex) return
    if (ex.kind === 'new' && canTile(ex.item)) warm(phraseUrls(learning, ex.item.t))
    if (ex.kind === 'tiles' && !ex.native) warm(phraseUrls(learning, ex.item.t))
    // Une scène qui n'est plus montrable (repassée à non relue) : sautée, la leçon continue
    // eslint-disable-next-line react/set-state-in-effect -- rare (scène retirée d'une leçon reprise), sauter tout de suite
    if (ex.kind === 'scene' && !sceneFor(course, ex.lesson)) setRun(r => advance(r, true, pool) as Run)
    // Prononciation impossible ici (langue sans carte, pas de micro, refusé, quota, « je ne peux pas parler ») : sautée
    // eslint-disable-next-line react/set-state-in-effect -- comme la scène : sauter tout de suite
    if (ex.kind === 'say' && !canSpeak(learning, SPEECH_COURSES)) setRun(r => (runDone(advance(r, true, pool)) ? r : advance(r, true, pool) as Run))
  }, [ex, learning]) // eslint-disable-line react-hooks/exhaustive-deps
  if ((!lesson && !review) || !ex) return null

  const finish = (done: Run) => {
    clearRun(learning, saveId)
    const { good, total } = runScore(done)
    // Prononciation : moyenne des meilleures notes des cartes faites (à part : ni réussite ni pièces)
    const said = Object.values(done.speech ?? {})
    const speech = said.length ? Math.round(said.reduce((a, b) => a + b, 0) / said.length) : undefined
    const before = state?.me?.coins ?? 0
    // Les pièces sur 10 (l'économie ne dépend pas du nombre d'exercices) : 20 au plus, leçon ou révision.
    // L'écran de fin affiche ce que le serveur a vraiment donné : l'anti-spam (20 s) peut faire 0.
    const pay = (id: string) => api.feed(scoreOn10({ good, total })).then(s => {
      route(s)
      const coins = Math.max(0, (s.me?.coins ?? before) - before)
      setView(v => (v?.kind === 'end' && v.lessonId === id ? { ...v, coins } : v))
    }, fail)
    if (review) { // une révision rapporte des pièces et de l'xp sans avancer le parcours
      setView({ kind: 'end', good, total, lessonId: '', review: true, speech })
      if (good > 0) pay('')
      return
    }
    if (!lesson) return
    const id = lesson.id
    setView({ kind: 'end', good, total, lessonId: id, speech })
    api.completeLesson(id, good, total).then(list => {
      setProgress(list)
      setView(v => (v?.kind === 'end' && v.lessonId === id ? { ...v, settled: true } : v))
    }, fail).then(() => pay(id))
  }
  const next = (ok: boolean) => {
    const after = advance(run, ok, pool) as Run
    if (runDone(after)) return finish(after)
    setRun(after); setPicked(null); setFeedback(null); setMissed(false); setWrongPicks([]); setCorrection(null)
  }

  // Une réponse. final : plus d'essai après celui-ci (2e essai, ou associer les paires) ;
  // given : ce qu'on a répondu (pour la correction) ; slow : le temps d'entendre la phrase relue.
  const answer = (ok: boolean, given: string, final: boolean, slow = false) => {
    if (feedback || correction) return
    if (review && !missed && ex.kind !== 'new') savePractice(learning, notePractice(loadPractice(learning), stepItems(ex), ok))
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
    if (ok) { // étiquettes : le temps d'entendre la phrase relue
      setFeedback({ ok: true })
      timer.current = window.setTimeout(() => next(true), slow ? 1800 : 700)
    } else if (!final && !missed) { // encore un essai ; le 1er raté compte déjà dans la note
      setMissed(true)
      setRun(noteFirst(run, false) as Run)
    } else if (ex.kind === 'pairs') { // les paires se corrigent sur place : bandeau, puis la suite
      setFeedback({ ok: false })
      timer.current = window.setTimeout(() => next(false), 1600)
    } else {
      setCorrection(explainMiss(ex, given, course) as Miss) // « Continuer » passe à la suite
    }
  }
  const pick = (c: string) => {
    if (feedback || correction || (ex.kind !== 'qcm' && ex.kind !== 'drill')) return
    setPicked(c)
    if (c !== ex.answer) setWrongPicks(w => [...w, c])
    answer(c === ex.answer, c, missed)
  }

  const folle = ex.kind === 'folle' ? (folleFor(course, ex.lesson) as FolleData | null) : null
  const mien = state?.my_pet?.illness ? undefined : state?.my_pet // malade, il ne vient pas faire le pitre
  const scene = ex.kind === 'scene' ? (sceneFor(course, ex.lesson) as SceneData | null) : null
  const label = ex.kind === 'new' ? (tileWords(ex.item.t).length === 1 ? t.newWord : t.newLabel)
    : ex.kind === 'pairs' ? t.pairsLabel
    : ex.kind === 'tiles' ? (ex.native ? t.translateTiles : t.build)
    : ex.kind === 'drill' ? t.transform : ex.kind === 'scene' || ex.kind === 'say' ? '' : ex.kind === 'folle' ? t.whatMeans : ex.reverse ? t.howSay : t.whatMeans
  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }
  // Prononciation : la meilleure note de l'étape en cours (carte « Nouveau » ou « À toi de dire »)
  const sayScore = (n: number) => setRun(r => ({ ...r, speech: { ...r.speech, [ex.id]: Math.max(n, r.speech?.[ex.id] ?? 0) } }))
  const progress = run.pos / run.queue.length
  // La phrase de la langue apprise affichée en question (pour le bouton « écouter »)
  const spoken: TileItem | null = ex.kind === 'new' ? ex.item
    : ex.kind === 'tiles' ? (ex.native ? ex.source ?? null : ex.item)
    : ex.kind === 'qcm' && !ex.reverse ? ex.item : null
  // La bonne réponse de la correction, si elle est dans la langue apprise et a sa voix
  const answerItem = ex.kind === 'tiles' && !ex.native ? ex.item : ex.kind === 'qcm' && ex.reverse ? ex.item : null
  const correctionVoice = answerItem && correction?.answer === answerItem.t && hasVoice(answerItem) ? answerItem : null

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
          className={s.step}
          initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}
          transition={{ duration: .22, ease: 'easeOut' }}
        >
          {/* La scène a son badge « Scène » : pas de consigne au-dessus (place gagnée sur petit iPhone) */}
          {ex.kind !== 'scene' && ex.kind !== 'say' && <p className={s.label}>{ex.retry && <span className={s.retryTag}><RotateCcw size={14} strokeWidth={3} aria-hidden /> {t.retryTag}</span>} {label}</p>}

          {ex.kind === 'folle' ? (folle ? (
            <Folle folle={folle} ordre={ex.ordre} learning={learning} onFound={() => reaction.current?.play()} onNext={() => next(true)} />
          ) : <Button className={s.action} onClick={() => next(true)}>{t.next}</Button> /* retirée depuis : on passe */) : ex.kind === 'say' ? (
            <Say item={ex.item} learning={learning} onNext={() => next(true)} onScore={sayScore} />
          ) : ex.kind === 'scene' ? (scene && (
            <Scene scene={scene} course={learning} cast={(course as { cast?: Record<string, string> }).cast} muted={muted} onNext={() => next(true)}
              labels={{ badge: t.sceneBadge, next: t.next, showText: t.sceneShowText, hideText: t.sceneHideText }} />
          )) : ex.kind === 'new' ? (
            <motion.div className={s.newCard} initial={{ scale: .9, rotate: -2 }} animate={{ scale: 1, rotate: -1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
              <span className={s.newBadge}><Sparkles size={14} strokeWidth={2.75} aria-hidden /> {t.newBadge}</span>
              <div className={s.promptRow}>
                <p className={s.newTarget}>{ex.item.t}</p>
                {hasVoice(ex.item) && <IconButton label={t.listen} onClick={() => speak(learning, ex.item)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>}
              </div>
              <p className={s.newMeaning}>{ex.item.tr}</p>
              {/* On répète ce qu'on vient d'entendre (micro facultatif ; phrases de 2 à 6 mots seulement) */}
              {canTile(ex.item) && canSpeak(learning, SPEECH_COURSES) && (
                <SayPanel key={ex.id} item={ex.item} learning={learning} tapLabel={t.sayRepeat}
                  onLater={() => setSpeechTick(n => n + 1)} onScore={sayScore} />
              )}
            </motion.div>
          ) : ex.kind !== 'pairs' && (
            <div className={s.promptRow}>
              <p className={s.prompt}>{ex.prompt}</p>
              {spoken && hasVoice(spoken) && (
                <IconButton label={t.listen} onClick={() => speak(learning, spoken)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>
              )}
            </div>
          )}
          {missed && !correction && <span className={s.tryAgain} role="status">{t.tryAgain}</span>}
          {!missed && streak >= 2 && ex.kind !== 'folle' && ex.kind !== 'new' && ex.kind !== 'scene' && ex.kind !== 'say' && <span className={s.streak}><Flame size={16} strokeWidth={2.5} aria-hidden /> {t.streak(streak)}</span>}

          {ex.kind === 'scene' || ex.kind === 'say' || ex.kind === 'folle' ? null : ex.kind === 'new' ? (
            <Button className={s.action} onClick={() => next(true)}>{t.next}</Button>
          ) : ex.kind === 'pairs' ? (
            // Une erreur de paire est permise ; au-delà, l'exercice revient à la fin
            <div className={s.middle}><Pairs pairs={ex.pairs} left={ex.left} right={ex.right} voice={learning}
              onDone={m => answer(m <= 1, '', true)} /></div>
          ) : ex.kind === 'tiles' ? (
            <>
              <Tiles fill item={ex.item} words={ex.tiles} locked={Boolean(feedback || correction)} voice={ex.native ? undefined : learning} showSolution={false}
                tries={2} onAnswer={(ok, built, final) => answer(ok, built, final, !ex.native)} />
              {!ex.native && <p className={s.credit}>Voix : ElevenLabs</p>}
            </>
          ) : (
            <div className={s.choices}>
              {ex.choices.map(c => (
                <Button
                  key={c} variant="secondary"
                  className={cx(s.choice, (feedback || correction) && c === ex.answer && s.choiceGood, wrongPicks.includes(c) && s.choiceBad)}
                  onClick={() => pick(c)}
                  disabled={wrongPicks.includes(c) || (Boolean(feedback || correction) && c !== ex.answer && picked !== c)}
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
            {feedback.ok ? t.good : t.pairsAgain}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {correction && <Correction miss={correction} learning={learning} spoken={correctionVoice} onNext={() => next(false)} />}
      </AnimatePresence>
      {/* Un seul cadre 3D à la fois : son animal pour la phrase folle, celui de l'autre sinon */}
      {ex.kind === 'folle' ? mien && <Reaction ref={reaction} species={mien.species} look={mien.look} tenue={myTenue(state!)} voix={animalOf(mien)} />
        : rival && <Taunt ref={taunt} species={rival.species} look={rival.look} tenue={partnerTenue(state!)} />}
    </Screen>
  )
}

// ---------------- La correction, après deux essais ratés ----------------
// Tout vient du contenu des leçons (js/course.js explainMiss) : la bonne réponse, ce qu'on a
// répondu, ce qui cloche (mots manquants / en trop / ordre, ou le sens du mauvais choix), la règle.
interface Miss {
  answer: string; given: string
  means: [string, string] | null
  other: { says: string; means: string } | null
  diff: { missing: string[]; extra: string[]; order: boolean } | null
  rule: string | null
}
function Correction({ miss, learning, spoken, onNext }: { miss: Miss; learning: string; spoken: TileItem | null; onNext: () => void }) {
  const { t } = useApp()
  const { answer, given, means, other, diff, rule } = miss
  // QCM : le mauvais choix était un sens (« ça se dit ») ou une phrase apprise (« ça veut dire »)
  const otherLine = other && (other.says === given ? t.otherMeans(given, other.means) : t.otherSays(given, other.says))
  return (
    <motion.div
      className={s.correction} role="dialog" aria-label={t.correction}
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    >
      <p className={s.corrTitle}><X size={22} strokeWidth={3} aria-hidden /> {t.correction}</p>
      <div className={s.corrAnswerRow}>
        <p className={s.corrAnswer}>{answer}</p>
        {spoken && <IconButton label={t.listen} onClick={() => speak(learning, spoken)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>}
      </div>
      {given && <p className={s.corrGiven}>{t.yourAnswer} <del>{given}</del></p>}
      <ul className={s.corrList}>
        {diff?.missing.length ? <li>{t.missing(diff.missing.join(', '))}</li> : null}
        {diff?.extra.length ? <li>{t.extra(diff.extra.join(', '))}</li> : null}
        {diff?.order && <li>{t.wrongOrder}</li>}
        {otherLine && <li>{otherLine}</li>}
        {means && <li>{t.means(means[0], means[1])}</li>}
      </ul>
      {rule && <p className={s.corrRule}><b>{t.rule}</b>{rule}</p>}
      <Button onClick={onNext}>{t.goOn}</Button>
    </motion.div>
  )
}

// ---------------- Fin du quiz ----------------
export function EndScreen({ good, total, lessonId, review = false, coins, speech, settled: answered = false }: { good: number; total: number; lessonId: string; review?: boolean; coins?: number; speech?: number; settled?: boolean }) {
  const { t, state, passed, setView } = useApp()
  const { course } = useLesson()
  const on10 = scoreOn10({ good, total }) // comme le serveur : réussie à 8/10
  // Le verdict n'est connu qu'au retour du serveur (complete_lesson) ; révision : rien à attendre. C'est la vue qui le dit :
  // comparer la progression à celle du montage le ratait quand le serveur répondait avant l'arrivée de l'écran
  const settled = review || answered
  const ok = review ? on10 >= 8 : passed.has(lessonId)
  // Bruitage du verdict, une fois connu ; puis les pièces gagnées
  useEffect(() => {
    if (!settled) return
    playSfx(ok ? 'lesson_win' : 'lesson_fail')
  }, [settled]) // eslint-disable-line react-hooks/exhaustive-deps
  // Le bruit des pièces seulement si le serveur en a vraiment donné
  useEffect(() => {
    if (coins) playSfx('coins', { delay: 1.2 })
  }, [coins])
  const next = isUpToDate(course, passed) ? null : currentLesson(course, passed) // tout réussi : pas de « Prochaine »
  // La suite, une fois le verdict connu : leçon suivante, ou réessayer ; et nourrir son animal s'il a un creux
  const onward = !settled || review ? null
    : !ok ? { label: t.tryLesson, go: () => setView({ kind: 'quiz' }) }
    : next && !passed.has(next.id) ? { label: t.nextLesson, go: () => setView({ kind: 'lesson' }) } : null
  const pet = state?.my_pet
  const hungry = Boolean(settled && pet && pet.hunger < FULL_BELLY)
  const ringColor = on10 >= 8 ? 'var(--mint)' : on10 >= 5 ? 'var(--sun-soft)' : 'var(--tomato-soft)'
  return (
    <Screen palmes="haut">
      <Spacer />
      <div className={s.score}>
        <motion.div
          className={s.scorePagne}
          initial={{ scale: .3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 140, damping: 15, delay: .15 }}
        >
          <Pagne clair={ringColor} sombre={on10 >= 8 ? 'var(--forest)' : 'var(--sun)'} />
        </motion.div>
        <motion.div
          className={s.scoreRing} style={{ background: ringColor }}
          initial={{ scale: .4, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        >
          <span>{good}<small>/{total}</small></span>
        </motion.div>
      </div>
      <div className={s.rewards}>
        {good === 0 ? (
          <span className={s.reward}><Heart size={18} strokeWidth={2.5} aria-hidden /> {t.fed(0)}</span>
        ) : coins === undefined ? (
          <span className={s.reward}><CoinIcon size={16} /> …</span>
        ) : coins > 0 ? (
          <span className={s.reward}><CoinIcon size={16} /> +{coins}</span>
        ) : (
          <span className={s.reward}><CoinIcon size={16} /> {t.coinsCapped}</span>
        )}
        {speech !== undefined && <span className={s.reward}><Mic size={18} strokeWidth={2.5} aria-hidden /> {t.speechScore(speech)}</span>}
      </div>
      {settled && (
        <motion.p className={s.verdict} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {review ? t.reviewDone : ok ? t.passed(next && next.id !== lessonId ? next.title : undefined) : t.retry}
        </motion.p>
      )}
      <Spacer />
      {onward && <Button onClick={onward.go}>{onward.label}</Button>}
      {hungry && (
        <Button variant={onward ? 'secondary' : 'primary'} onClick={() => setView({ kind: 'pet' })}>
          <Utensils size={20} strokeWidth={2.5} aria-hidden /> {t.feedNamed(pet!.name)}
        </Button>
      )}
      <Button variant={onward || hungry ? 'ghost' : 'primary'} onClick={() => setView(null)}>{t.goHome}</Button>
    </Screen>
  )
}
