// Accueil : mon animal (à caresser) avec son statut et ses jauges dans le cadre,
// la leçon en cours, l'animal de l'autre sur le même modèle, l'activité récente.
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Apple, BookOpen, ChevronRight, Gift, Hand, Heart, Sparkles, Star, UserPlus } from 'lucide-react'
import { useApp } from '../app/context'
import { api, PET_COOLDOWN_MS } from '../lib/supabase'
import { growthOf, levelOf, statusKey } from '../lib/game'
import type { GameEvent, Pet } from '../lib/types'
import { COURSES } from '../../js/lessons.js'
import { currentLesson, visibleLessons } from '../../js/course.js'
import { Button, Card, Screen, TopBar } from '../components/ui'
import { PetStage } from '../components/PetStage'
import s from './Home.module.css'

function Gauges({ pet, compact }: { pet: Pet; compact?: boolean }) {
  const { t } = useApp()
  const rows = [
    { key: 'belly', label: t.belly, value: pet.hunger, Icon: Apple },
    { key: 'love', label: t.love, value: pet.love, Icon: Heart },
  ] as const
  return (
    <div className={`${s.gauges} ${compact ? s.compact : ''}`}>
      {rows.map(({ key, label, value, Icon }) => (
        <div className={s.gauge} key={key}>
          <span className={s.gaugeLabel}>
            <Icon size={16} strokeWidth={2.5} className={key === 'belly' ? s.bellyIcon : s.loveIcon} aria-hidden /> {label}
          </span>
          <div className={s.track} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
            <motion.div
              className={`${s.fill} ${s[key]} ${value < 35 ? s.low : ''}`}
              initial={{ width: 0 }}
              animate={{ width: `${value}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

const EVENT_ICON = { feed: Apple, pet: Heart, choose: Gift, join: UserPlus }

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
      <span className={s.eventIcon}><Icon size={16} aria-hidden /></span>
      <span className={s.eventText}>{ev.name} {t.evt[ev.kind]}</span>
      <span className={s.eventTime}>{t.ago(mins)}</span>
    </li>
  )
}

interface FloatingHeart { id: number; x: number; y: number }

export function HomeScreen({ onOpenLesson }: { onOpenLesson: () => void }) {
  const { t, state, route, fail, passed, logout } = useApp()
  const st = state!
  const me = st.me!
  const p = st.my_pet!
  const op = st.partner_pet
  const partner = st.partner!.name

  // Caresses : un cœur à chaque geste, mais le serveur ne compte qu'une caresse toutes les 4 s
  const now = useNow()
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

  return (
    <Screen>
      <TopBar coins={me.coins} />

      <PetStage className={s.myStage} species={p.species} mood={p} growth={growthOf(p.xp)} shiftUp={0.1} onStroke={onStroke}>
        <div className={s.top}>
          <p className={s.chip}>{t.myPet(p.species)} {t.status[statusKey(p)]}</p>
          <span className={s.level}><Star size={15} strokeWidth={2.5} aria-hidden /> {t.level(levelOf(p.xp))}</span>
        </div>
        <div className={s.bottom}>
          <p className={s.hint}><Hand size={15} aria-hidden /> {t.petHint}</p>
          <Gauges pet={p} />
        </div>
      </PetStage>

      <p className={s.sectionLabel}>{t.feedTitle}</p>
      <Button className={s.lesson} disabled={!lesson} onClick={onOpenLesson}>
        <span className={s.lessonIcon}><BookOpen size={24} aria-hidden /></span>
        <span className={s.lessonText}>
          <span className={s.lessonTitle}>{lesson ? `${course.flag} ${lesson.title}` : t.noLessons}</span>
          {lesson && <span className={s.lessonSub}>{t.lessonOf(vis.indexOf(lesson) + 1, vis.length)}</span>}
        </span>
        {lesson && <ChevronRight size={26} aria-hidden />}
      </Button>

      {op && (
        <PetStage className={s.theirStage} species={op.species} mood={op} growth={growthOf(op.xp)} shiftUp={0.04}>
          <div className={s.top}>
            <p className={s.chip}>{t.theirPet(op.species, partner)} {t.status[statusKey(op)]}</p>
          </div>
          <div className={s.bottom}>
            <Gauges pet={op} compact />
          </div>
        </PetStage>
      )}

      {Boolean(st.events?.length) && (
        <Card className={s.activity}>
          <h3 className={s.activityTitle}>{t.activity}</h3>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {st.events!.slice(0, 4).map(ev => <EventRow key={ev.created_at + ev.kind + ev.name} ev={ev} now={now} />)}
          </ul>
        </Card>
      )}

      <Button variant="ghost" onClick={logout}>{t.logout}</Button>

      <AnimatePresence>
        {hearts.map(h => (
          <motion.span
            key={h.id}
            className={s.heart}
            style={{ left: h.x - 14, top: h.y - 14 }}
            initial={{ opacity: 1, y: 0, scale: .6 }}
            animate={{ opacity: 0, y: -90, scale: 1.4 }}
            transition={{ duration: 1, ease: 'easeOut' }}
          >
            <Heart size={28} fill="currentColor" aria-hidden />
          </motion.span>
        ))}
      </AnimatePresence>
    </Screen>
  )
}
