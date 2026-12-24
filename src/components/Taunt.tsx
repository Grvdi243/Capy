// Pendant une séance, dans un coin de l'écran (js/taunt.js) : l'animal de l'autre vient narguer quand on se
// trompe, le mien vient féliciter toutes les 3 bonnes réponses. Pur spectacle : rien côté serveur.
// Un seul cadre 3D pour les deux, créé au montage (l'accueil est démonté) ; il ne dessine que pendant un passage.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { createTaunt } from '../../js/taunt.js'
import { playSfx } from '../../js/sfx.js'
import { tauntSound } from '../../js/course.js'
import { animalDe } from '../../js/compagnons.js'
import type { Species } from '../lib/types'
import s from './Taunt.module.css'

export interface TauntHandle { nargue: () => boolean; felicite: () => boolean } // faux : il n'est pas (encore) là
export interface Venu { species: Species; look?: string | null; age: number; tenue: string[] }
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

export function Taunt({ autre, moi, ref }: { autre: Venu | null; moi: Venu | null; ref?: Ref<TauntHandle> }) {
  const box = useRef<HTMLDivElement>(null)
  const taunt = useRef<ReturnType<typeof createTaunt> | null>(null)
  const last = useRef<string>('')
  const lastLaugh = useRef<string>('')

  const cle = JSON.stringify({ autre, moi })
  useEffect(() => {
    const t = createTaunt(box.current!, JSON.parse(cle) as { autre: Venu | null; moi: Venu | null })
    taunt.current = t
    return () => { t.dispose(); taunt.current = null }
  }, [cle])

  useImperativeHandle(ref, () => {
    const vient = (fete: boolean) => {
      if (!box.current || !taunt.current) return false
      // Un coin au hasard, jamais deux fois le même de suite
      const corner = CORNERS.filter(c => c !== last.current)[Math.floor(Math.random() * 3)]
      if (!taunt.current.play(corner.endsWith('l') ? -1 : 1, fete)) return false
      last.current = corner
      box.current.dataset.corner = corner
      playSfx('zip', { volume: .7 })
      return true
    }
    return {
      nargue: () => {
        if (!vient(false)) return false
        // « Fahhh » ou éclat de rire au moment où il se moque (js/course.js tauntSound)
        const laugh = tauntSound(lastLaugh.current)
        lastLaugh.current = laugh
        playSfx(laugh, { delay: .45 })
        return true
      },
      felicite: () => {
        if (!moi || !vient(true)) return false
        playSfx(`hello_${animalDe(moi)}`, { delay: .4 })
        return true
      },
    }
  }, [moi])

  return <div ref={box} className={s.taunt} data-corner="br" aria-hidden />
}
