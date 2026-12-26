// Accueil, « la pièce entière » (choisi par Glady le 24/12/2026, maquette : design/accueil) : la scène de mon animal remplit
// l'écran, tout est posé dessus. En haut le menu, les pièces et les jauges ; à droite, ce qu'on peut faire (Aménager est
// dans la boutique) ; en bas la leçon et le carnet. Pas de bulle d'humeur : les jauges la disent ; sa bulle n'est là que
// quand il parle, dans la langue apprise (src/lib/useParole.ts). Un seul
// bandeau à la fois (js/bandeau.js). L'écran mesure la place qu'il prend et la donne à la scène (js/marges.js).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { CONTACT_MS, GAIN_MS, repereTexte, TRESSE_MS } from '../lib/mouvement'
import { Archive, ArrowRight, Check, ChevronRight, Hand, Heart, Hourglass, NotebookText, RotateCw, Timer, UserPlus } from 'lucide-react'
import { useApp, type View } from '../app/context'
import { api, CURE_KIT, FULL_BELLY, PET_COOLDOWN_MS } from '../lib/supabase'
import { ageOf, animalOf, eatsAs, myOut, myTenue, partnerTenue, reserveOf, statusKey } from '../lib/game'
import type { EventKind, GameState, IllnessKind, Pet, PetEvent } from '../lib/types'
import { COURSES } from '../../js/lessons.js'
import { currentLesson, isUpToDate, lessonPlace, runPlace, visibleLessons } from '../../js/course.js'
import { illnessView } from '../../js/behavior.js'
import { playSfx } from '../../js/sfx.js'
import { freeBombSound } from '../../js/bombe-son.js'
import { freeRopeSound } from '../../js/corde-son.js'
import { decorLayout, ownedToys } from '../../js/catalog.js'
import { loadRun } from '../lib/quizSave'
import { aRevoir } from '../lib/memoire'
import { fr } from '../lib/typo'
import { useRetour } from '../lib/retour'
import { askPush } from '../lib/push'
import { accueilPret, aDemander, suisGeste, useAccords } from '../lib/usage'
import { UsageSheet } from '../components/UsageSheet'
import { ECRAN } from '../../js/retour.js'
import { bandeauDe } from '../../js/bandeau.js'
import { Screen, TopBar, cx } from '../components/ui'
import { Bombe } from '../components/Bombe'
import { Eclats } from '../components/Carte'
import { dejaVu, lisAge, noteAge } from '../lib/ageVu'
import { etapeDe } from '../../js/croissance.js'
import { portrait } from '../components/Welcome'
import { Camera, type CameraHandle } from '../components/Camera'
import { PetStage, type Marges, type PetStageHandle } from '../components/PetStage'
import { Flag } from '../components/Flag'
import { NamePetSheet } from '../components/NamePet'
import { NotifySheet } from '../components/NotifySheet'
import { FeedSheet } from '../components/FeedSheet'
import { FoodIcon } from '../components/FoodIcon'
import { Carton, Deguisement, Flacon, Rideaux, Sifflet } from '../components/Dessins'
import { Jauges } from '../components/Jauges'
import { Outil } from '../components/Outils'
import { ThingsSheet } from '../components/ThingsSheet'
import { SpyActions } from '../components/SpyActions'
import { NewsSheet, RepairSheet } from '../components/Social'
import { Avions, EcrireLettre, useCourrier } from '../components/Courrier'
import { PageHead } from './Games'
import { COMPAGNONS, COULEURS, lookDe } from '../../js/compagnons.js'
import { AMBIANCES_SALON } from '../../js/matieres.js'
import s from './Home.module.css'
import { arrivee } from '../lib/arrivee'
import { Bulle } from '../components/Parole'
import { useParole } from '../lib/useParole'
import { useRencontre } from '../lib/useRencontre'
import { memoireConnue, rencontreVecue } from '../lib/parole'
import { RencontreEcran, RencontreScene, usePiecePrete } from '../components/Rencontre'

const PLACE_BULLE = 90 // px
const AUCUNE: never[] = []

// L'animal de l'autre a besoin d'attention : pastille sur la tuile caméra
const needsCare = (pet: Pet) => statusKey(pet) !== 'ok' && statusKey(pet) !== 'happy'

// Même courbe et mêmes départs décalés que dans la galerie. La pointe de la jauge est mesurée au toucher.
function tresse(coeurs: HTMLElement, jauge: HTMLElement | null, x: number, y: number) {
  const fin = jauge?.getBoundingClientRect()
  const dx = fin ? fin.right - x : 30, dy = fin ? fin.top + fin.height / 2 - y : -190 // la rencontre n'a pas de jauges : ils s'envolent
  const largeur = Math.min(1, Math.hypot(dx, dy) / 300)
  const avance = (t: number) => {
    const u = Math.max(0, Math.min(1, t))
    return 1 - (1 - u) ** 3 * (1 + 3 * u)
  }
  coeurs.style.transform = `translate(${x}px, ${y}px)`
  coeurs.querySelector('i')?.animate([
    { opacity: 0, transform: 'scale(.24)' }, { opacity: .78, transform: 'scale(.5)', offset: .28 },
    { opacity: 0, transform: 'scale(1.24)' },
  ], { duration: 450, easing: 'ease-out' })
  coeurs.querySelectorAll('svg').forEach((coeur, i) => {
    const arc = (64 - i * 35) * largeur
    const trajet = Array.from({ length: 49 }, (_, frame) => {
      const t = frame / 48 - i * .09
      const p = avance((t - .08) / .63), apparition = avance(t / .15)
      const gauche = dx * p + Math.sin(p * Math.PI) * arc
      return {
        transform: `translate(${gauche}px, ${dy * p}px) scale(${(.83 - .43 * p) * apparition})`,
        opacity: apparition - avance((t - .46) / .26),
      }
    })
    coeur.animate(trajet, { duration: TRESSE_MS })
  })
}

