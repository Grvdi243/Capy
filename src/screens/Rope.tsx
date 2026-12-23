// Le tir à la corde : l'écran de jeu. 60 s de phrases à reconstruire, un point = un coup de corde ; les points sont comptés par le serveur.
// L'écran ne connaît que RopeLink : la vraie partie (Duel.tsx) ou l'aperçu sans compte (design/apercu-corde.tsx).
// Le déroulé (engine) vit hors de React : ce qui bouge à chaque image écrit directement dans le DOM.
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useApp } from '../app/context'
import type { Texts } from '../lib/i18n'
import type { Duel } from '../lib/types'
import { useRetour } from '../lib/retour'
import { makeTiles, tileWords } from '../../js/course.js'
import { createDeck, duelPool, tugPosition } from '../../js/duel.js'
import { createRopeScene, SPLASH } from '../../js/corde-scene.js'
import { createRopeSound, preloadRopeSound } from '../../js/corde-son.js'
import { createFx, PARTY } from '../../js/fx.js'
import { holdMusic } from '../../js/music.js'
import { ECRAN } from '../../js/retour.js'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, Screen, cx } from '../components/ui'
import { Sheet, sheetStyles } from '../components/Sheet'
import { Tiles, type TileItem } from '../components/Tiles'
import type { BombPlayer } from './Bomb'
import s from './Rope.module.css'

export interface RopeLink {
  point(): Promise<Duel>
  finish(): Promise<Duel>
  send(event: string, payload: Record<string, unknown>): void
  listen(fn: (event: string, payload: Record<string, unknown>) => void): () => void
}
interface Props {
  duel: Duel; link: RopeLink; me: BombPlayer; them: BombPlayer
  course: Parameters<typeof duelPool>[0]; passed: Set<string>
  giftOf?: (d: Duel) => string | null | undefined
  onOver?: () => void             // le temps est écoulé : ne plus jamais revenir dans cette partie
  onEnd?: (d: Duel) => void       // le résultat est connu
  onError?: (e: unknown) => void
  onQuit: () => void
  onBack: () => void
  onRematch?: () => void
}

type Who = 'me' | 'them'
interface Entry { n: number; item: TileItem; words: string[] }
interface Ui { count: number; scores: [number, number]; entry: Entry | null; locked: boolean; note: string; end: Duel | null; late: boolean; over: boolean }
const TAUNTS = ['laugh', 'wiggle', 'spin'] as const
const wait = (sec: number) => new Promise<void>(r => setTimeout(r, sec * 1000))
const MUD = `${import.meta.env.BASE_URL}duel/boue.webp`
const LAST = 10 // les dernières secondes : tambours, vue plus proche, chrono rouge

// Éclaboussures sur l'écran (public/duel/boue.webp : quatre taches, tools/kermesse/boue.py) : place, taille, laquelle, retard
const SPLATS = [[-8, -6, 190, 0, 0], [64, 2, 170, 2, .05], [24, 26, 120, 1, .1], [72, 34, 210, 3, .02], [-12, 42, 170, 2, .08], [34, 58, 150, 0, .04], [70, 68, 160, 1, .09], [6, 72, 130, 3, .03], [44, -9, 110, 3, .07]]
interface Dom { stage: HTMLElement; time: HTMLElement; edge: HTMLElement; root: HTMLElement }

