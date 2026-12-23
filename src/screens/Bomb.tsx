// La Bombe : l'écran de jeu. Le serveur arbitre chaque tour (migration 038) ; ici, on montre et on répond.
// L'écran ne connaît que BombLink : la vraie partie (Duel.tsx) ou l'aperçu sans compte (design/apercu-bombe.tsx).
// Le déroulé (engine) vit hors de React : ce qui bouge à chaque image écrit directement dans le DOM.
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useApp } from '../app/context'
import type { Texts } from '../lib/i18n'
import type { Duel } from '../lib/types'
import { useRetour } from '../lib/retour'
import { createBombDeck, createClock, fuse, isNewer, LIVES, mirror, tickEvery } from '../../js/bombe.js'
import { createBombScene } from '../../js/bombe-scene.js'
import { createBombSound, preloadBombSound } from '../../js/bombe-son.js'
import { centerOf, createFx, PARTY } from '../../js/fx.js'
import { holdMusic } from '../../js/music.js'
import { ECRAN } from '../../js/retour.js'
import { Button, CoinIcon, Screen, cx } from '../components/ui'
import { Sheet, sheetStyles } from '../components/Sheet'
import s from './Bomb.module.css'

export interface BombLink {
  answer(turn: number, ok: boolean): Promise<Duel>
  state(): Promise<Duel>
  quit(): Promise<Duel>
  send(event: string, payload: Record<string, unknown>): void
  listen(fn: (event: string, payload: Record<string, unknown>) => void): () => void
}
export interface BombPlayer { name: string; animal: string; species: string; look: string | null | undefined; growth: number; tenue: string[] }
interface Props {
  duel: Duel; link: BombLink; me: BombPlayer; them: BombPlayer
  course: Parameters<typeof createBombDeck>[0]; passed: Set<string>
  giftOf?: (d: Duel) => string | null | undefined
  onEnd?: (d: Duel) => void       // le résultat est connu
  onBack: () => void
  onRematch?: () => void
}

type Who = 'me' | 'them'
interface Question { text: string; choices: string[]; reverse: boolean }
interface Ui {
  active: Who | null; lives: [number, number]; q: Question | null; label: string; note: string
  picked: string | null; right: string | null; end: Duel | null
}
const TAUNTS = ['laugh', 'wiggle', 'spin'] as const
const wait = (sec: number) => new Promise<void>(r => setTimeout(r, sec * 1000))
const any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
const other = (w: Who): Who => (w === 'me' ? 'them' : 'me')
const side = (w: Who) => (w === 'me' ? -1 : 1)

interface Dom { stage: HTMLElement; veil: HTMLElement; red: HTMLElement; rope: HTMLElement; spark: HTMLElement; fuse: HTMLElement; sec: HTMLElement; root: HTMLElement }

