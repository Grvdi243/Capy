// L'animal de l'autre vient narguer dans un coin de l'écran quand on se trompe (js/taunt.js).
// Pur spectacle : rien côté serveur. Le cadre 3D est créé au montage (le quiz : l'accueil est
// démonté, un seul contexte WebGL) et ne dessine que pendant le passage.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { createTaunt } from '../../js/taunt.js'
import { playSfx } from '../../js/sfx.js'
import type { Species } from '../lib/types'
import s from './Taunt.module.css'

export interface TauntHandle { play: () => void }
const CORNERS = ['tl', 'tr', 'bl', 'br'] as const
const LAUGHS = ['laugh_1', 'laugh_2', 'laugh_3', 'laugh_4', 'fahh'] // js/sfx.js (découpés par tools/cut_sfx.mjs)

export function Taunt({ species, ref }: { species: Species; ref?: Ref<TauntHandle> }) {
  const box = useRef<HTMLDivElement>(null)
  const taunt = useRef<ReturnType<typeof createTaunt> | null>(null)
  const last = useRef<string>('')
  const lastLaugh = useRef<string>('')

  useEffect(() => {
    const t = createTaunt(box.current!, species)
    taunt.current = t
    return () => { t.dispose(); taunt.current = null }
  }, [species])

  useImperativeHandle(ref, () => ({
    play: () => {
      if (!box.current || !taunt.current) return
      // Un coin au hasard, jamais deux fois le même de suite
      const corner = CORNERS.filter(c => c !== last.current)[Math.floor(Math.random() * 3)]
      last.current = corner
      box.current.dataset.corner = corner
      if (!taunt.current.play(corner.endsWith('l') ? -1 : 1)) return
      playSfx('zip', { volume: .7 })
      // Il éclate de rire au moment où il se moque (jamais deux fois le même rire de suite)
      const laugh = LAUGHS.filter(l => l !== lastLaugh.current)[Math.floor(Math.random() * (LAUGHS.length - 1))]
      lastLaugh.current = laugh
      playSfx(laugh, { delay: .45 })
    },
  }), [])

  return <div ref={box} className={s.taunt} data-corner="br" aria-hidden />
}
