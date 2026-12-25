// La fleur de la leçon (moteurFleur.ts) dans React. <Fleur> la pose derrière les écrans de la séance (src/screens/Seance.tsx) ;
// <PlaceFleur> lui réserve sa hauteur dans l'écran d'exercice ; useFleur() donne de quoi la piloter.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { creeMoteur, type Bete, type MoteurFleur } from './moteurFleur'
import s from './Fleur.module.css'

const Ctx = createContext<MoteurFleur | null>(null)
export const useFleur = () => useContext(Ctx)!

export function Fleur({ moi, autre, children }: { moi: Bete | null; autre: Bete | null; children: ReactNode }) {
  const [moteur] = useState(() => creeMoteur({ moi, autre })) // figés à l'ouverture : la leçon change l'xp, donc l'âge
  const nuit = useRef<HTMLDivElement>(null), dessus = useRef<HTMLDivElement>(null)
  useEffect(() => moteur.monte(nuit.current!, dessus.current!), [moteur])
  return (
    <Ctx.Provider value={moteur}>
      <div ref={nuit} className={s.nuit} aria-hidden />
      {children}
      <div ref={dessus} className={s.dessus} aria-hidden />
    </Ctx.Provider>
  )
}

/** grande : la fin de leçon, qui n'a ni barre ni exercice à montrer ; bas : elle passe sous l'exercice (on écrit en haut). */
export function PlaceFleur({ grande = false, bas = false }: { grande?: boolean; bas?: boolean }) {
  const fleur = useFleur(), ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const e = ref.current!
    // Par la mise en page, pas par getBoundingClientRect : l'écran arrive en glissant
    const mesure = () => {
      let y = 0
      for (let p: HTMLElement | null = e; p; p = p.offsetParent as HTMLElement | null) y += p.offsetTop
      fleur.cadre(e.offsetHeight ? { y, h: e.offsetHeight } : null)
    }
    const ro = new ResizeObserver(mesure); ro.observe(e); ro.observe(e.parentElement!)
    mesure()
    return () => { ro.disconnect(); fleur.cadre(null) }
  }, [fleur, bas])
  return <div ref={ref} className={grande ? `${s.place} ${s.grande}` : s.place} data-decor aria-hidden />
}
