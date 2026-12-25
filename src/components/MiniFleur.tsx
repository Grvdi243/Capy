// La fleur d'une leçon, sur le chemin du carnet : quinze pétales, autant de colorés que sa note, du centre au bord.
// Celle de la leçon (js/fleur-vue.js) en petit ; un dessin SVG, il y en a jusqu'à cinquante à l'écran.
import { memo } from 'react'
import { SUR } from '../../js/notes.js'
import { cx } from './ui'
import s from './MiniFleur.module.css'

const petale = (b: number, l: number, w: number) => `M0 ${-b}C${w} ${-b - l * .2} ${w} ${-b - l * .85} 0 ${-b - l}C${-w} ${-b - l * .85} ${-w} ${-b - l * .2} 0 ${-b}Z`
const DEDANS = petale(5, 18, 8.5), DEHORS = petale(17, 27, 10.5)
const PETALES = Array.from({ length: SUR }, (_, i) => (i < 5 ? { i, a: i * 72, d: DEDANS, c: s.or } : { i, a: (i - 5) * 36 + 18, d: DEHORS, c: i % 2 ? s.peche : s.ciel }))
const ORDRE = [...PETALES.slice(5), ...PETALES.slice(0, 5)] // le centre par-dessus

/** Depuis une note plus basse, les pétales gagnés s'ouvrent un à un ; depuis une plus haute (avant), les perdus tombent. */
export interface Effet { depuis?: number; avant?: number }

export const MiniFleur = memo(function MiniFleur({ note, ici, depuis = SUR, avant = 0 }: { note?: number; ici?: boolean } & Effet) {
  return (
    <svg className={cx(s.fleur, note === undefined && !ici && s.nouvelle)} viewBox="-52 -52 104 104" aria-hidden>
      <circle className={s.disque} r="48" />
      {ici && <circle className={s.anneau} r="49" />}
      {ORDRE.map(({ i, a, d, c }) => (
        <g key={i} transform={`rotate(${a})`}>
          <path d={d} className={note === undefined ? s.bouton : i < note ? cx(c, i >= depuis && s.gagne) : s.manque} style={i >= depuis ? { '--d': i - depuis } as object : undefined} />
          {note !== undefined && i >= note && i < avant && <path d={d} className={cx(c, s.perdu)} style={{ '--d': avant - 1 - i, '--a': `${-a}deg` } as object} />}
        </g>
      ))}
      <circle className={s.coeur} r="5" />
    </svg>
  )
})
