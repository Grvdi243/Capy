// Associer les paires : à gauche les phrases de la langue apprise, à droite leurs traductions.
// On touche une carte de chaque côté (dans n'importe quel ordre) : bonne paire → elles sautent de joie et restent vertes, lisibles ;
// mauvaise → elles tremblent en rouge. Fini quand tout est associé : onDone(nombre d'erreurs).
// Toucher une phrase de la langue apprise la fait entendre (si elle a un fichier audio).
import { useState } from 'react'
import { motion } from 'motion/react'
import { Check } from 'lucide-react'
import { canTile, tileWords } from '../../js/course.js'
import { sayPhrase, sayWord } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { fr } from '../lib/typo'
import { cx } from './ui'
import { Eclats } from './Carte'
import s from './Pairs.module.css'

interface Pair { id: number; t: string; tr: string }
type Side = 'left' | 'right'

export function Pairs({ pairs, left, right, voice, onDone }: { pairs: Pair[]; left: number[]; right: number[]; voice: string; onDone: (mistakes: number) => void }) {
  const [sel, setSel] = useState<{ side: Side; id: number } | null>(null)
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [wrong, setWrong] = useState<{ left: number; right: number; n: number } | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const byId = (id: number) => pairs.find(p => p.id === id)!

  const say = (p: Pair) => {
    if (canTile(p)) sayPhrase(voice, p.t)
    else if (tileWords(p.t).length === 1) sayWord(voice, p.t)
  }
  const touch = (side: Side, id: number) => {
    if (matched.has(id)) return
    setWrong(null)
    if (side === 'left') say(byId(id))
    if (!sel || sel.side === side) { setSel({ side, id }); playSfx('tile'); return }
    const l = side === 'left' ? id : sel.id, r = side === 'right' ? id : sel.id
    setSel(null)
    if (l === r) {
      const next = new Set(matched).add(id)
      setMatched(next)
      playSfx('good', { volume: .6 })
      if (next.size === pairs.length) window.setTimeout(() => onDone(mistakes), 350)
    } else {
      setMistakes(m => m + 1)
      setWrong(w => ({ left: l, right: r, n: (w?.n ?? 0) + 1 }))
      playSfx('bad', { volume: .6 })
    }
  }
  const card = (side: Side, id: number) => {
    const p = byId(id)
    const isWrong = wrong && wrong[side] === id
    return (
      <motion.button
        key={`${side}-${id}-${isWrong ? wrong!.n : 0}`}
        className={cx(s.card, side === 'left' && s.target, sel?.side === side && sel.id === id && s.selected, matched.has(id) && s.done, isWrong && s.wrong)}
        disabled={matched.has(id)}
        onClick={() => touch(side, id)}
        animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : matched.has(id) ? { scale: [1, 1.09, 1], rotate: [0, side === 'left' ? -3 : 3, 0] } : { x: 0 }}
        transition={{ duration: .38 }}
      >
        {fr(side === 'left' ? p.t : p.tr)}
        {matched.has(id) && <span className={s.check}><Check size={13} strokeWidth={4} aria-hidden /></span>}
        {matched.has(id) && side === 'left' && <Eclats />}
      </motion.button>
    )
  }
  return (
    <div className={s.grid}>
      {/* Ligne par ligne : chaque ligne n'est haute que de ses deux cartes */}
      {left.flatMap((id, i) => [card('left', id), card('right', right[i])])}
    </div>
  )
}
