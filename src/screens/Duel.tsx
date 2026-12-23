// Duels : les cartes de la page Duels (défier, accepter, attendre), l'écran du tir à la corde et le branchement de La Bombe.
// Le canal temps réel ne fait que prévenir ; les points et les pièces passent par les RPC.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bomb, Gift, Mail, Swords, Timer, X } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import { animalOf, giftText, growthOf, myTenue, partnerTenue } from '../lib/game'
import type { Duel, DuelGame, Pet } from '../lib/types'
import { preloadBombSound } from '../../js/bombe-son.js'
import { animalPath, cloneModel } from '../../js/models3d.js'
import { BombGame, type BombLink } from './Bomb'
import { COURSES } from '../../js/lessons.js'
import { makeTiles } from '../../js/course.js'
import { allowedStakes, createDeck, duelPool, tugPosition } from '../../js/duel.js'
import { createArena } from '../../js/arena.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, IconButton, Screen, Spacer, cx } from '../components/ui'
import { Tiles, type TileItem } from '../components/Tiles'
import { Pagne } from '../components/Pagne'
import { portrait } from '../components/Welcome'
import { WriteNoteSheet } from '../components/Letters'
import { COULEURS, lookDe } from '../../js/compagnons.js'
import stage from '../components/PetStage.module.css'
import s from './Duel.module.css'

// Les deux animaux face à face, chacun devant le pagne de sa couleur, reliés par la corde
function FaceOff({ mine, theirs }: { mine: Pet; theirs: Pet }) {
  return (
    <div className={s.faceOff} aria-hidden>
      {[mine, theirs].map((p, i) => {
        const c = COULEURS[animalOf(p)]
        return (
          <div key={i} className={s.corner} style={{ background: c.fond }}>
            <Pagne clair={c.clair} sombre={c.sombre} className={s.cornerPagne} />
            <img src={portrait(lookDe(p.species, p.look))} alt="" draggable={false} />
          </div>
        )
      })}
      <span className={s.rope} />
    </div>
  )
}

// ---------------- Cartes de la page Duels ----------------
/** Défier, accepter, refuser : le même chemin pour tous les jeux. */
function useChallenge() {
  const { refresh, notify, setView } = useApp()
  const { busy, run } = useAction()
  const challenge = (game: DuelGame, stake: number) => run(async () => {
    try { await api.createDuel(stake, game) } catch (e) {
      await refresh() // ex. les deux se défient en même temps : on affiche l'invitation de l'autre
      if (/duels_one_active_idx/.test((e as Error).message)) return
      throw e
    }
    notify('invite')
    await refresh()
    setTimeout(refresh, 31_000) // l'invitation expire au bout de 30 s
  })
  const accept = (duel: Duel) => run(async () => {
    let live: Duel
    try { live = await api.acceptDuel(duel.id, duel.game ?? 'tug') } catch (e) { await refresh(); throw e }
    live.received_at = Date.now()
    notify('start')
    setView({ kind: 'duel', duel: live })
  })
  const decline = (duel: Duel) => run(async () => {
    const after = (await api.declineDuel(duel.id)) as unknown as Duel | null
    if (after?.status === 'declined') notify('decline') // sinon l'autre a déjà accepté : le duel est lancé
    await refresh()
  })
  return { busy, challenge, accept, decline }
}

const GAMES = { tug: { Icon: Swords, card: '' }, bomb: { Icon: Bomb, card: s.bombCard } }

