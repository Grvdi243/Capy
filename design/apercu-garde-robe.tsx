// La garde-robe des compagnons sans compte (vrais composants : Shop, PetStage). Rien n'est envoyé : achats simulés, tout débloqué.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '../src/styles/global.css'
import { AppProvider } from '../src/app/context'
import { Screen } from '../src/components/ui'
import { PetStage } from '../src/components/PetStage'
import { Shop } from '../src/screens/Shop'
import { myOut, myTenue } from '../src/lib/game'
import type { GameState, ShopItem } from '../src/lib/types'
import { CATALOG, decorLayout, ownedToys } from '../js/catalog.js'
import { PRIX } from '../js/garde-robe.js'
import { COMPAGNONS } from '../js/compagnons.js'
import { initSfx, playSfx } from '../js/sfx.js'

initSfx()
type Entree = { kind: ShopItem['kind']; rarete?: number; look?: string; slot?: string; species: string | null }
const OBJETS = Object.entries(CATALOG) as [string, Entree][]
const q = new URLSearchParams(location.search)

function depart(look: string): GameState {
  const c = COMPAGNONS[look as keyof typeof COMPAGNONS]
  const mis = q.get('mis') === 'tout' ? OBJETS.filter(([, o]) => o.look === look).map(([id]) => id) : (q.get('mis')?.split(',').filter(Boolean) ?? []).map(n => `${look}-${n}`)
  return {
    me: { name: 'Essai', learning: 'espagnol', coins: 2000 }, lessons_passed: 9,
    my_pet: { species: c.species as 'chat', look, hunger: 90, love: 90, xp: 100, sick: false },
    inventory: mis.map(id => ({ id, qty: 1, used: true })),
    shop: OBJETS.filter(([, o]) => o.species === null || o.look === look).map(([id, o]) => ({ id, kind: o.kind, price: o.kind === 'food' ? 10 : o.kind === 'care' ? 15 : PRIX[o.kind][o.rarete ?? 0], need_lessons: 0, max_qty: o.kind === 'food' ? 10 : o.kind === 'care' ? 3 : 1 })).sort((a, b) => a.price - b.price),
  }
}
const slotDe = (id: string) => OBJETS.find(([k]) => k === id)?.[1].slot

function Page() {
  const [look, setLook] = useState(q.get('c') && q.get('c')! in COMPAGNONS ? q.get('c')! : 'chat-blanc')
  const [st, setSt] = useState(() => depart(look))
  const [chez, setChez] = useState(q.get('vue') === 'chez')
  const change = (l: string) => { setLook(l); setSt(depart(l)) }
  // Mêmes règles que le serveur (031) : un seul objet par emplacement
  const use = async (id: string, on: boolean) => setSt(s => ({ ...s, inventory: s.inventory!.map(i => (i.id === id ? { ...i, used: on } : on && slotDe(id) && slotDe(i.id) === slotDe(id) ? { ...i, used: false } : i)) }))
  const buy = async (id: string) => {
    playSfx('buy')
    setSt(s => ({ ...s, me: { ...s.me!, coins: s.me!.coins - s.shop!.find(i => i.id === id)!.price }, inventory: [...s.inventory!.filter(i => i.id !== id), { id, qty: (s.inventory!.find(i => i.id === id)?.qty ?? 0) + 1, used: true }] }))
    await use(id, true)
  }
  const barre = (
    <div style={{ height: 56, display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center' }}>
      <select aria-label="Compagnon" value={look} onChange={e => change(e.target.value)} style={{ font: 'inherit', fontWeight: 800, padding: '6px 8px', border: 'var(--border)', borderRadius: 'var(--radius-s)', background: 'var(--card)' }}>
        {Object.values(COMPAGNONS).map(c => <option key={c.look} value={c.look}>{c.fr}</option>)}
      </select>
      <button onClick={() => setChez(c => !c)} style={{ font: 'inherit', fontWeight: 800, padding: '6px 14px', border: 'var(--border)', borderRadius: 'var(--radius-s)', background: 'var(--sun)' }}>{chez ? 'La boutique' : 'Voir chez lui'}</button>
    </div>
  )
  const p = st.my_pet!
  if (chez) return (
    <>
      {barre}
      <Screen>
        <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <PetStage key={look} className="chez" species={p.species} look={look} mood={p} zoom={1.2} shiftUp={-0.07} roam onStroke={() => {}} toys={ownedToys(myOut(st).map(i => i.id), p.species)} decor={decorLayout(myOut(st), p.species)} tenue={myTenue(st)} nightAt={() => q.get('nuit') === '1'} />
        </div>
      </Screen>
    </>
  )
  return (
    <>
      {barre}
      <Shop key={look} st={st} act={{ buy, use }} onBack={() => setChez(true)} first={(q.get('onglet') as 'wear') ?? 'wear'} />
    </>
  )
}
const style = document.createElement('style')
style.textContent = 'main { height: calc(100dvh - 56px) !important; } .chez { flex: 1; height: auto !important; }'
document.head.append(style)
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>)
