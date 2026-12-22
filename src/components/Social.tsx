// Farces et gentillesses, côté de celui qui les reçoit (migration 010) :
//  - RepairSheet : arrêter la farce, par un mini-quiz (3 phrases à reconstruire, prises dans ses
//    leçons réussies, comme le duel) ou en payant des pièces ;
//  - NewsSheet : « Pendant ton absence » (farce subie ou bloquée, fin de mes farces, cadeau reçu,
//    urgence ratée : migration 013, `event_news`) ;
//  - ShieldChip : le bouclier (actif si une leçon a été réussie dans les 24 h).
import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Bug, CloudRain, Footprints, Gift, Shield, ShieldCheck, ShieldOff, Siren, Sparkles } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api, MESS_COINS } from '../lib/supabase'
import { animalOf } from '../lib/game'
import type { GameState, Social, SocialNews } from '../lib/types'
import { COURSES } from '../../js/lessons.js'
import { makeTiles } from '../../js/course.js'
import { createDeck, duelPool } from '../../js/duel.js'
import { playSfx } from '../../js/sfx.js'
import { Button, IconButton, cx } from './ui'
import { Sheet, sheetStyles as sh } from './Sheet'
import { Tiles, type TileItem } from './Tiles'
import s from './Social.module.css'

export const REPAIR_GOOD = 3 // phrases justes pour arrêter la farce

// ---------------- Arrêter la farce ----------------
type How = 'quiz' | 'coins'
// onStopped : c'est payé ou réussi ; l'animal vit la fin de la farce, puis Home annonce qu'elle est finie
export function RepairSheet({ mess, onClose, onStopped }: { mess: Social['mess']; onClose: () => void; onStopped: (how: How) => void }) {
  const { t } = useApp()
  return (
    <Sheet open={!!mess} onClose={onClose} label={t.repairTitle}>
      {mess && <RepairBody key={mess.id} mess={mess} onClose={onClose} onStopped={onStopped} />}
    </Sheet>
  )
}

interface Entry { item: TileItem; items: TileItem[] }

