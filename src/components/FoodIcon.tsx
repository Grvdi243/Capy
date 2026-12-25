// La portion ordinaire, dessinée (croquettes, ou fruits pour qui en mange) : boutique et fiche « Nourrir »
import type { Species } from '../lib/types'

// Une gamelle de croquettes, dessinée (pas d'emoji)
function KibbleIcon() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden>
      <g stroke="var(--contour)" strokeWidth="3" strokeLinejoin="round">
        <circle cx="22" cy="30" r="7" fill="#b7793f" />
        <circle cx="34" cy="26" r="7" fill="#9a6a3c" />
        <circle cx="45" cy="31" r="7" fill="#b7793f" />
        <circle cx="29" cy="35" r="6" fill="#c98a4f" />
        <path d="M8 34h48c-2 14-11 20-24 20S10 48 8 34Z" fill="var(--contrast)" />
      </g>
    </svg>
  )
}

// Pour le capybara : des tranches de pastèque (dessinées)
function FruitIcon() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden>
      <g stroke="var(--contour)" strokeWidth="3" strokeLinejoin="round">
        <path d="M8 26a24 24 0 0 0 48 0Z" fill="var(--forest)" />
        <path d="M13 26a19 19 0 0 0 38 0Z" fill="var(--tomato)" />
      </g>
      {[[22, 32], [32, 37], [42, 32], [27, 40], [37, 40]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="var(--contour)" />)}
    </svg>
  )
}

export const FoodIcon = ({ eats }: { eats: Species }) => (eats === 'capybara' ? <FruitIcon /> : <KibbleIcon />)
