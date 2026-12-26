// Le carnet : tout ce qu'on sait déjà, leçon par leçon, à relire, réécouter et réviser (vue « savoir » :
// « carnet » désigne déjà le carnet de bord, src/lib/carnet.ts). Une leçon touchée s'ouvre sur sa propre page.
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight, Lightbulb, RotateCcw, Shuffle } from 'lucide-react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { useApp, useProvenance, type View } from '../app/context'
import { COURSES } from '../../js/lessons.js'
import { breakdownItem, chapterOf, currentLesson, runPlace, showcase, sceneOf, visibleLessons } from '../../js/course.js'
import { etatDe, etatPhrase, exercicesDe, SUR } from '../../js/notes.js'
import { erosion, seance } from '../../js/coach.js'
import { playSfx } from '../../js/sfx.js'
import { stopVoice } from '../../js/voice.js'
import { aRevoir } from '../lib/memoire'
import { loadRun } from '../lib/quizSave'
import type { Memory, Note, Notes } from '../lib/types'
import { EASE_OUT, ouvreFiche, repereTexte, type Repere } from '../lib/mouvement'
import { fr } from '../lib/typo'
import type { TileItem } from '../components/Tiles'
import { Button, cx, Screen } from '../components/ui'
import { Carte, ETAPE } from '../components/Carte'
import { LignePhrase, Pastille, type Etat } from '../components/LignePhrase'
import { Scene, type SceneData } from '../components/Scene'
import { Chemin, type PlaceCarnet } from '../components/Chemin'
import { MiniFleur } from '../components/MiniFleur'
import { Sheet } from '../components/Sheet'
import { bete, myTenue } from '../lib/game'
import { PageHead } from './Games'
import { MotAMot } from './Lesson'
import s from './Savoir.module.css'

type Lecon = { id: string; title: string; explain: string; breakdown: [string, string][]; items: TileItem[] }
type Famille = 'comprendre' | 'retrouver' | 'construire' | 'transformer'
// Sa note du moment : le temps en efface un peu quand on ne revoit plus ses phrases (js/coach.js erosion)
const duMoment = (l: Lecon, note: Note, learning: string, memory: Memory) => erosion(note, l, learning, memory, Date.now()) as { n: number; perdu: number }

// Le niveau d'une leçon : son état et sa note
function Niveau({ n, perdu }: { n: number; perdu: number }) {
  const { t } = useApp()
  const etat = etatDe(n) as Etat
  return <><Pastille etat={etat} /> {t.stateNames[etat]} · {n}/{SUR}{n === SUR && <b className={s.parfait}>{t.flawless}</b>}{perdu > 0 && <b className={s.efface}>{t.fading}</b>}</>
}

// Ce que le coach a préparé, et les notes du moment, à l'instant (js/coach.js)
function bilan(learning: keyof typeof COURSES, known: Lecon[], passed: Set<string>, notes: Notes, memory: Memory) {
  return {
    mix: seance(COURSES[learning], learning, passed, notes, memory, Date.now()).mix as { travail: number; oublier: number; facile: number } | null,
    niveaux: Object.fromEntries(known.map(l => [l.id, duMoment(l, notes[l.id], learning, memory)])),
  }
}

// Quittée en cours de route, une révision reprend : où l'on en est, pour que le bouton le dise
const enCours = (learning: keyof typeof COURSES, id: string) => {
  const run = loadRun<{ queue: object[]; pos: number }>(learning, id, COURSES[learning])
  return run && runPlace(run)
}

export function SavoirScreen({ lesson: id, ...place }: { lesson?: string } & PlaceCarnet) {
  const { state, notes } = useApp()
  const learning = state!.me!.learning
  const known = (visibleLessons(COURSES[learning]) as Lecon[]).filter(l => notes[l.id]) // toutes celles qu'on a essayées, ratées comprises
  const lesson = known.find(l => l.id === id) // jamais faite : le carnet
  return lesson ? <LeconDuCarnet key={lesson.id} learning={learning} lesson={lesson} /> : <Carnet learning={learning} known={known} {...place} />
}

