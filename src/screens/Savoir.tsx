// Le carnet : tout ce qu'on sait déjà, leçon par leçon, à relire, réécouter et réviser (vue « savoir » :
// « carnet » désigne déjà le carnet de bord, src/lib/carnet.ts). Une leçon touchée s'ouvre sur sa propre page.
import { ArrowRight, ChevronRight, Lightbulb, MessageSquareText, Shuffle } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { useApp } from '../app/context'
import { COURSES } from '../../js/lessons.js'
import { chapterOf, lessonPlace, sceneOf, visibleLessons } from '../../js/course.js'
import { rowOf, stateOf } from '../../js/memoire.js'
import { playSfx } from '../../js/sfx.js'
import { bilan } from '../lib/memoire'
import { fr } from '../lib/typo'
import { hasVoice, speak } from '../lib/voix'
import type { TileItem } from '../components/Tiles'
import { Button, Screen, TopBar, cx } from '../components/ui'
import { Carte, Ecouter, ETAPE, Verso } from '../components/Carte'
import { Flag } from '../components/Flag'
import { Scene, type SceneData } from '../components/Scene'
import { PageHead } from './Games'
import { MotAMot } from './Lesson'
import s from './Savoir.module.css'

type Etat = 'new' | 'fragile' | 'solid'
type Lecon = { id: string; title: string; explain: string; breakdown: [string, string][]; items: TileItem[] }
const ETATS: Etat[] = ['new', 'fragile', 'solid']

// L'état d'une phrase : la pastille se remplit (vide, demie, pleine), pour ne jamais dépendre de la couleur seule
function Pastille({ etat, nom }: { etat: Etat; nom?: string }) {
  return (
    <svg className={cx(s.pastille, s[etat])} viewBox="0 0 16 16" {...(nom ? { role: 'img', 'aria-label': nom } : { 'aria-hidden': true })}>
      <circle className={s.fond} cx="8" cy="8" r="6.75" />
      {etat !== 'new' && <path className={s.plein} d={etat === 'solid' ? 'M8 1.25a6.75 6.75 0 1 0 0 13.5a6.75 6.75 0 1 0 0-13.5Z' : 'M1.25 8a6.75 6.75 0 0 0 13.5 0Z'} />}
      <circle className={s.bord} cx="8" cy="8" r="6.75" />
    </svg>
  )
}

// Ce que veut dire chaque pastille
function Legende() {
  const { t } = useApp()
  return <p className={s.legende}>{ETATS.map(e => <span key={e}><Pastille etat={e} /> {t.stateNames[e]}</span>)}</p>
}

// Où en était la liste quand on a ouvert une leçon : au retour, on la retrouve au même endroit
let place = 0
// Hors du composant : appelée une fois, à l'arrivée de la liste, pas à chaque rendu
const retrouve = (el: HTMLElement | null) => { if (el && place) { el.scrollTop = place; place = 0 } }

export function SavoirScreen({ lesson: id }: { lesson?: string }) {
  const { state, passed } = useApp()
  const learning = state!.me!.learning
  const known = (visibleLessons(COURSES[learning]) as Lecon[]).filter(l => passed.has(l.id))
  const lesson = known.find(l => l.id === id) // pas (ou plus) réussie : le carnet
  return lesson ? <LeconDuCarnet learning={learning} lesson={lesson} /> : <Carnet learning={learning} known={known} />
}

