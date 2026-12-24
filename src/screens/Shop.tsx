// Boutique : on dépense les pièces gagnées en apprenant. Prix et déblocage viennent du serveur
// (get_state → shop) ; noms et images de js/catalog.js. On y arrive depuis l'animal agrandi.
import { useState } from 'react'
import { Check, Lock, Sparkles } from 'lucide-react'
import { useApp, type ShopTab, type View } from '../app/context'
import { api } from '../lib/supabase'
import { ageOf, animalOf, eatsAs, myTenue } from '../lib/game'
import type { GameState, ShopItem } from '../lib/types'
import { CATALOG, CURE_KIT, FOOD, itemImage, itemName, seRange, shopStatus } from '../../js/catalog.js'
import { bascule, tenueDe } from '../../js/garde-robe.js'
import { gainDe, platsDe } from '../../js/plats.js'
import { playSfx } from '../../js/sfx.js'
import { precedente } from '../../js/nav.js'
import { CoinIcon, Screen, TopBar, cx } from '../components/ui'
import { Cabine } from '../components/Cabine'
import { FoodIcon } from '../components/FoodIcon'
import { PageHead } from './Games'
import s from './Shop.module.css'

const RARE_PRICE = 150 // objets des lieux : pas de rareté notée, le prix en décide
const rarityOf = (item: ShopItem) => (CATALOG as Record<string, { rarete?: number }>)[item.id]?.rarete ?? (item.price >= RARE_PRICE ? 2 : 0)
const slotOf = (id: string) => (CATALOG as Record<string, { slot?: string }>)[id]?.slot ?? null

// En dev, ?maladie=… : la trousse se voit dans la boutique même si la base n'a pas encore la migration 024
// (la vraie ligne, dès qu'elle existe, la remplace ; l'acheter avant échoue, sans rien débiter)
const DEV_KIT: ShopItem | null = import.meta.env.DEV && new URLSearchParams(location.search).has('maladie')
  ? { id: CURE_KIT, kind: 'care', price: 15, need_lessons: 0, max_qty: 3 } : null

interface Actions { buy: (id: string) => Promise<unknown>; use: (id: string, on: boolean) => Promise<unknown> }

function ItemButton({ item, name, st, act, short }: { item: ShopItem; name: string; st: GameState; act: Actions; short?: boolean }) {
  const { t } = useApp()
  const [busy, setBusy] = useState(false)
  const line = st.inventory?.find(i => i.id === item.id && i.qty > 0)
  const status = shopStatus(item, { coins: st.me!.coins, lessonsPassed: st.lessons_passed ?? 0, qty: line?.qty ?? 0 })
  const run = (p: Promise<unknown>) => { setBusy(true); void p.finally(() => setBusy(false)) }

  if (status === 'locked') {
    return <span className={cx(s.tag, s.locked)}><Lock size={14} strokeWidth={2.75} aria-hidden /> {t.unlockAfter(item.need_lessons)}</span>
  }
  // À moi : porté ou non, sorti ou rangé (base d'avant la 033 : simplement « À toi »)
  if (line && seRange(item.kind) && line.used !== undefined) {
    const wear = item.kind === 'wear' || item.kind === 'jewel'
    const label = line.used ? (wear ? t.wearOff : t.putAway) : wear ? t.wearOn : t.putOut
    return (
      <button className={cx(s.use, line.used && s.used)} disabled={busy} aria-pressed={line.used} aria-label={`${label} : ${name}`} onClick={() => run(act.use(item.id, !line.used))}>
        {line.used && <Check size={15} strokeWidth={3} aria-hidden />} {label}
      </button>
    )
  }
  if (status === 'full') {
    return <span className={cx(s.tag, s.owned)}><Check size={16} strokeWidth={3} aria-hidden /> {item.max_qty > 1 ? t.full : t.owned}</span>
  }
  return (
    <button className={s.buy} disabled={status === 'poor' || busy} aria-busy={busy || undefined} onClick={() => run(act.buy(item.id))}
      aria-label={`${t.buy} ${name} : ${item.price} ${t.coins}`}>
      {!short && t.buy} <span className={cx(s.price, short && s.priceOnly)}><CoinIcon size={13} /> {item.price}</span>
    </button>
  )
}

export function ShopScreen({ start = 'food' }: { start?: ShopTab }) {
  const { t, lang, state, view, setView, route, fail, toast } = useApp()
  const st = state!
  const act: Actions = {
    buy: id => api.buy(id).then(next => { playSfx('buy'); route(next); toast(t.bought(itemName(id, st.my_pet ? eatsAs(st.my_pet) : 'chat', lang))) }, fail),
    use: (id, on) => api.useItem(id, on).then(route, fail),
  }
  return <Shop st={st} act={act} first={start} onBack={() => setView(precedente(view) as View | null)} />
}