// ---------------- Le déroulé d'une partie ----------------
function engine(dom: Dom, props: Props, t: Texts, patch: (p: Partial<Ui>) => void) {
  const { duel, link, me, them } = props, id = duel.id
  // Horloge du serveur : décalage téléphone / serveur mesuré à la réception
  const offset = Date.parse(duel.server_now) - (duel.received_at ?? Date.now()), starts = Date.parse(duel.starts_at!), ends = Date.parse(duel.ends_at!)
  const now = () => Date.now() + offset
  const scene = createRopeScene(dom.stage, { mine: me, theirs: them }), sound = createRopeSound(), fx = createFx(), deck = createDeck(duelPool(props.course, props.passed))
  const score = { me: duel.my_score, them: duel.their_score }, series = { who: null as Who | null, n: 0 }
  let dead = false, phase: 'count' | 'play' | 'over' = 'count', result: Duel['result'] = null, asked = 0, solution: string | null = null, joy = 0, effort = 0, shownSec = '', beat = 0, taunts = 0, lastTaunt = 0, tauntTimer = 0, frame = 0, before = performance.now()
  const timers = new Set<number>()
  const later = (sec: number, fn: () => void) => { const k = window.setTimeout(() => { timers.delete(k); if (!dead) fn() }, sec * 1000); timers.add(k) }
  const replay = (el: Element | null, cls: string) => { if (!el) return; el.classList.remove(cls); void (el as HTMLElement).offsetWidth; el.classList.add(cls) }
  const pop = (cls: string, text: string) => { const el = dom.stage.querySelector(`.${cls}`); if (el) { el.textContent = text; replay(el, s.go) } }
  const lead = () => (tugPosition(score.me, score.them) - 50) / 45 // 50 % = égalité → 0
  const animal = (w: Who) => (w === 'me' ? me : them).animal

  function show() { patch({ scores: [score.me, score.them] }); scene.lead(lead()) }
  function pull(who: Who) {
    joy = effort = 1; scene.pull(who); sound.pull(who, { mine: animal(who), other: animal(who === 'me' ? 'them' : 'me') })
    series.n = series.who === who ? series.n + 1 : 1; series.who = who
    if (series.n > 2) pop(s.streak, t.bombStreak(series.n))
    const at = scene.where()
    if (who === 'me') { replay(dom.root, s.bump); if (at) fx.burst(at[0], at[1], { n: 26, forme: 'confetti', couleurs: PARTY, v: [140, 520], vie: [.5, 1.1], t: [3, 6], poids: 900, ouvre: 1.3 }) }
  }
  function next() {
    const e = deck.next() as { item: TileItem; items: TileItem[] } | null
    solution = e ? tileWords(e.item.t).join(' ') : null
    if (e) patch({ entry: { n: ++asked, item: e.item, words: makeTiles(e.item, e.items) }, locked: false }) // rien : aucune leçon visible
  }

  async function answer(ok: boolean) {
    if (phase !== 'play') return
    solution = null; patch({ locked: true })
    // 1 s après une bonne réponse (le serveur accepte au plus un point par seconde), 1,5 s après une erreur
    later(ok ? 1 : 1.5, () => { if (phase === 'play') next() })
    if (!ok) { playSfx('bad', { volume: .6 }); return }
    playSfx('good', { volume: .7 })
    score.me++; pull('me'); show() // affichage immédiat ; le serveur fait foi
    try {
      const d = await link.point()
      link.send('point', { id, score: d.my_score })
      if (dead || phase !== 'play') return
      if (d.their_score > score.them) pull('them')
      score.me = d.my_score; score.them = Math.max(score.them, d.their_score); show()
    } catch (e) { if (!dead && phase === 'play') props.onError?.(e) } // après la fin, le refus est normal
  }

  // ----- Le coup de sifflet final, le verdict du serveur, puis le plongeon -----
  async function over() {
    phase = 'over'; props.onOver?.(); sound.whistle(); scene.tension(0); dom.edge.style.opacity = '0'
    patch({ locked: true, entry: null, over: true, note: t.duelFinishing })
    let d: Duel | null = null
    // L'horloge du téléphone peut avoir un peu d'avance : on réessaie quelques secondes
    for (let k = 0; k < 6 && !dead; k++) {
      try { d = await link.finish() } catch (e) { props.onError?.(e); break }
      if (d.status === 'done') break
      await wait(1)
    }
    if (dead) return
    if (d?.status !== 'done' || !d.result) { patch({ note: '', late: true }); return }
    verdict(d)
  }
  function verdict(d: Duel) {
    result = d.result; score.me = d.my_score; score.them = d.their_score
    props.onEnd?.(d); patch({ note: '', scores: [score.me, score.them] })
    scene.finish(d.result!); sound.finish(d.result, SPLASH, { loser: d.result === 'draw' ? null : animal(d.result === 'win' ? 'them' : 'me') })
    if (d.result === 'draw') { later(1.2, () => patch({ end: d })); return }
    const won = d.result === 'win'
    later(SPLASH, () => {
      pop(s.boom, t.ropeSplash); replay(dom.root, s.shake); replay(dom.root.querySelector(`.${s.splats}`), won ? s.few : s.many); navigator.vibrate?.(won ? 60 : [90, 40, 220])
      if (won) for (let k = 0; k < 6; k++) later(.5 + k * .33, () => fx.burst(k % 2 ? innerWidth : 0, innerHeight * .5, { n: 45, forme: 'confetti', couleurs: PARTY, v: [380, 980], vie: [1.6, 3], t: [4, 8], poids: 620, angle: k % 2 ? -2.1 : -1.05, ouvre: .45 }))
    })
    later(SPLASH + 2, () => { patch({ end: d }); tease(true); plan() })
  }

  // ----- Le gagnant se moque : trois fois avec le son, puis en silence (drôle, pas lassant) -----
  function tease(loud: boolean, kind: string = TAUNTS[taunts % 3]) {
    if (dead || !result || result === 'draw') return
    taunts++; scene.taunt(kind); if (loud) sound.tease(kind, { king: animal(result === 'win' ? 'me' : 'them'), loser: animal(result === 'win' ? 'them' : 'me'), side: result === 'win' ? -1 : 1 })
  }
  function plan() { clearInterval(tauntTimer); tauntTimer = window.setInterval(() => tease(taunts < 3), 3600) }
  function taunt() { // le bouton du gagnant : vu aussi chez l'autre
    const at = performance.now(); if (at - lastTaunt < 2700) return
    lastTaunt = at; const kind = TAUNTS[taunts % 3]; tease(true, kind); plan(); link.send('taunt', { id, kind })
  }

  const unlisten = link.listen((event, p) => {
    if (dead || p.id !== id) return
    if (event === 'point' && phase === 'play') { const n = Number(p.score); if (n > score.them) { score.them = n; pull('them'); show() } }
    else if (event === 'taunt' && result === 'lose' && performance.now() - lastTaunt > 2500) { lastTaunt = performance.now(); tease(true, String(p.kind)); plan() }
  })

  function tick() {
    frame = requestAnimationFrame(tick)
    const at = performance.now(), dt = Math.min(.1, (at - before) / 1000); before = at
    joy = Math.max(0, joy - .6 * dt); effort = Math.max(0, effort - 1.2 * dt)
    const n = now(), left = Math.max(0, (ends - n) / 1000)
    if (phase === 'count') {
      const c = Math.max(0, Math.ceil((starts - n) / 1000)), sec = String(c)
      if (c && c <= 3 && sec !== shownSec) { shownSec = sec; patch({ count: c }); playSfx('count') }
      if (!c) { phase = 'play'; shownSec = ''; patch({ count: 0 }); if (left > 0) { pop(s.boom, t.ropeGo); scene.start(); sound.start(); next() } }
    } else if (phase === 'play') {
      const sec = String(Math.ceil(left)), hot = left <= LAST
      if (sec !== shownSec) {
        shownSec = sec; dom.time.textContent = t.timeLeft(Number(sec)); dom.time.classList.toggle(s.hot, hot)
        if (Number(sec) === LAST) { patch({ note: t.ropeLast }); later(1.8, () => { if (phase === 'play') patch({ note: '' }) }) }
        if (left <= 5 && left > 0) playSfx('count', { rate: 1 + (5 - left) * .06 })
      }
      const k = hot ? 1 - left / LAST : 0; scene.tension(k); dom.edge.style.opacity = String(k) // jamais sur un parent : la page entière se redessinerait
      if (hot && (beat -= dt) <= 0) { beat = .5 + .04 * left; replay(dom.time, s.beat) }
      if (!left) over()
    }
    sound.mix({ left: phase === 'play' ? left : null, joie: joy, effort, lead: lead(), fini: phase === 'over' })
  }

  holdMusic(true); preloadRopeSound(); show(); frame = requestAnimationFrame(tick)
  return {
    answer, taunt,
    stats: () => ({ scene: scene.stats(), phase, score: { ...score }, result, taunts, solution }), // développement (tools/duel_local.py)
    dispose() { dead = true; cancelAnimationFrame(frame); clearInterval(tauntTimer); timers.forEach(clearTimeout); unlisten(); sound.stop(); fx.dispose(); scene.dispose(); holdMusic(false) },
  }
}