// Un seul bouton, puis le chemin des leçons : faites, en cours, à venir (demande de Glady, 25/12/2026)
function Carnet({ learning, known, ...depart }: { learning: keyof typeof COURSES; known: Lecon[] } & PlaceCarnet) {
  const { t, state, compte, passed, faites, notes, memory, reviewedToday, setView } = useApp()
  const course = COURSES[learning], reussies = known.filter(l => passed.has(l.id))
  // Refait seulement quand ses réponses changent, pas à chaque rendu
  const { mix, niveaux } = useMemo(() => bilan(learning, known, passed, notes, memory), [learning, passed, notes, memory]) // eslint-disable-line react-hooks/exhaustive-deps
  const etapes = useMemo(() => (visibleLessons(course) as Lecon[]).map(l => ({ ...l, chapitre: chapterOf(l) as number })), [course])
  const du = useMemo(() => Object.fromEntries(Object.entries(niveaux).map(([id, v]) => [id, v.n])), [niveaux])
  const courant = etapes.findIndex(l => l.id === currentLesson(course, faites)?.id)
  const connues = useMemo(() => new Set([...faites].filter(id => !passed.has(id) && !notes[id])), [faites, passed, notes]) // d'avant la leçon de départ, jamais faites
  const place = useRef<PlaceCarnet>(depart)
  const garde = useCallback((p: PlaceCarnet) => { place.current = { ...place.current, ...p } }, [])
  const ici = (): View => ({ kind: 'savoir', ...place.current }) // au retour, tout est au même endroit

  const fait = reviewedToday(), due = aRevoir(learning, reussies, memory), urgent = !fait && (due > 0 || Boolean(mix?.travail))
  const [reprise] = useState(() => enCours(learning, 'review'))
  const [quittee] = useState(() => (passed.has(etapes[courant]?.id) ? null : enCours(learning, etapes[courant]?.id))) // la leçon en cours, quittée en route
  const phrases = mix ? mix.travail + mix.oublier + mix.facile : due
  const [avenir, setAvenir] = useState<number | null>(null) // la leçon pas encore ouverte dont on regarde les phrases
  const [montree, setMontree] = useState(0) // gardée pendant que la fiche redescend
  const ouvre = (i: number) => {
    const { id } = etapes[i]
    if (notes[id]) setView({ kind: 'savoir', lesson: id, from: ici() })
    else if (i === courant) setView({ kind: quittee ? 'quiz' : 'lesson', from: ici() })
    else { setMontree(i); setAvenir(i) }
  }
  const apres = etapes[montree]
  return (
    <Screen palmes="bas" className={s.carnet}>
      <PageHead title={t.notebook}><span className={s.compte}>{fr(t.lessonsDone(reussies.length, etapes.length))}</span></PageHead>
      {/* Fait, ou rien d'urgent : le même bouton, plus discret */}
      {reussies.length > 0 && (
        <Button variant={urgent || reprise ? 'primary' : 'secondary'} className={s.revoir} onClick={() => setView({ kind: 'quiz', review: true, from: ici() })}>
          <span>{reprise ? t.goBackTo : fait ? t.reviewAgain : t.review}<small>{reprise ? t.questionAt(reprise.n, reprise.total) : fait ? t.doneToday : urgent ? t.chosenForYou(phrases) : t.allFresh}</small></span>
          <ArrowRight size={24} strokeWidth={2.75} aria-hidden />
        </Button>
      )}
      <Chemin cle={compte ? `chemin_vu_${compte}_${learning}` : null} etapes={etapes} courant={courant} notes={du} reprise={quittee ? t.questionAt(quittee.n, quittee.total) : undefined}
        moi={bete(state!.my_pet, myTenue(state!))} connues={connues} depart={depart} onPlace={garde} onLecon={ouvre} />
      <Sheet open={avenir !== null} onClose={() => setAvenir(null)} label={apres.title}>
        <div className={s.avenir}>
          <header><span><MiniFleur /></span><div><h2>{fr(apres.title)}</h2><p>{connues.has(apres.id) ? t.knownLesson : t.newLesson}</p></div></header>
          <h3>{t.willSay}</h3>
          <ul>{(showcase(apres) as TileItem[]).map(it => <LignePhrase key={it.t} learning={learning} item={it} />)}</ul>
          {connues.has(apres.id)
            // Comme « Refaire la leçon » : la leçon entière, notée ; 12 sur 15 la réussit pour de bon
            ? <Button onClick={() => { setAvenir(null); setView({ kind: 'quiz', review: true, reviewOf: apres.id, from: ici() }) }}>{t.doLesson}</Button>
            : <p>{montree > 0 && fr(t.opensAfter(etapes[montree - 1].title))}</p>}
        </div>
      </Sheet>
    </Screen>
  )
}

