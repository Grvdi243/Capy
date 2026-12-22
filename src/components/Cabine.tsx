// La cabine d'essayage (js/cabine.js) : le compagnon porte ce qu'on essaie, en direct.
import { useEffect, useRef } from 'react'
import { createCabine } from '../../js/cabine.js'
import s from './Cabine.module.css'

export function Cabine({ look, tenue, slot }: { look: string; tenue: string[]; slot: string | null }) {
  const box = useRef<HTMLDivElement>(null)
  const cabine = useRef<ReturnType<typeof createCabine> | null>(null)
  useEffect(() => {
    const c = createCabine(box.current!, look)
    cabine.current = c
    return () => { c.dispose(); cabine.current = null }
  }, [look])
  const cle = tenue.join(',')
  useEffect(() => { void cabine.current?.porte(cle ? cle.split(',') : [], slot).catch(() => {}) }, [cle, slot, look])
  return <div ref={box} className={s.cabine} />
}
