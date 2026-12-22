// Accueil : mon animal (à caresser, agrandissable) avec son statut et ses jauges dans le cadre,
// la leçon en cours, puis deux tuiles : les jeux, et la caméra sur l'animal de l'autre.
// Agrandi, le cadre devient le mode « s'occuper » : boutons Nourrir et Boutique à droite.
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Camera, Check, Footprints, Gamepad2, Hand, Heart, Hourglass, Maximize2, Megaphone, Minimize2, Pencil, RotateCw, Shuffle, Sofa, Store, Timer, UserPlus, Utensils } from 'lucide-react'
import { useApp } from '../app/context'
import { api, FULL_BELLY, PET_COOLDOWN_MS } from '../lib/supabase'
import { animalOf, growthOf, myOut, myTenue, partnerTenue, statusKey } from '../lib/game'
import type { EventKind, GameState, Pet, PetEvent } from '../lib/types'
import { COURSES } from '../../js/lessons.js'
import { currentLesson, isUpToDate, lessonPlace, visibleLessons } from '../../js/course.js'
import { FOOD, decorLayout, ownedToys } from '../../js/catalog.js'
import { loadRun } from '../lib/quizSave'
import { IconButton, Screen, TopBar, cx } from '../components/ui'
import { PetStage, type PetStageHandle } from '../components/PetStage'
import { Flag } from '../components/Flag'
import { NamePetSheet } from '../components/NamePet'
import { ReviewSheet } from '../components/ReviewSheet'
import { SpyActions } from '../components/SpyActions'
import { NewsSheet, RepairSheet, ShieldChip } from '../components/Social'
import { LetterCard } from '../components/Letters'
import { PageHead } from './Games'
import { AMBIANCES_SALON } from '../../js/matieres.js'
import s from './Home.module.css'