// ---------------- L'écran ----------------
export function RopeGame(props: Props) {
  const { t } = useApp(), { duel, me, them, giftOf, onBack, onQuit, onRematch } = props
  const root = useRef<HTMLDivElement>(null), game = useRef<ReturnType<typeof engine> | null>(null)
  const [quitting, setQuitting] = useState(false)
  useRetour(true, () => { if (ui.over) onBack(); else setQuitting(true) }, ECRAN) // jamais une sortie directe : la mise est en jeu
  const [ui, setUi] = useState<Ui>({ count: 0, scores: [duel.my_score, duel.their_score], entry: null, locked: true, note: '', end: null, late: false, over: false })

  useEffect(() => {
    const el = root.current!, find = (c: string) => el.querySelector<HTMLElement>(`.${c}`)!
    const g = engine({ root: el, stage: find(s.stage), time: find(s.time), edge: find(s.edge) }, props, t, p => setUi(u => ({ ...u, ...p })))
    game.current = g
    if (import.meta.env.DEV) (window as unknown as { __rope: unknown }).__rope = g
    return () => { g.dispose(); game.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const { end, entry } = ui, won = end?.result === 'win', gift = end && giftOf?.(end)
  return (
    <Screen className={s.screen}>
      <div ref={root} className={s.root}>
        <div className={s.players}>
          <div className={s.player}><span>{me.name}</span><b>{ui.scores[0]}</b></div>
          <span className={s.time} role="timer">{t.timeLeft(60)}</span>
          <div className={cx(s.player, s.theirs)}><b>{ui.scores[1]}</b><span>{them.name}</span></div>
        </div>
        {!ui.over && <button type="button" className={s.quit} aria-label={t.quit} onClick={() => setQuitting(true)}><X size={18} strokeWidth={2.75} /></button>}
        <div className={s.stage}>
          <div className={s.streak} /><div className={s.boom} />
          {ui.count > 0 && <div key={ui.count} className={s.count}>{ui.count}</div>}
          <div className={s.note} aria-live="polite">{ui.note && <b>{ui.note}</b>}</div>
        </div>
        <div className={cx(s.panel, ui.over && !end && !ui.late && s.wide, (end || ui.late) && s.done)}>
          {!entry && !ui.over && <div className={s.end}><p className={s.prompt}>{t.ropeReady}</p><span className={s.gain}><CoinIcon size={16} /> {t.potWin(2 * duel.stake)}</span></div>}
          {entry && (
            <div key={entry.n} className={s.card}>
              <p className={s.label}>{t.build}</p>
              <p className={s.prompt}>{entry.item.tr}</p>
              <Tiles item={entry.item} words={entry.words} locked={ui.locked} onAnswer={ok => game.current?.answer(ok)} />
            </div>
          )}
          {ui.late && <div className={s.end}><p>{t.duelLater}</p><Button onClick={onBack}>{t.back}</Button></div>}
          {end && (
            <div className={s.end}>
              <h1>{won ? t.bombWin : end.result === 'lose' ? t.bombLose(them.name) : t.duelResult.draw}</h1>
              {end.result === 'draw' ? <p>{t.bombRefund}</p> : <span className={s.gain}><CoinIcon size={16} /> {won ? `+${2 * end.stake}` : `−${end.stake}`}</span>}
              {gift && <p className={s.gift}>{gift}</p>}
              <div className={s.actions}>
                {won && <Button variant="accent" onClick={() => game.current?.taunt()}>{t.bombTaunt}</Button>}
                {onRematch && <Button onClick={onRematch}>{t.rematch}</Button>}
                <Button variant="secondary" onClick={onBack}>{t.back}</Button>
              </div>
            </div>
          )}
        </div>
        <div className={s.edge} aria-hidden />
        <div className={s.splats} aria-hidden>
          {SPLATS.map(([x, y, size, which, delay], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: size, backgroundImage: `url(${MUD})`, backgroundPositionX: `${which * 100 / 3}%`, animationDelay: `${delay}s`, scale: i % 2 ? '-1 1' : undefined }} />)}
        </div>
      </div>
      <Sheet open={quitting && !ui.over} onClose={() => setQuitting(false)} label={t.ropeQuitTitle}>
        <div className={sheetStyles.form}>
          <p className={sheetStyles.title}>{t.ropeQuitTitle}</p>
          <p className={sheetStyles.text}>{t.ropeQuitText}</p>
          <Button variant="danger" onClick={onQuit}>{t.ropeQuitOk}</Button>
          <Button variant="ghost" onClick={() => setQuitting(false)}>{t.bombStay}</Button>
        </div>
      </Sheet>
    </Screen>
  )
}
