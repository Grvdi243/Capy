// Un pagne rond, dessiné : des couronnes de pétales, de points et de losanges qui tournent en sens contraires
import type { ReactNode } from 'react'
import { cx } from './ui'
import s from './Pagne.module.css'

export function Pagne({ clair, sombre, className }: { clair: string; sombre: string; className?: string }) {
  const ring = (n: number, draw: (i: number) => ReactNode) =>
    Array.from({ length: n }, (_, i) => <g key={i} style={{ animation: 'none' }} transform={`rotate(${(360 / n) * i})`}>{draw(i)}</g>)
  return (
    <svg className={cx(s.pagne, className)} viewBox="-320 -320 640 640" aria-hidden>
      <circle r="128" fill={clair} />
      <g>{ring(24, i => <path d="M0-134 L15-176 L0-196 L-15-176Z" fill={i % 2 ? sombre : clair} />)}</g>
      <g>{ring(36, i => <circle cy="-212" r={i % 3 ? 5 : 8} fill={clair} />)}</g>
      <g>{ring(18, () => <path d="M0-226 C30-246 30-290 0-316 C-30-290-30-246 0-226Z" fill={sombre} />)}</g>
      <g>{ring(18, () => <path d="M0-244 C13-256 13-282 0-298 C-13-282-13-256 0-244Z" fill={clair} />)}</g>
      <circle r="128" fill="none" stroke={sombre} strokeWidth="7" />
    </svg>
  )
}
