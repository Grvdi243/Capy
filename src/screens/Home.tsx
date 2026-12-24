// Accueil : mon animal (à caresser, agrandissable) avec son statut et ses jauges dans le cadre,
// la leçon en cours (le dessus d'un paquet de cartes), puis deux tuiles : les duels, et la caméra sur l'animal de l'autre.
// Agrandi, le cadre devient le mode « s'occuper » : boutons Nourrir et Boutique à droite.
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Archive, ArrowRight, BookOpen, Check, CircleStop, Hand, Heart, Hourglass, Maximize2, Minimize2, NotebookText, Pencil, RotateCw, Send, Timer, UserPlus } from 'lucide-react'
import { useApp } from '../app/context'
import { api, CURE_KIT, FULL_BELLY, PET_COOLDOWN_MS } from '../lib/supabase'
import { ageOf, animalOf, eatsAs, myOut, myTenue, partnerTenue, reserveOf, statusKey } from '../lib/game'
import type { EventKind, GameState, IllnessKind, Pet, PetEvent } from '../lib/types'
import { COURSES } from '../../js/lessons.js'
import { currentLesson, isUpToDate, lessonPlace, runPlace, visibleLessons } from '../../js/course.js'
import { illnessView } from '../../js/behavior.js'
import { playSfx } from '../../js/sfx.js'
import { freeBombSound } from '../../js/bombe-son.js'
import { freeRopeSound } from '../../js/corde-son.js'
import { decorLayout, mesAffaires, ownedToys } from '../../js/catalog.js'
import { loadRun } from '../lib/quizSave'
import { aRevoir } from '../lib/memoire'
import { fr } from '../lib/typo'
import { useRetour } from '../lib/retour'
import { askPush } from '../lib/push'
import { ECRAN } from '../../js/retour.js'
import { IconButton, Screen, TopBar, cx } from '../components/ui'
import { Pagne } from '../components/Pagne'
import { Bombe } from '../components/Bombe'
import { Carte, ETAPE, Suite, Eclats } from '../components/Carte'
import { dejaVu, lisAge, noteAge } from '../lib/ageVu'
import { etapeDe } from '../../js/croissance.js'
import { portrait } from '../components/Welcome'
import { Camera, type CameraHandle } from '../components/Camera'
import { PetStage, type PetStageHandle } from '../components/PetStage'
import { Flag } from '../components/Flag'
import { NamePetSheet } from '../components/NamePet'
import { NotifySheet } from '../components/NotifySheet'
import { FeedSheet } from '../components/FeedSheet'
import { FoodIcon } from '../components/FoodIcon'
import { Carton, Etal, Fauteuil, Flacon, Rideaux, Sifflet } from '../components/Dessins'
import { Jauges } from '../components/Jauges'
import { Outil, Outils } from '../components/Outils'
import { ThingsSheet } from '../components/ThingsSheet'
import { SpyActions } from '../components/SpyActions'
import { NewsSheet, RepairSheet, ShieldChip } from '../components/Social'
import { Avions, BoiteBouton, EcrireLettre, useCourrier } from '../components/Courrier'
import { PageHead } from './Games'
import { COULEURS, lookDe } from '../../js/compagnons.js'
import { AMBIANCES_SALON } from '../../js/matieres.js'
import s from './Home.module.css'

// L'animal de l'autre a besoin d'attention : pastille sur la tuile caméra
const needsCare = (pet: Pet) => statusKey(pet) !== 'ok' && statusKey(pet) !== 'happy'

interface FloatingHeart { id: number; x: number; y: number }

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
// (soigné sur place, convalescent 20 s) ; &trousses=0 : sans trousse. Gardé d'un cadre à l'autre (accueil, agrandi).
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

// Mode « s'occuper » : les boutons posés en bas à droite du cadre agrandi (malade : Soigner en premier, avec le
// nombre de trousses). Celui dont il a besoin maintenant sautille.
function CareActions({ pet, onEat, onArrange, food, sick, kits, curing, onCure }: {
  pet: Pet; onEat: () => void; onArrange: () => void; food: number; sick: boolean; kits: number; curing: boolean; onCure: () => void
}) {
  const { t, setView } = useApp()
  return (
    <Outils nombre={sick ? 4 : 3}>
      {sick && <Outil nom={t.cure} ton="tomate" dessin={<Flacon />} badge={kits} vide={kits === 0} appelle onClick={onCure} disabled={curing} aria-busy={curing || undefined} aria-label={`${t.cure} (${t.kits(kits)})`} />}
      <Outil rang={1} nom={t.feedPet} ton="soleil" dessin={<FoodIcon eats={eatsAs(pet)} />} badge={food} vide={food === 0} appelle={!sick && pet.hunger < 35} onClick={onEat} aria-label={`${t.feedPet} (${t.portions(food)})`} />
      <Outil rang={2} nom={t.arrange} ton="bleu" dessin={<Fauteuil />} onClick={onArrange} />
      <Outil rang={3} nom={t.shop} ton="foret" dessin={<Etal />} onClick={() => setView({ kind: 'shop', from: { kind: 'pet' } })} />
    </Outils>
  )
}

