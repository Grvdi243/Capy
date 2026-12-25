// La petite bombe dessinée de la tuile Duels : sa mèche brûle (l'étincelle crépite). Décor, muet pour VoiceOver.
import s from './Bombe.module.css'

export function Bombe({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden>
      <path d="M60 30 C63 14 76 12 84 20" fill="none" stroke="var(--contour)" strokeWidth="8" strokeLinecap="round" />
      <path d="M60 30 C63 14 76 12 84 20" fill="none" stroke="#e8d3ae" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="44" cy="62" r="33" fill="#34434a" stroke="var(--contour)" strokeWidth="4" />
      <path d="M44 95 A33 33 0 0 0 77 62 C70 78 58 84 40 84 C31 84 23 81 16 78 A33 33 0 0 0 44 95Z" fill="#1c282d" />
      <path d="M50 25 L69 33 L64 45 L45 37Z" fill="#5a6b72" stroke="var(--contour)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M21 56 C23 47 29 42 36 40" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" />
      <g className={s.feu}>
        <path d="M86 4 L89 14 L99 12 L92 20 L99 28 L89 27 L86 37 L82 27 L72 28 L79 20 L72 12 L82 14Z" fill="var(--tomato)" stroke="var(--contour)" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="85.5" cy="20" r="5.5" fill="#fff3c4" />
      </g>
    </svg>
  )
}
