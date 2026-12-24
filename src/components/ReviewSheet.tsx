// Réviser : on choisit quoi revoir (tout mélanger, ou une leçon réussie précise).
// La révision rapporte des pièces (2 par bonne réponse sur 10, 20 au plus) sans avancer le parcours.
import { Shuffle, Zap } from 'lucide-react'
import { useApp } from '../app/context'
import { COURSES } from '../../js/lessons.js'
import { visibleLessons } from '../../js/course.js'
import { Sheet, sheetStyles as sh } from './Sheet'
import { Button } from './ui'
import { playSfx } from '../../js/sfx.js'
import s from './ReviewSheet.module.css'

export function ReviewSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, state, passed, setView } = useApp()
  const vis = visibleLessons(COURSES[state!.me!.learning]) as { id: string; title: string }[]
  const done = vis.map((l, i) => ({ ...l, no: i + 1 })).filter(l => passed.has(l.id))
  const go = (of?: string) => { onClose(); setView({ kind: 'quiz', review: true, reviewOf: of }) }
  return (
    <Sheet open={open} onClose={onClose} label={t.reviewTitle}>
      <p className={sh.title}>{t.reviewTitle}</p>
      <p className={sh.text}>{t.reviewIntro}</p>
      <Button onClick={() => go()}>
        <Shuffle size={18} strokeWidth={2.75} aria-hidden /> {t.reviewAll}
      </Button>
      {/* Les jours sans élan : une minute suffit */}
      <Button variant="secondary" onClick={() => { onClose(); setView({ kind: 'quiz', review: true, courte: true }) }}>
        <Zap size={18} strokeWidth={2.75} aria-hidden /> {t.reviewShort}
      </Button>
      <div className={s.list}>
        {done.map(l => (
          <button key={l.id} className={s.row} onClick={() => { playSfx('tap'); go(l.id) }}>
            <span className={s.no}>{l.no}</span>
            <span className={s.name}>{l.title}</span>
          </button>
        ))}
      </div>
      <Button variant="ghost" onClick={onClose}>{t.cancel}</Button>
    </Sheet>
  )
}