const qtyOf = (st: GameState, id: string) => st.inventory?.find(i => i.id === id)?.qty ?? 0
const myItems = (st: GameState) => myOut(st).map(i => i.id)
const myToys = (st: GameState) => ownedToys(myItems(st), st.my_pet!.species)
const myDecor = (st: GameState) => decorLayout(myOut(st), st.my_pet!.species)
const partnerItems = (st: GameState) => st.partner_items ?? st.partner_toys ?? []
const partnerIds = (st: GameState) => partnerItems(st).map(i => (typeof i === 'string' ? i : i.id))

// Urgence en cours (migration 013). En dev, ?urgence=rain la montre sans la base (réglée sur place).
const DEV_URGENCY = import.meta.env.DEV ? new URLSearchParams(location.search).get('urgence') as EventKind | null : null
function useUrgency(state: GameState) {
  const [devDone, setDevDone] = useState(false)
  const [devDeadline] = useState(() => new Date(Date.now() + 42 * 60_000).toISOString())
  const ev: PetEvent | null = state.event
    ?? (DEV_URGENCY && !devDone ? { id: 'dev', kind: DEV_URGENCY, started_at: '', deadline: devDeadline } : null)
  return { ev, endDev: () => setDevDone(true) }
}
// Maladie (migration 024). En dev, ?maladie=fever rend malades mon animal et celui de l'autre, sans la base
// (soigné sur place, convalescent 20 s) ; &trousses=0 : sans trousse. Gardé d'un écran à l'autre.
const DEV_PARAMS = import.meta.env.DEV ? new URLSearchParams(location.search) : null
const DEV_ILLNESS = (DEV_PARAMS?.get('maladie') ?? null) as IllnessKind | null
const DEV_KITS = Number(DEV_PARAMS?.get('trousses') ?? 1)
let devStage: 'ill' | 'healed' | null = DEV_ILLNESS ? 'ill' : null
function withDevIllness(pet: Pet): Pet {
  if (!DEV_ILLNESS || !devStage || pet.illness) return pet
  return devStage === 'ill'
    ? { ...pet, sick: true, health: 22, illness: { id: 'dev', kind: DEV_ILLNESS, cause: 'neglect', started_at: '' } }
    : { ...pet, sick: false, health: 62, healed: { kind: DEV_ILLNESS, cured_at: '', reward: 10 } }
}

// Minutes qui restent avant la fin (au moins 1), rafraîchies toutes les 20 s
function useMinutesLeft(deadline: string | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!deadline) return
    const id = setInterval(() => setNow(Date.now()), 20_000)
    return () => clearInterval(id)
  }, [deadline])
  return deadline ? Math.max(1, Math.ceil((Date.parse(deadline) - now) / 60_000)) : 0
}

// La place que l'écran prend sur la scène, remesurée quand un bloc change (bandeau, texte agrandi, écran tourné).
// Écran couché : la leçon est à côté de la scène, elle ne lui prend rien.
function useMarges(editing: boolean, rencontre: boolean) {
  const repere = useRef<HTMLDivElement>(null)
  const [marges, setMarges] = useState<Marges | null>(null)
  useLayoutEffect(() => {
    const ecran = repere.current!.parentElement!, bloc = (nom: string) => ecran.querySelector<HTMLElement>(`:scope > [data-bord=${nom}]`)
    const mesure = () => {
      const S = ecran.querySelector(`:scope > .${s.scene}`)!.getBoundingClientRect(), [haut, bas, cotes] = ['haut', 'bas', 'cotes'].map(n => bloc(n)?.getBoundingClientRect())
      const dessus = bas && bas.left < S.right - 20
      const m = { haut: Math.round(haut ? haut.bottom - S.top : 0), bas: Math.round(dessus ? S.bottom - bas.top : 16), cotes: Math.round(dessus && cotes ? bas.top - cotes.top : 0) }
      setMarges(v => (v && v.haut === m.haut && v.bas === m.bas && v.cotes === m.cotes ? v : m))
    }
    const tailles = new ResizeObserver(mesure)
    tailles.observe(ecran)
    for (const n of ['haut', 'bas', 'cotes']) { const e = bloc(n); if (e) tailles.observe(e) }
    mesure()
    return () => tailles.disconnect()
  }, [editing, rencontre])
  // Les messages passent juste au-dessus de la leçon, là où arrive le bandeau, jamais dessus
  const bas = marges?.bas ?? 0
  useEffect(() => {
    document.documentElement.style.setProperty('--toast-bas', `${bas + 12}px`)
    return () => { document.documentElement.style.removeProperty('--toast-bas') }
  }, [bas])
  return { repere, marges }
}

// Le bandeau : ce que les jauges ne disent pas, et de quoi y répondre
function Bandeau({ dessin, titre, children, action, onAction, busy }: { dessin: ReactNode; titre: string; children?: ReactNode; action?: string; onAction?: () => void; busy?: boolean }) {
  return (
    <motion.div className={s.bandeau} role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <span className={s.bandeauDessin}>{dessin}</span>
      <p><strong>{fr(titre)}</strong>{children}</p>
      {action && <button className={s.bandeauBtn} disabled={busy} aria-busy={busy || undefined} onClick={() => { playSfx('tap'); onAction?.() }}>{action}</button>}
    </motion.div>
  )
}