function Gauges({ pet, compact }: { pet: Pet; compact?: boolean }) {
  const { t } = useApp()
  const rows = [
    { key: 'belly', label: t.belly, value: pet.hunger, Icon: Utensils },
    { key: 'love', label: t.love, value: pet.love, Icon: Heart },
  ] as const
  return (
    <div className={cx(s.gauges, compact && s.compact)}>
      {rows.map(({ key, label, value, Icon }) => (
        <div className={s.gauge} key={key}>
          <span className={s.gaugeLabel} title={label}>
            <Icon size={16} strokeWidth={2.75} className={key === 'belly' ? s.bellyIcon : s.loveIcon} aria-hidden />
          </span>
          <div className={s.track} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
            <motion.div
              className={cx(s.fill, s[key], value < 35 && s.low)}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(9, value)}%` }}
              transition={{ type: 'spring', stiffness: 110, damping: 18, delay: .15 }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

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

// Mode « s'occuper » : la colonne de boutons à droite du cadre agrandi
function CareActions({ onEat, onArrange, food }: { onEat: () => void; onArrange: () => void; food: number }) {
  const { t, setView } = useApp()
  return (
    <div className={s.actions}>
      <button className={cx(s.action, s.feedAction)} onClick={onEat} aria-label={`${t.feedPet} (${t.portions(food)})`}>
        <span className={s.actionIcon}><Utensils size={24} strokeWidth={2.5} aria-hidden /></span>
        <span className={s.actionLabel}>{t.feedPet}</span>
        <span className={cx(s.badge, food === 0 && s.badgeEmpty)} aria-hidden>{food}</span>
      </button>
      <button className={s.action} onClick={onArrange}>
        <span className={s.actionIcon}><Sofa size={24} strokeWidth={2.5} aria-hidden /></span>
        <span className={s.actionLabel}>{t.arrange}</span>
      </button>
      <button className={s.action} onClick={() => setView({ kind: 'shop', from: 'pet' })}>
        <span className={s.actionIcon}><Store size={24} strokeWidth={2.5} aria-hidden /></span>
        <span className={s.actionLabel}>{t.shop}</span>
      </button>
    </div>
  )
}

// Le cadre de mon animal (à caresser), sur l'accueil ou agrandi en plein écran.
// Coin en haut à droite : agrandir / réduire.
function MyPetStage({ big }: { big?: boolean }) {
  const { t, lang, state, route, fail, setView, toast } = useApp()
  const p = state!.my_pet!
  const stage = useRef<PetStageHandle>(null)
  const food = qtyOf(state!, FOOD)
  const eating = useRef(false)
  const [{ away, canCall }, setAway] = useState({ away: false, canCall: false })
  // Son nom : la fiche s'ouvre d'elle-même sur l'accueil tant qu'il n'en a pas (« Plus tard » : pas avant
  // la prochaine ouverture de l'app) ; le crayon du cadre agrandi permet de le changer
  const [naming, setNaming] = useState(() => !p.name && !big && !sessionStorage.getItem('name_later'))
  const mess = state!.social?.mess ?? null
  // Ne jamais réutiliser une fiche de paiement ou un quiz pour une nouvelle farce.
  const [repairId, setRepairId] = useState<string | null>(null)
  const repairing = mess?.id === repairId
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

  // Aménager : on déplace sa déco ; chaque pose est enregistrée côté serveur (l'autre la voit)
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const onMove = useCallback((id: string, x: number, z: number, rot: number) => {
    api.placeItem(id, x, z, rot).then(route, fail)
  }, [route, fail])
  useEffect(() => {
    stage.current?.setEditing(editing, editing ? { onSelect: setSelected, onMove } : null)
  }, [editing, onMove])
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
    if (decorList.length === 0 && !canPaint) { toast(t.noDecor); setView({ kind: 'shop', from: 'pet' }); return }
    setEditing(true)
  }

  // Nourrir : une portion de croquettes (achetée), s'il a faim
  const onEat = useCallback(() => {
    if (eating.current) return
    if (food === 0) { toast(t.noFood); setView({ kind: 'shop', from: 'pet' }); return }
    if (p.hunger >= FULL_BELLY) { toast(t.notHungry); return }
    eating.current = true
    api.eat()
      .then(st => { stage.current?.eat(); route(st) }, fail)
      .finally(() => { eating.current = false })
  }, [food, p.hunger, t, toast, setView, route, fail])

  // Caresses : un cœur à chaque geste, mais le serveur ne compte qu'une caresse toutes les 2 s (+20 d'amour)
  const [hearts, setHearts] = useState<FloatingHeart[]>([])
  const lastPet = useRef(0)
  const onStroke = useCallback((x: number, y: number) => {
    const id = Date.now() + Math.random()
    setHearts(h => [...h, { id, x, y }])
    setTimeout(() => setHearts(h => h.filter(k => k.id !== id)), 1000)
    if (Date.now() - lastPet.current < PET_COOLDOWN_MS) return
    lastPet.current = Date.now()
    api.pet().then(route, fail)
  }, [route, fail])

  return (
    <>
      <PetStage ref={stage} className={big ? s.bigStage : s.myStage} zoom={big ? 1.35 : 1} species={p.species} look={p.look} salon={salon} mood={p} growth={growthOf(p.xp)} shiftUp={-0.07} onStroke={onStroke} toys={myToys(state!)} decor={myDecor(state!)} tenue={myTenue(state!)} mess={mess} paused={repairing && !ev} roam memory="mine" onAway={setAway} urgency={ev?.kind ?? null} onUrgencyDone={onUrgencyDone}>
        <div className={s.top}>
          <p className={cx(s.bubble, ev && !editing && s.urgentBubble)}>{editing ? t.arrangeTitle : ev ? t.urgentStatus(ev.kind, petName) : away && !mess ? t.awayStatus(animalOf(p), p.name) : `${petName} ${mess ? t.inMess : t.status[statusKey(p)]}`}</p>
          {!editing && (
            <div className={s.topButtons}>
              <ShieldChip />
              {big && (
                <IconButton className={s.zoom} label={t.nameEdit} onClick={() => setNaming(true)}>
                  <Pencil size={20} strokeWidth={2.75} />
                </IconButton>
              )}
              <IconButton
                className={s.zoom} label={big ? t.shrink : t.enlarge}
                onClick={() => setView(big ? null : { kind: 'pet' })}
              >
                {big ? <Minimize2 size={22} strokeWidth={2.75} /> : <Maximize2 size={22} strokeWidth={2.75} />}
              </IconButton>
            </div>
          )}
        </div>
        {big && !editing && <CareActions onEat={onEat} onArrange={onArrange} food={food} />}
        {editing ? (
          <div className={s.bottom}>
            {!selected && decorList.length > 0 && <p className={s.hint}><Hand size={14} aria-hidden /> {t.arrangeHint}</p>}
            {canPaint && (
              <div className={s.swatches} role="radiogroup" aria-label={t.salonColors}>
                {Object.entries(AMBIANCES_SALON).map(([id, a]) => (
                  <button key={id} className={s.swatch} role="radio" aria-checked={id === salon} aria-label={a[lang]} title={a[lang]} onClick={() => paint(id)}>
                    <span style={{ background: `linear-gradient(90deg, ${a.rideaux} 50%, ${a.murs} 50%)` }} aria-hidden />
                  </button>
                ))}
              </div>
            )}
            <div className={s.editBar}>
              <button className={s.editBtn} disabled={!selected} onClick={() => stage.current?.rotate()}>
                <RotateCw size={20} strokeWidth={2.5} aria-hidden /> {t.rotate}
              </button>
              <button className={cx(s.editBtn, s.editDone)} onClick={() => { setEditing(false); setSelected(null) }}>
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
          {!ev && (canCall || mess) && (
            <div className={s.petActions}>
              {canCall && (
                <button className={cx(s.callBtn, mess && s.callIcon)} aria-label={t.callPet} onClick={() => stage.current?.call()}>
                  <Megaphone size={20} strokeWidth={2.5} aria-hidden /> {!mess && t.callPet}
                </button>
              )}
              {mess && (
                <button className={cx(s.callBtn, s.tidyBtn)} onClick={() => setRepairId(mess.id)}>
                  <Footprints size={20} strokeWidth={2.5} aria-hidden /> {t.tidyUp}
                </button>
              )}
            </div>
          )}
          {!ev && !away && !canCall && !mess && p.love < 35 && <p className={s.hint}><Hand size={14} aria-hidden /> {t.petHint}</p>}
          <Gauges pet={p} compact />
        </div>
        )}
      </PetStage>

      {/* L'urgence passe avant tout : nommer l'animal et « Pendant ton absence » attendent */}
      <NamePetSheet open={naming && !ev} pet={p} onClose={closeNaming} />
      <RepairSheet mess={repairing && !ev ? mess : null} onClose={() => setRepairId(null)} />
      <NewsSheet open={!naming && !repairing && !editing && !ev} />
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
  const { t, state, passed, setView, partnerOnline } = useApp()
  const st = state!
  const me = st.me!
  const op = st.partner_pet
  const partner = st.partner?.name ?? ''

  // Les leçons : uniquement la langue qu'on apprend
  const course = COURSES[me.learning]
  const lesson = currentLesson(course, passed)
  const vis = visibleLessons(course)
  const upToDate = isUpToDate(course, passed) // tout réussi : le ticket propose de réviser
  const place = lesson ? lessonPlace(course, lesson) : null
  const started = lesson ? loadRun(me.learning, lesson.id, course) !== null : false // quittée en cours : elle reprend
  const canReview = vis.some((l: { id: string }) => passed.has(l.id)) // révision mélangée : au moins une leçon réussie
  const invited = st.duel?.status === 'pending' && !st.duel.challenger
  const [pickReview, setPickReview] = useState(false) // fiche « Que veux-tu réviser ? »

  return (
    <Screen className={s.home}>
      <TopBar coins={me.coins} />

      <MyPetStage />

      {st.social && <LetterCard />}

      <div className={s.sectionRow}>
        <h2 className={s.section}>{t.feedTitle}</h2>
        {canReview && (
          <button className={s.reviewBtn} onClick={() => setPickReview(true)}>
            <Shuffle size={16} strokeWidth={2.75} aria-hidden /> {t.review}
          </button>
        )}
      </div>
      <ReviewSheet open={pickReview} onClose={() => setPickReview(false)} />
      <button className={s.ticket} disabled={!lesson} onClick={() => (upToDate ? setPickReview(true) : setView({ kind: 'lesson' }))}>
        <span className={s.stub}>
          <Flag of={me.learning} size={30} />
          {upToDate ? <Check size={26} strokeWidth={3} aria-hidden /> : place && <span className={s.stubNum}>{place.index}</span>}
        </span>
        <span className={s.ticketBody}>
          <span className={s.ticketKicker}>{upToDate ? t.upToDateSub : place ? t.lessonOf(place.chapter, place.index, place.total) + (started ? ` · ${t.inProgress}` : '') : ''}</span>
          <span className={s.ticketTitle}>{upToDate ? t.upToDate : lesson ? lesson.title : t.noLessons}</span>
        </span>
        {lesson && <span className={s.ticketGo}>{upToDate ? <Shuffle size={20} strokeWidth={2.75} aria-hidden /> : <ArrowRight size={22} strokeWidth={2.75} aria-hidden />}</span>}
      </button>

      <div className={s.tiles}>
        {!st.partner ? (
          <button className={cx(s.tile, s.wideTile, s.inviteTile)} onClick={() => setView({ kind: 'invite' })}>
            <span className={s.tileIcon}><UserPlus size={26} strokeWidth={2.5} aria-hidden /></span>
            <span className={s.tileTitle}>{t.inviteTitle}</span>
            <span className={s.tileSub}>{t.inviteSub}</span>
          </button>
        ) : !op ? (
          <div className={cx(s.tile, s.wideTile, s.spyTile)}>
            <span className={s.tileIcon}><Hourglass size={26} strokeWidth={2.5} aria-hidden /></span>
            <span className={s.tileSub}>{t.partnerChoosing(partner)}</span>
          </div>
        ) : (
          <>
            <button className={cx(s.tile, s.gamesTile, invited && s.invited)} onClick={() => setView({ kind: 'games' })}>
              <span className={s.tileIcon}><Gamepad2 size={26} strokeWidth={2.5} aria-hidden /></span>
              <span className={s.tileTitle}>{t.gamesTitle}</span>
              <span className={s.tileSub}>
                {invited ? t.gamesInvite(partner) : t.gamesSub}
              </span>
              {partnerOnline && !invited && <span className={s.onlineDot} aria-hidden />}
            </button>
            <button className={cx(s.tile, s.spyTile)} onClick={() => setView({ kind: 'spy' })}>
              <span className={s.tileIcon}><Camera size={26} strokeWidth={2.5} aria-hidden /></span>
              <span className={s.tileTitle}>{t.spy}</span>
              <span className={s.tileSub}>{t.spyWho(animalOf(op), partner, op.name)}</span>
              {(needsCare(op) || st.partner_event) && <span className={s.alert} aria-hidden />}
            </button>
          </>
        )}
      </div>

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
  const { t, state } = useApp()
  const op = state!.partner_pet
  const partner = state!.partner?.name ?? ''
  const ev = state!.partner_event // son urgence : on la voit, on ne peut rien faire (v1)
  return (
    <Screen className={s.spyScreen}>
      <TopBar coins={state!.me!.coins} />
      <PageHead title={t.spy} />
      {op && (
        <PetStage className={s.spyStage} stranger urgency={ev?.kind ?? null} mess={state!.social?.partner_mess} species={op.species} look={op.look} salon={op.salon} mood={op} growth={growthOf(op.xp)} shiftUp={-0.07} toys={ownedToys(partnerIds(state!), op.species)} decor={decorLayout(partnerItems(state!), op.species)} tenue={partnerTenue(state!)}>
          <div className={s.top}>
            <p className={cx(s.bubble, ev && s.urgentBubble)}>
              {ev ? t.urgentTheirs(ev.kind, t.theirPet(animalOf(op), partner, op.name))
                : `${t.theirPet(animalOf(op), partner, op.name)} ${state!.social?.partner_mess ? t.inMess : t.status[statusKey(op)]}`}
            </p>
            <span className={s.rec}><span className={s.recDot} aria-hidden /> {t.spyLive}</span>
          </div>
          <SpyActions />
          <div className={s.bottom}>
            <Gauges pet={op} compact />
          </div>
        </PetStage>
      )}
    </Screen>
  )
}
