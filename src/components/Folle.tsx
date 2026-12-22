// La phrase folle d'une leçon : elle se présente comme un exercice normal, c'est tout le gag (js/course.js folleOf).
// Non notée : on cherche jusqu'à trouver le bon sens ; trouvé, on l'entend et son animal débarque (onFound).
import { useState } from 'react'
import { Volume2 } from 'lucide-react'
import { useApp } from '../app/context'
import { sayPhrase } from '../../js/voice.js'
import { playSfx } from '../../js/sfx.js'
import { Button, IconButton, cx } from './ui'
import s from '../screens/Lesson.module.css'

export interface FolleData { t: string; tr: string; wrong: string[] }

export function Folle({ folle, ordre, learning, onFound, onNext }: { folle: FolleData; ordre: number[]; learning: string; onFound: () => void; onNext: () => void }) {
  const { t } = useApp()
  const [rates, setRates] = useState<string[]>([])
  const [trouve, setTrouve] = useState(false)
  const sens = [folle.tr, ...folle.wrong]
  const choisir = (c: string) => {
    if (trouve) return
    if (c !== folle.tr) { playSfx('bad'); setRates(r => [...r, c]); return }
    playSfx('good')
    setTrouve(true)
    onFound()
  }
  return (
    <>
      <div className={s.promptRow}>
        <p className={s.prompt}>{folle.t}</p>
        <IconButton label={t.listen} onClick={() => sayPhrase(learning, folle.t)}><Volume2 size={20} strokeWidth={2.5} /></IconButton>
      </div>
      <div className={s.choices}>
        {ordre.map(i => sens[i]).map(c => (
          <Button key={c} variant="secondary" className={cx(s.choice, trouve && c === folle.tr && s.choiceGood, rates.includes(c) && s.choiceBad)}
            disabled={rates.includes(c) || (trouve && c !== folle.tr)} onClick={() => choisir(c)}>{c}</Button>
        ))}
      </div>
      {/* Sa place est gardée : les choix ne bougent pas quand il apparaît */}
      <Button className={s.action} style={trouve ? undefined : { visibility: 'hidden' }} onClick={onNext}>{t.next}</Button>
    </>
  )
}