// ---------------- Le déroulé d'une partie ----------------
function engine(dom: Dom, props: Props, t: Texts, patch: (p: Partial<Ui>) => void) {
  const { duel, link, me, them } = props
  const id = duel.id, animal = { me: me.animal, them: them.animal }
  const scene = createBombScene(dom.stage, { mine: me, theirs: them, veil: dom.veil })
  const sound = createBombSound(), fx = createFx(), clock = createClock(), deck = createBombDeck(props.course, props.passed)
  let dead = false, shown: Duel | null = null, polling = false
  let turn: { n: number; who: Who; starts: number; ends: number; answered: boolean; expired: boolean; answer: string | null } | null = null
  let theirs: { turn: number; q: Question; answer: string } | null = null // la question de l'autre, reçue en direct
  let asked = 0, heat = 0, hushedAt = 0, taunts = 0, tauntTimer = 0, lastTaunt = 0, heard = 0, frame = 0
  const streak = { me: 0, them: 0 }
  const timers = new Set<number>()
  const later = (sec: number, fn: () => void) => { const k = window.setTimeout(() => { timers.delete(k); if (!dead) fn() }, Math.max(0, sec) * 1000); timers.add(k) }
  const cut = () => { timers.forEach(clearTimeout); timers.clear() }
  const until = (iso: string) => (Date.parse(iso) - clock.now()) / 1000
  const holder = (d: Duel): Who => (d.bomb!.mine ? 'me' : 'them')
  const pan = (w: Who) => side(w) * .5
  const replay = (el: Element | null, cls: string) => { if (!el) return; el.classList.remove(cls); void (el as HTMLElement).offsetWidth; el.classList.add(cls) }
  const pop = (cls: string, text: string) => { const el = dom.stage.querySelector(`.${cls}`); if (el) { el.textContent = text; replay(el, s.go) } }
  const danger = (d: number) => { dom.veil.style.opacity = String(d * .5); dom.red.style.opacity = String(d) } // jamais sur un parent : la page entière se redessinerait

  // ----- Ce que dit le serveur -----
  async function ask(call: () => Promise<Duel>) {
    const sent = Date.now(), d = await call()
    clock.sample(Date.parse(d.server_now), sent, Date.now())
    return d
  }
  async function poll() {
    if (polling || dead || shown?.status === 'done') return
    polling = true
    try { apply(await ask(() => link.state())) } catch { /* réseau : on réessaie dans une seconde */ } finally { polling = false }
  }
  function apply(next: Duel) {
    if (dead || !next?.bomb || !isNewer(next, shown)) return
    const prev = shown
    shown = next
    if (!prev) {
      if (next.status === 'done') finish(next)
      else if (next.bomb.turn === 1 && until(next.bomb.starts) > 1.5) draw(next)
      else resume(next)
    } else if (next.status !== 'done' && next.bomb.turn !== prev.bomb!.turn + 1) resume(next) // retour d'arrière-plan : on rattrape
    else if (next.bomb.last === 'quit' || next.result === 'draw') { cut(); finish(next) }
    else if (next.bomb.last === 'ok') passed(holder(prev), next)
    else burst(holder(prev), next, next.bomb.last === 'wrong' && !turn?.expired)
  }

  // ----- Les moments de la partie -----
  function draw(d: Duel) { // tirage au sort, pendant que les deux téléphones chargent
    const first = holder(d), left = until(d.bomb!.starts)
    patch({ note: t.bombWho })
    sound.play('projo'); sound.play('tambour', { volume: .8, delay: .25 })
    let k = 0
    const flick = () => { if (until(d.bomb!.starts) < 2.2) return; patch({ active: k++ % 2 ? 'them' : 'me' }); sound.play('count', { volume: .35 }); later(.2 + .03 * k, flick) }
    flick()
    later(left - 2, () => { patch({ active: first, note: t.bombStart(first === 'me', them.name) }); sound.play('good') })
    later(left - .9, () => { sound.play('lance', { rate: .7 }); scene.pass(first, { duree: .8, haut: 0 }).then(() => land(d)) })
  }
  function resume(d: Duel) { cut(); hush(false); scene.hold(holder(d)); patch({ note: '' }); begin(d) }
  function land(d: Duel) {
    if (dead || shown !== d) return
    const who = holder(d)
    sound.play('attrape', { pan: pan(who) })
    sound.play(`${Math.random() < .5 ? 'hello' : 'stranger'}_${animal[who]}`, { rate: 1.25, volume: .8, pan: pan(who), delay: .08 })
    scene.bubble(who, 'bang', 1)
    begin(d)
  }
  function begin(d: Duel) {
    const b = d.bomb!, who = holder(d)
    turn = { n: b.turn, who, starts: Date.parse(b.starts), ends: Date.parse(b.ends), answered: false, expired: false, answer: null }
    let q: Question | null = null
    if (who === 'me') {
      const x = deck.next(asked++)
      if (x) {
        q = { text: x.question, choices: x.choices, reverse: x.question === x.item.tr }
        turn.answer = x.answer
        const tell = () => link.send('bomb', { id, turn: b.turn, q: x.question, choices: x.choices, answer: x.answer })
        tell(); later(.8, () => { if (turn?.n === b.turn) tell() }) // deux fois : un message peut se perdre
      }
    } else if (theirs?.turn === b.turn) { q = theirs.q; turn.answer = theirs.answer }
    patch({ active: who, lives: [d.my_score, d.their_score], q, picked: null, right: null, note: '', label: who === 'me' ? t.bombAsk(q?.reverse ?? false) : t.bombTheirs(them.name) })
  }
  function hush(on: boolean) { sound.hush(on); hushedAt = on ? performance.now() : 0 }

  function answer(choice: string | null) {
    if (!turn || turn.who !== 'me' || turn.answered || dead) return // une seule réponse, même en touchant deux fois
    turn.answered = true; turn.expired = choice === null
    const { n } = turn, ok = choice !== null && choice === turn.answer
    patch({ picked: choice, right: ok ? choice : null })
    link.send('pick', { id, turn: n, pick: choice })
    if (ok) {
      sound.play('good')
      const el = dom.root.querySelector(`[data-pick="yes"]`) ?? dom.root.querySelector(`.${s.choices}`)
      if (el) fx.burst(...(centerOf(el) as [number, number]), { n: 34, forme: 'confetti', couleurs: PARTY, v: [160, 620], vie: [.6, 1.2], t: [3, 6], poids: 900, ouvre: 1.2 })
    } else if (choice !== null) suspense('me', n)
    submit(n, ok)
  }
  async function submit(n: number, ok: boolean) {
    for (let k = 0; k < 8 && !dead; k++) {
      try {
        const d = await ask(() => link.answer(n, ok))
        if (d.status === 'done' || d.bomb!.turn > n) { link.send('bomb_turn', { id, state: d }); apply(d); return }
      } catch { /* réseau : la même réponse est renvoyée, sans danger (le serveur ne compte qu'un tour) */ }
      await wait(.35)
    }
  }
  // Mauvaise réponse : tout s'arrête, on croit la mèche éteinte… une fois sur deux, on attend trop longtemps
  function suspense(who: Who, n: number) {
    if (hushedAt) return
    hush(true); danger(0); scene.look(true); scene.bubble(who, 'question', 1.2)
    sound.play(n % 2 ? 'pschit' : 'scratch')
    if (n % 2) sound.play('grillon', { delay: .5 })
  }
  function passed(who: Who, next: Duel) {
    const close = Number(dom.sec.textContent) <= 3
    if (who === 'them') { sound.play('good', { volume: .7 }); if (turn?.answer) patch({ picked: turn.answer, right: turn.answer }) }
    streak[who]++; scene.grow(++heat); scene.cheer(who); danger(0)
    if (close) { sound.play('ouf', { delay: .15 }); patch({ note: t.bombClose }) } else if (next.bomb!.turn === 7) patch({ note: t.bombFaster })
    if (streak[who] > 1) { pop(s.streak, t.bombStreak(streak[who])); sound.play('serie', { rate: .9 + .1 * Math.min(6, streak[who]), volume: .8, pan: pan(who) }) }
    turn = null
    later(.12, () => toss(next, 1))
  }
  function toss(next: Duel, tours: number) {
    const to = holder(next)
    patch({ active: to })
    sound.play('lance', { pan: pan(other(to)) * .3, rate: .95 + Math.random() * .2 }); sound.play('passage', { volume: .7, pan: pan(to) * .4 })
    scene.pass(to, { tours }).then(() => land(next))
  }
  function burst(who: Who, next: Duel, comic: boolean) {
    const n = next.bomb!.turn - 1, was = turn?.answer
    turn = null
    if (comic) suspense(who, n)
    const pause = comic ? (n % 2 ? 1.2 : .6) - (performance.now() - hushedAt) / 1000 : 0
    later(pause, () => {
      const lives: [number, number] = [next.my_score, next.their_score], left = lives[who === 'me' ? 0 : 1], mine = who === 'me', where = scene.where()
      streak.me = streak.them = heat = 0; danger(0); dom.fuse.classList.remove(s.hot)
      scene.explode(who, left); sound.boom(side(who), mine); sound.mix({})
      if (where) {
        fx.burst(where[0], where[1], { n: 90, v: [200, 1100], vie: [.4, 1.1], t: [2, 5] })
        fx.burst(where[0], where[1], { n: 45, forme: 'braise', couleurs: ['#ff7a1f', '#ffc247', '#ff3a14'], v: [80, 620], vie: [1.2, 2.8], poids: 240, t: [1.2, 3] })
      }
      replay(dom.root, s.shake); replay(dom.stage.querySelector(`.${s.flash}`), s.go); pop(s.boom, t.bombBoom)
      if (mine) { replay(dom.stage.querySelector(`.${s.soot}`), s.go); navigator.vibrate?.([120, 40, 260]) }
      patch({ lives, right: was ?? null, note: '', ...(was ? { label: t.bombWas(was) } : {}) })
      sound.play('lampes', { delay: .3, volume: .8 }); sound.play('rallume', { delay: 1.5, volume: .8 })
      sound.play('ooh', { delay: .25, volume: .8 }); sound.play('toux', { delay: 1.75, volume: .9, pan: pan(who) })
      if (Math.random() < .35) sound.play('fahh', { delay: 1.2 }); else sound.play(`stranger_${animal[who]}`, { delay: 1.15, rate: 1.15, pan: pan(who) })
      sound.play(any(['laugh_1', 'laugh_2', 'laugh_3', 'laugh_4']), { delay: 1.7, pan: pan(other(who)) }); sound.play('rires', { delay: 1.8, volume: .7 })
      later(1.7, () => scene.bubble(other(who), 'haha', 1.6))
      later(1.2, () => { hush(false); patch({ note: left ? t.bombFuse(mine, them.name, fuse(left, next.bomb!.turn + 1)) : t.bombThree }) })
      if (next.status === 'done') later(2.7, () => finish(next))
      else later(Math.max(1.6, until(next.bomb!.starts) - .55), () => { patch({ note: '' }); toss(next, 2) })
    })
  }

  // ----- La fin : le noir, une seule lumière sur le gagnant, qui nargue le perdant -----
  function finish(d: Duel) {
    turn = null; hush(false); danger(0); props.onEnd?.(d)
    sound.mix({}); patch({ q: null, label: '', note: '', picked: null, right: null, lives: [d.my_score, d.their_score] })
    dom.fuse.style.visibility = 'hidden'
    if (d.result !== 'win' && d.result !== 'lose') { patch({ end: d, active: null }); return }
    const king: Who = d.result === 'win' ? 'me' : 'them', won = king === 'me'
    patch({ active: king }); scene.finish(king)
    sound.play('tambour', { volume: .7, rate: 1.5 })
    later(.95, () => {
      sound.play('projo', { volume: 1.2, pan: pan(king) }); sound.play('fete', { delay: .15 }); sound.play(won ? 'duel_win' : 'duel_lose', { delay: .1 }); sound.play('joie', { delay: .4, volume: .7 })
      for (let k = 0; k < (won ? 6 : 2); k++) later(k * .33, () => fx.burst(k % 2 ? innerWidth : 0, innerHeight * .55, { n: 45, forme: 'confetti', couleurs: PARTY, v: [380, 980], vie: [1.6, 3], t: [4, 8], poids: 620, angle: k % 2 ? -2.1 : -1.05, ouvre: .45 }))
    })
    later(2.65, () => { patch({ end: d }); tease(true); plan() })
  }
  function tease(loud: boolean, kind: string = TAUNTS[taunts % 3]) {
    if (shown?.status !== 'done' || dead) return
    taunts++; scene.taunt(kind)
    if (!loud) return
    const king: Who = shown.result === 'win' ? 'me' : 'them'
    sound.play(kind === 'laugh' ? any(['laugh_1', 'laugh_2', 'laugh_3', 'laugh_4']) : kind === 'wiggle' ? `hello_${animal[king]}` : 'serie', { pan: pan(king), rate: kind === 'wiggle' ? 1.2 : 1 })
    if (kind === 'wiggle') for (const x of [.45, .9, 1.35]) sound.play('attrape', { delay: x, volume: .6, pan: pan(king), rate: 1.1 })
    sound.play('rires', { delay: .6, volume: .45 }); sound.play(`whimper_${animal[other(king)]}`, { delay: 1.5, volume: .7, pan: pan(other(king)) })
  }
  // Trois moqueries avec le son, puis en silence : drôle, pas lassant
  function plan() { clearInterval(tauntTimer); tauntTimer = window.setInterval(() => tease(taunts < 3), 3600) }
  function taunt() { // le bouton du gagnant : vu aussi chez l'autre
    const now = performance.now()
    if (now - lastTaunt < 2700) return
    lastTaunt = now
    const kind = TAUNTS[taunts % 3]
    tease(true, kind); plan(); link.send('taunt', { id, kind })
  }

  // ----- Messages de l'autre : seulement de l'affichage -----
  const unlisten = link.listen((event, p) => {
    if (dead || p.id !== id) return
    if (event === 'bomb' && typeof p.q === 'string' && typeof p.answer === 'string' && Array.isArray(p.choices) && p.choices.length <= 4 && p.choices.every(c => typeof c === 'string')) {
      if (theirs?.turn === p.turn) return
      theirs = { turn: Number(p.turn), q: { text: p.q, choices: p.choices as string[], reverse: false }, answer: p.answer }
      if (turn?.who === 'them' && turn.n === theirs.turn) { turn.answer = theirs.answer; patch({ q: theirs.q }) }
    } else if (event === 'pick' && turn?.who === 'them' && turn.n === p.turn && (typeof p.pick === 'string' || p.pick === null)) {
      turn.answered = true
      patch({ picked: p.pick, right: p.pick === turn.answer ? turn.answer : null })
      if (p.pick !== null && p.pick !== turn.answer) suspense('them', turn.n)
    } else if (event === 'bomb_turn') {
      const d = p.state as Duel | undefined
      if (d?.id === id && Number.isInteger(d.bomb?.turn)) apply(mirror(d) as Duel) // tout de suite ; la relecture de chaque seconde confirme
    } else if (event === 'taunt' && shown?.result === 'lose' && performance.now() - lastTaunt > 2500) {
      heard++; lastTaunt = performance.now(); tease(true, String(p.kind)); plan()
    }
  })

  // ----- À chaque image : la mèche, à l'heure du serveur -----
  let tic = 0, tac = 0, beat = .4, spit = 0, before = performance.now(), secShown = ''
  function tick() {
    frame = requestAnimationFrame(tick)
    const now = performance.now(), dt = Math.min(.1, (now - before) / 1000)
    before = now
    const b = shown?.bomb
    if (!turn) { if (b && shown!.status === 'live' && !hushedAt) sound.mix({ waiting: b.turn === 1, lit: false }); return }
    const total = (turn.ends - turn.starts) / 1000, left = Math.min(total, Math.max(0, (turn.ends - clock.now()) / 1000))
    if (turn.answered) return // sa réponse est partie : tout se fige jusqu'au verdict
    const d = Math.min(1, Math.max(0, 1 - left / Math.min(9, total * .9))), who = turn.who
    dom.rope.style.transform = `translateX(${left * 10 - 100}%)`; dom.rope.style.opacity = left > 0 ? '1' : '0'
    const sec = String(Math.ceil(left)); if (sec !== secShown) dom.sec.textContent = secShown = sec
    dom.fuse.classList.toggle(s.hot, left <= 5)
    danger(d); scene.burn(d, left / total); sound.mix({ danger: d, side: side(who), lit: left > 0 })
    if (left > 0) {
      if ((spit -= dt) <= 0) { spit = .07 - .045 * d; fx.burst(...(centerOf(dom.spark) as [number, number]), { n: 1 + Math.round(3 * d), v: [60, 200 + 160 * d], vie: [.2, .5], angle: -.6, ouvre: 1.4 }) }
      if ((tic -= dt) <= 0) { sound.play('tic', { volume: .35 + .55 * d, rate: tac ? .82 : 1, pan: pan(who) }); tac ^= 1; tic = tickEvery(left) }
      if (left < 6 && (beat -= dt) <= 0) { sound.play('coeur', { volume: .5 + .8 * d }); beat = .42 + .5 * (left / 6) }
    } else if (who === 'me') answer(null)
  }

  // ----- Départ -----
  holdMusic(true); preloadBombSound()
  if (duel.received_at) clock.sample(Date.parse(duel.server_now), duel.received_at - 600, duel.received_at) // repère grossier, en attendant mieux
  apply(duel); poll(); later(.7, poll)
  const every = window.setInterval(() => { if (!turn || turn.who === 'them' || turn.answered) poll() }, 1000)
  const onVisible = () => { if (!document.hidden) poll() }
  document.addEventListener('visibilitychange', onVisible)
  frame = requestAnimationFrame(tick)

  return {
    answer, taunt,
    async quit() { try { const d = await link.quit(); link.send('bomb_turn', { id, state: d }); apply(d) } catch { poll() } },
    stats: () => ({ scene: scene.stats(), turn, shown, heard }), // développement (tools/duel_local.py)
    dispose() {
      dead = true; cancelAnimationFrame(frame); clearInterval(every); clearInterval(tauntTimer); cut(); unlisten()
      document.removeEventListener('visibilitychange', onVisible)
      sound.stop(); fx.dispose(); scene.dispose(); holdMusic(false)
    },
  }
}

