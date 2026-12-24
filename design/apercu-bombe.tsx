// La Bombe sans compte : BombGame derrière un faux serveur. Voir apercu-bombe.html pour les options.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../src/styles/global.css'
import { AppProvider } from '../src/app/context'
import { Button, Screen, Spacer } from '../src/components/ui'
import { BombGame, type BombLink, type BombPlayer } from '../src/screens/Bomb'
import type { Duel } from '../src/lib/types'
import { createBombDeck, fuse, mirror } from '../js/bombe.js'
import { COMPAGNONS } from '../js/compagnons.js'
import { COURSES } from '../js/lessons.js'
import { visibleLessons } from '../js/course.js'
import { initSfx } from '../js/sfx.js'

initSfx()
const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d)
const DECALE = 7_000 // l'horloge du « serveur » n'est pas celle du téléphone
const wait = (ms: number) => new Promise(r => setTimeout(r, ms)), trip = () => wait(num('reseau', 60) * (.6 + .8 * Math.random()))
const mienne = q.has('lingala') ? 'lingala' : 'espagnol', sienne = q.has('lingala') ? 'espagnol' : 'lingala'
const tout = (c: 'lingala' | 'espagnol') => new Set<string>(visibleLessons(COURSES[c]).map((l: { id: string }) => l.id))
const now = () => Date.now() + DECALE, iso = (ms: number) => new Date(ms).toISOString()

function fauxServeur(onStat: (k: string) => void) {
  let ended = false
  const V = num('vies', 3), start = now() + num('depart', 8) * 1000
  const d = { id: 'essai', game: 'bomb' as const, status: 'live', stake: 10, challenger: true, my_score: V, their_score: V, created_at: iso(now()), starts_at: iso(start), ends_at: iso(start + 6e5), result: null as Duel['result'],
    bomb: { mine: q.has('moi1') || Math.random() < .5, turn: 1, starts: iso(start), ends: iso(start + fuse(V, 1) * 1000), passes: 0, last: null as 'ok' | 'wrong' | 'time' | 'quit' | null } }
  const lu = (): Duel => ({ ...structuredClone(d), server_now: iso(now()) })
  const close = (win: boolean) => { d.status = 'done'; d.result = win ? 'win' : 'lose'; ended = true }
  function next(ok: boolean, last: typeof d.bomb.last) {
    const mine = d.bomb.mine
    if (!ok) { if (mine) d.my_score--; else d.their_score-- }
    d.bomb.last = last; d.bomb.turn++
    if (!d.my_score || !d.their_score) { close(!d.their_score); return }
    if (ok) d.bomb.passes++
    d.bomb.mine = !mine
    const s = now() + (ok ? 700 : 4200)
    d.bomb.starts = iso(s); d.bomb.ends = iso(s + fuse(mine ? d.their_score : d.my_score, d.bomb.turn) * 1000)
  }
  const late = () => { if (!ended && now() > Date.parse(d.bomb.ends) + 2000) next(false, 'time') }
  function reply(who: boolean, turn: number, ok: boolean) {
    onStat(`rpc:${who ? 'moi' : 'autre'}`)
    if (ended || d.bomb.mine !== who || d.bomb.turn !== turn) return
    const tard = now() > Date.parse(d.bomb.ends) + 1500
    next(ok && !tard, tard ? 'time' : ok ? 'ok' : 'wrong')
  }
  // L'adversaire : il envoie sa question, réfléchit, répond, et prévient comme le ferait son téléphone
  const deck = createBombDeck(COURSES[sienne], tout(sienne)); let count = 0, played = 0
  let hear: ((e: string, p: Record<string, unknown>) => void) | null = null
  const tell = async (e: string, p: Record<string, unknown>) => { await trip(); if (Math.random() >= num('perte', 0)) hear?.(e, JSON.parse(JSON.stringify({ id: d.id, ...p }))) }
  const timer = setInterval(() => {
    if (ended || d.bomb.mine || played === d.bomb.turn || q.has('absent') || now() < Date.parse(d.bomb.starts)) return
    const turn = played = d.bomb.turn, x = deck.next(count++)!, secs = (Date.parse(d.bomb.ends) - now()) / 1000
    tell('bomb', { turn, q: x.question, choices: x.choices, answer: x.answer })
    const ok = !q.has('gagne') && Math.random() < .8
    setTimeout(async () => {
      if (ended) return
      const pick = ok ? x.answer : x.choices.find((c: string) => c !== x.answer)
      tell('pick', { turn, pick })
      await trip(); reply(false, turn, ok); tell('bomb_turn', { state: mirror(lu()) })
    }, Math.min(secs * .95, 1.4 + Math.random() * secs * .5) * 1000)
  }, 100)
  const link: BombLink = {
    async answer(turn, ok) { await trip(); reply(true, turn, ok); await trip(); return lu() },
    async state() { onStat('rpc:etat'); await trip(); late(); const r = lu(); await trip(); return r },
    async quit() { await trip(); d.my_score = 0; d.bomb.last = 'quit'; d.bomb.turn++; close(false); await trip(); return lu() },
    send: e => onStat(`msg:${e}`),
    listen(fn) { hear = fn; return () => { hear = null } },
  }
  return { duel: { ...lu(), received_at: Date.now() } as Duel, link, stop: () => clearInterval(timer), forfait() { d.their_score = 0; d.bomb.last = 'quit'; d.bomb.turn++; close(true); tell('bomb_turn', { state: mirror(lu()) }) }, nargue: () => tell('taunt', { kind: 'spin' }) }
}

const joueur = (name: string, look: string, age: number): BombPlayer => ({ name, look, species: COMPAGNONS[look].species, animal: COMPAGNONS[look].famille, age, tenue: q.get('tenue')?.split(',') ?? [] })
const stats: Record<string, number> = {}
function Page() {
  const [game, setGame] = useState<ReturnType<typeof fauxServeur> | null>(null)
  const go = () => { game?.stop(); const g = fauxServeur(k => { stats[k] = (stats[k] ?? 0) + 1 }); Object.assign(window, { __faux: g, __stats: stats }); setGame(g) }
  if (!game) return <Screen><Spacer /><h1 style={{ textAlign: 'center', color: 'var(--forest)' }}>La Bombe</h1><p style={{ textAlign: 'center' }}>Aperçu contre un adversaire simulé. Monte le son.</p><Button onClick={go}>Accepter le défi</Button><Spacer /></Screen>
  return <BombGame key={game.duel.created_at} duel={game.duel} link={game.link} me={joueur('Glady', q.get('moi') ?? 'renard-roux', num('age', 2 / 3))} them={joueur('Christina', q.get('autre') ?? 'chat-blanc', num('ageautre', 2 / 3))}
    course={COURSES[mienne]} passed={tout(mienne)} onBack={() => { game.stop(); setGame(null) }} onRematch={go} />
}
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>)

// ?auto=1 : touche les réponses comme un joueur
if (q.has('auto')) setInterval(() => {
  const e = (window as unknown as { __bomb?: { stats(): { turn: { who: string; answered: boolean; answer: string; n: number } | null } } }).__bomb?.stats().turn
  if (e?.who !== 'me' || e.answered || (window as unknown as { __vu?: number }).__vu === e.n) return
  Object.assign(window, { __vu: e.n })
  setTimeout(() => { const bs = [...document.querySelectorAll<HTMLButtonElement>('button:enabled')].filter(b => b.parentElement?.className.includes('choices')); const juste = !q.has('rate') && Math.random() < .8; (bs.find(b => (b.textContent === e.answer) === juste) ?? bs[0])?.click() }, 900 + Math.random() * 1500)
}, 100)
