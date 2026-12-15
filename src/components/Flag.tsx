// Drapeaux dessinés (les emoji-drapeaux s'affichent en lettres sur certains systèmes)
import type { Learning } from '../lib/types'

export function Flag({ of, size = 22 }: { of: Learning; size?: number }) {
  const h = Math.round(size * 0.72)
  const common = { width: size, height: h, viewBox: '0 0 30 22', 'aria-hidden': true, style: { borderRadius: 3, border: '1.5px solid var(--ink)', flex: 'none' } } as const
  if (of === 'espagnol') {
    return (
      <svg {...common}>
        <rect width="30" height="22" fill="#c60b1e" />
        <rect y="5.5" width="30" height="11" fill="#ffc400" />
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