/** La boutique, sans rien savoir du serveur (design/apercu-garde-robe.html la montre sans compte). */
export function Shop({ st, act, onBack, first = 'food' }: { st: GameState; act: Actions; onBack: () => void; first?: ShopTab }) {
  const { t, lang } = useApp()
  const [tab, setTab] = useState<ShopTab>(first)
  // La cabine : on met et on enlève autant d'objets qu'on veut, achetés ou non, Habits et Bijoux ensemble.
  // null : rien d'essayé, on voit ce qu'il porte vraiment. vise : l'emplacement qu'on vient d'essayer (la vue s'en approche)
  const [essai, setEssai] = useState<string[] | null>(null)
  const [vise, setVise] = useState<string | null>(null)
  const all = st.shop ?? []
  // Les plats de son animal ; tant que la base n'a pas la migration 035, la portion ordinaire
  const plats = st.my_pet ? platsDe(animalOf(st.my_pet)) : []
  const foods = all.some(i => plats.includes(i.id)) ? plats : [FOOD]
  const items = (DEV_KIT && !all.some(i => i.id === CURE_KIT) ? [...all, DEV_KIT] : all).filter(i => i.kind === tab && (i.kind !== 'food' || foods.includes(i.id)))
  const rows = tab === 'food' || tab === 'care' // une ligne par objet, avec la réserve ; sinon une grille
  const species = st.my_pet?.species ?? 'chat'
  const eats = st.my_pet ? eatsAs(st.my_pet) : species
  const look = st.my_pet?.look ?? null
  const nameOf = (id: string) => itemName(id, eats, lang)
  const qtyOf = (id: string) => st.inventory?.find(i => i.id === id)?.qty ?? 0
  const has = (k: ShopTab) => (st.shop ?? []).some(i => i.kind === k)
  const tabs = ([['food', t.shopFood], ['toy', t.shopToys], ['decor', t.shopDecor], ['wear', t.shopWear], ['jewel', t.shopJewels], ['care', t.shopCare]] as [ShopTab, string][])
    .filter(([k]) => (k !== 'wear' && k !== 'jewel') || has(k))
  const wearing = tab === 'wear' || tab === 'jewel'
  const tenue = tenueDe(essai ?? myTenue(st), look)
  const essaie = (id: string, mettre?: boolean) => {
    const suite = bascule(tenue, id, mettre)
    setEssai(suite)
    setVise(suite.includes(id) ? slotOf(id) : null)
  }
  // Acheter, mettre ou enlever pour de vrai : la cabine suit, sans perdre le reste de l'essayage
  const suit = (id: string, on: boolean) => { if (essai && slotOf(id)) essaie(id, on) }
  const actions: Actions = { buy: id => act.buy(id).then(() => suit(id, true)), use: (id, on) => act.use(id, on).then(() => suit(id, on)) }

  return (
    <Screen className={cx(wearing && look && s.essayage)}>
      <TopBar coins={st.me!.coins} />
      <PageHead title={t.shop} onBack={onBack} />
      <div className={cx(s.tabs, tabs.length > 4 && s.tabs6)} role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={cx(s.tab, tab === k && s.tabOn)} onClick={() => { if (k === tab) return; playSfx('tap'); setTab(k) }}>
            {label}
          </button>
        ))}
      </div>
      {wearing && look && <Cabine look={look} age={ageOf(st.my_pet!)} tenue={tenue} slot={vise} />}
      {/* Seule la liste défile : titre, onglets et cabine restent en vue (key : un autre onglet repart du haut) */}
      <div key={tab} className={s.liste}>
      {!rows && !wearing && <p className={s.lessons}>{t.lessonsPassed(st.lessons_passed ?? 0)}</p>}

      {tab === 'care' && items.length === 0 && <p className={s.lessons}>{t.shopCareEmpty}</p>}
      {rows && items.map(item => (
        <div key={item.id} className={cx(s.card, s.foodCard)}>
          <span className={s.foodIcon}>
            {itemImage(item.id)
              ? <img src={`${import.meta.env.BASE_URL}${itemImage(item.id)}`} alt="" width={56} height={56} />
              : <FoodIcon eats={eats} />}
          </span>
          <span className={s.body}>
            <span className={s.name}>{nameOf(item.id)}</span>
            <span className={s.sub}>{item.kind === 'care' ? `${t.kitSub} · ${t.stock(qtyOf(item.id), item.max_qty)}` : `${t.foodGain(gainDe(item.id))} · ${qtyOf(item.id)} / ${item.max_qty}`}</span>
          </span>
          <ItemButton item={item} name={nameOf(item.id)} st={st} act={actions} short />
        </div>
      ))}

      {!rows && (
        <div className={cx(s.grid, (tab === 'decor' || wearing) && s.grid3, wearing && s.rail)}>
          {items.map(item => {
            const img = itemImage(item.id)
            const locked = (st.lessons_passed ?? 0) < item.need_lessons && !qtyOf(item.id)
            const photo = img && <img className={s.toyImg} src={`${import.meta.env.BASE_URL}${img}`} alt="" width={56} height={56} />
            return (
              <div key={item.id} className={cx(s.card, s.toyCard, locked && s.isLocked, wearing && tenue.includes(item.id) && s.trying)}>
                {rarityOf(item) >= 2 && <span className={cx(s.rare, s[`rare${rarityOf(item)}`])}><Sparkles size={13} strokeWidth={2.75} aria-hidden /> {t.rarity[rarityOf(item)]}</span>}
                {wearing
                  ? <button className={s.tryBtn} aria-label={t.tryOn(nameOf(item.id))} aria-pressed={tenue.includes(item.id)} onClick={() => essaie(item.id)}>{photo}</button>
                  : photo}
                <span className={cx(s.name, s.toyName)}>{nameOf(item.id)}</span>
                <ItemButton item={item} name={nameOf(item.id)} st={st} act={actions} short />
              </div>
            )
          })}
        </div>
      )}
      </div>
    </Screen>
  )
}
