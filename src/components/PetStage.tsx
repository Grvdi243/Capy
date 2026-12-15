// Un animal 3D dans un cadre. Réutilise createAnimal (js/animals.js) tel quel :
// la scène est créée au montage et libérée au démontage (dispose).
// Les enfants (statut, jauges…) sont posés par-dessus la scène.
import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { createAnimal } from '../../js/animals.js'
import type { Species } from '../lib/types'
import s from './PetStage.module.css'

type Animal = ReturnType<typeof createAnimal>
const NO_TOYS: string[] = []

// Ce que l'écran peut demander à l'animal
export interface PetStageHandle { eat: () => void }

interface Props {
  species: Species
  mood: { hunger: number; love: number }
  growth?: number
  shiftUp?: number
  paused?: boolean
  onStroke?: (x: number, y: number) => void
  toys?: string[] // jouets possédés, posés autour de l'animal (noms de modèles, js/catalog.js ownedToys)
  zoom?: number // > 1 : la caméra s'approche (vue agrandie)
  className?: string
  children?: ReactNode
  ref?: Ref<PetStageHandle>
}

export function PetStage({ species, mood, growth = 1, shiftUp = 0, paused, onStroke, toys = NO_TOYS, zoom = 1, className, children, ref }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const animal = useRef<Animal | null>(null)
  const strokeRef = useRef(onStroke)
  useEffect(() => { strokeRef.current = onStroke }, [onStroke])

  // Création / libération de la scène (une seule par cadre)
  useEffect(() => {
    const a = createAnimal(box.current!, {
      species,
      shiftUp,
      toys,
      zoom,
      onStroke: onStroke ? (x: number, y: number) => strokeRef.current?.(x, y) : undefined,
    })
    animal.current = a
    return () => { a.dispose(); animal.current = null }
    // Montage unique : les changements passent par les effets ci-dessous
  }, [])

  useImperativeHandle(ref, () => ({ eat: () => animal.current?.eat() }), [])

  useEffect(() => { animal.current?.setSpecies(species) }, [species])
  const toysKey = toys.join(',')
  useEffect(() => { animal.current?.setToys(toysKey ? toysKey.split(',') : []) }, [toysKey])
  useEffect(() => { animal.current?.setMood({ hunger: mood.hunger, love: mood.love }) }, [mood.hunger, mood.love])
  useEffect(() => { animal.current?.setGrowth(growth) }, [growth])
  useEffect(() => { animal.current?.setPaused(Boolean(paused)) }, [paused])

  return (
    <div ref={box} className={`${s.stage} ${className ?? ''}`}>
      {children}
    </div>
  )
}