// Au clavier, la page choisie défile : ce qui défile est dedans, et Safari ne le fait pas de lui-même
function defile(e: KeyboardEvent<HTMLDivElement>) {
  const pas = { ArrowDown: 48, ArrowUp: -48, PageDown: 300, PageUp: -300 }[e.key]
  if (!pas || e.target !== e.currentTarget) return
  // Pendant l'ouverture de Grammaire, Phrases reste visible sous la fiche.
  const liste = [...e.currentTarget.querySelectorAll(':scope > :not([inert]) *')].find(x => x.scrollHeight > x.clientHeight + 1 && getComputedStyle(x).overflowY === 'auto')
  if (liste) { e.preventDefault(); liste.scrollBy(0, pas) }
}

type Onglet = 'phrases' | 'grammar' | 'context'

// Une leçon relue : trois onglets sur une même page de cahier, pour ne pas avoir à descendre (demande de Glady, 24/12/2026).
// On rouvre toujours sur les phrases.
function LeconDuCarnet({ learning, lesson }: { learning: keyof typeof COURSES; lesson: Lecon }) {
  const { t, faites, notes, memory, setView } = useApp()
  const course = COURSES[learning], note = notes[lesson.id]
  const { from } = useProvenance(), page: View = { kind: 'savoir', lesson: lesson.id, from }
  const reussie = faites.has(lesson.id), // ou déjà connue à l'inscription : elle se refait de la même façon
     [reprise] = useState(() => enCours(learning, reussie ? `review:${lesson.id}` : lesson.id))
  // Pas encore réussie : l'explication d'abord, sauf si on l'avait quittée en cours (comme la carte de l'accueil)
  const refaire = () => setView(reussie ? { kind: 'quiz', review: true, reviewOf: lesson.id, from: page } : { kind: reprise ? 'quiz' : 'lesson', from: page })
  const scene = sceneOf(lesson) as SceneData | null
  const onglets: Onglet[] = scene ? ['phrases', 'grammar', 'context'] : ['phrases', 'grammar'] // pas de dialogue relu : pas d'onglet
  const [{ onglet, sens }, setPage] = useState<{ onglet: Onglet; sens: number }>({ onglet: 'phrases', sens: 0 })
  const id = useId(), calme = useReducedMotion()
  const lignes = useRef<HTMLUListElement>(null), grammaire = useRef<HTMLDivElement>(null)
  const [depart, setDepart] = useState<Repere>()
  useLayoutEffect(() => {
    const fiche = grammaire.current, phrase = fiche?.querySelector('p')
    if (depart && fiche && phrase) {
      return ouvreFiche(depart, fiche.parentElement!, fiche, phrase, 520, () => setDepart(undefined))
    }
  }, [depart])
  const ouvre = (o: Onglet) => {
    if (o === onglet) return
    playSfx('tap')
    stopVoice() // la voix d'un onglet ne parle pas par-dessus un autre
    // L'exemple du mot à mot peut se trouver plus bas, voire hors champ.
    const i = onglet === 'phrases' && o === 'grammar' ? lesson.items.indexOf(breakdownItem(lesson)) : -1
    setDepart(repereTexte(lignes.current?.children[i]?.querySelector('b[lang]'), lignes.current))
    setPage({ onglet: o, sens: onglets.indexOf(o) > onglets.indexOf(onglet) ? 1 : -1 })
  }
  const auClavier = (e: KeyboardEvent<HTMLDivElement>) => {
    const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!pas) return
    e.preventDefault()
    const i = (onglets.indexOf(onglet) + pas + onglets.length) % onglets.length
    ouvre(onglets[i]);
    (e.currentTarget.children[i] as HTMLElement).focus()
  }
  return (
    <Screen className={s.lecon}><MotionConfig reducedMotion="user">
      <PageHead title={fr(lesson.title)} />
      <motion.div className={s.feuillet} {...ETAPE}>
        <Carte className={s.page} haute onglets={
          <div className={s.onglets} role="tablist" aria-label={lesson.title} onKeyDown={auClavier}>
            {onglets.map(o => (
              <button key={o} type="button" role="tab" id={`${id}-${o}`} aria-controls={`${id}-page`} aria-selected={o === onglet}
                tabIndex={o === onglet ? 0 : -1} className={s.onglet} onClick={() => ouvre(o)}><span>{t.notebookTabs[o]}</span></button>
            ))}
          </div>
        }>
          <div className={s.cadre} role="tabpanel" tabIndex={0} onKeyDown={defile} id={`${id}-page`} aria-labelledby={`${id}-${onglet}`}>
            {/* La page arrive du côté de son onglet ; mouvements réduits : elle est là, sans glisser ni fondre */}
            {(onglet === 'phrases' || depart) && (
              <motion.div inert={!!depart} className={s.panneau} initial={sens && !calme ? { opacity: 0, x: 28 * sens } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: .22, ease: EASE_OUT }}>
                <p className={s.legende}><span><Niveau {...duMoment(lesson, note, learning, memory)} /></span>{note.n < SUR && !note.e.length && <span>{t.redoToTop}</span>}</p>
                <ul ref={lignes} className={s.lignes}>
                  {lesson.items.map(it => {
                    const { etat, sortes } = etatPhrase(note, it) as { etat: Etat; sortes: (Famille | 'phrase')[] }
                    return <LignePhrase key={it.t} learning={learning} item={it} etat={etat} manque={sortes.map(f => t.toWork[f]).join(', ')} />
                  })}
                </ul>
              </motion.div>
            )}
            {onglet !== 'phrases' && (
              <motion.div key={onglet} className={cx(s.panneau, depart && s.ouverture)} initial={sens && !calme && !depart ? { opacity: 0, x: 28 * sens } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: .22, ease: EASE_OUT }}>
                {onglet === 'grammar' ? (
                  <div ref={grammaire} className={s.grammaire}>
                    <MotAMot learning={learning} course={course} lesson={lesson} nue />
                    <section className={s.regle} aria-label={t.grammarLabel}><Lightbulb size={22} strokeWidth={2.25} aria-hidden /><p>{fr(lesson.explain)}</p></section>
                  </div>
                ) : scene && (
                  <Scene scene={scene} course={learning} cast={(course as { cast?: Record<string, string> }).cast} muted={false} nue
                    labels={{ badge: t.sceneBadge, next: '', showText: t.sceneShowText, hideText: t.sceneHideText }} />
                )}
              </motion.div>
            )}
          </div>
        </Carte>
      </motion.div>
      <div className={s.boutons}>
        {note.e.length > 0 && (
          <Button onClick={() => setView({ kind: 'quiz', review: true, erreurs: exercicesDe(course, note.e), notee: lesson.id, from: page })}>
            <RotateCcw size={18} strokeWidth={2.75} aria-hidden /> {t.fixErrors(note.e.length)}
          </Button>
        )}
        <Button variant={note.e.length ? 'ghost' : 'primary'} onClick={refaire}><Shuffle size={18} strokeWidth={2.75} aria-hidden /> {reprise ? t.resumeAt(reprise.n, reprise.total) : t.reviewLesson}</Button>
      </div>
    </MotionConfig></Screen>
  )
}