export function HomeScreen() {
  const { t, lang, state, route, refresh, fail, view, setView, toast, toastMsg, curing, setCuring, partnerOnline, passed, faites, notes } = useApp()
  const [, redraw] = useState(0) // maladie de dev : son avancée est hors de React
  const p = withDevIllness(state!.my_pet!)
  const op = state!.partner_pet && withDevIllness(state!.partner_pet)
  const partner = state!.partner?.name ?? ''
  useEffect(() => { freeBombSound(); freeRopeSound() }, []) // revenu des duels : leurs sons sont rendus
  const stage = useRef<PetStageHandle>(null)
  // L'arrivée (src/lib/arrivee.ts) : au lancement, la pièce se charge sous l'ouverture ; quand elle s'efface, la caméra
  // plonge du ciel. Pendant la descente, seule la pièce se voit ; l'interface apparaît dans le dernier tiers
  // (« arrivee » : cachée ; « pose » : elle apparaît en fondu ; puis rien)
  const [plongee] = useState(() => arrivee.enCours)
  useEffect(() => { if (plongee) return arrivee.onEntre(() => stage.current?.plonger()) }, [plongee])
  const [entree, setEntree] = useState<'arrivee' | 'pose' | null>(plongee ? 'arrivee' : null)
  const prete = usePiecePrete(stage, memoireConnue()?.garde.rencontre != null)
  useEffect(() => {
    if (entree !== 'arrivee') return
    return arrivee.onEntre(() => { setTimeout(() => setEntree('pose'), 650); setTimeout(() => setEntree(null), 1400) })
  }, [entree])
  const foods = reserveOf(state!)
  const food = foods.reduce((n, f) => n + f.qty, 0)
  const [picking, setPicking] = useState(false) // la fiche « Que veux-tu donner à… »
  const eating = useRef(false)
  const [{ away, canCall }, setAway] = useState({ away: false, canCall: false })
  // Son nom : la fiche s'ouvre d'elle-même tant qu'il n'en a pas (« Plus tard » : pas avant
  // la prochaine ouverture de l'app) ; le crayon du menu permet de le changer
  const [naming, setNaming] = useState(() => !p.name && !sessionStorage.getItem('name_later'))
  // Notifications pas allumées sur cet appareil : l'animal les propose, une fois les autres fiches fermées
  // Pas avant sa première leçon (Glady, 26/12/2026), ni à la suite de la rencontre : à la prochaine ouverture
  const [asking, setAsking] = useState(() => askPush(passed.size > 0 || Object.keys(notes).length > 0) && !rencontreVecue())
  // Le suivi d'usage : la question vient après une première leçon réussie, seule à cette ouverture de l'accueil
  const accords = useAccords()
  const [calme] = useState(!naming && !asking)
  const [demande, setDemande] = useState(true)
  // La pièce est là : l'app a fini de s'ouvrir
  useEffect(() => {
    const id = setInterval(() => { if (stage.current?.moteur()) { accueilPret(); clearInterval(id) } }, 250)
    return () => clearInterval(id)
  }, [])
  const hasNews = (state!.social?.news?.length ?? 0) + (state!.event_news?.length ?? 0) > 0
  const mess = state!.social?.mess ?? null
  // Ne jamais réutiliser une fiche de paiement ou un quiz pour une nouvelle farce.
  const [repairId, setRepairId] = useState<string | null>(null)
  const repairing = mess?.id === repairId
  // Farce arrêtée : on ne le fête qu'une fois sa scène de fin jouée (pas si elle s'est arrêtée toute seule)
  const courrier = useCourrier()
  const [stoppedBy, setStoppedBy] = useState<'quiz' | 'coins' | null>(null)
  const onMessEnd = () => {
    if (!stoppedBy) return
    playSfx(stoppedBy === 'quiz' ? 'lesson_win' : 'good')
    setStoppedBy(null)
    toast(t.repaired)
  }
  // Il grandit : on le retrouve comme on l'avait laissé, puis il grandit sous nos yeux. Une étape de plus (petit, ado,
  // adulte) : sa bulle l'annonce quand il a sauté de joie ; pas vue, elle attend la prochaine fois (src/lib/ageVu.ts)
  const age = ageOf(p)
  const [ageVu] = useState(() => lisAge(p.look, age))
  const [feter, setFeter] = useState(() => p.xp_avant != null && etapeDe(age) > 0 && !dejaVu(p.look)) // là avant la croissance : sa forme vient de changer
  const [etape, setEtape] = useState(0)
  useEffect(() => { if (p.xp_avant !== undefined && !feter && etapeDe(lisAge(p.look, age)) === etapeDe(age)) noteAge(p.look, age) }, [p.look, age, feter, p.xp_avant])
  const onEtape = (e: number) => { noteAge(p.look, age); setFeter(false); setEtape(e) }
  useEffect(() => {
    if (!etape) return
    const id = window.setTimeout(() => setEtape(0), 6000)
    return () => clearTimeout(id)
  }, [etape])
  const closeNaming = useCallback(() => {
    setNaming(false)
    if (!p.name) sessionStorage.setItem('name_later', '1')
  }, [p.name])
  const decorList = myDecor(state!)

  // Urgence : l'animal la vit dans la scène ; le geste fait (onUrgencyDone), on la règle côté serveur
  const { ev, endDev } = useUrgency(state!)
  const minutes = useMinutesLeft(ev?.deadline)
  const petName = t.myPet(animalOf(p), p.name)
  const resolving = useRef(false)
  const onUrgencyDone = useCallback(() => {
    if (!ev || resolving.current) return
    toast(t.urgentSaved(ev.kind, petName))
    if (ev.id === 'dev') { setTimeout(endDev, 2500); return }
    resolving.current = true
    api.resolveEvent(ev.id)
      .then(st => setTimeout(() => route(st), 1500), fail) // la pluie continue le temps qu'il s'ébroue
      .finally(() => { resolving.current = false })
  }, [ev, t, petName, toast, route, fail, endDev])

  const learning = state!.me!.learning
  // Le premier jour, la rencontre : seulement la pièce, lui et nous. À la fin, l'accueil apparaît autour de lui
  const deroule = useRencontre(stage, {
    langue: learning, course: COURSES[learning], femelle: COMPAGNONS[lookDe(p.species, p.look)].sexe === 'f', nom: p.name ?? '', prenom: state!.me!.name,
    ventre: p.hunger, cri: `hello_${animalOf(p)}`, textes: { nom: t.nameLabel, valide: t.meetNameOk, lecon: t.meetLesson }, malade: Boolean(p.illness), sait: id => faites.has(id),
    pret: prete && !entree, route,
    fini: erreur => {
      if (erreur) fail(erreur)
      setNaming(false); setAsking(false)
      sessionStorage.setItem('name_later', '1') // sans nom, la fiche s'ouvrira à la prochaine ouverture
      setEntree('arrivee')
      requestAnimationFrame(() => requestAnimationFrame(() => { setEntree('pose'); setTimeout(() => setEntree(null), 800) }))
    },
  })
  const rencontre = deroule.etat
  const pose = entree !== 'arrivee' && !rencontre // les fiches peuvent s'ouvrir

  // Il parle, dans la langue qu'on apprend : jamais par-dessus ce qu'on est en train de faire
  const { dite, annonce, onMontre, onFin, suis, caresse } = useParole(stage, {
    langue: learning, course: COURSES[learning], passed: faites, femelle: COMPAGNONS[lookDe(p.species, p.look)].sexe === 'f',
    hunger: p.hunger, love: p.love, sick: Boolean(p.illness), pret: !rencontre && !entree && view === null, occupe: Boolean(toastMsg),
  })

  // Malade : on le soigne d'un geste (l'outil n'est proposé qu'avec une trousse) ;
  // l'urgence passe avant
  const ill = p.illness ?? null
  const sick = Boolean(ill)
  const kits = ill?.id === 'dev' ? DEV_KITS : qtyOf(state!, CURE_KIT)
  const [showHow, setShowHow] = useState(false) // Soigner touché : l'indice explique le geste
  const onCureButton = () => {
    if (kits === 0) { toast(t.noKit); setView({ kind: 'shop', tab: 'care' }); return }
    setShowHow(true)
    if (canCall) stage.current?.call() // hors champ : la vue le retrouve, et le flacon avec lui
    stage.current?.showCure()
  }
  const onCured = useCallback((pet: Pet) => {
    if (pet.illness) return // toujours malade : rien à annoncer
    const reward = pet.healed?.reward ?? 0
    toast(t.cured(petName) + (reward > 0 ? ` ${t.cureGift(reward)}` : ''))
  }, [t, petName, toast])
  // Le soin est posé : le serveur prend la trousse et le guérit. L'outil n'est plus proposé pendant l'envoi ;
  // échec : il reste malade, l'outil revient aussitôt
  const onCure = useCallback(() => {
    if (!ill || curing) return
    if (ill.id === 'dev') {
      devStage = 'healed'
      redraw(n => n + 1)
      onCured({ ...p, illness: null, healed: { kind: ill.kind, cured_at: '', reward: 10 } })
      setTimeout(() => { devStage = null; redraw(n => n + 1) }, 20_000)
      return
    }
    setCuring(true)
    api.cure(ill.id)
      .then(st => { suisGeste('soigner'); suis('soigne'); route(st); if (st.my_pet) onCured(st.my_pet) })
      .catch(fail)
      .finally(() => setCuring(false))
  }, [ill, p, curing, setCuring, onCured, route, fail, suis])

  // Aménager (ouvert depuis la boutique) : on déplace sa déco ; chaque pose est enregistrée côté serveur (l'autre la voit)
  const editing = view?.kind === 'amenager'
  const [selected, setSelected] = useState<string | null>(null)
  const [stowed, setStowed] = useState(false) // on vient de ranger : l'indice dit où c'est passé
  const endEditing = () => { setView(null); setSelected(null); setStowed(false) }
  useRetour(editing, endEditing, ECRAN)
  const onMove = useCallback((id: string, x: number, z: number, rot: number) => {
    api.placeItem(id, x, z, rot).then(route, fail)
  }, [route, fail])
  useEffect(() => {
    stage.current?.setEditing(editing, editing ? { onSelect: setSelected, onMove } : null)
  }, [editing, onMove])
  // Ranger ou sortir ce qu'on possède : un objet choisi dans la pièce, ou tout le reste depuis « Mes affaires »
  const [things, setThings] = useState(false)
  const [using, setUsing] = useState(false) // un envoi à la fois : la dernière réponse est toujours la bonne
  const onUse = (id: string, on: boolean) => {
    if (using) return
    setUsing(true)
    return api.useItem(id, on).then(st => { route(st); return true }, fail).finally(() => setUsing(false))
  }
  const onPutAway = async () => { if (selected && await onUse(selected, false)) setStowed(true) }
  // Les couleurs du salon : elles changent tout de suite, puis sont gardées sur le compte (l'autre les voit).
  // Base pas encore migrée (029) : pas de choix en ligne ; en dev, on peut l'essayer sans rien enregistrer.
  const saved = p.salon ?? 'naturel'
  const [salonPick, setSalonPick] = useState<string | null>(null)
  const salon = salonPick ?? saved
  const canPaint = p.species === 'chat' && (p.salon !== undefined || import.meta.env.DEV)
  const paint = (id: string) => {
    if (id === salon) return
    setSalonPick(id)
    if (p.salon === undefined) return
    api.setSalon(id).then(route, fail).finally(() => setSalonPick(now => (now === id ? null : now)))
  }
  // Nourrir, s'il a faim : le plat choisi (plusieurs en réserve), sinon le seul qu'il y a
  const give = useCallback((id: string) => {
    if (eating.current) return
    setPicking(false)
    eating.current = true
    api.eat(id)
      .then(st => { suisGeste('nourrir'); suis('mange'); stage.current?.eat(id); route(st) }, e => { fail(e); refresh() }) // refusé : il vient peut-être de tomber malade
      .finally(() => { eating.current = false })
  }, [route, refresh, fail, suis])
  const onEat = () => {
    if (eating.current) return
    if (sick) { stage.current?.refuse(); toast(t.sickNoFood(petName)); return } // le serveur refuserait
    if (food === 0) { toast(t.noFood); setView({ kind: 'shop' }); return }
    if (p.hunger >= FULL_BELLY) { toast(t.notHungry); return }
    if (foods.length > 1) setPicking(true)
    else give(foods[0].id)
  }

  const coeurs = useRef<HTMLSpanElement>(null), amour = useRef<HTMLSpanElement>(null)
  const [gain, setGain] = useState<{ pet: Pet; attente: number }>()
  const avant = p.love
  const lastPet = useRef(0)
  const caresseRencontre = deroule.caresse
  const onStroke = useCallback((x: number, y: number) => {
    caresseRencontre()
    if (Date.now() - lastPet.current < PET_COOLDOWN_MS) return
    lastPet.current = Date.now()
    // Une seule caresse comptée pour les quatre cœurs.
    let fin = 0
    if (!sick && coeurs.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fin = performance.now() + CONTACT_MS
      tresse(coeurs.current, amour.current, x, y)
    }
    suisGeste('caresse')
    caresse()
    api.pet().then(next => {
      const barre = amour.current?.parentElement
      if (fin && barre && next.my_pet && next.my_pet.love > avant && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // Si la réponse est tardive, le halo et la jauge partent ensemble dès l'accord.
        const delay = Math.max(0, fin - performance.now())
        barre.animate([
          { boxShadow: '0 0 0 0 var(--rose)' }, { boxShadow: '0 0 0 7px transparent' },
        ], { delay, duration: GAIN_MS, easing: 'ease-out' })
        setGain({ pet: next.my_pet, attente: delay / 1000 })
      }
      route(next)
    }, e => { if (typeof memoireConnue()?.garde.rencontre !== 'number') fail(e) }) // la rencontre ne s'interrompt pas pour une caresse perdue
  }, [sick, avant, route, fail, caresse, caresseRencontre])

  const invited = state!.duel?.status === 'pending' && !state!.duel.challenger ? state!.duel : null
  const farce = Boolean(mess) && !away
  const bandeau = bandeauDe({ urgence: Boolean(ev), malade: sick && !curing, trousses: kits, farce, defi: Boolean(invited), grandi: etape > 0, parle: annonce, triste: p.love < 35 && !sick && !away && !canCall && !stoppedBy })
  const { repere, marges } = useMarges(editing, Boolean(rencontre))
  // La rencontre : plus de place au-dessus de lui, pour sa bulle
  const margesScene = rencontre && marges ? { ...marges, haut: marges.haut + PLACE_BULLE } : marges
  const go = (v: View) => { playSfx('tap'); setView(v) }

  return (
    <Screen className={cx(s.piece, editing && s.amenage, entree === 'arrivee' && s.arrivee, entree === 'pose' && s.pose)}>
      <PetStage ref={stage} mien className={s.scene} zoom={1.35} marges={margesScene} species={p.species} look={p.look} salon={salon} mood={p} age={age} ageVu={ageVu} feter={feter} onEtape={onEtape} onStroke={onStroke} toys={myToys(state!)} decor={myDecor(state!)} tenue={myTenue(state!)} mess={rencontre ? null : mess} onMessEnd={onMessEnd} paused={repairing && !ev} roam memory="mine" folies="chez" onAway={setAway} plongee={plongee} onCamera={plongee ? e => { if (e.type === 'prete') arrivee.prete() } : undefined} urgency={rencontre ? null : ev?.kind ?? null} rencontre={rencontre?.pose ?? null} onUrgencyDone={onUrgencyDone} {...illnessView(p)} onCure={kits > 0 && !curing ? onCure : undefined}>
        <Avions stage={stage} lettres={rencontre ? AUCUNE : courrier.nonLues} de={courrier.de} onTouche={courrier.ouvrir} onPose={courrier.onPose} />
        {etape > 0 && <Eclats force />}
        {dite && <Bulle key={dite.id} stage={stage} marges={marges} dite={dite} onMontre={onMontre} onFin={onFin} />}
        <RencontreScene stage={stage} marges={marges} animal={animalOf(p)} prete={prete || plongee} deroule={deroule} />
      </PetStage>

      {rencontre ? <RencontreEcran stage={stage} repere={repere} espece={p.species} mange={eatsAs(p)} deroule={deroule} /> : editing ? (
        <>
          <p ref={repere} className={s.titreAmenage} data-bord="haut">{t.arrangeTitle}</p>
          <div className={s.vide} />
          <div className={s.bas} data-bord="bas">
            {!selected && (stowed
              ? <p className={s.hint} role="status"><Check size={14} strokeWidth={3} aria-hidden /> {t.putAwayDone}</p>
              : decorList.length > 0 && <p className={s.hint}><Hand size={14} aria-hidden /> {t.arrangeHint}</p>)}
            {canPaint && (
              <div className={s.swatches} role="radiogroup" aria-label={t.salonColors}>
                {Object.entries(AMBIANCES_SALON).map(([id, a]) => (
                  <button key={id} className={s.swatch} role="radio" aria-checked={id === salon} aria-label={a[lang]} title={a[lang]} onClick={() => paint(id)}>
                    <Rideaux tissu={a.rideaux} mur={a.murs} />
                  </button>
                ))}
              </div>
            )}
            <div className={cx(s.editBar, selected && s.editBar3)}>
              {selected ? (
                <>
                  <button className={s.editBtn} onClick={() => stage.current?.rotate()}>
                    <RotateCw size={20} strokeWidth={2.5} aria-hidden /> {t.rotate}
                  </button>
                  <button className={s.editBtn} disabled={using} aria-busy={using || undefined} onClick={onPutAway}>
                    <Archive size={20} strokeWidth={2.5} aria-hidden /> {t.putAway}
                  </button>
                </>
              ) : (
                <button className={s.editBtn} onClick={() => { setStowed(false); setThings(true) }}>
                  <Carton className={s.btnDessin} /> {t.myThings}
                </button>
              )}
              <button className={cx(s.editBtn, s.editDone)} onClick={endEditing}>
                <Check size={20} strokeWidth={3} aria-hidden /> {t.done}
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <TopBar coins={state!.me!.coins} />
          <div ref={repere} data-bord="haut"><Jauges pet={p} plein={amour} attente={gain && gain.pet === state!.my_pet ? gain.attente : undefined} /></div>
          <div className={s.vide} />

          {/* Une urgence se règle d'un geste dans la pièce : rien par-dessus. Ce que propose le bandeau n'est pas proposé deux fois */}
          {!ev && (
            <div className={s.cotes} data-bord="cotes">
              <div className={s.cote}>
                {canCall && <Outil className={s.objet} nom={t.callPet} ton="soleil" dessin={<Sifflet />} onClick={() => stage.current?.call()} />}
              </div>
              <div className={s.cote}>
                {!sick && <Outil rang={1} className={s.objet} nom={t.feedPet} ton={p.hunger < 35 ? 'tomate' : 'blanc'} dessin={<FoodIcon eats={eatsAs(p)} />} badge={food} vide={food === 0} appelle={p.hunger < 35} onClick={onEat} aria-label={`${t.feedPet} (${t.portions(food)})`} />}
                {sick && bandeau !== 'fievre' && <Outil rang={1} className={s.objet} nom={t.cure} ton="tomate" dessin={<Flacon />} badge={kits} vide={kits === 0} disabled={curing} onClick={onCureButton} aria-label={`${t.cure} (${t.kits(kits)})`} />}
                {!state!.partner ? (
                  <Outil rang={2} className={s.objet} nom={t.inviteShort} ton="blanc" dessin={<span className={s.rondIcone}><UserPlus size={22} strokeWidth={2.75} /></span>} onClick={() => setView({ kind: 'invite' })} aria-label={t.inviteTitle} />
                ) : !op ? (
                  <Outil rang={2} className={s.objet} nom={partner} ton="blanc" dessin={<span className={s.rondIcone}><Hourglass size={22} strokeWidth={2.5} /></span>} onClick={() => toast(t.partnerChoosing(partner))} aria-label={t.partnerChoosing(partner)} />
                ) : (
                  <>
                    <Outil
                      rang={2} className={s.objet} nom={partner} ton="blanc" aria-label={`${t.spy} : ${t.spyWho(animalOf(op), partner, op.name)}`}
                      point={needsCare(op) || state!.partner_event ? 'alerte' : partnerOnline ? 'enligne' : undefined}
                      dessin={<img className={s.tete} style={{ background: COULEURS[animalOf(op)].clair }} src={portrait(lookDe(op.species, op.look))} alt="" draggable={false} />}
                      onClick={() => setView({ kind: 'spy' })}
                    />
                    {bandeau !== 'defi' && <Outil rang={3} className={s.objet} nom={t.gamesTitle} ton={invited ? 'tomate' : 'blanc'} appelle={Boolean(invited)} dessin={<Bombe />} onClick={() => setView({ kind: 'games' })} aria-label={invited ? t.gamesInvite(partner) : t.gamesTitle} />}
                  </>
                )}
              </div>
            </div>
          )}

          <div className={s.bas} data-bord="bas">
            {bandeau === 'urgence' && ev && <Bandeau dessin={<UrgenceDessin kind={ev.kind} />} titre={t.urgentStatus(ev.kind, petName)}>{t.urgentHint(ev.kind) && `${t.urgentHint(ev.kind)}. `}{t.urgentLeft(minutes)}</Bandeau>}
            {bandeau === 'fievre' && ill && <Bandeau dessin={<Flacon />} titre={t.illnessStatus(ill.kind, petName)} action={kits > 0 ? t.cure : t.shop} onAction={onCureButton} busy={curing}>{kits === 0 ? t.noKitShort : showHow ? t.cureHow : t.kitLeft(kits)}</Bandeau>}
            {bandeau === 'farce' && mess && <Bandeau dessin={<Deguisement />} titre={t.messTitle(petName)} action={t.messStop} onAction={() => setRepairId(mess.id)}>{t.messFrom(partner)}</Bandeau>}
            {bandeau === 'defi' && invited && <Bandeau dessin={<Bombe />} titre={t.gamesInvite(partner)} action={t.see} onAction={() => setView({ kind: 'games' })}>{t.stakeOf(invited.game === 'bomb' ? t.bombTitle : t.duelTitle, invited.stake)}</Bandeau>}
            {bandeau === 'grandi' && <p className={s.hint} role="status">{t.grownUp(petName, etape)}</p>}
            {bandeau === 'parle' && <p className={s.hint} role="status">{fr(t.speaksNow(petName, learning))}</p>}
            {bandeau === 'caresse' && <p className={s.hint}><Hand size={14} aria-hidden /> {t.petHint}</p>}
            <LessonCard go={go} />
          </div>
        </>
      )}

      {/* L'urgence passe avant tout : nommer l'animal et « Pendant ton absence » attendent */}
      <NamePetSheet open={pose && naming && !ev && !editing} pet={p} onClose={closeNaming} />
      <FeedSheet open={pose && picking && !ev && !ill} onClose={() => setPicking(false)} foods={foods} petName={petName} onPick={give} />
      <RepairSheet mess={repairing && !ev ? mess : null} onClose={() => setRepairId(null)} onStopped={setStoppedBy} />
      <ThingsSheet open={pose && editing && things} onClose={() => setThings(false)} busy={using} onUse={onUse} />
      <NewsSheet open={pose && !naming && !repairing && !editing && !ev && !courrier.lit} />
      <NotifySheet open={pose && asking && !naming && !hasNews && !picking && !repairing && !editing && !ev && !courrier.lit} petName={petName} onClose={() => setAsking(false)} />
      <UsageSheet open={pose && demande && calme && passed.size > 0 && aDemander(accords) && !naming && !asking && !hasNews && !picking && !repairing && !editing && !ev && !courrier.lit} onClose={() => setDemande(false)} />
      {courrier.fiches}
      <span ref={coeurs} className={s.heart} aria-hidden>
        <i />
        {[0, 1, 2, 3].map(i => <Heart key={i} size={36} fill="currentColor" />)}
      </span>
    </Screen>
  )
}

