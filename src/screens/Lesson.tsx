// Leçon (explication), quiz en escalier (~15 exercices notés, js/course.js) et fin de quiz.
// La progression et le repas sont enregistrés côté serveur à la fin du quiz.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { motion, MotionConfig } from 'motion/react'
import { BookOpen, Check, Lightbulb, Mic, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { useApp, useProvenance, type FleurFinie } from '../app/context'
import { COURSES } from '../../js/lessons.js'
import { advance, breakdownItem, buildReview, buildSession, canTile, cheerDue, sceneFor, createRun, errorSteps, currentLesson, currentStep, explainMiss, isUpToDate, lessonPlace, normalize, noteFirst, payOf, reviewPool, runDone, runScore, scoreOn10, sessionPool, showcase, tauntDue, tileWords, visibleLessons } from '../../js/course.js'
import { fixOf, notesOf, reviewLens } from '../../js/memoire.js'
import { seance } from '../../js/coach.js'
import { apresSeance, etatDe, exercicesDe, exoDe, SOLIDE, SUR } from '../../js/notes.js'
import type { MemoryNote } from '../lib/types'
import { fr } from '../lib/typo'
import { ouvreFiche, type Repere } from '../lib/mouvement'
import { clearRun, loadRun, saveRun } from '../lib/quizSave'
import { nouvelId } from '../lib/resultats'
import { hasVoice, speak } from '../lib/voix'
import { suisExercice, suisFini, suisRate, suisSeance } from '../lib/usage'
import { collectTexts, isMuted, phraseUrls, sayPhrase, sayWord, setMuted, stopVoice, voiceEnd, warm } from '../../js/voice.js'
import { bilan, etat, partsDe, place as placeFleur, placesDe } from '../../js/fleur.js'
import { deuxNotes } from '../../js/fleur-son.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, IconButton, Screen, Spacer, cx } from '../components/ui'
import { Flag } from '../components/Flag'
import { LignePhrase, Pastille, type Etat } from '../components/LignePhrase'
import { Tiles, type TileItem } from '../components/Tiles'
import { Carte, CartesSimples, Ecouter, ETAPE, Phrase, Recto, Suite, Verso } from '../components/Carte'
import { Dits } from '../components/Dits'
import { PlaceFleur, useFleur } from '../components/Fleur'
import { vibre, type Bilan, type Point } from '../components/moteurFleur'
import { useEnchaine } from '../lib/enchaine'
import { useRetour } from '../lib/retour'
import { ECRAN } from '../../js/retour.js'
import { Pairs } from '../components/Pairs'
import { Scene, type SceneData } from '../components/Scene'
import { Say, SayPanel } from '../components/Say'
import { canSpeak } from '../lib/speech'
import { SPEECH_COURSES } from '../../js/speech.js'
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

export function LessonScreen({ depart }: { depart?: Repere }) {
  const { t, setView } = useApp()
  const { from, retour } = useProvenance()
  const { learning, course, lesson, place } = useLesson()
  // Leçon quittée en cours : on la reprend là où on s'était arrêté (src/lib/quizSave.ts)
  const [saved] = useState(() => (lesson ? loadRun(learning, lesson.id, course) !== null : false))
  const fond = useRef<HTMLDivElement>(null), titre = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (depart && fond.current && titre.current) {
      return ouvreFiche(depart, fond.current, titre.current.parentElement!, titre.current, 720)
    }
  }, [depart])
  if (!lesson || !place) return null
  const page = (
    <Screen deja={!!depart}><MotionConfig reducedMotion="user">
      <div className={s.head}>
        <span className={s.kicker}><Flag of={learning} /> {t.lessonOf(place.chapter, place.index, place.total)}</span>
        <Spacer />
        <IconButton label={t.quit} onClick={retour}><X size={22} strokeWidth={2.75} /></IconButton>
      </div>
      <h1 ref={titre} className={s.title}>{fr(lesson.title)}</h1>
      <motion.div className={s.lecture} {...ETAPE} initial={depart ? false : ETAPE.initial}>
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
  return depart ? <div ref={fond} className={s.ouverture}>{page}</div> : page
}