/** Les jeux, un par carte ; pendant une invitation, seulement celle du jeu concerné. */
export function DuelCards() {
  const { t, state, partnerOnline, partnerBomb } = useApp()
  const { busy, challenge, accept, decline } = useChallenge()
  const st = state!, partner = st.partner!.name
  const d = st.duel?.status === 'pending' ? st.duel : null
  const [writing, setWriting] = useState(false)
  const stakes = allowedStakes(st.duel_max_stake ?? 0) as number[]
  const title = { tug: t.duelTitle, bomb: t.bombTitle }, rules = { tug: t.duelRules, bomb: t.bombRules }

  // Prêt avant qu'on accepte : les sons de La Bombe et les deux animaux
  useEffect(() => {
    preloadBombSound()
    for (const p of [st.my_pet!, st.partner_pet!]) cloneModel(animalPath(p.species, p.look)).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const card = (game: DuelGame, text: string, actions: ReactNode) => {
    const { Icon, card } = GAMES[game]
    return (
      <section key={game} className={cx(s.card, card)} aria-live="polite">
        <div className={s.cardHead}><Icon size={24} strokeWidth={2.5} aria-hidden /><h2 className={s.cardTitle}>{title[game]}</h2></div>
        <p className={s.text}>{text}</p>
        {actions}
      </section>
    )
  }
  const pending = d && card(d.game ?? 'tug',
    d.challenger ? t.duelWaiting(partner) : (d.game === 'bomb' ? t.bombInvite : t.duelInvite)(partner, d.stake),
    d.challenger
      ? <Button variant="secondary" loading={busy} onClick={() => decline(d)}>{t.cancel}</Button>
      : <div className={s.stakes}>
          <Button variant="accent" loading={busy} onClick={() => accept(d)}>{t.accept}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => decline(d)}>{t.decline}</Button>
        </div>)
  const open = (game: DuelGame) => card(game, game === 'bomb' && partnerOnline && !partnerBomb ? t.bombUpdate(partner) : rules[game],
    partnerOnline && stakes.length > 0 && (game === 'tug' || partnerBomb) && (
      <div className={s.stakeRow}>
        <span className={s.stakeLabel}>{t.stakeLabel}</span>
        {stakes.map(n => <Button key={n} variant="accent" className={s.stake} disabled={busy} aria-label={`${title[game]}, ${t.stakeLabel} : ${n}`} onClick={() => challenge(game, n)}><CoinIcon size={16} /> {n}</Button>)}
      </div>
    ))

  return (
    <>
      <div className={s.versus}>
        <FaceOff mine={st.my_pet!} theirs={st.partner_pet!} />
        <span className={s.online}><span className={cx(s.dot, partnerOnline && s.dotOn)} /> {partner}</span>
      </div>
      {pending ?? <div className={s.games}>{open('bomb')}{open('tug')}</div>}
      {!d && (partnerOnline
        ? <p className={s.hint}>{stakes.length ? t.duelPot : t.duelNoCoins}</p>
        : <>
            <p className={s.hint}>{t.duelOffline(partner)}</p>
            {st.social && <Button onClick={() => setWriting(true)}><Mail size={20} strokeWidth={2.5} aria-hidden /> {t.sendNote}</Button>}
          </>)}
      {st.social && <WriteNoteSheet open={writing} onClose={() => setWriting(false)} />}
    </>
  )
}

// ---------------- La Bombe : la vraie partie (l'écran est dans Bomb.tsx) ----------------
export function BombScreen({ duel }: { duel: Duel }) {
  const { t, lang, state, passed, setView, refresh, notify, onDuelPoint, leaveDuel, partnerOnline } = useApp()
  const { challenge } = useChallenge()
  const st = state!
  const [ended, setEnded] = useState(false)
  const link = useMemo<BombLink>(() => ({
    answer: (turn, ok) => api.bombAnswer(duel.id, turn, ok),
    state: () => api.bombState(duel.id),
    quit: () => api.bombQuit(duel.id),
    send: notify,
    listen: fn => { onDuelPoint(fn); return () => onDuelPoint(null) },
  }), [duel.id, notify, onDuelPoint])
  const player = (name: string, p: Pet, tenue: string[]) => ({ name, species: p.species, look: p.look, animal: animalOf(p) as string, growth: growthOf(p.xp), tenue })
  const back = () => { setView({ kind: 'games' }); refresh() }

  // Fini : on guette la revanche de l'autre (son message peut se perdre), et on va la lui accepter sur la page Duels
  useEffect(() => {
    if (!ended) return
    const id = window.setInterval(refresh, 5_000)
    return () => clearInterval(id)
  }, [ended, refresh])
  // Une NOUVELLE invitation : l'état garde encore celle de cette partie chez celui qui l'a acceptée
  const invited = ended && st.duel?.status === 'pending' && !st.duel.challenger && st.duel.id !== duel.id
  useEffect(() => { if (invited) setView({ kind: 'games' }) }, [invited, setView])

  return (
    <BombGame
      duel={duel} link={link} course={COURSES[st.me!.learning]} passed={passed}
      me={player(st.me!.name, st.my_pet!, myTenue(st))} them={player(st.partner!.name, st.partner_pet!, partnerTenue(st))}
      giftOf={d => giftText(d, t, lang, st.my_pet?.species, st.partner_pet?.species, st.partner?.name ?? '')}
      onEnd={() => { leaveDuel(duel.id); localStorage.setItem(`duel_seen_${duel.id}`, '1'); setEnded(true); refresh() }}
      onBack={back}
      // On revient d'abord sur la page Duels : de l'écran de fin, l'app n'enverrait pas dans la nouvelle partie
      // Seulement si l'autre est là et que vous pouvez encore miser autant, tous les deux
      onRematch={partnerOnline && (st.duel_max_stake ?? 0) >= duel.stake ? () => { setView({ kind: 'games' }); challenge('bomb', duel.stake) } : undefined}
    />
  )
}

// ---------------- Écran du duel ----------------
type Phase = 'count' | 'play' | 'end'
interface Entry { item: TileItem; items: TileItem[] }
interface Arena { setTug(r: number): void; pull(who: 'me' | 'them'): void; finish(r: string): void; dispose(): void }

export function DuelScreen({ duel }: { duel: Duel }) {
  const { t, lang, state, passed, setView, refresh, fail, notify, onDuelPoint, leaveDuel } = useApp()
  const st = state!
  const arenaBox = useRef<HTMLDivElement>(null)
  const arena = useRef<Arena | null>(null)

  // Horloge du serveur : décalage téléphone / serveur mesuré à la réception
  const offset = useMemo(() => Date.parse(duel.server_now) - (duel.received_at ?? Date.now()), [duel])
  const startsAt = Date.parse(duel.starts_at!)
  const endsAt = Date.parse(duel.ends_at!)
  const deck = useMemo(() => createDeck(duelPool(COURSES[st.me!.learning], passed)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const [phase, setPhase] = useState<Phase>('count')
  const [clock, setClock] = useState(0) // secondes restantes (compte à rebours ou duel)
  const [scores, setScores] = useState({ me: duel.my_score, them: duel.their_score })
  const scoresRef = useRef(scores)
  const [entry, setEntry] = useState<{ n: number; e: Entry; words: string[] } | null>(null)
  const [locked, setLocked] = useState(true)
  const [end, setEnd] = useState<{ text: string; final?: string; gain?: string; gift?: string | null } | null>(null)
  const finished = useRef(false)
  const started = useRef(false)

  const showScores = useCallback((me: number, them: number) => {
    scoresRef.current = { me, them }
    setScores({ me, them })
    arena.current?.setTug((tugPosition(me, them) - 50) / 45) // 50 % = égalité → 0
  }, [])

  // Le terrain 3D : créé à l'arrivée, libéré en sortant (limite de contextes WebGL sur iPhone)
  useEffect(() => {
    const a = createArena(arenaBox.current!, {
      mine: { species: st.my_pet!.species, look: st.my_pet!.look, growth: growthOf(st.my_pet!.xp), tenue: myTenue(st) },
      theirs: { species: st.partner_pet!.species, look: st.partner_pet!.look, growth: growthOf(st.partner_pet!.xp), tenue: partnerTenue(st) },
    }) as Arena
    arena.current = a
    a.setTug((tugPosition(scoresRef.current.me, scoresRef.current.them) - 50) / 45)
    return () => { a.dispose(); arena.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Points de l'autre, reçus en direct
  useEffect(() => {
    onDuelPoint((_event, payload) => {
      if (payload.id !== duel.id || finished.current) return
      const score = Number(payload.score)
      if (score > scoresRef.current.them) {
        arena.current?.pull('them') // son animal tire la corde
        playSfx('pull', { volume: .7 })
        showScores(scoresRef.current.me, score)
      }
    })
    return () => onDuelPoint(null)
  }, [duel.id, onDuelPoint, showScores])

  const nextSentence = useCallback(() => {
    const e = deck.next() as Entry | null
    if (!e) return // aucune phrase disponible (pas de leçon visible)
    setEntry(prev => ({ n: (prev?.n ?? 0) + 1, e, words: makeTiles(e.item, e.items) }))
    setLocked(false)
  }, [deck])

  const finishDuel = useCallback(async () => {
    if (finished.current) return
    finished.current = true
    setLocked(true)
    setPhase('end')
    leaveDuel(duel.id) // ne jamais y revenir, même depuis un état pas encore rafraîchi
    setEnd({ text: t.duelFinishing })
    let d: Duel | null = null
    // L'horloge du téléphone peut avoir un peu d'avance : on réessaie quelques secondes
    for (let k = 0; k < 6; k++) {
      try { d = (await api.finishDuel(duel.id)) as unknown as Duel } catch (e) { fail(e); break }
      if (d.status === 'done') break
      await new Promise(r => setTimeout(r, 1000))
    }
    if (d?.status !== 'done' || !d.result) { setEnd({ text: t.duelLater }); return }
    localStorage.setItem(`duel_seen_${duel.id}`, '1')
    arena.current?.finish(d.result)
    // Le perdant glisse dans la boue (~0,8 s), puis fanfare ou trombone
    if (d.result === 'draw') playSfx('streak')
    else {
      playSfx('splash', { delay: .8 })
      playSfx(d.result === 'win' ? 'duel_win' : 'duel_lose', { delay: d.result === 'win' ? .3 : 1.3 })
    }
    showScores(d.my_score, d.their_score)
    setEnd({
      text: t.duelResult[d.result],
      final: `${d.my_score} – ${d.their_score}`,
      gain: d.result === 'win' ? `+${2 * d.stake}` : d.result === 'draw' ? `${d.stake}` : `−${d.stake}`,
      gift: giftText(d, t, lang, state?.my_pet?.species, state?.partner_pet?.species, state?.partner?.name ?? ''),
    })
    refresh()
  }, [duel.id, fail, leaveDuel, refresh, showScores, t, lang, state])

  // Compte à rebours : un « toc » par seconde, puis le coup de sifflet du départ
  useEffect(() => { if (phase === 'count' && clock > 0) playSfx('count') }, [phase, clock])
  useEffect(() => { if (phase === 'play') playSfx('go') }, [phase])

  // Tic toutes les 200 ms : compte à rebours, puis chrono du duel, puis fin
  useEffect(() => {
    const id = window.setInterval(() => {
      if (finished.current) return
      const now = Date.now() + offset
      if (now < startsAt) { setClock(Math.ceil((startsAt - now) / 1000)); return }
      if (now < endsAt) {
        if (!started.current) { started.current = true; setPhase('play'); nextSentence() }
        setClock(Math.ceil((endsAt - now) / 1000))
        return
      }
      finishDuel()
    }, 200)
    return () => clearInterval(id)
  }, [offset, startsAt, endsAt, nextSentence, finishDuel])

  const onAnswer = async (ok: boolean) => {
    setLocked(true)
    // 1 s après une bonne réponse (le serveur accepte au plus un point par seconde), 1,5 s après une erreur
    setTimeout(() => { if (!finished.current && Date.now() + offset < endsAt) nextSentence() }, ok ? 1000 : 1500)
    if (!ok) { playSfx('bad', { volume: .6 }); return }
    arena.current?.pull('me') // mon animal tire la corde
    playSfx('pull')
    showScores(scoresRef.current.me + 1, scoresRef.current.them) // affichage immédiat ; le serveur fait foi
    try {
      const d = (await api.duelPoint(duel.id)) as unknown as Duel
      if (finished.current) return
      if (d.their_score > scoresRef.current.them) arena.current?.pull('them')
      showScores(d.my_score, Math.max(scoresRef.current.them, d.their_score))
      notify('point', { id: duel.id, score: d.my_score })
    } catch (e) { if (!finished.current) fail(e) } // après la fin, le refus est normal
  }

  const quit = () => {
    leaveDuel(duel.id) // les points marqués restent ; le duel se règle tout seul à la fin
    finished.current = true
    setView({ kind: 'games' })
    refresh()
  }

  return (
    <Screen>
      <div className={s.scoreboard}>
        <div className={s.side}>
          <span className={s.sideName}>{st.me!.name}</span>
          <span className={cx(s.sideScore, s.me)}>{scores.me}</span>
        </div>
        {phase === 'end'
          ? <IconButton label={t.back} onClick={() => { setView({ kind: 'games' }); refresh() }}><X size={22} strokeWidth={2.75} /></IconButton>
          : phase === 'play'
            ? <span className={cx(s.timer, clock <= 10 && s.timerLow)} role="timer"><Timer size={18} strokeWidth={2.5} aria-hidden /> {t.timeLeft(clock)}</span>
            : <IconButton label={t.quit} onClick={quit}><X size={22} strokeWidth={2.75} /></IconButton>}
        <div className={s.side}>
          <span className={s.sideName}>{st.partner!.name}</span>
          <span className={cx(s.sideScore, s.them)}>{scores.them}</span>
        </div>
      </div>

      <div ref={arenaBox} className={cx(stage.stage, s.arena)}>
        <AnimatePresence>
          {phase === 'count' && clock > 0 && (
            <motion.p
              key={clock} className={s.count}
              initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .5, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              {clock}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {phase === 'play' && entry && (
        <motion.div key={entry.n} style={{ display: 'grid', gap: 14 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <p className={s.label}>{t.build}</p>
          <p className={s.prompt}>{entry.e.item.tr}</p>
          <Tiles item={entry.e.item} words={entry.words} locked={locked} onAnswer={onAnswer} />
        </motion.div>
      )}

      {phase === 'end' && end && (
        <motion.div className={s.end} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <p className={s.result}>{end.text}</p>
          {end.final && <p className={s.final}>{end.final}</p>}
          {end.gain && <span className={s.gain}><CoinIcon size={16} /> {end.gain}</span>}
          {end.gift && (
            <motion.p className={s.gift} initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: .5, type: 'spring', stiffness: 300, damping: 16 }}>
              <Gift size={20} strokeWidth={2.5} aria-hidden /> {end.gift}
            </motion.p>
          )}
          <Spacer />
          <Button onClick={() => { setView({ kind: 'games' }); refresh() }}>{t.back}</Button>
        </motion.div>
      )}
    </Screen>
  )
}
