// Le carnet : tout ce qu'on sait déjà, leçon par leçon, à relire, réécouter et réviser (vue « savoir » :
// « carnet » désigne déjà le carnet de bord, src/lib/carnet.ts). Une leçon touchée s'ouvre sur sa propre page.
import { useId, useMemo, useState, type KeyboardEvent } from 'react'
import { ArrowRight, ChevronRight, Lightbulb, RotateCcw, Shuffle, Zap } from 'lucide-react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { useApp } from '../app/context'
import { COURSES } from '../../js/lessons.js'
import { chapterOf, lessonPlace, sceneOf, visibleLessons } from '../../js/course.js'
import { aRefaire, etatDe, etatPhrase, exercicesDe, SUR } from '../../js/notes.js'
import { erosion, profil, seance } from '../../js/coach.js'
import { playSfx } from '../../js/sfx.js'
import { stopVoice } from '../../js/voice.js'
import { aRevoir } from '../lib/memoire'
import type { Memory, Note, Notes } from '../lib/types'
import { EASE_OUT } from '../lib/mouvement'
import { fr } from '../lib/typo'
import type { TileItem } from '../components/Tiles'
import { Button, Screen, TopBar } from '../components/ui'
import { Carte, ETAPE } from '../components/Carte'
import { Flag } from '../components/Flag'
import { LignePhrase, Pastille, type Etat } from '../components/LignePhrase'
import { Scene, type SceneData } from '../components/Scene'
import { PageHead } from './Games'
import { MotAMot } from './Lesson'
import s from './Savoir.module.css'

type Lecon = { id: string; title: string; explain: string; breakdown: [string, string][]; items: TileItem[] }
type Famille = 'comprendre' | 'retrouver' | 'construire' | 'transformer'
const ETATS: Etat[] = ['solid', 'fragile', 'todo']
// Sa note du moment : le temps en efface un peu quand on ne revoit plus ses phrases (js/coach.js erosion)
const duMoment = (l: Lecon, note: Note, learning: string, memory: Memory) => erosion(note, l, learning, memory, Date.now()) as { n: number; perdu: number }

// Le niveau d'une leçon : son état et sa note
function Niveau({ n, perdu }: { n: number; perdu: number }) {
  const { t } = useApp()
  const etat = etatDe(n) as Etat
  return <><Pastille etat={etat} /> {t.stateNames[etat]} · {n}/{SUR}{n === SUR && <b className={s.parfait}>{t.flawless}</b>}{perdu > 0 && <b className={s.efface}>{t.fading}</b>}</>
}

// Ce que le coach a compris et préparé, à l'instant (js/coach.js)
function bilan(learning: keyof typeof COURSES, known: Lecon[], passed: Set<string>, notes: Notes, memory: Memory) {
  const now = Date.now(), course = COURSES[learning]
  return {
    mix: seance(course, learning, passed, notes, memory, now).mix as { travail: number; oublier: number; facile: number } | null,
    ...profil(course, learning, known, memory, now) as { fort: Famille | null; faible: Famille | null; ou: string | null },
    niveaux: Object.fromEntries(known.map(l => [l.id, duMoment(l, notes[l.id], learning, memory)])),
  }
}

// Où en était la liste quand on a ouvert une leçon : au retour, on la retrouve au même endroit
let place = 0
// Hors du composant : appelée une fois, à l'arrivée de la liste, pas à chaque rendu
const retrouve = (el: HTMLElement | null) => { if (el && place) { el.scrollTop = place; place = 0 } }

export function SavoirScreen({ lesson: id }: { lesson?: string }) {
  const { state, notes } = useApp()
  const learning = state!.me!.learning
  const known = (visibleLessons(COURSES[learning]) as Lecon[]).filter(l => notes[l.id]) // toutes celles qu'on a essayées, ratées comprises
  const lesson = known.find(l => l.id === id) // jamais faite : le carnet
  return lesson ? <LeconDuCarnet key={lesson.id} learning={learning} lesson={lesson} /> : <Carnet learning={learning} known={known} />
}

