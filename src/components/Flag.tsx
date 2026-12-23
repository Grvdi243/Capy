// Drapeaux dessinés (les emoji-drapeaux s'affichent en lettres sur certains systèmes)
import type { Learning } from '../lib/types'

export function Flag({ of, size = 22 }: { of: Learning; size?: number }) {
  const h = Math.round(size * 0.72)
  const common = { width: size, height: h, viewBox: '0 0 30 22', 'aria-hidden': true, style: { borderRadius: 3, border: '1.5px solid var(--ink)', flex: 'none' } } as const
  // L'espagnol de Christina : drapeau de l'Équateur. Jaune (moitié haute), bleu, rouge,
  // et l'écusson au centre (simplifié : ovale, condor stylisé), qui le distingue de la Colombie
  if (of === 'espagnol') {
    return (
      <svg {...common}>
        <rect width="30" height="22" fill="#ffdd00" />
        <rect y="11" width="30" height="5.5" fill="#034ea2" />
        <rect y="16.5" width="30" height="5.5" fill="#ed1c24" />
        <ellipse cx="15" cy="11.5" rx="3.3" ry="4.1" fill="#7cc2e8" stroke="#8a5a2b" strokeWidth="1" />
        <path d="M11.4 7.6 15 9.2l3.6-1.6-1.6 2.1h-4z" fill="#5a3b1c" />
        <path d="M13.3 13.6h3.4l-1.7-2.6z" fill="#3f8f3f" />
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
