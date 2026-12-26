// Un animal 3D dans un cadre. Réutilise createAnimal (js/animals.js) tel quel :
// la scène est créée au montage et libérée au démontage (dispose).
// Les enfants (statut, jauges…) sont posés par-dessus la scène.
import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { createAnimal } from '../../js/animals.js'
import type { Mess, Species } from '../lib/types'
import s from './PetStage.module.css'

type Animal = ReturnType<typeof createAnimal>
export type Moteur = NonNullable<ReturnType<Animal['moteur']>>
const NO_TOYS: string[] = []

// Ce que l'écran peut demander à l'animal
export interface PetStageHandle {
  eat: (plat?: string) => void // un plat de js/plats.js, ou la portion ordinaire
  call: () => void
  // Aménager : onSelect(objet choisi ou null), onMove(objet posé à sa nouvelle place)
  setEditing: (on: boolean, cb?: { onSelect: (id: string | null) => void; onMove: (id: string, x: number, z: number, rot: number) => void } | null) => void
  rotate: () => void
  refuse: () => void // malade, on lui propose à manger : il détourne la tête
  moteur: () => Moteur | null // la scène, pour les lettres en avion (null : pas prête)
  showCure: () => void // l'outil du soin saute sur place, pour se montrer
  cherche: () => void // caméra cachée : l'image s'allume, elle cherche l'animal
  tete: () => ReturnType<Animal['tete']> // sa tête dans le cadre (px), pour sa bulle
  etat: () => ReturnType<Animal['etat']> | null // peut-il parler maintenant ?
  setParle: (on: boolean) => void // il parle : il nous regarde, ses cris et ses bulles d'émotion se taisent
  setReste: (on: boolean) => void // il a quelque chose à dire : il ne part pas se promener avant
  viens: () => boolean // il vient devant nous
  emeut: (quoi: 'joie' | 'saut' | 'doute') => void
  plonger: () => void // l'arrivée : l'ouverture s'efface, la caméra plonge du ciel (prop plongee)
}
// La caméra cachée : la scène est prête, l'image va passer à une autre caméra, elle y est
export type CameraEvent = { type: 'prete' | 'coupe' | 'vue'; nom?: string }
export interface Marges { haut: number; bas: number; cotes: number }
export type Visee = { x: number; y: number; taille: number } | null
export type DecorPlacement = { id: string; x: number | null; z: number | null; rot: number | null }
const NO_DECOR: DecorPlacement[] = []
const NU: string[] = []

interface Props {
  species: Species
  look?: string | null // son apparence (js/compagnons.js) ; sans elle, l'ancien animal du lieu
  salon?: string | null // couleurs du salon (js/matieres.js AMBIANCES_SALON)
  mood: { hunger: number; love: number }
  age: number // de 0 (bébé) à 1 (adulte), src/lib/game.ts ageOf
  ageVu?: number // l'âge qu'on lui a vu en dernier : il apparaît ainsi, puis grandit sous nos yeux
  feter?: boolean // même sans étape de plus : un animal d'avant la croissance, vu pour la première fois
  onEtape?: (etape: number) => void // il vient de changer d'étape (1 petit, 2 ado, 3 adulte) et a sauté de joie
  shiftUp?: number
  mien?: boolean // mon animal, à l'accueil : le toucher compte comme du temps avec lui (src/lib/usage.ts)
  marges?: Marges | null // la place que l'écran prend par-dessus (js/marges.js) ; l'animal se pose dans le reste
  paused?: boolean
  onStroke?: (x: number, y: number) => void
  toys?: string[] // jouets possédés, posés autour de l'animal (noms de modèles, js/catalog.js ownedToys)
  decor?: DecorPlacement[] // déco possédée et sa place (js/catalog.js decorLayout)
  tenue?: string[] // vêtements et bijoux portés (js/garde-robe.js tenueDe)
  zoom?: number // > 1 : la caméra s'approche (accueil)
  roam?: boolean // son animal peut s'éloigner, onAway indique quand le rappeler
  onAway?: (state: { away: boolean, canCall: boolean }) => void
  mess?: Mess | null
  onMessEnd?: () => void // la farce arrêtée, sa scène de fin est jouée
  stranger?: boolean // l'animal de l'autre (Espionner) : le toucher = un inconnu, il réagit (esquive, fuit, crache…)
  memory?: string // clé de sa mémoire : d'un écran à l'autre, il reprend ce qu'il faisait
  urgency?: string | null // urgence en cours (migration 013) : « rain » = averse ; null sinon
  onUrgencyDone?: () => void // le geste de l'urgence est fait (ex. abrité sous le palmier)
  nightAt?: () => boolean // jour ou nuit imposé (aperçus) ; sinon l'heure de l'appareil
  illness?: string | null // maladie en cours (migration 024) : « fever »… ; null sinon
  convalescent?: boolean // soigné il y a moins de 20 min : les signes restent, il se comporte normalement
  onCure?: () => void // son animal : l'outil du soin est proposé ; posé sur lui → onCure (sinon, pas d'outil)
  folies?: 'chez' | 'espion' | null // coups de folie (js/folies.js) : chez soi, ou dans Espionner
  onFolie?: (nom: string, phase: string) => void // phase : debut, image (le moment fort), fin
  cachee?: boolean // vu par la caméra cachée, en haut dans un coin (js/cameras.js)
  onCamera?: (e: CameraEvent) => void
  onVise?: (v: Visee) => void // à chaque image : où il est dans le cadre
  rencontre?: 'dort' | 'ecoute' | 'faim' | 'couche' | null // le premier jour : il attend dans cette pose (src/lib/useRencontre.ts)
  plongee?: boolean // l'arrivée : la caméra attend tout là-haut, puis plonge quand on appelle plonger()
  className?: string
  children?: ReactNode
  ref?: Ref<PetStageHandle>
}