// Ce qui lui arrive, dessiné : le rideau du salon, ou le minuteur
const UrgenceDessin = ({ kind }: { kind: EventKind }) => (kind === 'curtain'
  ? <Rideaux tissu={AMBIANCES_SALON.naturel.rideaux} mur={AMBIANCES_SALON.naturel.murs} />
  : <span className={s.rondIcone}><Timer size={24} strokeWidth={2.75} /></span>)

// En bas : la leçon, seule grande surface de couleur, puis le carnet. Réussie aujourd'hui, elle se calme : la journée a
// une fin, et la suite reste possible.
function LessonCard({ go }: { go: (v: View) => void }) {
  const { t, state, passed, faites, notes, memory, reviewedToday, lessonToday } = useApp()
  const me = state!.me!
  // Les leçons : uniquement la langue qu'on apprend
  const course = COURSES[me.learning]
  const lesson = currentLesson(course, faites)
  const vis = visibleLessons(course)
  const upToDate = isUpToDate(course, faites) // tout réussi : la carte lance la révision du jour, ou ouvre le carnet si elle est faite
  const place = lesson ? lessonPlace(course, lesson) : null
  const known = vis.filter((l: { id: string }) => passed.has(l.id))
  const canReview = faites.size > 0 || Object.keys(notes).length > 0 // le carnet : au moins une leçon essayée, ou déjà connue
  const due = reviewedToday() ? 0 : aRevoir(me.learning, known, memory) // phrases à revoir ; révision du jour faite : plus de pastille
  const daily = upToDate && due > 0
  // Quittée en cours, la leçon (ou la révision du jour) reprend d'un toucher, sans repasser par l'explication
  const run = lesson && (!upToDate || daily) ? loadRun<{ queue: object[]; pos: number }>(me.learning, daily ? 'review' : lesson.id, course) : null
  const at = run && runPlace(run)
  const faite = !upToDate && !at ? known.find((l: { id: string }) => l.id === lessonToday()) : undefined
  const titre = useRef<HTMLSpanElement>(null)
  const start = () => go(daily ? { kind: 'quiz', review: true } : upToDate ? { kind: 'savoir' }
    : run ? { kind: 'quiz' } : { kind: 'lesson', depart: repereTexte(titre.current) })
  return (
    <div className={s.socle}>
      {faite ? (
        <div className={cx(s.lesson, s.calme)}>
          <span className={s.lessonText}>
            <span className={s.lessonKicker}><Check size={18} strokeWidth={3} aria-hidden /> {t.lessonDoneN(lessonPlace(course, faite).index)}</span>
            <span className={s.lessonTitle}>{t.enoughToday}</span>
          </span>
          <button className={s.encore} onClick={start}>{t.oneMore}</button>
        </div>
      ) : (
        <button className={s.lesson} disabled={!lesson} onClick={start}>
          <span className={s.lessonText}>
            <span className={s.lessonKicker}><Flag of={me.learning} size={24} /> {at ? t.resumeAt(at.n, at.total) : upToDate ? fr(t.upToDateSub) : place ? t.lessonOf(place.chapter, place.index, place.total) : ''}</span>
            <span ref={titre} className={cx(s.lessonTitle, !upToDate && lesson && lesson.title.length > 24 && s.lessonLong)}>{fr(daily ? t.review : upToDate ? t.upToDate : lesson ? lesson.title : t.noLessons)}</span>
            {/* Le chapitre, leçon par leçon : faites, en cours, à venir */}
            {place && (
              <span className={s.steps} aria-hidden>
                {Array.from({ length: place.total }, (_, i) => <i key={i} className={cx((upToDate || i < place.index - 1) && s.stepDone, !upToDate && i === place.index - 1 && s.stepNow)} />)}
              </span>
            )}
          </span>
          {lesson && <span className={s.go}>{upToDate && !daily ? <NotebookText size={22} strokeWidth={2.75} aria-hidden /> : <ArrowRight size={22} strokeWidth={2.75} aria-hidden />}</span>}
        </button>
      )}
      {/* Le carnet : dès une leçon réussie, avec le nombre de phrases à revoir */}
      {canReview && (
        <button className={s.carnet} aria-label={due > 0 ? `${t.notebook} : ${t.toReview(due)}` : undefined} onClick={() => go({ kind: 'savoir' })}>
          <NotebookText size={20} strokeWidth={2.75} aria-hidden /><span>{t.notebook}</span>
          {due > 0 && <em>{t.toReview(due)}</em>}
          <ChevronRight size={20} strokeWidth={2.75} aria-hidden />
        </button>
      )}
    </div>
  )
}

