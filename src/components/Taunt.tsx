// L'animal de l'autre vient narguer dans un coin de l'écran quand on se trompe (js/taunt.js).
// Pur spectacle : rien côté serveur. Le cadre 3D est créé au montage (le quiz : l'accueil est
// démonté, un seul contexte WebGL) et ne dessine que pendant le passage.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { createTaunt, REACTIONS } from '../../js/taunt.js'
import { playSfx } from '../../js/sfx.js'
import { tauntSound } from '../../js/course.js'
import type { Animal, Species } from '../lib/types'
import s from './Taunt.module.css'

export interface TauntHandle { play: () => void }
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

const NU: string[] = []
type Taunting = ReturnType<typeof createTaunt>

/** SON animal débarque quand on a compris la phrase folle : jamais la même réaction deux fois de suite. */
export function Reaction({ species, look, tenue = NU, voix, ref }: { species: Species; look?: string | null; tenue?: string[]; voix: Animal; ref?: Ref<TauntHandle> }) {
  const box = useRef<HTMLDivElement>(null)
  const animal = useRef<Taunting | null>(null)
  const tenueKey = tenue.join(',')
  useEffect(() => {
    const t = createTaunt(box.current!, species, look, tenueKey ? tenueKey.split(',') : [])
    animal.current = t
    return () => { t.dispose(); animal.current = null }
  }, [species, look, tenueKey])
  useImperativeHandle(ref, () => ({
    play: () => {
      const sortes = Object.keys(REACTIONS).filter(k => k !== derniere)
      const sorte = sortes[Math.floor(Math.random() * sortes.length)]
      if (!animal.current?.play(Math.random() < .5 ? -1 : 1, sorte)) return
      derniere = sorte
      playSfx('zip', { volume: .6 })
      if (sorte === 'tombe') playSfx('playdead', { delay: .8 })
      else playSfx(`hello_${voix}`, { delay: sorte === 'quoi' ? 1.6 : .5 })
    },
  }), [voix])
  return <div ref={box} className={s.taunt} data-corner="milieu" aria-hidden />
}
let derniere = ''

export function Taunt({ species, look, tenue = NU, ref }: { species: Species; look?: string | null; tenue?: string[]; ref?: Ref<TauntHandle> }) {
  const box = useRef<HTMLDivElement>(null)
  const taunt = useRef<ReturnType<typeof createTaunt> | null>(null)
  const last = useRef<string>('')
  const lastLaugh = useRef<string>('')

  const tenueKey = tenue.join(',')
  useEffect(() => {
    const t = createTaunt(box.current!, species, look, tenueKey ? tenueKey.split(',') : [])
    taunt.current = t
    return () => { t.dispose(); taunt.current = null }
  }, [species, look, tenueKey])

  useImperativeHandle(ref, () => ({
    play: () => {
      if (!box.current || !taunt.current) return
      // Un coin au hasard, jamais deux fois le même de suite
      const corner = CORNERS.filter(c => c !== last.current)[Math.floor(Math.random() * 3)]
      last.current = corner
      box.current.dataset.corner = corner
      if (!taunt.current.play(corner.endsWith('l') ? -1 : 1)) return
      playSfx('zip', { volume: .7 })
      // « Fahhh » ou éclat de rire au moment où il se moque (js/course.js tauntSound)
      const laugh = tauntSound(lastLaugh.current)
      lastLaugh.current = laugh
      playSfx(laugh, { delay: .45 })
    },
  }), [])

  return <div ref={box} className={s.taunt} data-corner="br" aria-hidden />
}
