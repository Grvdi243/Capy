// L'accueil avant la connexion : une petite scène, le renard qui joue avec son ballon en attendant qu'on se connecte.
// C'est un film en boucle de la vraie 3D de l'app (design/film-connexion.html, python tools/film_connexion.py) : les
// modèles eux-mêmes ne sont donnés qu'une fois connecté (src/lib/modeles.ts).
import { useEffect, useRef, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { cx } from './ui'
import s from './Welcome.module.css'

export const portrait = (look: string) => `${import.meta.env.BASE_URL}compagnons/${look}.webp`
const film = (ext: 'mp4' | 'webp') => `${import.meta.env.BASE_URL}film/connexion.${ext}?v=2` // film refait : changer v, sinon l'ancien reste en mémoire

export function Welcome({ className, children }: { className?: string; children?: ReactNode }) {
  const calm = useReducedMotion()
  const video = useRef<HTMLVideoElement>(null)

  // Muet et dans la page : l'iPhone accepte de le lancer seul. En mode économie d'énergie il refuse : la première
  // image reste, et le film part au premier toucher.
  useEffect(() => {
    const v = video.current
    if (!v || calm) return
    v.muted = true // React n'écrit pas l'attribut
    const jouer = () => { if (v.paused && !document.hidden) v.play().catch(() => {}) }
    jouer()
    window.addEventListener('pointerdown', jouer)
    document.addEventListener('visibilitychange', jouer)
    return () => {
      window.removeEventListener('pointerdown', jouer)
      document.removeEventListener('visibilitychange', jouer)
      v.pause(); v.removeAttribute('src'); v.load() // connecté : le film est rendu (Safari le gardait en mémoire)
    }
  }, [calm])

  return (
    <div className={cx(s.stage, className)}>
      <video ref={video} className={s.film} src={calm ? undefined : film('mp4')} poster={film('webp')} muted loop playsInline preload="auto" aria-hidden tabIndex={-1} disablePictureInPicture />
      {children}
    </div>
  )
}
