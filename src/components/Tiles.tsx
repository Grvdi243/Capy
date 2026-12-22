// Étiquettes : toucher = placer, retoucher (dans la phrase) = retirer.
// Partagé par le quiz et le duel. Le parent remonte le composant à chaque phrase (key).
// La voix (quiz seulement) est jouée directement dans le geste : obligatoire sur iPhone.
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { isCorrectTiles } from '../../js/course.js'
import { sayPhrase, sayWord, warm, wordUrls } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { useApp } from '../app/context'
import { Button, cx } from './ui'
import s from './Tiles.module.css'

export interface TileItem { t: string; tr: string; alt?: string[] }

interface Props {
  item: TileItem
  words: string[]
  locked: boolean
  // final = dernier essai (ou juste) ; built = la phrase construite
  onAnswer: (ok: boolean, built: string, final: boolean) => void
  voice?: string // langue apprise = dossier audio/<langue> ; absent : pas de voix (duel)
  showSolution?: boolean // false quand l'écran affiche déjà la correction ailleurs
  tries?: number // essais avant la réponse définitive (quiz : 2 ; duel : 1). Raté avant : les mots restent, à corriger
  fill?: boolean // remplit l'écran : les mots au milieu, « Vérifier » en bas (leçon)
}

export function Tiles({ item, words, locked, onAnswer, voice, showSolution = true, tries = 1, fill = false }: Props) {
  const { t } = useApp()
  const [placed, setPlaced] = useState<number[]>([]) // indices dans words, dans l'ordre de la phrase
  const [result, setResult] = useState<'good' | 'bad' | 'retry' | null>(null) // retry : raté, encore un essai
  const [attempt, setAttempt] = useState(0)
  const unlock = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(unlock.current), [])

  useEffect(() => { if (voice) warm(words.flatMap(w => wordUrls(voice, w))) }, [voice, words])

  const busy = locked || result !== null
  const say = (w: string) => { playSfx('tile'); if (voice) sayWord(voice, w) }
  const place = (i: number) => { if (busy || placed.includes(i)) return; say(words[i]); setPlaced(p => [...p, i]) }
  const remove = (i: number) => { if (busy) return; say(words[i]); setPlaced(p => p.filter(k => k !== i)) }
  const check = () => {
    if (busy) return
    const built = placed.map(i => words[i]).join(' ')
    const ok = isCorrectTiles(built, item)
    const final = ok || attempt + 1 >= tries
    setResult(ok ? 'good' : final ? 'bad' : 'retry')
    if (final) { if (voice) sayPhrase(voice, item.t) } // la bonne phrase, relue (pas avant le dernier essai : elle donnerait la réponse)
    else { setAttempt(a => a + 1); unlock.current = window.setTimeout(() => setResult(null), 700) } // on corrige ses mots
    onAnswer(ok, built, final)
  }

  return (
    <div className={cx(s.wrap, fill && s.fill)}>
      <div className={cx(s.line, result && s[result])} aria-live="polite">
        <AnimatePresence initial={false}>
          {placed.map(i => (
            <motion.button
              layout key={i} className={cx(s.tile, s.placed)} onClick={() => remove(i)}
              initial={{ scale: .6, opacity: 0, y: 30 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: .6, opacity: 0, transition: { duration: .12 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              {words[i]}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
      {result === 'bad' && showSolution && <p className={s.solution}>{item.t}</p>}
      <div className={s.pool}>
        {words.map((w, i) => (
          <button key={i} className={cx(s.tile, placed.includes(i) && s.used)} onClick={() => place(i)} disabled={busy && !placed.includes(i)}>
            {w}
          </button>
        ))}
      </div>
      <Button onClick={check} disabled={busy || placed.length === 0}>{t.check}</Button>
    </div>
  )
}
