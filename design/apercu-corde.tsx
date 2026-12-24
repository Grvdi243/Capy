// Le tir à la corde sans compte : RopeGame derrière un faux serveur. Voir apercu-corde.html pour les options.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../src/styles/global.css'
import { AppProvider } from '../src/app/context'
import { Button, Screen, Spacer } from '../src/components/ui'
import type { BombPlayer } from '../src/screens/Bomb'
import { RopeGame, type RopeLink } from '../src/screens/Rope'
import type { Duel } from '../src/lib/types'
import { COMPAGNONS } from '../js/compagnons.js'
import { COURSES } from '../js/lessons.js'
import { visibleLessons } from '../js/course.js'
import { initSfx } from '../js/sfx.js'
import { preloadRopeSound } from '../js/corde-son.js'

initSfx()
const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d)
const DECALE = 7_000 // l'horloge du « serveur » n'est pas celle du téléphone
const trip = () => new Promise(r => setTimeout(r, num('reseau', 60) * (.6 + .8 * Math.random())))
const langue = q.has('lingala') ? 'lingala' : q.has('anglais') ? 'anglais' : 'espagnol'
const now = () => Date.now() + DECALE, iso = (ms: number) => new Date(ms).toISOString()

function fauxServeur() {
  const start = now() + 5000, end = start + num('duree', 60) * 1000
  const d = { id: 'essai', game: 'tug' as const, status: 'live', stake: 10, challenger: true, my_score: 0, their_score: 0, created_at: iso(now()), starts_at: iso(start), ends_at: iso(end), result: null as Duel['result'] }
  const lu = (): Duel => ({ ...d, server_now: iso(now()) })
  let hear: ((e: string, p: Record<string, unknown>) => void) | null = null
  const tell = async (e: string, p: Record<string, unknown>) => { await trip(); hear?.(e, { id: d.id, ...p }) }
  let prochain = start + 4000
  const timer = setInterval(() => { // l'adversaire : une phrase juste toutes les 5 à 9 s
    if (now() < prochain || now() > end) return
    prochain = now() + (q.has('lent') ? 14000 : 4500 + Math.random() * 4500); d.their_score++; tell('point', { score: d.their_score })
  }, 100)
  const link: RopeLink = {
    async point() { await trip(); if (now() > end) throw new Error('fini'); d.my_score++; await trip(); return lu() },
    async finish() {
      await trip(); if (now() < end) return lu()
      const fin = q.get('fin'); if (fin === 'win') d.my_score = Math.max(d.my_score, d.their_score + 1); if (fin === 'lose') d.their_score = Math.max(d.their_score, d.my_score + 1); if (fin === 'draw') d.their_score = d.my_score
      d.status = 'done'; d.result = d.my_score === d.their_score ? 'draw' : d.my_score > d.their_score ? 'win' : 'lose'; return lu()
    },
    send: () => {}, listen(fn) { hear = fn; return () => { hear = null } },
  }
  return { duel: { ...lu(), received_at: Date.now() } as Duel, link, stop: () => clearInterval(timer), nargue: () => tell('taunt', { kind: 'spin' }) }
}

const joueur = (name: string, look: string, age: number): BombPlayer => ({ name, look, species: COMPAGNONS[look].species, animal: COMPAGNONS[look].famille, age, tenue: q.get('tenue')?.split(',') ?? [] })
function Page() {
  const [game, setGame] = useState<ReturnType<typeof fauxServeur> | null>(null)
  const go = () => { game?.stop(); preloadRopeSound(); const g = fauxServeur(); Object.assign(window, { __faux: g }); setGame(g) }
  if (!game) return <Screen><Spacer /><h1 style={{ textAlign: 'center', color: 'var(--forest)' }}>Tir à la corde</h1><p style={{ textAlign: 'center' }}>Aperçu contre un adversaire simulé. Monte le son.</p><Button onClick={go}>Accepter le défi</Button><Spacer /></Screen>
  return <RopeGame key={game.duel.created_at} duel={game.duel} link={game.link} me={joueur('Glady', q.get('moi') ?? 'renard-roux', num('age', 2 / 3))} them={joueur('Christina', q.get('autre') ?? 'chat-blanc', num('ageautre', 2 / 3))}
    course={COURSES[langue]} passed={new Set<string>(visibleLessons(COURSES[langue]).map((l: { id: string }) => l.id))} onBack={() => { game.stop(); setGame(null) }} onQuit={() => { game.stop(); setGame(null) }} onRematch={go} />
}
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>)

// ?auto=1 : pose les bonnes étiquettes comme un joueur
if (q.has('auto')) setInterval(() => {
  const voulu = (window as unknown as { __rope?: { stats(): { solution: string | null } } }).__rope?.stats().solution
  if (!voulu) return
  const ligne = document.querySelector('[class*=_line_]'), pose = [...(ligne?.querySelectorAll('button') ?? [])].map(b => b.textContent), mots = voulu.split(' '), reste = mots[pose.length]
  if (!reste) { [...document.querySelectorAll<HTMLButtonElement>('[class*=_check_] button')].find(b => !b.disabled)?.click(); return }
  [...document.querySelectorAll<HTMLButtonElement>('[class*=_pool_] button:enabled')].find(b => b.textContent === reste)?.click()
}, 420)