// Caméra : on « espionne » l'animal de l'autre, en direct, avec son statut et ses jauges
export function SpyScreen() {
  const { t, state, view, toast } = useApp()
  const op = state!.partner_pet && withDevIllness(state!.partner_pet)
  const partner = state!.partner?.name ?? ''
  const ev = state!.partner_event // son urgence : on la voit, on ne peut rien faire (v1)
  const ill = op?.illness // sa maladie : on la voit, c'est à l'autre de le soigner
  // Il sait qu'on l'espionne (js/folies.js) : sa bulle le dit au moment fort
  const [folie, setFolie] = useState<{ nom: string; phase: string } | null>(null)
  const onFolie = useCallback((nom: string, phase: string) => setFolie(phase === 'fin' ? null : { nom, phase }), [])
  // Écrire : ma maison prend la place de la sienne derrière la feuille, le temps que la lettre en parte (Courrier.tsx)
  const stage = useRef<PetStageHandle>(null)
  const [writing, setWriting] = useState(view?.kind === 'spy' && Boolean(view.write))
  const [atHome, setAtHome] = useState(false)
  const mine = state!.my_pet!
  // La caméra cachée ; l'intrusion se joue une seule fois, pas au retour d'une lettre
  const camera = useRef<CameraHandle>(null)
  const [entre, setEntre] = useState(false)
  const dit = folie?.phase === 'image' ? t.spyFolie[folie.nom] : undefined
  return (
    <Screen className={s.spyScreen}>
      <TopBar coins={state!.me!.coins} />
      <PageHead title={t.spy} />
      {atHome ? (
        <PetStage key="moi" ref={stage} className={s.spyStage} species={mine.species} look={mine.look} salon={mine.salon} mood={mine} age={ageOf(mine)} shiftUp={-0.07} toys={myToys(state!)} decor={myDecor(state!)} tenue={myTenue(state!)} memory="mine" {...illnessView(mine)}>
          <div className={s.top}><p className={s.bubble}>{t.letterHome}</p></div>
        </PetStage>
      ) : op && (
        <PetStage key="lui" ref={stage} className={s.spyStage} stranger cachee onCamera={e => camera.current?.evenement(e)} onVise={v => camera.current?.vise(v)} folies="espion" onFolie={onFolie} urgency={ev?.kind ?? null} mess={state!.social?.partner_mess} species={op.species} look={op.look} salon={op.salon} mood={op} age={ageOf(op)} shiftUp={-0.07} toys={ownedToys(partnerIds(state!), op.species)} decor={decorLayout(partnerItems(state!), op.species)} tenue={partnerTenue(state!)} {...illnessView(op)}>
          <Camera ref={camera} stage={stage} species={op.species} partner={partner} intrusion={!entre} onEntre={() => setEntre(true)} />
          <div className={s.top}>
            <p className={cx(s.bubble, (ev || ill) && s.urgentBubble)}>
              {ev ? t.urgentTheirs(ev.kind, t.theirPet(animalOf(op), partner, op.name))
                : ill ? t.illnessStatus(ill.kind, t.theirPet(animalOf(op), partner, op.name))
                : dit ? dit(t.theirPet(animalOf(op), partner, op.name))
                : `${t.theirPet(animalOf(op), partner, op.name)} ${state!.social?.partner_mess ? t.inMess : t.status[statusKey(op)]}`}
            </p>
            <span className={s.rec}><span className={s.recDot} aria-hidden /> {t.spyLive}</span>
          </div>
          <Avions stage={stage} lettres={state!.social?.letters_out ?? []} de={state!.me!.name} onPose={() => toast(t.letterArrived(partner))} />
          <SpyActions sick={Boolean(ill)} petName={t.theirPet(animalOf(op), partner, op.name)} onWrite={() => setWriting(true)} />
          <div className={s.bottom}>
            <Jauges pet={op} />
          </div>
        </PetStage>
      )}
      {writing && state!.partner && <EcrireLettre stage={stage} onMaison={setAtHome} onFin={() => setWriting(false)} />}
    </Screen>
  )
}