function Carnet({ learning, known }: { learning: keyof typeof COURSES; known: Lecon[] }) {
  const { t, state, memory, setView } = useApp()
  const { total, solid, due } = bilan(learning, known, memory)
  const chapters = [...new Set(known.map(chapterOf))].sort((a, b) => a - b)
  const review = () => setView({ kind: 'quiz', review: true })
  const etatOf = (it: TileItem) => stateOf(rowOf(memory, learning, it)?.row) as Etat
  return (
    <Screen palmes="bas" className={s.carnet}>
      <TopBar coins={state!.me!.coins} />
      <PageHead title={t.notebook} />
      {/* L'étiquette collée sur la couverture d'un cahier */}
      <section className={s.etiquette}>
        <h2 className={s.compte}><Flag of={learning} size={26} /> {t.notebookCount(total, solid)}</h2>
        <Legende />
      </section>
      {due > 0 ? (
        <Button className={s.revoir} onClick={review}>{t.reviewToday(due)} <ArrowRight size={20} strokeWidth={2.75} aria-hidden /></Button>
      ) : (
        <div className={s.frais}>
          <p>{fr(t.allFresh)}</p>
          <Button variant="ghost" onClick={review}>{t.reviewAnyway}</Button>
        </div>
      )}
      {/* Seule la liste défile */}
      <div className={s.liste} ref={retrouve}>
        {chapters.map(c => (
          <section key={c} className={s.chapitre}>
            <h2>{t.chapterN(c)}</h2>
            {known.filter(l => chapterOf(l) === c).map(l => {
              const etats = l.items.map(etatOf)
              return (
                <button key={l.id} className={s.ligne} onClick={e => { playSfx('tap'); place = e.currentTarget.closest(`.${s.liste}`)?.scrollTop ?? 0; setView({ kind: 'savoir', lesson: l.id }) }}>
                  <span className={s.no}>{lessonPlace(COURSES[learning], l).index}</span>
                  <span className={s.texte}>
                    <span className={s.nom}>{fr(l.title)}</span>
                    <span className={s.pastilles} role="img" aria-label={ETATS.map(e => [e, etats.filter(x => x === e).length] as const).filter(([, n]) => n).map(([e, n]) => `${t.stateNames[e]} : ${n}`).join(', ')}>
                      {etats.map((e, i) => <Pastille key={i} etat={e} />)}
                    </span>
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

function LeconDuCarnet({ learning, lesson }: { learning: keyof typeof COURSES; lesson: Lecon }) {
  const { t, memory, setView } = useApp()
  const course = COURSES[learning]
  const scene = sceneOf(lesson) as SceneData | null
  return (
    <Screen className={s.lecon}><MotionConfig reducedMotion="user">
      <PageHead title={fr(lesson.title)} onBack={() => setView({ kind: 'savoir' })} />
      {/* Tout ce qui se relit défile entre le titre et le bouton, toujours en vue */}
      <motion.div className={s.liste} {...ETAPE}>
        <MotAMot learning={learning} course={course} lesson={lesson} petit />
        <section className={s.regle}>
          <Lightbulb size={22} strokeWidth={2.25} aria-hidden />
          <div><h2>{t.ruleLabel}</h2><p>{fr(lesson.explain)}</p></div>
        </section>
        <Carte icone={MessageSquareText} titre={t.phraseCount(lesson.items.length)} pile={0}>
          <Verso className={s.cahier}>
            <Legende />
            <ul>
              {lesson.items.map(it => {
                const etat = stateOf(rowOf(memory, learning, it)?.row) as Etat
                return (
                  <li key={it.t}>
                    <Pastille etat={etat} nom={t.stateNames[etat]} />
                    <span className={s.texte}><b lang={{ lingala: 'ln', espagnol: 'es', anglais: 'en' }[learning]}>{fr(it.t)}</b><small>{fr(it.tr)}</small></span>
                    {hasVoice(it) && <Ecouter label={`${t.listen} : ${it.t}`} onPlay={() => speak(learning, it)} />}
                  </li>
                )
              })}
            </ul>
          </Verso>
        </Carte>
        {scene && <Scene scene={scene} course={learning} cast={(course as { cast?: Record<string, string> }).cast} muted={false}
          labels={{ badge: t.sceneBadge, next: '', showText: t.sceneShowText, hideText: t.sceneHideText }} />}
      </motion.div>
      <Button onClick={() => { place = 0; setView({ kind: 'quiz', review: true, reviewOf: lesson.id }) }}><Shuffle size={18} strokeWidth={2.75} aria-hidden /> {t.reviewLesson}</Button>
    </MotionConfig></Screen>
  )
}
