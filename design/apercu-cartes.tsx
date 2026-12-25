// Aperçu des cartes d'une leçon (design/apercu-cartes.html) : les vrais écrans, avec un faux état et sans serveur.
// Le déroulé montré est posé dans le stockage du navigateur, comme une leçon quittée en cours (src/lib/quizSave.ts).
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence } from 'motion/react'
import '@fontsource/gabarito/800.css'
import '@fontsource-variable/reddit-sans/wght.css'
import '@fontsource-variable/caveat/wght.css'
import '../src/styles/global.css'
import { Ctx, type AppValue, type View } from '../src/app/context'
import { TEXTS } from '../src/lib/i18n'
import { LessonScreen } from '../src/screens/Lesson'
import { SeanceScreen } from '../src/screens/Seance'
import { applyTheme, type Theme } from '../src/lib/theme'
import { saveRun } from '../src/lib/quizSave'
import { COURSES } from '../js/lessons.js'
import { canTile, canTileTr, createRun, currentLesson, dicteeOf, ecouteOf, makeTiles, sceneOf, trouOf, visibleLessons } from '../js/course.js'
import { initSfx } from '../js/sfx.js'

interface Item { t: string; tr: string; alt?: string[] }
interface Lesson { id: string; items: Item[]; drills?: { q: string; a: string; wrong: string[] }[] }

const q = new URLSearchParams(location.search)
const learning = q.get('langue') === 'lingala' ? 'lingala' : q.get('langue') === 'anglais' ? 'anglais' : 'espagnol'
const long = q.has('long')
const course = COURSES[learning]
const lessons = visibleLessons(course) as Lesson[]
const all = lessons.flatMap(l => l.items)
// ?carte=end&note=13&avant=11 : la fin de leçon
const NOTE = Number(q.get('note') ?? 13), rang = Array.from({ length: 15 }, (_, i) => i), trous = rang.filter(i => i % 4 === 3).concat(rang.filter(i => i % 4 !== 3)).slice(0, 15 - NOTE)
const FIN: View = { kind: 'end', rid: 'apercu', good: NOTE, total: 15, lessonId: lessons[0].id, coins: 18, settled: true, fleur: { n: 15, justes: rang.filter(i => !trous.includes(i)), ratees: trous }, avant: q.has('avant') ? Number(q.get('avant')) : undefined }
// ?lecon=N : la Ne leçon est celle en cours (écran d'explication)
const before = new Set(lessons.slice(0, Number(q.get('lecon') ?? 1) - 1).map(l => l.id))
const by = (k: 't' | 'tr', list: Item[]) => (long ? [...list].sort((a, b) => b[k].length - a[k].length) : list)

function deck() {
  const said = by('t', all.filter(canTile)), meant = by('tr', all.filter(canTileTr))
  const drill = lessons.flatMap(l => l.drills ?? []).sort((a, b) => (long ? b.q.length - a.q.length : 0))[0]
  const at = long ? 0 : 2
  const choices = (k: 't' | 'tr', list: Item[]) => [list[at + 1], list[at], list[at + 2], list[at + 3]].map(i => i[k])
  const four = by('t', lessons[0].items).slice(0, 5)
  const pairs = (long ? said.slice(0, 5) : four).map((it, id) => ({ id, t: it.t, tr: it.tr }))
  const own = (it: Item) => lessons.find(l => l.items.includes(it))!.items
  const scene = lessons.find(l => sceneOf(l))
  return {
    new: { kind: 'new', item: said[at] },
    qcm: { kind: 'qcm', reverse: false, prompt: meant[at].t, answer: meant[at].tr, choices: choices('tr', meant), item: meant[at] },
    reverse: { kind: 'qcm', reverse: true, prompt: said[at].tr, answer: said[at].t, choices: choices('t', said), item: said[at] },
    pairs: { kind: 'pairs', pairs, left: [2, 0, 3, 1, 4], right: [1, 3, 0, 4, 2], items: long ? said.slice(0, 5) : four },
    ...(scene ? { scene: { kind: 'scene', lesson: scene.id } } : {}),
    say: { kind: 'say', item: said[at] },
    native: { kind: 'tiles', native: true, prompt: meant[at].t, item: { t: meant[at].tr }, source: meant[at], tiles: makeTiles({ t: meant[at].tr }, own(meant[at]).map(i => ({ t: i.tr }))) },
    ...(drill ? { drill: { kind: 'drill', prompt: drill.q, answer: drill.a, choices: [drill.wrong[0], drill.a, ...drill.wrong.slice(1)], drill } } : {}),
    ecoute: ecouteOf(said[at], all),
    trou: trouOf(said[at], own(said[at])) ?? trouOf(said[at], all),
    dictee: dicteeOf(said[at]),
    pause: { kind: 'pause' },
    tiles: { kind: 'tiles', native: false, prompt: said[at].tr, item: said[at], tiles: makeTiles(said[at], own(said[at])) },
  } as Record<string, object>
}