// ---------------- Quiz : une leçon en escalier (js/course.js buildSession) ----------------
// Cartes « Nouveau » (non notées) → reconnaître → comment dit-on → associer les paires →
// construire dans sa langue → transformer → construire dans la langue apprise. Deux essais par
// exercice (QCM : le mauvais choix reste rouge ; étiquettes : les mots restent, à corriger), puis la
// correction expliquée (explainMiss) ; raté deux fois, l'exercice revient une fois à la fin.
// La note ne compte que le premier essai. Le déroulé est gardé à chaque réponse (quizSave) :
// une leçon quittée reprend là où on s'était arrêté.
// Tout se joue dans la fleur (src/screens/Seance.tsx) : juste du premier coup, la réponse devient un pétale et ouvre la part de la
// question. La suivante attend la fin de l'animation ET de la voix, puis un petit silence.
const REPOS = 800 // ce silence (ms), dosé par Glady
const attends = (ms: number) => new Promise<void>(ok => { window.setTimeout(ok, ms) })
type Step =
  | { id: number; retry?: boolean; root?: number; kind: 'new'; item: TileItem }
  | { id: number; retry?: boolean; root?: number; kind: 'qcm'; reverse: boolean; prompt: string; answer: string; choices: string[]; item: TileItem }
  | { id: number; retry?: boolean; root?: number; kind: 'drill'; prompt: string; answer: string; choices: string[] }
  | { id: number; retry?: boolean; root?: number; kind: 'tiles'; native: boolean; prompt: string; item: TileItem; source?: TileItem; tiles: string[] }
  | { id: number; retry?: boolean; root?: number; kind: 'pairs'; pairs: { id: number; t: string; tr: string }[]; left: number[]; right: number[] }
  | { id: number; retry?: boolean; root?: number; kind: 'scene'; lesson: string } // la scène est relue au moment de l'afficher (sceneFor)
  | { id: number; retry?: boolean; root?: number; kind: 'say'; item: TileItem } // prononciation, non notée (src/components/Say.tsx)
// speech : meilleure note de prononciation par carte « À toi de dire » (id de l'étape → sur 10)
interface Run { queue: Step[]; pos: number; first: Record<number, boolean>; tries: Record<number, number>; speech?: Record<number, number> }