// Le cadre de mon animal (à caresser), sur l'accueil ou agrandi en plein écran.
// Coin en haut à droite : agrandir / réduire.
function MyPetStage({ big }: { big?: boolean }) {
  const { t, lang, state, route, refresh, fail, setView, toast, curing, setCuring } = useApp()
  const [, redraw] = useState(0) // maladie de dev : son avancée est hors de React
  const p = withDevIllness(state!.my_pet!)
  const stage = useRef<PetStageHandle>(null)
  const foods = reserveOf(state!)
  const food = foods.reduce((n, f) => n + f.qty, 0)
  const [picking, setPicking] = useState(false) // la fiche « Que veux-tu donner à… »
  const eating = useRef(false)
  const [{ away, canCall }, setAway] = useState({ away: false, canCall: false })
  // Son nom : la fiche s'ouvre d'elle-même sur l'accueil tant qu'il n'en a pas (« Plus tard » : pas avant
  // la prochaine ouverture de l'app) ; le crayon du cadre agrandi permet de le changer
  const [naming, setNaming] = useState(() => !p.name && !big && !sessionStorage.getItem('name_later'))
  // Notifications pas allumées sur cet appareil : l'animal les propose, une fois les autres fiches fermées
  const [asking, setAsking] = useState(() => !big && askPush())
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

  // Malade : on le soigne d'un geste dans le cadre agrandi (l'outil n'est proposé qu'avec une trousse) ;
  // l'urgence passe avant
  const ill = p.illness ?? null
  const sick = Boolean(ill)
  const kits = ill?.id === 'dev' ? DEV_KITS : qtyOf(state!, CURE_KIT)
  const [showHow, setShowHow] = useState(false) // Soigner touché : l'indice explique le geste
  const onCureButton = () => {
    if (kits === 0) { toast(t.noKit); setView({ kind: 'shop', tab: 'care', from: big ? { kind: 'pet' } : undefined }); return }
    if (!big) { setView({ kind: 'pet' }); return }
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
      .then(st => { route(st); if (st.my_pet) onCured(st.my_pet) })
      .catch(fail)
      .finally(() => setCuring(false))
  }, [ill, p, curing, setCuring, onCured, route, fail])

  // Aménager : on déplace sa déco ; chaque pose est enregistrée côté serveur (l'autre la voit)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [stowed, setStowed] = useState(false) // on vient de ranger : l'indice dit où c'est passé
  const endEditing = () => { setEditing(false); setSelected(null); setStowed(false) }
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
  const onArrange = () => {
    if (!canPaint && mesAffaires(state!.inventory ?? [], p.species, p.look ?? null).length === 0 && decorList.length === 0) { toast(t.noDecor); setView({ kind: 'shop', tab: 'decor', from: { kind: 'pet' } }); return }
    setEditing(true)
  }

  // Nourrir, s'il a faim : le plat choisi (plusieurs en réserve), sinon le seul qu'il y a
  const give = useCallback((id: string) => {
    if (eating.current) return
    setPicking(false)
    eating.current = true
    api.eat(id)
      .then(st => { stage.current?.eat(id); route(st) }, e => { fail(e); refresh() }) // refusé : il vient peut-être de tomber malade
      .finally(() => { eating.current = false })
  }, [route, refresh, fail])
  const onEat = () => {
    if (eating.current) return
    if (sick) { stage.current?.refuse(); toast(t.sickNoFood(petName)); return } // le serveur refuserait
    if (food === 0) { toast(t.noFood); setView({ kind: 'shop', from: { kind: 'pet' } }); return }
    if (p.hunger >= FULL_BELLY) { toast(t.notHungry); return }
    if (foods.length > 1) setPicking(true)
    else give(foods[0].id)
  }

  // Caresses : un cœur à chaque geste (pas s'il est malade : il ne la ressent pas), mais le serveur ne compte qu'une caresse toutes les 2 s (+20 d'amour)
  const [hearts, setHearts] = useState<FloatingHeart[]>([])
  const lastPet = useRef(0)
  const onStroke = useCallback((x: number, y: number) => {
    if (!sick) {
      const id = Date.now() + Math.random()
      setHearts(h => [...h, { id, x, y }])
      setTimeout(() => setHearts(h => h.filter(k => k.id !== id)), 1000)
    }
    if (Date.now() - lastPet.current < PET_COOLDOWN_MS) return
    lastPet.current = Date.now()
    api.pet().then(route, fail)
  }, [sick, route, fail])

  return (
    <>
      <PetStage ref={stage} className={big ? s.bigStage : s.myStage} zoom={big ? 1.35 : 1} species={p.species} look={p.look} salon={salon} mood={p} age={age} ageVu={ageVu} feter={feter} onEtape={onEtape} shiftUp={-0.07} onStroke={onStroke} toys={myToys(state!)} decor={myDecor(state!)} tenue={myTenue(state!)} mess={mess} onMessEnd={onMessEnd} paused={repairing && !ev} roam memory="mine" folies="chez" onAway={setAway} urgency={ev?.kind ?? null} onUrgencyDone={onUrgencyDone} {...illnessView(p)} onCure={big && kits > 0 && !curing ? onCure : undefined}>
        <Avions stage={stage} lettres={courrier.nonLues} de={courrier.de} onTouche={courrier.ouvrir} onPose={courrier.onPose} />
        <div className={s.top}>
          <div className={cx(s.bubble, (ev || ill) && !editing && s.urgentBubble)}><span>{editing ? t.arrangeTitle : ev ? t.urgentStatus(ev.kind, petName) : ill ? t.illnessStatus(ill.kind, petName) : etape ? t.grownUp(petName, etape) : away && !mess ? t.awayStatus(animalOf(p), p.name) : `${petName} ${mess ? t.inMess : t.status[statusKey(p)]}`}</span>
            {/* Le crayon est dans la bulle, à côté de son nom : le haut du cadre reste dégagé */}
            {big && !editing && (
              <button className={s.rename} aria-label={t.nameEdit} title={t.nameEdit} onClick={() => { playSfx('tap'); setNaming(true) }}><Pencil size={16} strokeWidth={2.75} aria-hidden /></button>
            )}
            {ill && big && !ev && !editing && !curing && !canCall && (
              <span className={cx(s.hint, s.cureHint)} role="status">
                <Flacon className={s.btnDessin} /> {kits === 0 ? t.noKit : showHow ? t.cureHow : t.cureHint}
              </span>
            )}
          </div>
          {!editing && (
            <div className={s.topButtons}>
              {courrier.aUneBoite && <BoiteBouton nombre={courrier.nonLues.length} onClick={courrier.ouvrirBoite} />}
              <ShieldChip />
              <IconButton
                className={s.zoom} label={big ? t.shrink : t.enlarge}
                onClick={() => setView(big ? null : { kind: 'pet' })}
              >
                {big ? <Minimize2 size={22} strokeWidth={2.75} /> : <Maximize2 size={22} strokeWidth={2.75} />}
              </IconButton>
            </div>
          )}
        </div>
        {big && !editing && <CareActions pet={p} onEat={onEat} onArrange={onArrange} food={food} sick={sick && !ev} kits={kits} curing={curing} onCure={onCureButton} />}
        {editing ? (
          <div className={s.bottom}>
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
        ) : (
        <div className={s.bottom}>
          {ev && (
            <p className={cx(s.hint, s.urgentHint)} role="status">
              <Timer size={14} strokeWidth={2.75} aria-hidden /> {t.urgentLeft(minutes)}{t.urgentHint(ev.kind) && ` · ${t.urgentHint(ev.kind)}`}
            </p>
          )}
          {!ev && (canCall || (ill && !big) || (mess && !away && !(ill && kits > 0))) && (
            <div className={s.petActions}>
              {canCall && (
                <button className={cx(s.callBtn, (mess || (ill && !big)) && s.callIcon)} aria-label={t.callPet} onClick={() => stage.current?.call()}>
                  <Sifflet className={s.btnDessin} /> {!mess && !(ill && !big) && t.callPet}
                </button>
              )}
              {ill && !big && (
                <button className={cx(s.callBtn, s.cureBtn)} onClick={onCureButton} disabled={curing} aria-busy={curing || undefined}>
                  <Flacon className={s.btnDessin} /> {t.cure}
                </button>
              )}
              {/* Malade : on arrête la farce après l'avoir soigné */}
              {mess && !away && !(ill && (!big || kits > 0)) && (
                <button className={cx(s.callBtn, s.tidyBtn)} onClick={() => setRepairId(mess.id)}>
                  <CircleStop size={20} strokeWidth={2.5} aria-hidden /> {t.tidyUp}
                </button>
              )}
            </div>
          )}
          {!ev && !ill && !canCall && !mess && !stoppedBy && courrier.nonLues.length > 0 && !courrier.lit
            ? <p className={s.hint}><Send size={14} strokeWidth={2.75} aria-hidden /> {t.letterHint}</p>
            : !ev && !ill && !away && !canCall && !mess && !stoppedBy && p.love < 35 && <p className={s.hint}><Hand size={14} aria-hidden /> {t.petHint}</p>}
          <Jauges pet={p} />
        </div>
        )}
        {etape > 0 && <Eclats force />}
      </PetStage>

      {/* L'urgence passe avant tout : nommer l'animal et « Pendant ton absence » attendent */}
      <NamePetSheet open={naming && !ev} pet={p} onClose={closeNaming} />
      <FeedSheet open={picking && !ev && !ill} onClose={() => setPicking(false)} foods={foods} petName={petName} onPick={give} />
      <RepairSheet mess={repairing && !ev ? mess : null} onClose={() => setRepairId(null)} onStopped={setStoppedBy} />
      <ThingsSheet open={editing && things} onClose={() => setThings(false)} busy={using} onUse={onUse} />
      <NewsSheet open={!naming && !repairing && !editing && !ev && !courrier.lit} />
      <NotifySheet open={asking && !naming && !hasNews && !picking && !repairing && !editing && !ev && !courrier.lit} petName={petName} onClose={() => setAsking(false)} />
      {courrier.fiches}
      <AnimatePresence>
        {hearts.map(h => (
          <motion.span
            key={h.id}
            className={s.heart}
            style={{ left: h.x - 14, top: h.y - 14 }}
            initial={{ opacity: 1, y: 0, scale: .6, rotate: -10 }}
            animate={{ opacity: 0, y: -90, scale: 1.4, rotate: 12 }}
            transition={{ duration: 1, ease: 'easeOut' }}
          >
            <Heart size={28} fill="currentColor" aria-hidden />
          </motion.span>
        ))}
      </AnimatePresence>
    </>
  )
}