function prepare(carte: string) {
  const cards = deck(), keys = Object.keys(cards), from = Math.max(0, keys.indexOf(carte))
  const steps = [...keys.slice(from), ...keys.slice(0, from)].map((k, id) => ({ ...cards[k], id }))
  saveRun(learning, currentLesson(course, before)!.id, createRun(steps))
}

const NAMES: Record<string, string> = {
  lesson: 'Explication', new: 'Nouveau', qcm: 'Que veut dire', reverse: 'Comment on dit', pairs: 'Paires', scene: 'Scène',
  say: 'À toi de dire', native: 'Mots (français)', drill: 'Transforme', tiles: 'Mots (langue apprise)', ecoute: 'Écouter', trou: 'Compléter', dictee: 'Écrire', pause: 'La pause', end: 'Fin',
}

function Page() {
  const [carte, setCarte] = useState(q.get('carte') ?? 'new')
  const [n, setN] = useState(0)
  const start: View = carte === 'lesson' ? { kind: 'lesson' } : carte === 'end' ? FIN : { kind: 'quiz' }
  const [view, setView] = useState<View | null>(start)
  const go = (c: string) => {
    prepare(c); setCarte(c); setN(x => x + 1)
    setView(c === 'lesson' ? { kind: 'lesson' } : c === 'end' ? FIN : { kind: 'quiz' })
  }
  const nothing = () => {}
  const value = {
    state: { me: { learning, coins: 40 }, my_pet: { species: 'chien', look: 'renard-roux', name: 'Biscuit', hunger: 60, xp: 300 }, partner_pet: { species: 'chat', look: 'chat-gris', xp: 300 }, inventory: [], partner_items: [] },
    view, navDir: 1, lang: 'fr', t: TEXTS.fr, passed: view?.kind === 'end' ? new Set([lessons[0].id]) : before,
    setView: (v: View | null | ((c: View | null) => View | null)) => setView(c => (typeof v === 'function' ? v(c) : v)),
    memory: {}, notes: {}, payes: {}, noteMemory: nothing, syncMemory: nothing, noteSeance: nothing, noteReponse: nothing, noteReview: nothing, finir: nothing, setProgress: nothing, route: nothing, fail: nothing, toast: nothing, notify: nothing, renvoyer: nothing,
  } as unknown as AppValue
  return (
    <Ctx.Provider value={value}>
      <AnimatePresence mode="wait">
        {view?.kind === 'lesson' && <LessonScreen key={`l${n}`} />}
        {(view?.kind === 'quiz' || view?.kind === 'end') && <SeanceScreen key={`q${n}`} view={view} />}
      </AnimatePresence>
      {!q.has('nu') && (
        <select aria-label="Carte à montrer" value={carte} onChange={e => go(e.target.value)}
          style={{ position: 'fixed', zIndex: 200, right: 8, bottom: 8, font: 'inherit', fontSize: 16, padding: '4px 8px', background: 'var(--ink)', color: 'var(--paper)', borderRadius: 8 }}>
          {Object.keys(NAMES).filter(k => k === 'lesson' || k === 'end' || k in deck()).map(k => <option key={k} value={k}>{NAMES[k]}</option>)}
        </select>
      )}
    </Ctx.Provider>
  )
}

applyTheme((q.get('theme') ?? 'carnet') as Theme)
initSfx()
prepare(q.get('carte') ?? 'new')
// Une seule racine, même si vite recharge ce fichier à chaud
const w = window as unknown as { __cartes?: ReturnType<typeof createRoot> }
w.__cartes ??= createRoot(document.getElementById('root')!)
w.__cartes.render(<Page />)
