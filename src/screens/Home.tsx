// Accueil : mon animal (à caresser) avec son statut et ses jauges dans le cadre,
// la leçon en cours, le duel, l'animal de l'autre sur le même modèle, l'activité récente.
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Gift, Hand, Heart, Sparkles, Utensils, UserPlus } from 'lucide-react'
import { useApp } from '../app/context'
import { api, PET_COOLDOWN_MS } from '../lib/supabase'
import { growthOf, levelOf, statusKey } from '../lib/game'
import type { GameEvent, Pet } from '../lib/types'
import { COURSES } from '../../js/lessons.js'
import { currentLesson, visibleLessons } from '../../js/course.js'
import { Button, Card, Screen, TopBar, cx } from '../components/ui'
import { PetStage } from '../components/PetStage'
import { Flag } from '../components/Flag'
import { DuelCard } from './Duel'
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
          <span className={s.gaugeLabel}>
            <Icon size={16} strokeWidth={2.75} className={key === 'belly' ? s.bellyIcon : s.loveIcon} aria-hidden /> {label}
          </span>
          <div className={s.track} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
            <motion.div
              className={cx(s.fill, s[key], value < 35 && s.low)}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, value)}%` }}
              transition={{ type: 'spring', stiffness: 110, damping: 18, delay: .15 }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

const EVENT_ICON = { feed: Utensils, pet: Heart, choose: Gift, join: UserPlus }

// L'heure courante, rafraîchie chaque minute (pour « il y a 5 min »)
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

function EventRow({ ev, now }: { ev: GameEvent; now: number }) {
  const { t } = useApp()
  const Icon = EVENT_ICON[ev.kind] ?? Sparkles
  const mins = Math.floor((now - new Date(ev.created_at).getTime()) / 60000)
  return (
    <li className={s.event}>
      <span className={s.eventIcon}><Icon size={16} strokeWidth={2.5} aria-hidden /></span>
      <span className={s.eventText}><b>{ev.name}</b> {t.evt[ev.kind] ?? ''}</span>
      <span className={s.eventTime}>{t.ago(mins)}</span>
    </li>
  )
}

interface FloatingHeart { id: number; x: number; y: number }

export function HomeScreen() {
  const { t, state, route, fail, passed, logout, setView } = useApp()
  const st = state!
  const me = st.me!
  const p = st.my_pet!
  const op = st.partner_pet
  const partner = st.partner!.name
  const now = useNow()

  // Caresses : un cœur à chaque geste, mais le serveur ne compte qu'une caresse toutes les 4 s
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

  // Les leçons : uniquement la langue qu'on apprend
  const course = COURSES[me.learning]
  const lesson = currentLesson(course, passed)
  const vis = visibleLessons(course)
  const lessonNo = lesson ? vis.indexOf(lesson) + 1 : 0

  return (
    <Screen>
      <TopBar coins={me.coins} />

      <PetStage className={s.myStage} species={p.species} mood={p} growth={growthOf(p.xp)} shiftUp={0.02} onStroke={onStroke}>
        <div className={s.top}>
          <p className={s.bubble}>{t.myPet(p.species)} {t.status[statusKey(p)]}</p>
          <span className={s.stamp} aria-label={t.level(levelOf(p.xp))}>
            <span>{t.levelShort(levelOf(p.xp)).split(' ')[0]}<b>{levelOf(p.xp)}</b></span>
          </span>
        </div>
        <div className={s.bottom}>
          <p className={s.hint}><Hand size={14} aria-hidden /> {t.petHint}</p>
          <Gauges pet={p} />
        </div>
      </PetStage>

      <h2 className={s.section}>{t.feedTitle}</h2>
      <button className={s.ticket} disabled={!lesson} onClick={() => setView({ kind: 'lesson' })}>
        <span className={s.stub}>
          <Flag of={me.learning} size={30} />
          {lesson && <span className={s.stubNum}>{lessonNo}</span>}
        </span>
        <span className={s.ticketBody}>
          <span className={s.ticketKicker}>{lesson ? t.lessonOf(lessonNo, vis.length) : ''}</span>
          <span className={s.ticketTitle}>{lesson ? lesson.title : t.noLessons}</span>
        </span>
        {lesson && <span className={s.ticketGo}><ArrowRight size={22} strokeWidth={2.75} aria-hidden /></span>}
      </button>

      <DuelCard />

      {op && (
        <PetStage className={s.theirStage} species={op.species} mood={op} growth={growthOf(op.xp)} shiftUp={-0.17} toys={false}>
          <div className={s.top}>
            <p className={cx(s.bubble, s.small)}>{t.theirPet(op.species, partner)} {t.status[statusKey(op)]}</p>
          </div>
          <div className={s.bottom}>
            <Gauges pet={op} compact />
          </div>
        </PetStage>
      )}

      {Boolean(st.events?.length) && (
        <>
          <h2 className={s.section}>{t.activity}</h2>
          <Card className={s.journal}>
            <ul>
              {st.events!.slice(0, 4).map(ev => <EventRow key={ev.created_at + ev.kind + ev.name} ev={ev} now={now} />)}
            </ul>
          </Card>
        </>
      )}

      <Button variant="ghost" onClick={logout}>{t.logout}</Button>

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
    </Screen>
  )
}
