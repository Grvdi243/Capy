// Logo « Capy » : lettrage rond généré par Recraft V4.1 (vecteur), nettoyé par Claude.
// Source : design/logo/capy-logo.svg (variante choisie : design/logo/recraft/vert-3.svg).
// Une seule forme, trous en evenodd, couleur = currentColor (suit le thème).
import { LETTERS, VIEWBOX } from './logoPaths'

const D = LETTERS.map(l => l.d).join(' ')

export function CapyLogo({ className, logo }: { className?: string; logo?: boolean }) {
  return (
    <svg className={className} viewBox={VIEWBOX} data-logo={logo || undefined} role="img" aria-label="Capy">
      <path fill="currentColor" fillRule="evenodd" d={D} />
    </svg>
  )
}
