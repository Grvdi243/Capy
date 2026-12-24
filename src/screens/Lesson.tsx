// Leçon (explication), quiz en escalier (~15 exercices notés, js/course.js) et fin de quiz.
// La progression et le repas sont enregistrés côté serveur à la fin du quiz.
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { BookOpen, Check, Flame, Heart, Languages, Lightbulb, Link2, MessageCircleQuestion, Mic, RotateCcw, Shuffle, Sparkles, SquarePen, Utensils, Volume2, VolumeX, X } from 'lucide-react'
import { useApp, useProvenance } from '../app/context'
import { FULL_BELLY } from '../lib/supabase'
import { COURSES } from '../../js/lessons.js'
import { advance, breakdownItem, buildReview, buildSession, canTile, cheerDue, sceneFor, createRun, errorSteps, currentLesson, currentStep, explainMiss, isUpToDate, lessonPlace, normalize, noteFirst, payOf, reviewPool, runDone, runScore, scoreOn10, sessionPool, showcase, tauntDue, tileWords, visibleLessons } from '../../js/course.js'
import { fixOf, notesOf, reviewLens } from '../../js/memoire.js'
import { seance } from '../../js/coach.js'
import { apresSeance, etatDe, exercicesDe, SOLIDE, SUR } from '../../js/notes.js'
import type { MemoryNote } from '../lib/types'
import { ageOf, myTenue, partnerTenue } from '../lib/game'
import { fr } from '../lib/typo'
import { clearRun, loadRun, saveRun } from '../lib/quizSave'
import { nouvelId } from '../lib/resultats'
import { hasVoice, speak } from '../lib/voix'
import { collectTexts, isMuted, phraseUrls, sayPhrase, sayWord, setMuted, warm } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, IconButton, Screen, Spacer, cx } from '../components/ui'
import { Flag } from '../components/Flag'
import { LignePhrase, Pastille, type Etat } from '../components/LignePhrase'
import { Tiles, type TileItem } from '../components/Tiles'
import { Carte, Coin, Eclats, Ecouter, ETAPE, etape, Phrase, Recto, Suite, Verso } from '../components/Carte'
import { Pagne } from '../components/Pagne'
import { Pairs } from '../components/Pairs'
import { Scene, type SceneData } from '../components/Scene'
import { Say, SayPanel } from '../components/Say'
import { canSpeak } from '../lib/speech'
import { SPEECH_COURSES } from '../../js/speech.js'
import { Taunt, type TauntHandle } from '../components/Taunt'
import s from './Lesson.module.css'

function useLesson() {
  const { state, passed } = useApp()
  const learning = state!.me!.learning
  const course = COURSES[learning]
  const lesson = currentLesson(course, passed)
  return { learning, course, lesson, place: lesson ? lessonPlace(course, lesson) : null }
}

// ---------------- Explication ----------------
// La phrase de la leçon, puis les mots qui la composent (l'explication, et l'onglet Grammaire du carnet :
// nue, la page du carnet est déjà une carte). Hors quiz : on l'entend même si la voix y a été coupée (force)
export function MotAMot({ learning, course, lesson, nue }: { learning: string; course: unknown; lesson: { breakdown: [string, string][] }; nue?: boolean }) {
  const { t } = useApp()
  // Voix : chaque mot entier du mot à mot (pas les morceaux comme « zali »), et la phrase entière
  const audible = useMemo(() => new Set(collectTexts(course).words), [course])
  const example = breakdownItem(lesson) as TileItem | undefined
  const wordVoice = (w: string) => { const ws = tileWords(w); return ws.length === 1 && audible.has(normalize(ws[0])) }
  const contenu = (
    <>
      {example && (
        <Recto ton="appris" className={s.compact}>
          <Phrase>{example.t}</Phrase>
          {canTile(example) && <Ecouter label={t.listen} onPlay={() => sayPhrase(learning, example.t, { force: true })} />}
        </Recto>
      )}
      <Verso className={s.words}>
        {lesson.breakdown.map(([word, gloss]: [string, string], i: number) => (
          <motion.div
            key={word + i} className={s.wordBox}
            initial={{ opacity: 0, y: 14, scale: .8 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: .045 * i + .15, type: 'spring', stiffness: 380, damping: 20 }}
          >
            {wordVoice(word) ? (
              <button type="button" className={cx(s.word, s.wordVoice)} aria-label={`${t.listen} : ${word}`} onClick={() => sayWord(learning, word, { force: true })}><b>{word}</b></button>
            ) : <b className={s.word}>{word}</b>}
            <small>{gloss}</small>
          </motion.div>
        ))}
      </Verso>
    </>
  )
  return nue ? contenu : <Carte icone={BookOpen} titre={t.breakdown}>{contenu}</Carte>
}