// ---------------- L'écran ----------------
const Lives = ({ n }: { n: number }) => <span className={s.lives} role="img" aria-label={`${n}`}>{Array.from({ length: LIVES }, (_, k) => <i key={k} className={cx(k >= n && s.lost)} />)}</span>

export function BombGame(props: Props) {
  const { t } = useApp()
  const { duel, me, them, giftOf, onBack, onRematch } = props
  const root = useRef<HTMLDivElement>(null)
  const game = useRef<ReturnType<typeof engine> | null>(null)
  const [quitting, setQuitting] = useState(false)
  useRetour(true, () => { if (ui.end) onBack(); else setQuitting(true) }, ECRAN) // jamais une sortie directe : la mise est en jeu
  const [ui, setUi] = useState<Ui>({ active: null, lives: [duel.my_score, duel.their_score], q: null, label: '', note: '', picked: null, right: null, end: null })

  useEffect(() => {
    const el = root.current!, find = (c: string) => el.querySelector<HTMLElement>(`.${c}`)!
    const g = engine({ root: el, stage: find(s.stage), veil: find(s.veil), red: find(s.red), rope: find(s.rope), spark: find(s.spark), fuse: find(s.fuse), sec: find(s.sec) },
      props, t, p => setUi(u => ({ ...u, ...p })))
    game.current = g
    if (import.meta.env.DEV) (window as unknown as { __bomb: unknown }).__bomb = g
    return () => { g.dispose(); game.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const mine = ui.active === 'me', { end } = ui, won = end?.result === 'win', gift = end && giftOf?.(end)
  return (
    <Screen className={s.screen}>
      <div ref={root} className={cx(s.root, end && s.over)}>
        <div className={s.players}>
          <div className={cx(s.player, mine && s.active)}><span>{me.name}</span><Lives n={ui.lives[0]} /></div>
          {!end && <button type="button" className={s.quit} aria-label={t.quit} onClick={() => setQuitting(true)}><X size={20} strokeWidth={2.75} /></button>}
          <div className={cx(s.player, s.theirs, ui.active === 'them' && s.active)}><Lives n={ui.lives[1]} /><span>{them.name}</span></div>
        </div>
        <div className={s.stage}>
          <div className={s.veil} /><div className={s.soot} /><div className={s.flash} />
          <div className={s.streak} /><div className={s.boom} />
          <div className={s.note} aria-live="polite">{ui.note && <b>{ui.note}</b>}</div>
        </div>
        <div className={s.panel}>
          <div className={s.fuse}><div className={s.track}><div className={s.slot}><div className={s.rope}><i className={s.spark} /></div></div></div><div className={s.sec} role="timer" /></div>
          {!end && (
            <div className={cx(s.card, !mine && s.watching)}>
              <p className={s.label}>{ui.label}</p>
              <p className={s.question}>{ui.q?.text}</p>
              <div className={s.choices}>
                {ui.q?.choices.map(c => (
                  <button
                    key={c} type="button" disabled={!mine || ui.picked !== null || ui.right !== null} data-pick={c === ui.picked && c === ui.right ? 'yes' : undefined}
                    className={cx(c === ui.right && s.right, c === ui.picked && c !== ui.right && s.wrong)}
                    onPointerDown={() => game.current?.answer(c)} onClick={() => game.current?.answer(c)}
                  >{c}</button>
                ))}
              </div>
            </div>
          )}
          {end && (
            <div className={s.end}>
              <h1>{won ? t.bombWin : end.result === 'lose' ? t.bombLose(them.name) : t.bombDraw}</h1>
              <p>{end.result === 'draw' || !end.result ? t.bombRefund : end.bomb?.last === 'quit' && won ? t.bombGaveUp(them.name) : null}</p>
              {end.result !== 'draw' && <span className={s.gain}><CoinIcon size={16} /> {won ? `+${2 * end.stake}` : `−${end.stake}`}</span>}
              {gift && <p className={s.gift}>{gift}</p>}
              <div className={s.actions}>
                {won && <Button variant="accent" onClick={() => game.current?.taunt()}>{t.bombTaunt}</Button>}
                {onRematch && <Button onClick={onRematch}>{t.rematch}</Button>}
                <Button variant="secondary" onClick={onBack}>{t.back}</Button>
              </div>
            </div>
          )}
        </div>
        <div className={s.red} aria-hidden><i /></div>
      </div>
      <Sheet open={quitting && !end} onClose={() => setQuitting(false)} label={t.bombQuitTitle}>
        <div className={sheetStyles.form}>
          <p className={sheetStyles.title}>{t.bombQuitTitle}</p>
          <p className={sheetStyles.text}>{t.bombQuitText(them.name)}</p>
          <Button variant="danger" onClick={() => { setQuitting(false); game.current?.quit() }}>{t.bombQuitOk}</Button>
          <Button variant="ghost" onClick={() => setQuitting(false)}>{t.bombStay}</Button>
        </div>
      </Sheet>
    </Screen>
  )
}