/** Un exercice à l'écran (ou la fin de la leçon) ; il prend la suite du précédent sans que la carte bouge (src/lib/enchaine.ts). */
function Etape({ couleur, onClickCapture, children }: { couleur?: string; onClickCapture?: (e: MouseEvent<HTMLElement>) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEnchaine(ref)
  return <div ref={ref} className={s.step} style={couleur ? { '--juste': couleur } as CSSProperties : undefined} onClickCapture={onClickCapture}>{children}</div>
}

// origine : la fleur de la leçon dont on refait les erreurs, ses trous à remplir ; avant : la note de la fois d'avant (EndScreen)
export function QuizScreen({ review = false, reviewOf, erreurs, notee, origine, avant, deja }: { review?: boolean; reviewOf?: string; erreurs?: object[]; notee?: string; origine?: FleurFinie; avant?: number; deja?: boolean }) {
  const { t, passed, setView, finir, memory, noteMemory, syncMemory, notes, noteSeance, noteReponse, noteReview } = useApp()
  const { from, retour } = useProvenance()
  const { learning, course, lesson } = useLesson()
  const fleur = useFleur()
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
  const [feedback, setFeedback] = useState<{ ok: boolean } | null>(null)
  const [missed, setMissed] = useState(false)            // 1er essai raté : il en reste un
  const [wrongPicks, setWrongPicks] = useState<string[]>([]) // QCM : les choix déjà ratés
  const [correction, setCorrection] = useState<Miss | null>(null) // 2e essai raté : la correction
  // Rien n'est gardé tant qu'aucune réponse n'est donnée (ouvrir puis quitter ne laisse pas de leçon « en cours »)
  useEffect(() => { if (saveId && (run.pos > 0 || Object.keys(run.first).length)) saveRun(learning, saveId, run) }, [run, learning, saveId])
  const [muted, setMutedState] = useState(isMuted())
  const [, setSpeechTick] = useState(0) // « Je ne peux pas parler maintenant » : réafficher sans le micro
  const tour = useRef(0)               // une attente en cours ne vaut que pour son tour : quitter ou avancer l'annule
  const auto = useRef<number | undefined>(undefined) // la voix qui va partir seule
  const doigt = useRef<Point>({ x: 0, y: 0 }) // où on a touché, et la réponse qui s'envolera : le bouton, ou la phrase construite
  const source = useRef<HTMLElement | null>(null)
  const attendu = useRef(-1) // la carte « Nouveau » dont on a déjà touché « Suivant »
  const fini = useRef<(() => void) | null>(null) // la dernière réponse est donnée, on attend sa fête : quitter maintenant termine la leçon
  const wrong = useRef({ count: 0, lastTaunt: 0 })
  const notee1 = useRef<MemoryNote[]>([]) // les notes du premier essai en cours
  useEffect(() => { fleur.montre(etat(run, origine)) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- à l'ouverture, ou leçon reprise
  const quitter = () => { if (fini.current) fini.current(); else retour() }
  useRetour(true, quitter, ECRAN) // Retour d'Android : comme la croix
  useEffect(() => () => { tour.current++; clearTimeout(auto.current); stopVoice() }, [])

  const ex = currentStep(run) as Step | null
  const phraseDe = (t: string) => (course.lessons as { items: TileItem[] }[]).flatMap(l => l.items).find(i => i.t === t)
  // Suivi d'usage : la leçon et sa taille, puis chaque exercice (js/usage.js ne retient que sa place et sa sorte)
  const taille = run.queue.length, place = run.pos, sorte = ex?.kind
  useEffect(() => { suisSeance(entiere || null, taille) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sorte) suisExercice(place, sorte) }, [place, sorte])
  useEffect(() => {
    if (!ex) return
    // La voix de cette question, ou de sa réponse, est prête avant qu'on y touche : la suite l'attend (réseau faible)
    const entendue = ex.kind === 'new' || ex.kind === 'qcm' ? ex.item : ex.kind === 'tiles' ? (ex.native ? ex.source : ex.item) : ex.kind === 'drill' ? phraseDe(ex.answer) : null
    if (entendue && hasVoice(entendue)) warm(phraseUrls(learning, entendue.t))
    // Une scène qui n'est plus montrable (repassée à non relue) : sautée, la leçon continue
    // eslint-disable-next-line react/set-state-in-effect -- rare (scène retirée d'une leçon reprise), sauter tout de suite
    if (ex.kind === 'scene' && !sceneFor(course, ex.lesson)) setRun(r => advance(r, true, pool) as Run)
    // Prononciation impossible ici (langue sans carte, pas de micro, refusé, quota, « je ne peux pas parler ») : sautée
    // eslint-disable-next-line react/set-state-in-effect -- comme la scène : sauter tout de suite
    if (ex.kind === 'say' && !canSpeak(learning, SPEECH_COURSES)) setRun(r => (runDone(advance(r, true, pool)) ? r : advance(r, true, pool) as Run))
    // La voix part seule sur une phrase à comprendre, jamais sur une phrase à retrouver (elle donnerait la réponse), ni près du micro
    const dite = ex.kind === 'new' || (ex.kind === 'qcm' && !ex.reverse) ? ex.item : ex.kind === 'tiles' && ex.native ? ex.source : null
    if (dite && hasVoice(dite)) auto.current = window.setTimeout(() => speak(learning, dite), 700) // les mots finissent d'arriver
    fleur.question()
    return () => clearTimeout(auto.current)
  }, [ex, learning]) // eslint-disable-line react-hooks/exhaustive-deps
  if ((!lesson && !review) || !ex) return null

  const finish = (done: Run) => {
    fini.current = null // une seule fois
    suisFini()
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
    // La note de la dernière fois se lit avant d'être remplacée ; une ancienne leçon jamais refaite n'en a pas de vraie (t vide)
    const derniere = !entiere ? avant : notes[entiere] && Object.keys(notes[entiere].t).length ? notes[entiere].n : undefined
    if (entiere) noteSeance(entiere, done) // le niveau de la leçon (js/notes.js)
    // Ses erreurs se revoient une seule fois par séance. Leçon entière : exactement celles qui manquent pour arriver à 15
    const aRevoir = erreurs ? [] : entiere ? exercicesDe(course, apresSeance(done, 0).e) : errorSteps(done, pool)
    // La fleur, telle qu'on la laisse ; ses trous savent quelle erreur les remplit, si on la refait tout de suite
    const bouquet = { ...etat(done, origine), places: entiere ? placesDe(done, aRevoir, exoDe) : undefined }
    setView({ kind: 'end', rid, good, total, lessonId, review, speech, erreurs: aRevoir, notee: entiere || notee, refait: Boolean(erreurs), fleur: bouquet, avant: derniere, from })
    void finir({ id: rid, lesson: lessonId, good, total, paie: payOf({ good, total }, short), erreurs: Boolean(erreurs) })
  }
  const suivant = (after: Run) => {
    tour.current++
    if (runDone(after)) return finish(after)
    setRun(after); setPicked(null); setFeedback(null); setMissed(false); setWrongPicks([]); setCorrection(null)
  }
  const next = (ok: boolean) => suivant(advance(run, ok, pool) as Run)
  // La suite : quand la fête et la voix sont finies, puis un petit silence
  const enchaine = async (after: Run, fete: Promise<unknown>) => {
    const moi = ++tour.current
    await Promise.all([fete, voiceEnd()])
    if (moi === tour.current) await attends(REPOS)
    if (moi === tour.current) suivant(after)
  }
  // Une carte « Nouveau » : on laisse la voix finir sa phrase ; retoucher « Suivant » n'attend pas
  const apresNouveau = async () => {
    if (attendu.current === ex.id) stopVoice()
    attendu.current = ex.id
    const moi = ++tour.current
    await voiceEnd()
    if (moi === tour.current) next(true)
  }

  // Ce qu'on vient de répondre, noté dans la mémoire des phrases dès le premier essai ; réussi au deuxième, la trace le dit
  const note = (ok: boolean) => { notee1.current = notesOf(ex, ok, learning, memory, Date.now()) as MemoryNote[]; noteMemory(notee1.current) }
  // Une réponse. final : plus d'essai après celui-ci (2e essai, ou associer les paires) ;
  // given : ce qu'on a répondu (pour la correction). La fleur ne se colore qu'au tout premier essai, comme la note.
  const answer = (ok: boolean, given: string, final: boolean) => {
    if (feedback || correction) return
    clearTimeout(auto.current)
    // Mémoire des phrases : le premier essai seulement (run.first : déjà raté avant de quitter la leçon).
    // Les paires se notent à part : leur `ok` tolère une erreur, la mémoire non
    const premier = !missed && run.first[ex.id] === undefined
    if (premier && ex.kind !== 'pairs') note(ok)
    if (premier && !entiere) noteReponse(ex, ok)
    if (missed && ok) noteMemory(fixOf(notee1.current) as MemoryNote[])
    const jamais = run.first[ex.root ?? ex.id] === undefined, parts = partsDe(run, ex, origine) as number[] // un rattrapage ne colore rien
    if (ok) {
      const serie = cheerDue(streak + 1)
      setStreak(n => n + 1); setFeedback({ ok: true })
      // Gardée tout de suite : quitter pendant la fête ne la perd pas, et la même question ne revient pas
      const after = advance(run, true, pool) as Run
      if (runDone(after)) fini.current = () => finish(after)
      else if (saveId) saveRun(learning, saveId, after)
      if (serie) playSfx('streak') // toutes les 3 d'affilée
      if (jamais) { void enchaine(after, fleur.juste(parts, source.current, doigt.current)); return }
      source.current?.setAttribute('data-parti', '') // juste, mais pas du premier coup : rien ne s'envole
      deuxNotes(); fleur.calme(); void enchaine(after, attends(700))
      return
    }
    setStreak(0); suisRate(); vibre([20, 40, 20]); playSfx('bad', { volume: .8 })
    // L'animal de l'autre vient se moquer (à la 2e erreur, puis de temps en temps : js/course.js tauntDue)
    const w = wrong.current, moque = tauntDue(w.count += 1, w.lastTaunt)
    if (moque) w.lastTaunt = w.count
    fleur.ratee(parts); fleur.erreur(moque)
    const rate = noteFirst(run, false) as Run // compte déjà dans la note, même si on quitte ici
    setRun(rate)
    if (!final && !missed) setMissed(true) // encore un essai
    else if (ex.kind === 'pairs') { setFeedback({ ok: false }); void enchaine(advance(rate, false, pool) as Run, attends(1600)) } // corrigées sur place
    else setCorrection(explainMiss(ex, given, course) as Miss) // « Continuer » passe à la suite
  }
  const pick = (c: string) => {
    if (feedback || correction || (ex.kind !== 'qcm' && ex.kind !== 'drill')) return
    setPicked(c)
    if (c !== ex.answer) setWrongPicks(w => [...w, c])
    // La bonne réponse, si elle est dans la langue apprise, se fait entendre (dans le toucher : iPhone)
    else if (ex.kind === 'drill' || ex.reverse) {
      const dite = ex.kind === 'qcm' ? ex.item : phraseDe(c)
      if (dite && hasVoice(dite)) speak(learning, dite)
    }
    answer(c === ex.answer, c, missed)
  }

  const scene = ex.kind === 'scene' ? (sceneFor(course, ex.lesson) as SceneData | null) : null
  const title = ex.kind === 'new' ? (tileWords(ex.item.t).length === 1 ? t.newWord : t.newLabel)
    : ex.kind === 'pairs' ? t.pairsLabel
    : ex.kind === 'tiles' ? (ex.native ? t.translateTiles : t.build)
    : ex.kind === 'drill' ? t.transform : ex.kind === 'qcm' ? (ex.reverse ? t.howSay : t.whatMeans) : ''
  // Ce que toutes les cartes ont en commun : la consigne, où on en est de ses essais, la carte qui dit non
  const card = {
    titre: title.replace(/\s*:$/, ''), secoue: missed && !feedback,
    encore: feedback && !feedback.ok ? t.pairsAgain : missed && !feedback ? t.tryAgain : ex.retry && !feedback ? t.retryTag : null,
  }
  const toggleMute = () => { setMuted(!muted); setMutedState(!muted) }
  // Prononciation : la meilleure note de l'étape en cours (carte « Nouveau » ou « À toi de dire »)
  const sayScore = (n: number) => setRun(r => ({ ...r, speech: { ...r.speech, [ex.id]: Math.max(n, r.speech?.[ex.id] ?? 0) } }))
  const progress = run.pos / run.queue.length
  // La réponse juste prend la couleur de la part qu'elle va ouvrir
  const part = placeFleur(etat(run, origine).n, (partsDe(run, ex, origine) as number[])[0] ?? -1), couleur = part ? `var(--fleur-${part.c + 1})` : undefined
  // La phrase de la langue apprise affichée en question (pour le bouton « écouter »)
  const spoken: TileItem | null = ex.kind === 'new' ? ex.item
    : ex.kind === 'tiles' ? (ex.native ? ex.source ?? null : ex.item)
    : ex.kind === 'qcm' && !ex.reverse ? ex.item : null
  // La bonne réponse de la correction, si elle est dans la langue apprise et a sa voix
  const answerItem = ex.kind === 'tiles' && !ex.native ? ex.item : ex.kind === 'qcm' && ex.reverse ? ex.item : null
  const correctionVoice = answerItem && correction?.answer === answerItem.t && hasVoice(answerItem) ? answerItem : null

  const ici = (e: MouseEvent<HTMLElement>) => {
    const bouton = (e.target as Element).closest?.<HTMLElement>('button')
    if (bouton) {
      const b = bouton.getBoundingClientRect(), touche = e.clientX > 0 || e.clientY > 0 // au clavier : le milieu
      doigt.current = touche ? { x: e.clientX, y: e.clientY } : { x: b.left + b.width / 2, y: b.top + b.height / 2 }
      bouton.style.setProperty('--dx', `${doigt.current.x - b.left}px`); bouton.style.setProperty('--dy', `${doigt.current.y - b.top}px`)
      source.current = e.currentTarget.querySelector<HTMLElement>('[data-ligne]') ?? bouton
    }
    clearTimeout(auto.current) // on touche quelque chose (une réponse, le micro) : la voix ne part plus seule
  }
  return (
    <Screen className={s.dansLaFleur} deja={deja}><MotionConfig reducedMotion="user"><CartesSimples>
      <div className={s.head}>
        <IconButton label={t.quit} onClick={quitter}><X size={22} strokeWidth={2.75} /></IconButton>
        <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <motion.span className={s.barFill} initial={false} animate={{ x: `${Math.max(4, progress * 100) - 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} />
        </div>
        {!review && <IconButton label={t.explain} onClick={() => { if (fini.current) fini.current(); else setView({ kind: 'lesson', from }) }}><BookOpen size={20} strokeWidth={2.5} /></IconButton>}
        <IconButton label={muted ? t.unmute : t.mute} onClick={toggleMute}>
          {muted ? <VolumeX size={20} strokeWidth={2.5} /> : <Volume2 size={20} strokeWidth={2.5} />}
        </IconButton>
      </div>

      {ex.kind !== 'scene' && <PlaceFleur />}
        <Etape key={correction ? `c${ex.id}` : ex.id} couleur={couleur} onClickCapture={ici}>
          {correction ? (
            <Correction miss={correction} learning={learning} spoken={correctionVoice} dite={ex.kind === 'tiles'} onNext={() => next(false)} />
          ) : ex.kind === 'say' ? (
            <Say item={ex.item} learning={learning} onNext={() => next(true)} onScore={sayScore} />
          ) : ex.kind === 'scene' ? (scene && (
            <Scene scene={scene} course={learning} cast={(course as { cast?: Record<string, string> }).cast} muted={muted} onNext={() => next(true)}
              labels={{ badge: t.sceneBadge, next: t.next, showText: t.sceneShowText, hideText: t.sceneHideText }} />
          )) : ex.kind === 'new' ? (
            <>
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
              <Suite rang={1} className={s.action}><Button onClick={() => { void apresNouveau() }}>{t.next}</Button></Suite>
            </>
          ) : ex.kind === 'pairs' ? (
            // Une erreur de paire est permise ; au-delà, l'exercice revient à la fin
            <>
              <Carte {...card} className={s.pourPaires}>{null}</Carte>
              <Suite rang={1}><Pairs pairs={ex.pairs} left={ex.left} right={ex.right} voice={learning} onDone={m => { note(m === 0); answer(m <= 1, '', true) }} /></Suite>
            </>
          ) : ex.kind === 'tiles' ? (
            <>
              <Tiles fill item={ex.item} words={ex.tiles} locked={Boolean(feedback)} voice={ex.native ? undefined : learning} showSolution={false}
                tries={2} onAnswer={answer}
                cadre={line => (
                  <Carte {...card}>
                    <Recto ton={ex.native ? 'appris' : 'connu'} className={s.compact}>
                      <Phrase>{ex.prompt}</Phrase>
                      {spoken && hasVoice(spoken) && <Ecouter label={t.listen} onPlay={() => speak(learning, spoken)} />}
                    </Recto>
                    <Verso>{line}</Verso>
                  </Carte>
                )} />
              {!ex.native && <Suite rang={3} className={s.credit}>Voix : ElevenLabs</Suite>}
            </>
          ) : (
            <>
              <Carte {...card}>
                <Recto ton={ex.kind === 'qcm' && !ex.reverse ? 'appris' : 'connu'}>
                  <Phrase>{ex.prompt}</Phrase>
                  {spoken && hasVoice(spoken) && <Ecouter label={t.listen} onPlay={() => speak(learning, spoken)} />}
                </Recto>
              </Carte>
              <div className={s.choices} data-liste>
                {ex.choices.map((c, i) => {
                  const good = Boolean(feedback) && c === ex.answer, bad = wrongPicks.includes(c)
                  return (
                    <Suite key={c} rang={i + 1} className={s.choiceBox}>
                      <Button variant="secondary" className={cx(s.choice, good && s.choiceGood, bad && s.choiceBad)}
                        data-reponse onClick={() => pick(c)} disabled={bad || (Boolean(feedback) && picked !== c)}>
                        <Dits>{c}</Dits>
                        {good && <span className={s.coche} aria-hidden><Check size={16} strokeWidth={3.5} /></span>}
                      </Button>
                    </Suite>
                  )
                })}
              </div>
            </>
          )}
        </Etape>
    </CartesSimples></MotionConfig></Screen>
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
// dite : la phrase vient déjà d'être relue (étiquettes)
function Correction({ miss, learning, spoken, dite, onNext }: { miss: Miss; learning: string; spoken: TileItem | null; dite: boolean; onNext: () => void }) {
  const { t } = useApp()
  const { answer, given, means, other, diff, rule } = miss
  // QCM : le mauvais choix était un sens (« ça se dit ») ou une phrase apprise (« ça veut dire »)
  const otherLine = other && (other.says === given ? t.otherMeans(given, other.means) : t.otherSays(given, other.says))
  useEffect(() => {
    if (!spoken || dite) return
    const id = window.setTimeout(() => speak(learning, spoken), 400)
    return () => clearTimeout(id)
  }, [spoken, dite, learning])
  return (
    <>
      <Carte className={s.correction}>
        <div className={s.corr} role="region" aria-label={t.correction} aria-live="polite">
          <p className={s.corrTitle}>{t.correction}</p>
          <div className={s.corrAnswer}>
            <p>{fr(answer)}</p>
            {spoken && <Ecouter label={t.listen} onPlay={() => speak(learning, spoken)} />}
          </div>
          {given && <p className={s.corrGiven}>{fr(t.yourAnswer)} <del>{fr(given)}</del></p>}
          <ul className={s.corrList}>
            {diff?.missing.length ? <li>{t.missing(diff.missing.join(', '))}</li> : null}
            {diff?.extra.length ? <li>{t.extra(diff.extra.join(', '))}</li> : null}
            {diff?.order && <li>{t.wrongOrder}</li>}
            {otherLine && <li>{fr(otherLine)}</li>}
            {means && <li>{fr(t.means(means[0], means[1]))}</li>}
          </ul>
          {rule && <p className={s.corrRule}>{fr(rule)}</p>}
        </div>
      </Carte>
      <Suite rang={1} className={s.action}><Button onClick={onNext}>{t.goOn}</Button></Suite>
    </>
  )
}

// ---------------- Fin du quiz ----------------
// D'abord la fête : la fleur se rejoue part après part jusqu'à la note (moteurFleur.ts finale ; un toucher la passe). Puis la fiche :
// ce que dit l'animal, la dernière fois et aujourd'hui, ce qu'on sait dire, ce qu'on a gagné, la suite.
// Erreurs refaites : la fleur, la note et la fête sont celles de la leçon ; good et total restent ceux des erreurs, pour les pièces.
export function EndScreen({ good, total, lessonId, review = false, coins, speech, settled: answered = false, hors = false, erreurs = [], notee, refait = false, fleur, avant }: { good: number; total: number; lessonId: string; review?: boolean; coins?: number; speech?: number; settled?: boolean; hors?: boolean; erreurs?: object[]; notee?: string; refait?: boolean; fleur: FleurFinie; avant?: number }) {
  const { t, passed, notes, setView, renvoyer } = useApp()
  const { from, retour } = useProvenance()
  const { learning, course } = useLesson()
  const moteur = useFleur()
  const on10 = scoreOn10({ good, total }) // comme le serveur : réussie à 8/10
  // Le verdict n'est connu qu'au retour du serveur (complete_lesson) ; révision : rien à attendre. C'est la vue qui le dit :
  // comparer la progression à celle du montage le ratait quand le serveur répondait avant l'arrivée de l'écran
  const settled = review || answered
  const ok = review ? on10 >= 8 : passed.has(lessonId)
  const { n } = fleur, justes = fleur.justes.length, quoi = bilan(n, justes) as Bilan
  const mieux = avant !== undefined && justes > avant && quoi !== 'entiere'
  const [fete, setFete] = useState(true)
  const moment = useRef<HTMLDivElement>(null), compteur = useRef<HTMLElement>(null)
  useLayoutEffect(() => { // avant l'affichage : la fleur ne s'éteint pas d'un écran à l'autre
    let la = true
    void moteur.finale(fleur, {
      compte: k => {
        const b = compteur.current; if (!b) return
        b.textContent = String(k); b.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' })
      },
      annonce: () => { if (moment.current) moment.current.dataset.dit = quoi },
    }).then(() => { if (la) setFete(false) })
    // Un toucher passe la fête ; pas celui qui vient de finir l'exercice
    const passe = () => moteur.passe(), id = window.setTimeout(() => window.addEventListener('pointerdown', passe), 500)
    return () => { la = false; clearTimeout(id); window.removeEventListener('pointerdown', passe) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Le bruit des pièces seulement si le serveur en a vraiment donné, une fois la fiche là
  useEffect(() => {
    if (coins && !fete) playSfx('coins', { delay: .5 })
  }, [coins, fete])
  const next = isUpToDate(course, passed) ? null : currentLesson(course, passed) // tout réussi : pas de « Prochaine »
  // La suite, une fois le verdict connu : leçon suivante, ou réessayer ; et nourrir son animal s'il a un creux
  const niveau = notee ? notes[notee] : undefined
  const suite = settled && (!review || (refait && notee)) // une révision s'arrête là ; ses erreurs refaites, la leçon continue
  // Solide sur l'appareil, le serveur va le confirmer : on ne propose pas de refaire ce qui vient d'être réussi
  const passee = notee ? passed.has(notee) || (niveau?.n ?? 0) >= SOLIDE : ok
  // Les erreurs d'une ancienne leçon refaites depuis le carnet : la leçon en cours n'en est pas la suite
  const visibles = visibleLessons(course) as { id: string; title: string }[]
  const apres = visibles[visibles.findIndex(l => l.id === notee) + 1]
  const suivante = next && !passed.has(next.id) && (!refait || apres?.id === next.id)
  const onward = hors ? { label: t.resend, go: () => void renvoyer() } : !suite ? null
    : !passee ? { label: t.tryLesson, go: () => setView({ kind: 'quiz', from }) }
    : suivante ? { label: t.nextLesson, go: () => setView({ kind: 'lesson' }) } : null
  // Juste après la leçon, ses erreurs remplissent les trous de la même fleur
  const corriger = erreurs.length > 0 ? { label: <><RotateCcw size={20} strokeWidth={2.5} aria-hidden /> {t.fixErrors(erreurs.length)}</>, go: () => setView({ kind: 'quiz', review: true, erreurs, notee, fleur: fleur.places && fleur, avant, from }) } : null
  // Pas réussie : « refais tes erreurs », c'est donc le premier bouton ; toute la leçon vient après
  const erreursDabord = Boolean(corriger && onward && !hors && !passee)
  const premier = erreursDabord ? corriger : onward, second = erreursDabord ? onward : corriger
  // Leçon réussie : on montre ce qu'on sait dire, avant de parler de pièces
  const done = settled && ok && !review ? course.lessons.find((l: { id: string }) => l.id === lessonId) : undefined
  const acquis: TileItem[] = done ? showcase(done) : []
  const memeFleur = refait && n > total // ses erreurs refaites dans la fleur de la leçon : le verdict est celui de la leçon
  const verdict = hors ? t.offlineResult : !settled ? null
    : memeFleur ? (passee ? t.passed : t.needMore)
    : review ? (good < total ? t.reviewDone : t.reviewClean) : ok ? t.passed : t.retry
  const prochaine = !hors && settled && (memeFleur ? passee && suivante : !review && ok && next && next.id !== lessonId) ? next!.title as string : null
  const parole = mieux ? t.endSaysBetter : quoi === 'encourage' && justes ? t.endSaysSome(justes) : t.endSays[quoi]
  // Une case par question, à la couleur de sa part ; la dernière fois, on ne connaît que le nombre
  const rang = (nom: string, combien: number, pleine: (i: number) => boolean, moi: boolean) => (
    <div className={cx(s.rang, moi && s.rangMoi)} role="img" aria-label={`${nom} : ${combien} ${t.outOf(n)}`}>
      <b>{nom}</b>
      <span className={s.cases}>{Array.from({ length: n }, (_, i) => <i key={i} data-plein={pleine(i) ? '' : undefined} style={{ '--c': `var(--fleur-${placeFleur(n, i)!.c + 1})`, '--i': i } as CSSProperties} />)}</span>
      <em>{combien}</em>
    </div>
  )
  return (
    <Screen className={cx(s.dansLaFleur, s.fin)} deja>
      {!fete && <PlaceFleur grande />}
      {fete ? (
        <Etape key="fete">
          <div ref={moment} className={s.moment} aria-hidden>
            <p className={s.chiffre}><b ref={compteur}>0</b> <span>{t.outOf(n)}</span></p>
            <p className={s.annonce}><span>{fr(quoi === 'encourage' ? t.petalsOpen(justes) : t.petalsLeft(n - justes))}</span></p>
          </div>
        </Etape>
      ) : (
        <Etape key="fin">
          <div className={s.fiche}>
            <div className={s.bilan}>
              <p className={s.note} data-note aria-label={`${justes} ${t.outOf(n)}`}>{justes}<small>/{n}</small></p>
              <h1 className={s.parole}>{fr(parole)}</h1>
            </div>
            {avant !== undefined && n === SUR && (
              <div className={s.compare}>
                {rang(t.lastTime, avant, i => i < avant, false)}
                {rang(t.todayRow, justes, i => fleur.justes.includes(i), true)}
              </div>
            )}
            {acquis.length > 0 && (
              <div className={s.acquis}>
                <h2>{t.nowYouSay}</h2>
                <ul>{acquis.map(it => <LignePhrase key={it.t} learning={learning} item={it} />)}</ul>
              </div>
            )}
            <div className={s.rewards}>
              {verdict && <p className={s.verdict} role="status">{fr(verdict)}{prochaine && <span> {fr(t.nextIs(prochaine))}</span>}</p>}
              {good === 0 ? (
                <span className={s.reward}><CoinIcon size={16} /> {t.fed(0)}</span>
              ) : coins === undefined ? (
                !hors && <span className={s.reward}><CoinIcon size={16} /> …</span>
              ) : coins > 0 ? (
                <span className={s.reward}><i className={s.piece}><CoinIcon size={13} /></i> +{coins}</span>
              ) : (
                <span className={s.reward}><CoinIcon size={16} /> {t.coinsCapped}</span>
              )}
              {speech !== undefined && <span className={s.reward}><Mic size={18} strokeWidth={2.5} aria-hidden /> {t.speechScore(speech)}</span>}
            </div>
            {niveau && !hors && refait && !memeFleur && ( /* erreurs refaites depuis le carnet : la note de la fleur n'est pas celle de la leçon */
              <p className={s.niveau}><Pastille etat={etatDe(niveau.n) as Etat} /> {fr(t.lessonLevel(t.stateNames[etatDe(niveau.n) as Etat], niveau.n, SUR))}</p>
            )}
            <div className={s.actions}>
              {premier && <Button onClick={premier.go}>{premier.label}</Button>}
              {second && <Button variant="secondary" onClick={second.go}>{second.label}</Button>}
              {/* Une vraie fin : on s'arrête quand on veut, sans qu'une suite se lance toute seule */}
              <Button variant={premier ? 'ghost' : 'primary'} onClick={retour}>{!premier && <Check size={20} strokeWidth={2.75} aria-hidden />} {t.finish}</Button>
            </div>
          </div>
        </Etape>
      )}
    </Screen>
  )
}