function Carnet({ learning, known }: { learning: keyof typeof COURSES; known: Lecon[] }) {
  const { t, state, passed, notes, memory, reviewedToday, setView } = useApp()
  const reussies = known.filter(l => passed.has(l.id)), due = aRevoir(learning, reussies, memory)
  // Ce que le coach a préparé et compris ; refait seulement quand ses réponses changent, pas à chaque rendu
  const { mix, fort, faible, ou, niveaux } = useMemo(() => bilan(learning, known, passed, notes, memory), [learning, passed, notes, memory]) // eslint-disable-line react-hooks/exhaustive-deps
  const erreurs = aRefaire(notes, known) as string[]
  const chapters = [...new Set(known.map(chapterOf))].sort((a, b) => a - b)
  const review = () => setView({ kind: 'quiz', review: true })
  // Les jours sans élan : une minute suffit
  const court = <Button variant="ghost" onClick={() => setView({ kind: 'quiz', review: true, courte: true })}><Zap size={16} strokeWidth={2.75} aria-hidden /> {t.reviewShort}</Button>
  return (
    <Screen palmes="bas" className={s.carnet}>
      <TopBar coins={state!.me!.coins} />
      <PageHead title={t.notebook} />
      {/* L'étiquette collée sur la couverture d'un cahier */}
      <section className={s.etiquette}>
        <h2 className={s.compte}><Flag of={learning} size={26} /> {t.notebookCount(known.length, known.reduce((n, l) => n + l.items.length, 0))}</h2>
        <p className={s.legende}>{ETATS.map(e => [e, known.filter(l => etatDe(niveaux[l.id].n) === e).length] as const).filter(([, n]) => n)
          .map(([e, n]) => <span key={e}><Pastille etat={e} /> {t.stateCount[e](n)}</span>)}</p>
        {(fort || faible) && <p className={s.analyse}>{fort && <span>{t.strength[fort]}</span>}{faible && <span>{t.weakness[faible]}</span>}{ou && <span>{fr(t.mostlyIn(known.find(l => l.id === ou)!.title))}</span>}</p>}
        {erreurs.length > 0 && (
          <Button variant="secondary" className={s.refaire} onClick={() => setView({ kind: 'quiz', review: true, erreurs: exercicesDe(COURSES[learning], erreurs) })}>
            <RotateCcw size={18} strokeWidth={2.75} aria-hidden /> {t.fixErrors(erreurs.length)}
          </Button>
        )}
      </section>
      {!reussies.length ? null : reviewedToday() ? (
        <div className={s.frais}>
          <p>{fr(t.doneToday)}</p>
          <div className={s.choix}><Button variant="ghost" onClick={review}>{t.reviewAgain}</Button>{court}</div>
        </div>
      ) : due > 0 || mix?.travail ? (
        <div className={s.frais}>
          <Button className={s.revoir} onClick={review}>{mix ? <span className={s.seance}>{t.todaySession}<small>{t.sessionMix(mix.travail, mix.oublier, mix.facile)}</small></span> : t.reviewToday(due)} <ArrowRight size={20} strokeWidth={2.75} aria-hidden /></Button>
          {court}
        </div>
      ) : (
        <div className={s.frais}>
          <p>{fr(t.allFresh)}</p>
          <div className={s.choix}><Button variant="ghost" onClick={review}>{t.reviewAnyway}</Button>{court}</div>
        </div>
      )}
      {/* Seule la liste défile */}
      <div className={s.liste} ref={retrouve}>
        {chapters.map(c => (
          <section key={c} className={s.chapitre}>
            <h2>{t.chapterN(c)}</h2>
            {known.filter(l => chapterOf(l) === c).map(l => {
              return (
                <button key={l.id} className={s.ligne} onClick={e => { playSfx('tap'); place = e.currentTarget.closest(`.${s.liste}`)?.scrollTop ?? 0; setView({ kind: 'savoir', lesson: l.id }) }}>
                  <span className={s.no}>{lessonPlace(COURSES[learning], l).index}</span>
                  <span className={s.texte}>
                    <span className={s.nom}>{fr(l.title)}</span>
                    <span className={s.niveau}><Niveau {...niveaux[l.id]} /></span>
                  </span>
                  <ChevronRight size={22} strokeWidth={2.75} aria-hidden />
                </button>
              )
            })}
          </section>
        ))}
      </div>
    </Screen>
  )
}