export function HomeScreen() {
  const { t, state, passed, notes, memory, reviewedToday, setView, partnerOnline } = useApp()
  const st = state!
  const me = st.me!
  const op = st.partner_pet && withDevIllness(st.partner_pet)
  const partner = st.partner?.name ?? ''
  useEffect(() => { freeBombSound(); freeRopeSound() }, []) // revenu des duels : leurs sons sont rendus

  // Les leçons : uniquement la langue qu'on apprend
  const course = COURSES[me.learning]
  const lesson = currentLesson(course, passed)
  const vis = visibleLessons(course)
  const upToDate = isUpToDate(course, passed) // tout réussi : la carte lance la révision du jour, ou ouvre le carnet si elle est faite
  const place = lesson ? lessonPlace(course, lesson) : null
  const known = vis.filter((l: { id: string }) => passed.has(l.id))
  const canReview = known.length > 0 || Object.keys(notes).length > 0 // le carnet : au moins une leçon essayée
  const due = reviewedToday() ? 0 : aRevoir(me.learning, known, memory) // phrases à revoir ; révision du jour faite : plus de pastille
  const daily = upToDate && due > 0
  // Quittée en cours, la leçon (ou la révision du jour) reprend d'un toucher, sans repasser par l'explication
  const run = lesson && (!upToDate || daily) ? loadRun<{ queue: object[]; pos: number }>(me.learning, daily ? 'review' : lesson.id, course) : null
  const at = run && runPlace(run)
  const invited = st.duel?.status === 'pending' && !st.duel.challenger

  return (
    <Screen className={s.home}>
      <TopBar coins={me.coins} />

      <MyPetStage />

      {/* La leçon en cours : le dessus du paquet de cartes (Carte.tsx), le même que pendant la leçon */}
      <motion.div className={s.paquet} {...ETAPE}>
        <Carte icone={BookOpen} titre={upToDate ? t.today : t.lessonLabel} coin={canReview && (
          <button className={s.reviewTab} aria-label={due > 0 ? `${t.notebook} : ${t.toReview(due)}` : undefined} onClick={() => { playSfx('tap'); setView({ kind: 'savoir' }) }}>
            {due > 0 ? <>{t.notebook} <span className={s.due}>{due}</span></> : <><NotebookText size={16} strokeWidth={2.75} aria-hidden /> {t.notebook}</>}
          </button>
        )}>
          <button className={s.lesson} disabled={!lesson} onClick={() => { playSfx('tap'); setView(daily ? { kind: 'quiz', review: true } : { kind: upToDate ? 'savoir' : run ? 'quiz' : 'lesson' }) }}>
            <span className={s.lessonText}>
              <span className={s.lessonKicker}><Flag of={me.learning} size={24} /> {at ? t.resumeAt(at.n, at.total) : upToDate ? fr(t.upToDateSub) : place ? t.lessonOf(place.chapter, place.index, place.total) : ''}</span>
              <span className={cx(s.lessonTitle, !upToDate && lesson && lesson.title.length > 24 && s.lessonLong)}>{fr(daily ? t.review : upToDate ? t.upToDate : lesson ? lesson.title : t.noLessons)}</span>
              {/* Le chapitre, leçon par leçon : faites, en cours, à venir */}
              {place && (
                <span className={s.steps} aria-hidden>
                  {Array.from({ length: place.total }, (_, i) => <i key={i} className={cx((upToDate || i < place.index - 1) && s.stepDone, !upToDate && i === place.index - 1 && s.stepNow)} />)}
                </span>
              )}
            </span>
            {lesson && <span className={s.go}>{upToDate && !daily ? <NotebookText size={24} strokeWidth={2.75} aria-hidden /> : <ArrowRight size={26} strokeWidth={2.75} aria-hidden />}</span>}
          </button>
        </Carte>
      </motion.div>

      <motion.div className={s.tiles} {...ETAPE}>
        {!st.partner ? (
          <Suite rang={2} className={s.wideTile}>
            <button className={cx(s.tile, s.sunTile)} onClick={() => { playSfx('tap'); setView({ kind: 'invite' }) }}>
              <Pagne clair="var(--voile-clair)" sombre="var(--voile-sombre)" className={s.tilePagne} />
              <span className={s.tileTitle}>{t.inviteTitle}</span>
              <span className={s.tileSub}>{t.inviteSub}</span>
              <span className={s.lens}><UserPlus size={30} strokeWidth={2.25} aria-hidden /></span>
            </button>
          </Suite>
        ) : !op ? (
          <Suite rang={2} className={s.wideTile}>
            <div className={cx(s.tile, s.spyTile)}>
              <Pagne clair="var(--voile-clair)" sombre="var(--voile-sombre)" className={s.tilePagne} />
              <span className={s.tileSub}>{t.partnerChoosing(partner)}</span>
              <span className={s.lens}><Hourglass size={28} strokeWidth={2.25} aria-hidden /></span>
            </div>
          </Suite>
        ) : (
          <>
            <Suite rang={2}>
              <button className={cx(s.tile, invited ? s.invited : s.sunTile)} onClick={() => { playSfx('tap'); setView({ kind: 'games' }) }}>
                <Pagne clair="var(--voile-clair)" sombre="var(--voile-sombre)" className={s.tilePagne} />
                <span className={s.tileTitle}>{t.gamesTitle}</span>
                <span className={s.tileSub}>{invited ? t.gamesInvite(partner) : t.gamesSub}</span>
                <Bombe className={s.bomb} />
                {partnerOnline && !invited && <span className={s.onlineDot} aria-hidden />}
              </button>
            </Suite>
            <Suite rang={3}>
              <button className={cx(s.tile, s.spyTile)} onClick={() => { playSfx('tap'); setView({ kind: 'spy' }) }}>
                <Pagne clair="var(--voile-clair)" sombre="var(--voile-sombre)" className={s.tilePagne} />
                <span className={s.tileTitle}>{t.spy}</span>
                <span className={s.tileSub}>{t.spyWho(animalOf(op), partner, op.name)}</span>
                {/* Son animal dans l'objectif : il se baisse et revient, comme s'il nous avait vus */}
                <span className={s.lens} style={{ background: COULEURS[animalOf(op)].fond }}><img src={portrait(lookDe(op.species, op.look))} alt="" draggable={false} /></span>
                {(needsCare(op) || st.partner_event) && <span className={s.alert} aria-hidden />}
              </button>
            </Suite>
          </>
        )}
      </motion.div>
    </Screen>
  )
}

// Mon animal en grand : le cadre occupe tout l'écran
export function PetScreen() {
  return (
    <Screen className={s.bigScreen}>
      <MyPetStage big />
    </Screen>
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
