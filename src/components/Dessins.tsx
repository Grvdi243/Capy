// Les petits objets dessinés de l'app (boutons de l'animal et d'Espionner) : même trait d'encre, mêmes
// couleurs que le reste, pas d'emoji. Décor : muets pour VoiceOver, le bouton porte le nom.
import type { ReactNode } from 'react'

export interface DessinProps { className?: string }
const Dessin = ({ className, children }: DessinProps & { children: ReactNode }) => (
  <svg className={className} viewBox="0 0 64 64" aria-hidden fill="none" stroke="var(--contour)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{children}</svg>
)
const CREME = '#fff6e2', BOIS = '#b87b43', CIEL = '#cfe9f5'

export const Fauteuil = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M17 52v6M47 52v6" strokeWidth="5" />
    <path d="M13 36V15c0-4 3-7 7-7h24c4 0 7 3 7 7v21Z" fill="var(--health)" />
    <path d="M14 37h36v16H14Z" fill="var(--health-light)" />
    <rect x="22" y="20" width="20" height="18" rx="4" fill="var(--sun)" />
    <rect x="5" y="28" width="13" height="26" rx="5" fill="var(--health)" />
    <rect x="46" y="28" width="13" height="26" rx="5" fill="var(--health)" />
  </Dessin>
)
/** Un tee-shirt rayé, qui va à tout le monde (Glady, 24/12/2026 : le nœud papillon faisait trop féminin). */
export const TeeShirt = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M23 8 6 17l6 15 7-3v27h26V29l7 3 6-15L41 8c-2 5-5 7-9 7s-7-2-9-7Z" fill={CREME} />
    <path d="M20.5 28h23M20.5 37h23M20.5 46h23" stroke="var(--health)" strokeWidth="4.5" strokeLinecap="butt" />
  </Dessin>
)
export const Etal = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M12 24v32M52 24v32" stroke="var(--contour)" strokeWidth="5" />
    <rect x="13" y="24" width="38" height="16" fill={CREME} stroke="none" />
    <circle cx="23" cy="36" r="5" fill="var(--tomato)" /><circle cx="33" cy="35" r="5.5" fill="var(--sun)" /><circle cx="43" cy="36" r="5" fill="#7bbf5b" />
    <rect x="8" y="39" width="48" height="18" rx="3" fill={BOIS} />
    <path d="M9 48h46" strokeWidth="2.5" />
    <path d="M14 7h36l7 15H7Z" fill={CREME} />
    <path d="M14 7h9l-3.5 15H7ZM32 7h9l3.5 15H32Z" fill="var(--tomato)" stroke="none" />
    <path d="M7 22c0 8 12.5 8 12.5 0 0 8 12.5 8 12.5 0 0 8 12.5 8 12.5 0 0 8 12.5 8 12.5 0" fill={CREME} />
    <path d="M14 7h36l7 15H7Z" />
  </Dessin>
)
/** Le flacon qu'on glisse sur sa tête (js/illness.js) : le même, dessiné. */
export const Flacon = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M25 16h14v7c7 2 11 6 11 12v17c0 4-3 7-7 7H21c-4 0-7-3-7-7V35c0-6 4-10 11-12Z" fill={CREME} />
    <rect x="22" y="5" width="20" height="12" rx="3" fill="var(--tomato)" />
    <path d="M14 35h36v17H14Z" fill="#2f7a5e" />
    <path d="M32 38.5v10M27 43.5h10" stroke="var(--sun)" strokeWidth="4.5" />
  </Dessin>
)
/** Les lunettes à faux nez et moustache : une farce se prépare. */
export const Deguisement = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M9 13c4-6 12-7 17-3M55 13c-4-6-12-7-17-3" stroke="#5b3a24" strokeWidth="6" />
    <circle cx="19" cy="25" r="12" fill={CIEL} /><circle cx="45" cy="25" r="12" fill={CIEL} />
    <path d="M13 24c1-3 3-5 6-5M39 24c1-3 3-5 6-5" stroke="#fff" />
    <path d="M27 22c2 8-5 15-3 20 2 4 14 4 16 0 2-5-5-12-3-20-3-3-7-3-10 0Z" fill="#f4a184" />
    <path d="M32 46c-7-6-19-3-25 9 10 3 20 1 25-4 5 5 15 7 25 4-6-12-18-15-25-9Z" fill="#5b3a24" />
  </Dessin>
)
export const Cadeau = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M32 19C27 4 10 5 13 14c1 5 12 6 19 5ZM32 19C37 4 54 5 51 14c-1 5-12 6-19 5Z" fill="var(--contrast)" />
    <rect x="10" y="29" width="44" height="29" rx="3" fill="#69b8a0" />
    <rect x="6" y="19" width="52" height="12" rx="3" fill="#8ed1bb" />
    <path d="M27 19h10v39H27Z" fill="var(--contrast)" />
  </Dessin>
)
export const Lettre = (p: DessinProps) => (
  <Dessin {...p}>
    <rect x="5" y="13" width="54" height="40" rx="4" fill={CREME} />
    <path d="m7 51 19-17M57 51 38 34" />
    <path d="M6 15 32 38 58 15" fill={CREME} />
    <circle cx="32" cy="37" r="11" fill="var(--forest)" />
    <g fill={CREME} stroke="none">
      <path d="M32 37c3 0 5.5 2.5 5.5 4.5 0 3-3.5 1.5-5.5 1.5s-5.5 1.5-5.5-1.5C26.5 39.5 29 37 32 37Z" />
      <circle cx="26.5" cy="35.5" r="1.9" /><circle cx="30" cy="32.5" r="1.9" /><circle cx="34" cy="32.5" r="1.9" /><circle cx="37.5" cy="35.5" r="1.9" />
    </g>
  </Dessin>
)
export const Sifflet = (p: DessinProps) => (
  <Dessin {...p}>
    <path d="M25 24h33v13H42a17 17 0 1 1-17-13Z" fill="var(--tomato)" />
    <circle cx="25" cy="41" r="7" fill={CREME} />
    <path d="M37 24v7" strokeWidth="5" />
    <path d="M32 6v8M44 8l-4 7M20 8l4 7" />
  </Dessin>
)
export const Carton = (p: DessinProps) => (
  <Dessin {...p}>
    <circle cx="25" cy="18" r="9" fill="var(--tomato)" />
    <path d="M37 27V9l10 3v15" fill={CIEL} />
    <path d="M10 28h44v26c0 2-1 3-3 3H13c-2 0-3-1-3-3Z" fill="#d39a5e" />
    <path d="m10 28-6 11h11M54 28l6 11H49" fill="#e8b87f" />
    <path d="M25 44h14" strokeWidth="4" />
  </Dessin>
)
export const Rideaux = ({ tissu, mur, ...p }: DessinProps & { tissu: string; mur: string }) => (
  <Dessin {...p}>
    <rect x="3" y="3" width="58" height="58" rx="12" fill={mur} />
    <rect x="17" y="15" width="30" height="34" fill={CIEL} />
    <path d="M32 15v34" />
    <path d="M10 13h16c0 14-4 22-11 27l1 13H8c-1-14 0-27 2-40ZM54 13H38c0 14 4 22 11 27l-1 13h8c1-14 0-27-2-40Z" fill={tissu} />
    <path d="M7 12h50" strokeWidth="5" />
  </Dessin>
)
