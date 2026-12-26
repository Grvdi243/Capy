// Ce que dit l'animal arrive mot après mot, au rythme de la parole : une respiration après une virgule, plus longue après un
// point. Ce qui compte (un nom, un mot de la langue apprise entre guillemets) est en couleur.
import type { CSSProperties } from 'react'
import { fr } from '../lib/typo'
import { cx } from './ui'
import s from './Mots.module.css'

const PAS = 42, VIRGULE = 90, POINT = 170 // ms

export function Mots({ children, accents = [] }: { children: string; accents?: (string | undefined)[] }) {
  const texte = fr(children), forts: [number, number][] = []
  for (const m of texte.matchAll(/«[^»]*»/g)) forts.push([m.index, m.index + m[0].length])
  for (const a of accents) for (let i = a ? texte.indexOf(a) : -1; i >= 0; i = texte.indexOf(a!, i + a!.length)) forts.push([i, i + a!.length])
  let quand = 0, ou = 0
  return texte.split(' ').map((mot, i) => {
    const debut = ou, delai = quand
    ou += mot.length + 1
    quand += PAS + (/[.!?…]$/.test(mot) ? POINT : /[,:;]$/.test(mot) ? VIRGULE : 0)
    const fort = forts.some(([a, b]) => debut < b && debut + mot.length > a)
    return <span key={i}>{i > 0 && ' '}<span className={cx(s.mot, fort && s.fort)} style={{ '--d': `${delai}ms` } as CSSProperties}>{mot}</span></span>
  })
}
