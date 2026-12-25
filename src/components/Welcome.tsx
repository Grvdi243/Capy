// L'accueil avant la connexion : une petite scène, le renard qui joue avec son ballon en attendant qu'on se connecte.
// C'est un film en boucle de la vraie 3D de l'app (design/film-connexion.html, python tools/film_connexion.py) : les
// modèles eux-mêmes ne sont donnés qu'une fois connecté (src/lib/modeles.ts).
import { useEffect, type ReactNode, type RefObject } from 'react'
import { useReducedMotion } from 'motion/react'
import { cx } from './ui'
import s from './Welcome.module.css'

export const portrait = (look: string) => `${import.meta.env.BASE_URL}compagnons/${look}.webp`
const film = (ext: 'mp4' | 'webp') => `${import.meta.env.BASE_URL}film/connexion.${ext}?v=3` // film refait : changer v, sinon l'ancien reste en mémoire

/** La première image du film est là (1,5 s au plus) : l'ouverture ne s'efface pas sur un ciel vide (App.tsx). */
export const imagePrete = () => {
  const i = new Image()
  i.src = film('webp')
  return Promise.race([i.decode().catch(() => {}), new Promise<void>(f => setTimeout(f, 1500))])
}

// video : le film, prêté à la bulle qui se cale dessus (Salut.tsx)
export function Welcome({ className, video, children }: { className?: string; video: RefObject<HTMLVideoElement | null>; children?: ReactNode }) {
  const calm = useReducedMotion()

  // Muet et dans la page : l'iPhone accepte de le lancer seul. En mode économie d'énergie il refuse : la première
  // image reste, et le film part au premier toucher.
  useEffect(() => {
    const v = video.current
    if (!v || calm) return
    v.muted = true // React n'écrit pas l'attribut
    if (!v.getAttribute('src')) v.src = film('mp4') // retiré au démontage ; en développement, React monte l'écran deux fois
    const jouer = () => { if (v.paused && !document.hidden) v.play().catch(() => {}) }
    jouer()
    window.addEventListener('pointerdown', jouer)
    document.addEventListener('visibilitychange', jouer)
    return () => {
      window.removeEventListener('pointerdown', jouer)
      document.removeEventListener('visibilitychange', jouer)
      v.pause(); v.removeAttribute('src'); v.load() // connecté : le film est rendu (Safari le gardait en mémoire)
    }
  }, [calm, video])

  return (
    <div className={cx(s.stage, className)}>
      <video ref={video} className={s.film} src={calm ? undefined : film('mp4')} poster={film('webp')} muted loop playsInline preload="auto" aria-hidden tabIndex={-1} disablePictureInPicture />
      {children}
    </div>
  )
}
