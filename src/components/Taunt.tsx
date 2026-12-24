// L'animal de l'autre vient narguer dans un coin de l'écran quand on se trompe (js/taunt.js) ;
// `fete` : le mien vient fêter une phrase ratée enfin réussie.
// Pur spectacle : rien côté serveur. Le cadre 3D est créé au montage (le quiz : l'accueil est
// démonté, un seul contexte WebGL) et ne dessine que pendant le passage.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { createTaunt } from '../../js/taunt.js'
import { playSfx } from '../../js/sfx.js'
import { tauntSound } from '../../js/course.js'
import { animalDe } from '../../js/compagnons.js'
import type { Species } from '../lib/types'
import s from './Taunt.module.css'

export interface TauntHandle { play: () => boolean } // faux : son modèle n'est pas encore là
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

const NU: string[] = []

export function Taunt({ species, look, age, tenue = NU, fete = false, ref }: { fete?: boolean; species: Species; look?: string | null; age: number; tenue?: string[]; ref?: Ref<TauntHandle> }) {
  const box = useRef<HTMLDivElement>(null)
  const taunt = useRef<ReturnType<typeof createTaunt> | null>(null)
  const last = useRef<string>('')
  const lastLaugh = useRef<string>('')

  const tenueKey = tenue.join(',')
  useEffect(() => {
    const t = createTaunt(box.current!, species, look, tenueKey ? tenueKey.split(',') : [], age)
    taunt.current = t
    return () => { t.dispose(); taunt.current = null }
  }, [species, look, age, tenueKey])

  useImperativeHandle(ref, () => ({
    play: () => {
      if (!box.current || !taunt.current) return false
      // Un coin au hasard, jamais deux fois le même de suite
      const corner = CORNERS.filter(c => c !== last.current)[Math.floor(Math.random() * 3)]
      last.current = corner
      box.current.dataset.corner = corner
      if (!taunt.current.play(corner.endsWith('l') ? -1 : 1, fete)) return false
      playSfx('zip', { volume: .7 })
      if (fete) { playSfx(`hello_${animalDe({ species, look })}`, { delay: .4 }); return true }
      // « Fahhh » ou éclat de rire au moment où il se moque (js/course.js tauntSound)
      const laugh = tauntSound(lastLaugh.current)
      lastLaugh.current = laugh
      playSfx(laugh, { delay: .45 })
      return true
    },
  }), [species, look, fete])

  return <div ref={box} className={s.taunt} data-corner="br" aria-hidden />
}