function RepairBody({ mess, onClose, onStopped }: { mess: NonNullable<Social['mess']>; onClose: () => void; onStopped: (how: How) => void }) {
  const { t, state, passed, route, notify } = useApp()
  const { busy, run } = useAction()
  const st = state!
  const learning = st.me!.learning
  const deck = useMemo(() => createDeck(duelPool(COURSES[learning], passed)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [entry, setEntry] = useState<{ n: number; e: Entry; words: string[] } | null>(null)
  const [good, setGood] = useState(0)
  const [locked, setLocked] = useState(false)
  const [openedAt] = useState(Date.now) // pour « elle s'arrêtera toute seule dans N h »
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const next = () => {
    const e = deck.next() as Entry | null
    if (!e) return
    setEntry(p => ({ n: (p?.n ?? 0) + 1, e, words: makeTiles(e.item, e.items) }))
    setLocked(false)
  }
  const repair = (how: How) => run(async () => {
    const next = await api.repairMess(how, mess.id)
    if (how === 'coins') playSfx('buy')
    onStopped(how) // avant route : la farce s'arrête dès que l'état change
    route(next)
    notify('social')
    onClose()
  })
  const onAnswer = (ok: boolean) => {
    setLocked(true)
    playSfx(ok ? 'good' : 'bad')
    const g = good + (ok ? 1 : 0)
    setGood(g)
    timer.current = window.setTimeout(() => (g >= REPAIR_GOOD ? repair('quiz') : next()), ok ? 1500 : 2400)
  }

  const hours = Math.max(1, Math.ceil((Date.parse(mess.expires_at) - openedAt) / 3_600_000))

  if (!entry) {
    const level = mess.level ?? 1
    const price = mess.price ?? MESS_COINS[level]
    return (
      <>
        <p className={sh.title}>{t.repairTitle}</p>
        <p className={s.repairLabel}>{t.level(level)} · {t.pranks[st.my_pet!.species][level].title}</p>
        <p className={sh.text}>{t.repairText(st.partner?.name ?? '', hours)}</p>
        <Button disabled={busy} onClick={next}><Sparkles size={20} strokeWidth={2.5} aria-hidden /> {t.repairQuiz(REPAIR_GOOD)}</Button>
        <Button variant="secondary" loading={busy} disabled={st.me!.coins < price} onClick={() => repair('coins')}>
          {t.repairPay} {price} {t.coins}
        </Button>
        <Button variant="ghost" onClick={onClose}>{t.later}</Button>
      </>
    )
  }
  return (
    <>
      <div className={s.repairHead}>
        <p className={s.repairLabel}>{t.build}</p>
        <div className={s.dots} role="progressbar" aria-valuemin={0} aria-valuemax={REPAIR_GOOD} aria-valuenow={good}>
          {Array.from({ length: REPAIR_GOOD }, (_, i) => <span key={i} className={cx(s.dot, i < good && s.dotOn)} />)}
        </div>
      </div>
      <motion.div key={entry.n} className={s.repairQuiz} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}>
        <p className={s.prompt}>{entry.e.item.tr}</p>
        <Tiles item={entry.e.item} words={entry.words} locked={locked || busy} voice={learning} onAnswer={onAnswer} />
      </motion.div>
    </>
  )
}

// ---------------- Pendant ton absence ----------------
const NEWS_ICON = { mess: Footprints, blocked: ShieldCheck, mess_end: Sparkles, gift: Gift } as const
const EVENT_ICON: Record<string, typeof Siren> = { rain: CloudRain, wasps: Bug }

export function NewsSheet({ open }: { open: boolean }) {
  const { t, state, route, fail } = useApp()
  const news = state!.social?.news ?? []
  const missed = state!.event_news ?? []
  const partner = state!.partner?.name ?? ''
  const myPet = state!.my_pet
  const [closing, setClosing] = useState(false)
  const shown = open && news.length + missed.length > 0 && !closing
  // Un bruitage à l'ouverture, selon la nouvelle la plus marquante
  const first = news.find(n => n.type === 'mess') ?? news[0]
  useEffect(() => {
    if (!shown) return
    if (!first) { playSfx('bad'); return }
    if (first.type === 'mess') return // La scène joue déjà ses propres bruitages.
    playSfx(first.type === 'gift' ? 'coins' : first.type === 'blocked' ? 'good' : 'invite')
  }, [shown]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => {
    setClosing(true)
    api.markSeen().then(st => route(st as GameState), fail).finally(() => setClosing(false))
  }
  const line = (n: SocialNews) =>
    n.type === 'gift' ? t.news.gift(partner, n.qty ?? 1)
    : n.type === 'mess_end' ? t.news.end(partner, n.how ?? 'expired')
    : t.news[n.type](partner)
  return (
    <Sheet open={shown} onClose={close} label={t.newsTitle}>
      <p className={sh.title}>{t.newsTitle}</p>
      <ul className={s.news}>
        {news.map((n, i) => {
          const Icon = NEWS_ICON[n.type]
          return (
            <li key={i} className={cx(s.newsItem, s[n.type])}>
              <span className={s.newsIcon}><Icon size={20} strokeWidth={2.5} aria-hidden /></span>
              {line(n)}
            </li>
          )
        })}
        {myPet && missed.map((n, i) => {
          const Icon = EVENT_ICON[n.kind] ?? Siren
          return (
            <li key={`e${i}`} className={cx(s.newsItem, s.mess)}>
              <span className={s.newsIcon}><Icon size={20} strokeWidth={2.5} aria-hidden /></span>
              {t.eventMissed(n.kind, t.myPet(animalOf(myPet), myPet.name), n.penalty >= 25)}
            </li>
          )
        })}
      </ul>
      <Button onClick={close}>{t.newsOk}</Button>
    </Sheet>
  )
}

// ---------------- Bouclier ----------------
export function ShieldChip() {
  const { t, state, toast } = useApp()
  const social = state!.social
  if (!social) return null
  const on = social.shield
  return (
    <IconButton className={cx(s.shield, on && s.shieldOn)} label={on ? t.shieldOn : t.shieldOff} onClick={() => toast(on ? t.shieldOn : t.shieldOff)}>
      {on ? <Shield size={20} strokeWidth={2.75} /> : <ShieldOff size={20} strokeWidth={2.5} />}
    </IconButton>
  )
}
