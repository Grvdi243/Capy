// Duels : les cartes de la page Duels (défier, accepter, attendre), l'écran du tir à la corde et le branchement de La Bombe.
// Le canal temps réel ne fait que prévenir ; les points et les pièces passent par les RPC.
import { useEffect, useMemo, useState } from 'react'
import { Mail, Timer } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api } from '../lib/supabase'
import { animalOf, giftText, growthOf, myTenue, partnerTenue } from '../lib/game'
import type { Duel, DuelGame, Pet } from '../lib/types'
import { preloadBombSound } from '../../js/bombe-son.js'
import { preloadRopeSound } from '../../js/corde-son.js'
import { IMAGES as KERMESSE } from '../../js/kermesse.js'
import { animalPath, cloneModel } from '../../js/models3d.js'
import { BombGame, type BombLink } from './Bomb'
import { RopeGame, type RopeLink } from './Rope'
import { COURSES } from '../../js/lessons.js'
import { allowedStakes } from '../../js/duel.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, cx } from '../components/ui'
import { Sheet, sheetStyles } from '../components/Sheet'
import { portrait } from '../components/Welcome'
import { WriteNoteSheet } from '../components/Letters'
import { lookDe } from '../../js/compagnons.js'
import s from './Duel.module.css'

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

const ART = `${import.meta.env.BASE_URL}duel/`

/** L'affiche d'un jeu : son décor, vos deux animaux, ce qui les oppose (la bombe sur une tête, ou la corde entre eux). */
function PosterArt({ game, mine, theirs }: { game: DuelGame; mine: Pet; theirs: Pet }) {
  return (
    <span className={cx(s.art, s[game])} aria-hidden>
      <img className={s.scenery} src={`${ART}affiche-${game}.webp`} alt="" draggable={false} />
      {[mine, theirs].map((p, i) => (
        <span key={i} className={s.actor}>
          <img src={portrait(lookDe(p.species, p.look))} alt="" draggable={false} />
          {game === 'bomb' && i === 1 && <img className={s.bombOn} src={`${ART}bombe.webp`} alt="" draggable={false} />}
        </span>
      ))}
      {game === 'tug' && <img className={s.ropeOn} src={`${ART}corde.webp`} alt="" draggable={false} />}
    </span>
  )
}

const ORDER: DuelGame[] = ['bomb', 'tug']

