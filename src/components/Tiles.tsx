// Étiquettes : toucher = placer, retoucher (dans la phrase) = retirer.
// Partagé par le quiz et le duel. Le parent remonte le composant à chaque phrase (key).
// La voix (quiz seulement) est jouée directement dans le geste : obligatoire sur iPhone.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { motion, MotionConfig } from 'motion/react'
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
  cadre?: (ligne: ReactNode) => ReactNode // la ligne d'écriture posée dans une carte (leçon : Carte.tsx)
}

// Dans une leçon, la réserve arrive après la carte (variantes de Carte.tsx) ; ailleurs, sans effet
const reserve = { entre: { opacity: 0, y: 18 }, la: { opacity: 1, y: 0, transition: { delay: .2 } }, sort: { opacity: 0, transition: { duration: .14 } } }

export function Tiles({ item, words, locked, onAnswer, voice, showSolution = true, tries = 1, fill = false, cadre }: Props) {
  const { t } = useApp()
  const [placed, setPlaced] = useState<number[]>([]) // indices dans words, dans l'ordre de la phrase
  const [result, setResult] = useState<'good' | 'bad' | 'retry' | null>(null) // retry : raté, encore un essai
  const [attempt, setAttempt] = useState(0)
  const id = useId() // une étiquette = un seul objet : elle vole de la réserve à la ligne, et retour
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

  const tile = (i: number, onClick: () => void, extra?: string, rang = 0) => (
    <motion.button
      key={i} layoutId={`${id}${i}`} className={cx(s.tile, extra)} onClick={onClick} disabled={busy && !placed.includes(i)}
      transition={{ type: 'spring', stiffness: 520, damping: 34 }}
    >
      {/* L'effet (vague, tremblement) est dans un élément à part : le bouton, lui, est déjà déplacé par le vol */}
      <span className={s.face} style={{ animationDelay: `${rang * 60}ms` }}>{words[i]}</span>
    </motion.button>
  )
  const line = (
    <div data-ligne={cadre ? '' : undefined} className={cx(s.line, cadre && s.cahier, result && s[result])} data-long={words.join(' ').length > 34 ? '' : undefined} aria-live="polite">
      {placed.map((i, rang) => tile(i, () => remove(i), s.placed, rang))}
    </div>
  )
  return (
    <MotionConfig reducedMotion="user"><div className={cx(s.wrap, fill && s.fill)}>
      {cadre ? cadre(line) : line}
      {result === 'bad' && showSolution && <p className={s.solution}>{item.t}</p>}
      <motion.div className={s.pool} variants={reserve}>
        {words.map((w, i) => (
          // La place d'une étiquette partie reste en pointillés (on voit d'où elle vient)
          <span key={i} className={s.slot}>
            <span className={s.trace} aria-hidden>{w}</span>
            {!placed.includes(i) && tile(i, () => place(i))}
          </span>
        ))}
      </motion.div>
      <motion.div className={s.check} variants={reserve}><Button onClick={check} disabled={busy || placed.length === 0}>{t.check}</Button></motion.div>
    </div></MotionConfig>
  )
}
