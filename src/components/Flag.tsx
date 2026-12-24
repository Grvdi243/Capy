// Drapeaux dessinés (les emoji-drapeaux s'affichent en lettres sur certains systèmes)
import type { Learning } from '../lib/types'

export function Flag({ of, size = 22 }: { of: Learning | 'français' | 'portugais'; size?: number }) {
  const h = Math.round(size * 0.72)
  const common = { width: size, height: h, viewBox: '0 0 30 22', 'aria-hidden': true, style: { borderRadius: 3, border: '1.5px solid var(--ink)', flex: 'none' } } as const
  // Espagne (demande de Glady, 23/12/2026 ; avant : l'Équateur) : rouge, jaune deux fois plus haut, rouge,
  // et les armoiries simplifiées (couronne, écu, deux colonnes) au tiers gauche
  if (of === 'espagnol') {
    return (
      <svg {...common}>
        <rect width="30" height="22" fill="#c60b1e" />
        <rect y="5.5" width="30" height="11" fill="#ffc400" />
        <path d="M6 9.6h1.1v5H6zM12.9 9.6H14v5h-1.1z" fill="#f4efe2" stroke="#8a5a2b" strokeWidth=".4" />
        <path d="M7.9 9.4h4.2v3.4a2.1 2.1 0 0 1-4.2 0z" fill="#c60b1e" stroke="#8a5a2b" strokeWidth=".5" />
        <path d="M10 9.4h2.1v2.4H10z" fill="#f4efe2" />
        <path d="M8.1 9 7.7 7.2l1.2.7L10 6.7l1.1 1.2 1.2-.7L11.9 9z" fill="#c60b1e" stroke="#8a5a2b" strokeWidth=".4" />
      </svg>
    )
  }
  // États-Unis : treize bandes, canton bleu, étoiles réduites à des points (illisibles à cette taille)
  if (of === 'anglais') {
    return (
      <svg {...common}>
        <rect width="30" height="22" fill="#fff" />
        <path d="M0 .85h30M0 4.23h30M0 7.62h30M0 11h30M0 14.38h30M0 17.77h30M0 21.15h30" stroke="#c8102e" strokeWidth="1.7" />
        <rect width="14" height="11.85" fill="#0a3161" />
        <path d="M2.3 2.4h9.6M4.7 4.75h7M2.3 7.1h9.6M4.7 9.45h7" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="0 4.7" />
      </svg>
    )
  }
  if (of === 'français') {
    return (
      <svg {...common}>
        <rect width="30" height="22" fill="#fff" />
        <path d="M0 0h10v22H0z" fill="#002395" />
        <path d="M20 0h10v22H20z" fill="#ed2939" />
      </svg>
    )
  }
  // Portugal : vert, rouge, la sphère et l'écu simplifiés sur la limite
  if (of === 'portugais') {
    return (
      <svg {...common}>
        <rect width="30" height="22" fill="#da291c" />
        <path d="M0 0h12v22H0z" fill="#046a38" />
        <circle cx="12" cy="11" r="5" fill="#ffe900" />
        <path d="M9 8.2h6v3.6a3 3 0 0 1-6 0z" fill="#fff" stroke="#da291c" strokeWidth="1.4" />
      </svg>
    )
  }
  // RD Congo : bleu ciel, étoile jaune, bande diagonale rouge bordée de jaune
  return (
    <svg {...common}>
      <rect width="30" height="22" fill="#007fff" />
      <path d="M0 18 26 0h4v4L4 22H0z" fill="#f7d618" />
      <path d="M0 20.2 29 0h1v1.8L1 22H0z" fill="#ce1021" transform="translate(0 -1)" />
      <path d="m6 2.2.9 2.7h2.8l-2.3 1.7.9 2.7L6 7.6 3.7 9.3l.9-2.7-2.3-1.7h2.8z" fill="#f7d618" />
    </svg>
  )
}
