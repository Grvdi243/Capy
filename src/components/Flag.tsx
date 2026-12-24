// Drapeaux dessinés (les emoji-drapeaux s'affichent en lettres sur certains systèmes). Refaits le 24/12/2026 à la
// demande de Glady : des pastilles rondes, comme le jeton des pièces, sans contour noir, un liseré blanc et l'ombre
// douce de l'app, dans des couleurs accordées à Falaise. Les mêmes dans tous les thèmes : un drapeau ne se teinte pas.
import type { ReactNode } from 'react'
import type { Learning } from '../lib/types'

type Langue = Learning | 'français' | 'portugais'
const ROUGE = '#d2434f', BLEU = '#244c78', CIEL = '#4d9fdc', JAUNE = '#fbc84b', VERT = '#2f8a62', BLANC = '#fffdf8'

const DESSINS: Record<Langue, ReactNode> = {
  // RD Congo : ciel, étoile jaune, bande rouge bordée de jaune
  lingala: <>
    <path d="M0 0h32v32H0z" fill={CIEL} />
    <path d="M-2 35.5 35.5-2" stroke={JAUNE} strokeWidth="10.5" />
    <path d="M-2 35.5 35.5-2" stroke={ROUGE} strokeWidth="6.4" />
    <path d="M9.3 5.6L10.5 8.04L13.2 8.43L11.25 10.33L11.71 13.02L9.3 11.75L6.89 13.02L7.35 10.33L5.4 8.43L8.1 8.04Z" fill={JAUNE} stroke={JAUNE} strokeWidth="1.1" strokeLinejoin="round" />
  </>,
  // Espagne (demande de Glady, 23/12/2026 ; avant : l'Équateur), sans les armoiries, illisibles à cette taille
  espagnol: <>
    <path d="M0 0h32v32H0z" fill={ROUGE} />
    <path d="M0 8.5h32v15H0z" fill={JAUNE} />
  </>,
  // États-Unis : sept bandes au lieu de treize, et plusieurs étoiles (une seule, ce serait le Liberia)
  anglais: <>
    <path d="M0 0h32v32H0z" fill={BLANC} />
    <path d="M0 2.3h32M0 11.44h32M0 20.58h32M0 29.7h32" stroke={ROUGE} strokeWidth="4.57" />
    <path d="M0 0h17.5v18.29H0z" fill={BLEU} />
    <path d="M8 4.3L8.56 5.43L9.81 5.61L8.9 6.49L9.12 7.74L8 7.15L6.88 7.74L7.1 6.49L6.19 5.61L7.44 5.43ZM13.8 4.3L14.36 5.43L15.61 5.61L14.7 6.49L14.92 7.74L13.8 7.15L12.68 7.74L12.9 6.49L11.99 5.61L13.24 5.43ZM5.3 8.7L5.86 9.83L7.11 10.01L6.2 10.89L6.42 12.14L5.3 11.55L4.18 12.14L4.4 10.89L3.49 10.01L4.74 9.83ZM10.9 8.7L11.46 9.83L12.71 10.01L11.8 10.89L12.02 12.14L10.9 11.55L9.78 12.14L10 10.89L9.09 10.01L10.34 9.83ZM8 13.1L8.56 14.23L9.81 14.41L8.9 15.29L9.12 16.54L8 15.95L6.88 16.54L7.1 15.29L6.19 14.41L7.44 14.23ZM13.8 13.1L14.36 14.23L15.61 14.41L14.7 15.29L14.92 16.54L13.8 15.95L12.68 16.54L12.9 15.29L11.99 14.41L13.24 14.23Z" fill={BLANC} stroke={BLANC} strokeWidth=".5" strokeLinejoin="round" />
  </>,
  français: <>
    <path d="M0 0h32v32H0z" fill={BLANC} />
    <path d="M0 0h11v32H0z" fill={BLEU} />
    <path d="M21 0h11v32H21z" fill={ROUGE} />
  </>,
  // Portugal : la sphère et l'écu simplifiés, sur la limite
  portugais: <>
    <path d="M0 0h32v32H0z" fill={ROUGE} />
    <path d="M0 0h13v32H0z" fill={VERT} />
    <circle cx="13" cy="16" r="6.6" fill={JAUNE} />
    <path d="M9.9 12.4h6.2v4.1a3.1 3.1 0 0 1-6.2 0z" fill={BLANC} stroke={ROUGE} strokeWidth="1.5" strokeLinejoin="round" />
  </>,
}

/** `size` : diamètre en pixels, liseré compris. */
export function Flag({ of, size = 22 }: { of: Langue; size?: number }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 32 32" aria-hidden
      style={{ flex: 'none', overflow: 'hidden', borderRadius: '50%', border: `${size < 20 ? 1.25 : 1.75}px solid var(--card)`, boxShadow: 'var(--shadow)' }}
    >
      {DESSINS[of]}
    </svg>
  )
}