// Au clavier, la page choisie défile : ce qui défile est dedans, et Safari ne le fait pas de lui-même
function defile(e: KeyboardEvent<HTMLDivElement>) {
  const pas = { ArrowDown: 48, ArrowUp: -48, PageDown: 300, PageUp: -300 }[e.key]
  if (!pas || e.target !== e.currentTarget) return
  const liste = [...e.currentTarget.querySelectorAll('*')].find(x => x.scrollHeight > x.clientHeight + 1 && getComputedStyle(x).overflowY === 'auto')
  if (liste) { e.preventDefault(); liste.scrollBy(0, pas) }
}

type Onglet = 'phrases' | 'grammar' | 'context'

// Une leçon relue : trois onglets sur une même page de cahier, pour ne pas avoir à descendre (demande de Glady, 24/12/2026).
// On rouvre toujours sur les phrases.
function LeconDuCarnet({ learning, lesson }: { learning: keyof typeof COURSES; lesson: Lecon }) {
  const { t, passed, notes, memory, setView } = useApp()
  const course = COURSES[learning], note = notes[lesson.id]
  const refaire = () => { place = 0; setView(passed.has(lesson.id) ? { kind: 'quiz', review: true, reviewOf: lesson.id } : { kind: 'lesson' }) }
  const scene = sceneOf(lesson) as SceneData | null
  const onglets: Onglet[] = scene ? ['phrases', 'grammar', 'context'] : ['phrases', 'grammar'] // pas de dialogue relu : pas d'onglet
  const [{ onglet, sens }, setPage] = useState<{ onglet: Onglet; sens: number }>({ onglet: 'phrases', sens: 0 })
  const id = useId(), calme = useReducedMotion()
  const ouvre = (o: Onglet) => {
    if (o === onglet) return
    playSfx('tap')
    stopVoice() // la voix d'un onglet ne parle pas par-dessus un autre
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
      <PageHead title={fr(lesson.title)} onBack={() => setView({ kind: 'savoir' })} />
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
            <motion.div key={onglet} className={s.panneau} initial={sens && !calme ? { opacity: 0, x: 28 * sens } : false} animate={{ opacity: 1, x: 0 }} transition={{ duration: .22, ease: EASE_OUT }}>
              {onglet === 'phrases' ? (
                <>
                  <p className={s.legende}><span><Niveau {...duMoment(lesson, note, learning, memory)} /></span>{note.n < SUR && !note.e.length && <span>{t.redoToTop}</span>}</p>
                  <ul className={s.lignes}>
                    {lesson.items.map(it => {
                      const { etat, sortes } = etatPhrase(note, it) as { etat: Etat; sortes: (Famille | 'phrase')[] }
                      return <LignePhrase key={it.t} learning={learning} item={it} etat={etat} manque={sortes.map(f => t.toWork[f]).join(', ')} />
                    })}
                  </ul>
                </>
              ) : onglet === 'grammar' ? (
                <div className={s.grammaire}>
                  <MotAMot learning={learning} course={course} lesson={lesson} nue />
                  <section className={s.regle} aria-label={t.grammarLabel}><Lightbulb size={22} strokeWidth={2.25} aria-hidden /><p>{fr(lesson.explain)}</p></section>
                </div>
              ) : scene && (
                <Scene scene={scene} course={learning} cast={(course as { cast?: Record<string, string> }).cast} muted={false} nue
                  labels={{ badge: t.sceneBadge, next: '', showText: t.sceneShowText, hideText: t.sceneHideText }} />
              )}
            </motion.div>
          </div>
        </Carte>
      </motion.div>
      <div className={s.boutons}>
        {note.e.length > 0 && (
          <Button onClick={() => { place = 0; setView({ kind: 'quiz', review: true, erreurs: exercicesDe(course, note.e), notee: lesson.id }) }}>
            <RotateCcw size={18} strokeWidth={2.75} aria-hidden /> {t.fixErrors(note.e.length)}
          </Button>
        )}
        <Button variant={note.e.length ? 'ghost' : 'primary'} onClick={refaire}><Shuffle size={18} strokeWidth={2.75} aria-hidden /> {t.reviewLesson}</Button>
      </div>
    </MotionConfig></Screen>
  )
}