export function PetStage({ species, look = null, salon = null, mood, age, ageVu = age, feter = false, onEtape, shiftUp = 0, mien = false, marges = null, paused, onStroke, toys = NO_TOYS, decor = NO_DECOR, tenue = NU, zoom = 1, roam = false, onAway, mess = null, onMessEnd, stranger = false, memory, urgency = null, onUrgencyDone, illness = null, convalescent = false, onCure, nightAt, folies = null, onFolie, cachee = false, onCamera, onVise, rencontre = null, plongee = false, className, children, ref }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const animal = useRef<Animal | null>(null)
  const strokeRef = useRef(onStroke)
  const awayRef = useRef(onAway)
  const doneRef = useRef(onUrgencyDone)
  const cureRef = useRef(onCure)
  const folieRef = useRef(onFolie)
  const messEndRef = useRef(onMessEnd)
  const cameraRef = useRef(onCamera)
  const viseRef = useRef(onVise)
  useEffect(() => { cameraRef.current = onCamera; viseRef.current = onVise }, [onCamera, onVise])
  useEffect(() => { strokeRef.current = onStroke; awayRef.current = onAway; doneRef.current = onUrgencyDone; cureRef.current = onCure; messEndRef.current = onMessEnd; folieRef.current = onFolie }, [onStroke, onAway, onUrgencyDone, onCure, onMessEnd, onFolie])

  // Création / libération de la scène (une seule par cadre)
  useEffect(() => {
    const a = createAnimal(box.current!, {
      species,
      look,
      age: ageVu,
      salon,
      shiftUp,
      marges,
      toys,
      decor,
      tenue,
      zoom,
      roam,
      stranger,
      memory,
      nightAt,
      folies,
      onFolie: (nom: string, phase: string) => folieRef.current?.(nom, phase),
      cachee,
      plongee,
      onCamera: (e: CameraEvent) => cameraRef.current?.(e),
      onVise: (v: Visee) => viseRef.current?.(v),
      onAway: state => awayRef.current?.(state),
      onStroke: onStroke ? (x: number, y: number) => strokeRef.current?.(x, y) : undefined,
    })
    animal.current = a
    return () => { a.dispose(); animal.current = null }
    // Montage unique : les changements passent par les effets ci-dessous
  }, [])

  useImperativeHandle(ref, () => ({
    eat: plat => { void animal.current?.eat(plat) },
    call: () => animal.current?.call(),
    setEditing: (on, cb) => animal.current?.setEditing(on, cb ?? null),
    rotate: () => animal.current?.rotateSelected(),
    refuse: () => animal.current?.refuse(),
    moteur: () => animal.current?.moteur() ?? null,
    showCure: () => animal.current?.showCure(),
    cherche: () => animal.current?.cherche(),
    plonger: () => animal.current?.plonger(),
    tete: () => animal.current?.tete() ?? null,
    etat: () => animal.current?.etat() ?? null,
    setParle: on => animal.current?.setParle(on),
    setReste: on => animal.current?.setReste(on),
    viens: () => animal.current?.viens() ?? false,
    emeut: quoi => animal.current?.emeut(quoi),
  }), [])

  useEffect(() => { animal.current?.setSpecies(species, look) }, [species, look])
  useEffect(() => { animal.current?.setRencontre(rencontre) }, [rencontre])
  useEffect(() => { animal.current?.setSalon(salon) }, [salon])
  useEffect(() => { animal.current?.setMarges(marges) }, [marges])
  const toysKey = toys.join(',')
  useEffect(() => { animal.current?.setToys(toysKey ? toysKey.split(',') : []) }, [toysKey])
  const tenueKey = tenue.join(',')
  useEffect(() => { animal.current?.setTenue(tenueKey ? tenueKey.split(',') : []) }, [tenueKey])
  const decorKey = JSON.stringify(decor)
  useEffect(() => { animal.current?.setDecor(JSON.parse(decorKey)) }, [decorKey])
  useEffect(() => { animal.current?.setMood({ hunger: mood.hunger, love: mood.love }) }, [mood.hunger, mood.love])
  const etapeRef = useRef(onEtape)
  useEffect(() => { etapeRef.current = onEtape }, [onEtape])
  const fete = Boolean(onEtape)
  useEffect(() => { animal.current?.grandis(age, { onEtape: fete ? (e: number) => etapeRef.current?.(e) : undefined, fete: feter }) }, [age, fete, feter])
  // Un rafraîchissement du même bazar ne doit pas relancer l'animation.
  const messItem = mess?.item ?? null
  const messLevel = mess ? mess.level ?? 1 : null
  useEffect(() => {
    animal.current?.setMess(messLevel ? { item: messItem, level: messLevel } : null, { onEnd: () => messEndRef.current?.() })
  }, [mess?.id, messItem, messLevel])
  useEffect(() => { animal.current?.setPaused(Boolean(paused)) }, [paused])
  useEffect(() => { animal.current?.setUrgency(urgency, { onDone: () => doneRef.current?.() }) }, [urgency])
  const canCure = Boolean(onCure)
  useEffect(() => {
    animal.current?.setIllness(illness, { convalescent, onCure: canCure ? () => cureRef.current?.() : undefined })
  }, [illness, convalescent, canCure])

  return (
    <div ref={box} data-mien={mien || undefined} className={`${s.stage} ${className ?? ''}`}>
      {children}
    </div>
  )
}