export function LessonScreen() {
  const { t, setView } = useApp()
  const { from, retour } = useProvenance()
  const { learning, course, lesson, place } = useLesson()
  // Leçon quittée en cours : on la reprend là où on s'était arrêté (src/lib/quizSave.ts)
  const [saved] = useState(() => (lesson ? loadRun(learning, lesson.id, course) !== null : false))
  if (!lesson || !place) return null
  return (
    <Screen><MotionConfig reducedMotion="user">
      <div className={s.head}>
        <span className={s.kicker}><Flag of={learning} /> {t.lessonOf(place.chapter, place.index, place.total)}</span>
        <Spacer />
        <IconButton label={t.quit} onClick={retour}><X size={22} strokeWidth={2.75} /></IconButton>
      </div>
      <h1 className={s.title}>{lesson.title}</h1>
      <motion.div className={s.lecture} {...ETAPE}>
        <MotAMot learning={learning} course={course} lesson={lesson} />
        <Suite rang={5} className={s.explain}><Lightbulb size={24} strokeWidth={2.25} aria-hidden /><p>{fr(lesson.explain)}</p></Suite>
      </motion.div>
      <Spacer />
      {saved ? (
        <>
          <Button onClick={() => setView({ kind: 'quiz', from })}>{t.resume}</Button>
          <Button variant="ghost" className={s.restart} onClick={() => { clearRun(learning, lesson.id); setView({ kind: 'quiz', from }) }}>{t.restart}</Button>
        </>
      ) : (
        <Button onClick={() => setView({ kind: 'quiz', from })}>{t.start}</Button>
      )}
    </MotionConfig></Screen>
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
  | { id: number; retry?: boolean; kind: 'say'; item: TileItem } // prononciation, non notée (src/components/Say.tsx)
// speech : meilleure note de prononciation par carte « À toi de dire » (id de l'étape → sur 10)
interface Run { queue: Step[]; pos: number; first: Record<number, boolean>; tries: Record<number, number>; speech?: Record<number, number> }

export function QuizScreen({ review = false, reviewOf, erreurs, notee }: { review?: boolean; reviewOf?: string; erreurs?: object[]; notee?: string }) {
  const { t, state, passed, setView, finir, memory, noteMemory, syncMemory, notes, noteSeance, noteReponse, noteReview } = useApp()
  const { from, retour } = useProvenance()
  const { learning, course, lesson } = useLesson()
  const rival = state?.partner_pet?.illness ? undefined : state?.partner_pet // son animal vient narguer quand on se trompe (pas s'il est malade)
  const mine = state?.my_pet?.illness ? undefined : state?.my_pet // le mien vient féliciter toutes les 3 bonnes réponses d'affilée
  // Révision : les leçons réussies (ou celle choisie), les phrases à revoir d'abord (mémoire des phrases)
  const scope = useMemo(() => (reviewOf && passed.has(reviewOf) ? new Set([reviewOf]) : passed), []) // eslint-disable-line react-hooks/exhaustive-deps
  const pool = useMemo(() => (review && !erreurs ? reviewPool(course, scope) : lesson ? sessionPool(course, lesson, passed) : []), []) // eslint-disable-line react-hooks/exhaustive-deps
  // Fixé à l'ouverture : à la fin, la leçon « en cours » devient la suivante, et ce déroulé s'enregistrerait sous son nom
  // Refaire ses erreurs, une séance courte : rien à reprendre, et elle n'écrase pas une révision en cours
  const short = Boolean(erreurs)
  const [saveId] = useState(() => (short ? '' : review ? (reviewOf ? `review:${reviewOf}` : 'review') : lesson?.id ?? ''))
  const [run, setRun] = useState<Run>(() => (saveId ? loadRun<Run>(learning, saveId, course) : null) ?? createRun(
    erreurs ? erreurs
      : reviewOf ? buildReview(course, scope, reviewLens(learning, memory, Date.now(), Math.random))
      : review ? seance(course, learning, passed, notes, memory, Date.now()).steps /* la séance du jour, préparée par le coach */ : lesson ? buildSession(course, lesson, passed) : [],
  ) as Run)
  // Faite en entier (la leçon, ou « Refaire la leçon ») : sa note remplace la précédente ; sinon chaque réponse compte à part
  const entiere = !review ? lesson?.id ?? '' : reviewOf && !short ? reviewOf : ''
  const [streak, setStreak] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [won, setWon] = useState(true) // comment la carte s'en va : juste, elle s'envole ; ratée, elle repart sous le paquet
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
  const wrong = useRef({ count: 0, lastTaunt: 0 })
  const notee1 = useRef<MemoryNote[]>([]) // les notes du premier essai en cours
  useEffect(() => () => { clearTimeout(timer.current) }, [])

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
    if (saveId) clearRun(learning, saveId)
    const { good, total } = runScore(done)
    // Prononciation : moyenne des meilleures notes des cartes faites (à part : ni réussite ni pièces)
    const said = Object.values(done.speech ?? {})
    const speech = said.length ? Math.round(said.reduce((a, b) => a + b, 0) / said.length) : undefined
    // Le résultat est gardé sur l'appareil avant de partir (src/lib/resultats.ts) : une coupure ne le perd plus.
    // L'écran de fin affiche ce que le serveur a vraiment donné : l'anti-spam (20 s) peut faire 0.
    // Une révision rapporte des pièces et de l'xp sans avancer le parcours.
    if (review && !reviewOf && !short) noteReview() // la révision du jour est faite ; une leçon relue ou ses erreurs refaites ne comptent pas
    syncMemory() // les réponses partent au serveur ; la fin, la leçon et les pièces ne l'attendent pas
    const rid = nouvelId(), lessonId = review ? '' : lesson!.id
    if (entiere) noteSeance(entiere, done) // le niveau de la leçon (js/notes.js)
    // Ses erreurs se revoient une seule fois par séance. Leçon entière : exactement celles qui manquent pour arriver à 15
    const aRevoir = erreurs ? [] : entiere ? exercicesDe(course, apresSeance(done, 0).e) : errorSteps(done, pool)
    setView({ kind: 'end', rid, good, total, lessonId, review, speech, erreurs: aRevoir, notee: entiere || notee, refait: Boolean(erreurs), from })
    void finir({ id: rid, lesson: lessonId, good, total, paie: payOf({ good, total }, short), erreurs: Boolean(erreurs) })
  }
  const next = (ok: boolean) => {
    const after = advance(run, ok, pool) as Run
    if (runDone(after)) return finish(after)
    setWon(ok); setRun(after); setPicked(null); setFeedback(null); setMissed(false); setWrongPicks([]); setCorrection(null)
  }

  // Ce qu'on vient de répondre, noté dans la mémoire des phrases dès le premier essai ; réussi au deuxième, la trace le dit
  const note = (ok: boolean) => { notee1.current = notesOf(ex, ok, learning, memory, Date.now()) as MemoryNote[]; noteMemory(notee1.current) }
  // Une réponse. final : plus d'essai après celui-ci (2e essai, ou associer les paires) ;
  // given : ce qu'on a répondu (pour la correction) ; slow : le temps d'entendre la phrase relue.
  const answer = (ok: boolean, given: string, final: boolean, slow = false) => {
    if (feedback || correction) return
    // Mémoire des phrases : le premier essai seulement (run.first : déjà raté avant de quitter la leçon).
    // Les paires se notent à part : leur `ok` tolère une erreur, la mémoire non
    const premier = !missed && run.first[ex.id] === undefined
    if (premier && ex.kind !== 'pairs') note(ok)
    if (premier && !entiere) noteReponse(ex, ok)
    if (missed && ok) noteMemory(fixOf(notee1.current) as MemoryNote[])
    if (ok) setStreak(n => n + 1); else setStreak(0)
    // L'animal de l'autre vient narguer (à la 2e erreur, puis de temps en temps : js/course.js tauntDue)
    if (!ok) {
      const w = wrong.current
      w.count += 1
      if (tauntDue(w.count, w.lastTaunt)) {
        w.lastTaunt = w.count
        taunt.current?.nargue() // tout de suite : une demi-seconde après, on est déjà passé à autre chose
      }
    }
    // Bruitage : carillon (un plus riche toutes les 3 bonnes réponses d'affilée), ou deux notes graves
    playSfx(ok ? (cheerDue(streak + 1) ? 'streak' : 'good') : 'bad')
    if (ok) { // étiquettes : le temps d'entendre la phrase relue ; la fête : le temps de la voir
      setFeedback({ ok: true })
      const party = cheerDue(streak + 1) && Boolean(taunt.current?.felicite())
      timer.current = window.setTimeout(() => next(true), party ? 2100 : slow ? 1800 : 950)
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

  const scene = ex.kind === 'scene' ? (sceneFor(course, ex.lesson) as SceneData | null) : null
  const title = ex.kind === 'new' ? (tileWords(ex.item.t).length === 1 ? t.newWord : t.newLabel)
    : ex.kind === 'pairs' ? t.pairsLabel
    : ex.kind === 'tiles' ? (ex.native ? t.translateTiles : t.build)
    : ex.kind === 'drill' ? t.transform : ex.kind === 'qcm' ? (ex.reverse ? t.howSay : t.whatMeans) : ''
  const icon = { new: Sparkles, qcm: ex.kind === 'qcm' && ex.reverse ? Languages : MessageCircleQuestion, drill: Shuffle, tiles: SquarePen, pairs: Link2, scene: Sparkles, say: Mic }[ex.kind]
  const third = cheerDue(streak) // le carillon plus riche va avec plus d'éclats
  // Ce que toutes les cartes notées ont en commun : consigne, série, essais, tampon
  const card = {
    icone: icon, titre: title.replace(/\s*:$/, ''), pile: run.queue.length - run.pos - 1,
    coin: ex.retry ? <Coin icone={RotateCcw} ton="encore">{t.retryTag}</Coin>
      : !missed && streak >= 2 && ex.kind !== 'new' ? <Coin key={streak} icone={Flame} ton="serie">{t.streak(streak)}</Coin> : null,
    note: missed && !correction && !feedback ? <span className={s.tryAgain} role="status">{t.tryAgain}</span> : null,
    tampon: feedback?.ok ? t.good : null, secoue: (missed && !feedback) || Boolean(correction),
  }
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
    <Screen><MotionConfig reducedMotion="user">
      <div className={s.head}>
        <IconButton label={t.quit} onClick={retour}><X size={22} strokeWidth={2.75} /></IconButton>
        <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <motion.span className={s.barFill} initial={false} animate={{ x: `${Math.max(4, progress * 100) - 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
        </div>
        {!review && <IconButton label={t.explain} onClick={() => setView({ kind: 'lesson', from })}><BookOpen size={20} strokeWidth={2.5} /></IconButton>}
        <IconButton label={muted ? t.unmute : t.mute} onClick={toggleMute}>
          {muted ? <VolumeX size={20} strokeWidth={2.5} /> : <Volume2 size={20} strokeWidth={2.5} />}
        </IconButton>
      </div>

      <AnimatePresence mode="popLayout" custom={won}>
        <motion.div key={ex.id} className={s.step} variants={etape} {...ETAPE}>
          {ex.kind === 'say' ? (
            <Say item={ex.item} learning={learning} onNext={() => next(true)} onScore={sayScore} />
          ) : ex.kind === 'scene' ? (scene && (
            <Scene scene={scene} course={learning} cast={(course as { cast?: Record<string, string> }).cast} muted={muted} onNext={() => next(true)}
              labels={{ badge: t.sceneBadge, next: t.next, showText: t.sceneShowText, hideText: t.sceneHideText }} />
          )) : ex.kind === 'new' ? (
            <>
              <Spacer />
              <Carte {...card} retourne>
                <Recto ton="appris">
                  <Phrase>{ex.item.t}</Phrase>
                  {hasVoice(ex.item) && <Ecouter label={t.listen} onPlay={() => speak(learning, ex.item)} />}
                </Recto>
                <Verso>
                  <p className={s.meaning}>{fr(ex.item.tr)}</p>
                  {/* On répète ce qu'on vient d'entendre (micro facultatif ; phrases de 2 à 6 mots seulement) */}
                  {canTile(ex.item) && canSpeak(learning, SPEECH_COURSES) && (
                    <SayPanel key={ex.id} item={ex.item} learning={learning} tapLabel={t.sayRepeat}
                      onLater={() => setSpeechTick(n => n + 1)} onScore={sayScore} />
                  )}
                </Verso>
              </Carte>
              <Spacer />
              <Suite rang={4} className={s.action}><Button onClick={() => next(true)}>{t.next}</Button></Suite>
            </>
          ) : ex.kind === 'pairs' ? (
            // Une erreur de paire est permise ; au-delà, l'exercice revient à la fin
            <>
            <Spacer />
            <Carte {...card}>
              <Verso><Pairs pairs={ex.pairs} left={ex.left} right={ex.right} voice={learning} onDone={m => { note(m === 0); answer(m <= 1, '', true) }} /></Verso>
            </Carte>
            <Spacer />
            </>
          ) : ex.kind === 'tiles' ? (
            <>
              <Tiles fill item={ex.item} words={ex.tiles} locked={Boolean(feedback || correction)} voice={ex.native ? undefined : learning} showSolution={false}
                tries={2} onAnswer={(ok, built, final) => answer(ok, built, final, !ex.native)}
                cadre={line => (
                  <Carte {...card}>
                    <Recto ton={ex.native ? 'appris' : 'connu'} className={s.compact}>
                      <Phrase>{ex.prompt}</Phrase>
                      {spoken && hasVoice(spoken) && <Ecouter label={t.listen} onPlay={() => speak(learning, spoken)} />}
                    </Recto>
                    <Verso className={s.sheet}>{line}{feedback?.ok && <Eclats force={third} />}</Verso>
                  </Carte>
                )} />
              {!ex.native && <Suite rang={5} className={s.credit}>Voix : ElevenLabs</Suite>}
            </>
          ) : (
            <>
              <Carte {...card} className={s.question}>
                <Recto ton={ex.kind === 'qcm' && !ex.reverse ? 'appris' : 'connu'}>
                  <Phrase>{ex.prompt}</Phrase>
                  {spoken && hasVoice(spoken) && <Ecouter label={t.listen} onPlay={() => speak(learning, spoken)} />}
                </Recto>
              </Carte>
              <div className={s.choices}>
                {ex.choices.map((c, i) => {
                  const done = Boolean(feedback || correction), good = done && c === ex.answer, bad = wrongPicks.includes(c)
                  return (
                    <Suite key={c} rang={i + 1} className={s.choiceBox}>
                      <Button variant="secondary" className={cx(s.choice, good && s.choiceGood, bad && s.choiceBad)}
                        onClick={() => pick(c)} disabled={bad || (done && !good && picked !== c)}>
                        <span className={s.mark} aria-hidden>
                          {(good || bad) && (
                            <svg viewBox="0 0 24 24"><motion.path d={good ? 'M5 12.5 10 17.5 19 7' : 'M7 7 17 17M17 7 7 17'} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .28, delay: .08 }} /></svg>
                          )}
                        </span>
                        <span>{fr(c)}</span>
                      </Button>
                      {feedback?.ok && picked === c && <Eclats force={third} />}
                    </Suite>
                  )
                })}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {feedback && !feedback.ok && (
          <motion.div
            className={cx(s.feedback, s.feedbackBad)}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            role="status"
          >
            <RotateCcw size={22} strokeWidth={3} aria-hidden /> {t.pairsAgain}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {correction && <Correction miss={correction} learning={learning} spoken={correctionVoice} onNext={() => next(false)} />}
      </AnimatePresence>
      {(rival || mine) && <Taunt ref={taunt} autre={rival ? { species: rival.species, look: rival.look, age: ageOf(rival), tenue: partnerTenue(state!) } : null}
        moi={mine ? { species: mine.species, look: mine.look, age: ageOf(mine), tenue: myTenue(state!) } : null} />}
    </MotionConfig></Screen>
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
      <p className={s.corrTitle}><span><X size={18} strokeWidth={3.5} aria-hidden /></span> {t.correction}</p>
      {given && <p className={s.corrGiven}>{fr(t.yourAnswer)} <del>{fr(given)}</del></p>}
      <motion.div className={s.corrAnswer} initial={{ opacity: 0, scale: .92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: .16, type: 'spring', stiffness: 380, damping: 20 }}>
        <p>{answer}</p>
        {spoken && <Ecouter label={t.listen} onPlay={() => speak(learning, spoken)} />}
      </motion.div>
      <ul className={s.corrList}>
        {diff?.missing.length ? <li>{t.missing(diff.missing.join(', '))}</li> : null}
        {diff?.extra.length ? <li>{t.extra(diff.extra.join(', '))}</li> : null}
        {diff?.order && <li>{t.wrongOrder}</li>}
        {otherLine && <li>{fr(otherLine)}</li>}
        {means && <li>{fr(t.means(means[0], means[1]))}</li>}
      </ul>
      {rule && <div className={s.corrRule}><Lightbulb size={22} strokeWidth={2.25} aria-hidden /><p><b>{t.rule}</b>{fr(rule)}</p></div>}
      <Button onClick={onNext}>{t.goOn}</Button>
    </motion.div>
  )
}

// ---------------- Fin du quiz ----------------
export function EndScreen({ good, total, lessonId, review = false, coins, speech, settled: answered = false, hors = false, erreurs = [], notee, refait = false }: { good: number; total: number; lessonId: string; review?: boolean; coins?: number; speech?: number; settled?: boolean; hors?: boolean; erreurs?: object[]; notee?: string; refait?: boolean }) {
  const { t, state, passed, notes, setView, renvoyer } = useApp()
  const { from, retour } = useProvenance()
  const { learning, course } = useLesson()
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
  const niveau = notee ? notes[notee] : undefined
  const suite = settled && (!review || (refait && notee)) // une révision s'arrête là ; ses erreurs refaites, la leçon continue
  // Solide sur l'appareil, le serveur va le confirmer : on ne propose pas de refaire ce qui vient d'être réussi
  const passee = notee ? passed.has(notee) || (niveau?.n ?? 0) >= SOLIDE : ok
  // Les erreurs d'une ancienne leçon refaites depuis le carnet : la leçon en cours n'en est pas la suite
  const visibles = visibleLessons(course) as { id: string }[]
  const suivante = next && !passed.has(next.id) && (!refait || visibles[visibles.findIndex(l => l.id === notee) + 1]?.id === next.id)
  const onward = hors ? { label: t.resend, go: () => void renvoyer() } : !suite ? null
    : !passee ? { label: t.tryLesson, go: () => setView({ kind: 'quiz', from }) }
    : suivante ? { label: t.nextLesson, go: () => setView({ kind: 'lesson' }) } : null
  const pet = state?.my_pet
  const hungry = Boolean(settled && pet && pet.hunger < FULL_BELLY)
  const corriger = erreurs.length > 0 ? { label: <><RotateCcw size={20} strokeWidth={2.5} aria-hidden /> {t.fixErrors(erreurs.length)}</>, go: () => setView({ kind: 'quiz', review: true, erreurs, notee, from }) } : null
  // Pas réussie : « refais tes erreurs », c'est donc le premier bouton ; toute la leçon vient après
  const erreursDabord = Boolean(corriger && onward && !hors && !passee)
  const premier = erreursDabord ? corriger : onward, second = erreursDabord ? onward : corriger
  const ringColor = on10 >= 8 ? 'var(--mint)' : on10 >= 5 ? 'var(--sun-soft)' : 'var(--tomato-soft)'
  // Leçon réussie : on montre ce qu'on sait dire, avant de parler de pièces
  const done = settled && ok && !review ? course.lessons.find((l: { id: string }) => l.id === lessonId) : undefined
  const acquis: TileItem[] = done ? showcase(done) : []
  const verdict = hors ? <p key="hors" className={s.verdict} role="status">{t.offlineResult}</p> : settled && (
    <motion.p key="verdict" className={s.verdict} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      {review ? (good < total ? t.reviewDone : t.reviewClean) : ok ? t.passed(next && next.id !== lessonId ? next.title : undefined) : t.retry}
    </motion.p>
  )
  return (
    <Screen palmes="haut" className={cx(acquis.length > 0 && s.fete)}>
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
        {settled && ok && <Eclats force />}
      </div>
      {acquis.length > 0 && (
        <MotionConfig key="acquis" reducedMotion="user">
          {verdict}
          <motion.div {...ETAPE}>
            <Carte icone={Sparkles} titre={t.nowYouSay} pile={0}>
              <Verso className={s.acquis}>
                <ul>
                  {acquis.map(it => <LignePhrase key={it.t} learning={learning} item={it} />)}
                </ul>
              </Verso>
            </Carte>
          </motion.div>
        </MotionConfig>
      )}
      <div key="rewards" className={s.rewards}>
        {good === 0 ? (
          <span className={s.reward}><Heart size={18} strokeWidth={2.5} aria-hidden /> {t.fed(0)}</span>
        ) : coins === undefined ? (
          !hors && <span className={s.reward}><CoinIcon size={16} /> …</span>
        ) : coins > 0 ? (
          <span className={s.reward}><CoinIcon size={16} /> +{coins}</span>
        ) : (
          <span className={s.reward}><CoinIcon size={16} /> {t.coinsCapped}</span>
        )}
        {speech !== undefined && <span className={s.reward}><Mic size={18} strokeWidth={2.5} aria-hidden /> {t.speechScore(speech)}</span>}
      </div>
      {niveau && !hors && acquis.length === 0 && ( /* leçon réussie : la note est dans le rond */
        <p key="niveau" className={s.niveau}><Pastille etat={etatDe(niveau.n) as Etat} /> {fr(t.lessonLevel(t.stateNames[etatDe(niveau.n) as Etat], niveau.n, SUR))}</p>
      )}
      {acquis.length === 0 && verdict}
      <Spacer />
      <div className={s.actions}>
      {premier && <Button onClick={premier.go}>{premier.label}</Button>}
      {(second || hungry) && (
        <div className={cx(s.after, second && hungry && s.afterTwo)}>
          {second && <Button variant="secondary" onClick={second.go}>{second.label}</Button>}
          {hungry && (
            <Button variant="secondary" onClick={() => setView({ kind: 'pet' })}>
              <Utensils size={20} strokeWidth={2.5} aria-hidden /> {t.feedNamed(pet!.name)}
            </Button>
          )}
        </div>
      )}
      {/* Une vraie fin : on s'arrête quand on veut, sans qu'une suite se lance toute seule */}
      <Button variant={premier ? 'ghost' : 'primary'} onClick={retour}>{!premier && <Check size={20} strokeWidth={2.75} aria-hidden />} {t.finish}</Button>
      </div>
    </Screen>
  )
}