/** Les jeux, une affiche chacun ; on en touche une pour choisir sa mise. Pendant une invitation, seulement l'affiche du jeu concerné. */
export function DuelCards() {
  const { t, state, partnerOnline, partnerBomb } = useApp()
  const { busy, challenge, accept, decline } = useChallenge()
  const st = state!, partner = st.partner!.name, mine = st.my_pet!, theirs = st.partner_pet!
  const d = st.duel?.status === 'pending' ? st.duel : null
  const [writing, setWriting] = useState(false)
  const [picked, setPicked] = useState<DuelGame | null>(null) // l'affiche touchée
  const [wish, setWish] = useState(10)
  const stakes = allowedStakes(st.duel_max_stake ?? 0) as number[], stake = stakes.includes(wish) ? wish : stakes[0]
  const title = { tug: t.duelTitle, bomb: t.bombTitle }, rules = { tug: t.duelRules, bomb: t.bombRules }

  // Prêt avant qu'on accepte : les sons, le décor de la kermesse et les deux animaux
  useEffect(() => {
    preloadBombSound(); preloadRopeSound()
    for (const url of KERMESSE) new Image().src = url
    for (const p of [st.my_pet!, st.partner_pet!]) cloneModel(animalPath(p.species, p.look)).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (d) {
    const game = d.game ?? 'tug', left = 30 - (Date.parse(d.server_now) - Date.parse(d.created_at)) / 1000 // l'invitation tient 30 s
    return (
      <section className={cx(s.poster, s.invite)} aria-live="polite">
        <PosterArt game={game} mine={mine} theirs={theirs} />
        <span key={d.id} className={s.fuse} style={{ animationDuration: '30s', animationDelay: `${Math.min(0, left - 30)}s` }} />
        <div className={s.inviteText}>
          <h2 className={s.posterTitle}>{title[game]}</h2>
          <p className={s.text}>{d.challenger ? t.duelWaiting(partner) : (game === 'bomb' ? t.bombInvite : t.duelInvite)(partner, d.stake)}</p>
          {d.challenger
            ? <Button variant="secondary" loading={busy} onClick={() => decline(d)}>{t.cancel}</Button>
            : <div className={s.answers}>
                <Button variant="accent" loading={busy} onClick={() => accept(d)}>{t.accept}</Button>
                <Button variant="secondary" disabled={busy} onClick={() => decline(d)}>{t.decline}</Button>
              </div>}
        </div>
      </section>
    )
  }

  // Pourquoi on ne peut pas défier maintenant, s'il y a une raison
  const blocked = !partnerOnline ? t.duelOffline(partner) : !stakes.length ? t.duelNoCoins : picked === 'bomb' && !partnerBomb ? t.bombUpdate(partner) : null
  return (
    <>
      <div className={s.games}>
        {ORDER.map(game => (
          <button key={game} type="button" className={s.poster} onClick={() => { playSfx('tap'); setPicked(game) }}>
            <PosterArt game={game} mine={mine} theirs={theirs} />
            <span className={s.band}>
              <span><b className={s.posterTitle}>{title[game]}</b><span className={s.hook}>{t.gameHooks[game]}</span></span>
              <span className={s.length}><Timer size={15} strokeWidth={2.75} aria-hidden /> {t.gameTimes[game]}</span>
            </span>
          </button>
        ))}
      </div>
      <Sheet open={picked !== null && !writing} onClose={() => setPicked(null)} label={picked ? title[picked] : ''}>
        {picked && (
          <div className={sheetStyles.form}>
            <p className={sheetStyles.title}>{title[picked]}</p>
            <p className={s.rules}>{rules[picked]}</p>
            {blocked ? <p className={s.blocked}>{blocked}</p> : (
              <>
                <div className={s.stakes} role="radiogroup" aria-label={t.stakeLabel}>
                  <span className={s.stakeLabel}>{t.stakeLabel}</span>
                  {stakes.map(n => <button key={n} type="button" role="radio" aria-checked={n === stake} className={s.stake} onClick={() => { playSfx('tap'); setWish(n) }}><CoinIcon size={18} /> {n}</button>)}
                </div>
                <p className={s.pot}>{t.potWin(2 * stake)}</p>
                <Button variant="accent" loading={busy} onClick={() => { challenge(picked, stake).finally(() => setPicked(null)) }}>{t.challenge(partner)}</Button>
              </>
            )}
            {!partnerOnline && st.social && <Button onClick={() => setWriting(true)}><Mail size={20} strokeWidth={2.5} aria-hidden /> {t.sendNote}</Button>}
          </div>
        )}
      </Sheet>
      {st.social && <WriteNoteSheet open={writing} onClose={() => { setWriting(false); setPicked(null) }} />}
    </>
  )
}

/** Un joueur pour l'écran de jeu (les deux jeux). */
const player = (name: string, p: Pet, tenue: string[]) => ({ name, species: p.species, look: p.look, animal: animalOf(p) as string, growth: growthOf(p.xp), tenue })

/** Partie finie : on guette la revanche de l'autre (son message peut se perdre), et on va la lui accepter sur la page Duels. */
function useRematch(duel: Duel, game: DuelGame) {
  const { state, setView, refresh, partnerOnline } = useApp(), { challenge } = useChallenge(), st = state!
  const [ended, setEnded] = useState(false)
  useEffect(() => {
    if (!ended) return
    const id = window.setInterval(refresh, 5_000)
    return () => clearInterval(id)
  }, [ended, refresh])
  // Une NOUVELLE invitation : l'état garde encore celle de cette partie chez celui qui l'a acceptée
  const invited = ended && st.duel?.status === 'pending' && !st.duel.challenger && st.duel.id !== duel.id
  useEffect(() => { if (invited) setView({ kind: 'games' }) }, [invited, setView])
  return {
    over: () => { localStorage.setItem(`duel_seen_${duel.id}`, '1'); setEnded(true); refresh() },
    // On revient d'abord sur la page Duels : de l'écran de fin, l'app n'enverrait pas dans la nouvelle partie
    // Seulement si l'autre est là et que vous pouvez encore miser autant, tous les deux
    rematch: partnerOnline && (st.duel_max_stake ?? 0) >= duel.stake ? () => { setView({ kind: 'games' }); challenge(game, duel.stake) } : undefined,
  }
}

// ---------------- La Bombe : la vraie partie (l'écran est dans Bomb.tsx) ----------------
export function BombScreen({ duel }: { duel: Duel }) {
  const { t, lang, state, passed, setView, refresh, notify, onDuelPoint, leaveDuel } = useApp()
  const st = state!, { over, rematch } = useRematch(duel, 'bomb')
  const link = useMemo<BombLink>(() => ({
    answer: (turn, ok) => api.bombAnswer(duel.id, turn, ok),
    state: () => api.bombState(duel.id),
    quit: () => api.bombQuit(duel.id),
    send: notify,
    listen: fn => { onDuelPoint(fn); return () => onDuelPoint(null) },
  }), [duel.id, notify, onDuelPoint])
  const back = () => { setView({ kind: 'games' }); refresh() }

  return (
    <BombGame
      duel={duel} link={link} course={COURSES[st.me!.learning]} passed={passed}
      me={player(st.me!.name, st.my_pet!, myTenue(st))} them={player(st.partner!.name, st.partner_pet!, partnerTenue(st))}
      giftOf={d => giftText(d, t, lang, st.my_pet?.species, st.partner_pet?.species, st.partner?.name ?? '')}
      onEnd={() => { leaveDuel(duel.id); over() }} onBack={back} onRematch={rematch}
    />
  )
}

// ---------------- Le tir à la corde : la vraie partie (l'écran est dans Rope.tsx) ----------------
export function DuelScreen({ duel }: { duel: Duel }) {
  const { t, lang, state, passed, setView, refresh, fail, notify, onDuelPoint, leaveDuel } = useApp()
  const st = state!, { over, rematch } = useRematch(duel, 'tug')
  const link = useMemo<RopeLink>(() => ({
    point: async () => (await api.duelPoint(duel.id)) as unknown as Duel,
    finish: async () => (await api.finishDuel(duel.id)) as unknown as Duel,
    send: notify,
    listen: fn => { onDuelPoint(fn); return () => onDuelPoint(null) },
  }), [duel.id, notify, onDuelPoint])
  const back = () => { setView({ kind: 'games' }); refresh() }
  return (
    <RopeGame
      duel={duel} link={link} course={COURSES[st.me!.learning]} passed={passed}
      me={player(st.me!.name, st.my_pet!, myTenue(st))} them={player(st.partner!.name, st.partner_pet!, partnerTenue(st))}
      giftOf={d => giftText(d, t, lang, st.my_pet?.species, st.partner_pet?.species, st.partner?.name ?? '')}
      onOver={() => leaveDuel(duel.id)} // ne jamais y revenir, même depuis un état pas encore rafraîchi
      onEnd={over} onError={fail} onBack={back} onRematch={rematch}
      onQuit={() => { leaveDuel(duel.id); back() }} // les points marqués restent ; le duel se règle tout seul à la fin
    />
  )
}
