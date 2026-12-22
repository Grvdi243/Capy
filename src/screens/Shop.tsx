// Boutique : on dépense les pièces gagnées en apprenant. Prix et déblocage viennent du serveur
// (get_state → shop) ; noms et images de js/catalog.js. On y arrive depuis l'animal agrandi.
import { useState } from 'react'
import { Check, Lock, Sparkles } from 'lucide-react'
import { useApp, type ShopTab } from '../app/context'
import { api } from '../lib/supabase'
import { animalOf, eatsAs } from '../lib/game'
import type { ShopItem } from '../lib/types'
import { CURE_KIT, FOOD, itemImage, itemName, shopStatus } from '../../js/catalog.js'
import { gainDe, platsDe } from '../../js/plats.js'
import { playSfx } from '../../js/sfx.js'
import { CoinIcon, Screen, TopBar, cx } from '../components/ui'
import { FoodIcon } from '../components/FoodIcon'
import { PageHead } from './Games'
import s from './Shop.module.css'

const RARE_PRICE = 300

// En dev, ?maladie=… : la trousse se voit dans la boutique même si la base n'a pas encore la migration 024
// (la vraie ligne, dès qu'elle existe, la remplace ; l'acheter avant échoue, sans rien débiter)
const DEV_KIT: ShopItem | null = import.meta.env.DEV && new URLSearchParams(location.search).has('maladie')
  ? { id: CURE_KIT, kind: 'care', price: 15, need_lessons: 0, max_qty: 3 } : null

function BuyButton({ item, name, short }: { item: ShopItem; name: string; short?: boolean }) {
  const { t, state, route, fail, toast } = useApp()
  const [busy, setBusy] = useState(false)
  const st = state!
  const qty = st.inventory?.find(i => i.id === item.id)?.qty ?? 0
  const status = shopStatus(item, { coins: st.me!.coins, lessonsPassed: st.lessons_passed ?? 0, qty })

  if (status === 'locked') {
    return <span className={cx(s.tag, s.locked)}><Lock size={14} strokeWidth={2.75} aria-hidden /> {t.unlockAfter(item.need_lessons)}</span>
  }
  if (status === 'full') {
    return <span className={cx(s.tag, s.owned)}><Check size={16} strokeWidth={3} aria-hidden /> {item.max_qty > 1 ? t.full : t.owned}</span>
  }
  const buy = () => {
    setBusy(true)
    api.buy(item.id)
      .then(next => { playSfx('buy'); route(next); toast(t.bought(name)) }, fail)
      .finally(() => setBusy(false))
  }
  return (
    <button className={s.buy} disabled={status === 'poor' || busy} aria-busy={busy || undefined} onClick={buy}
      aria-label={`${t.buy} ${name} : ${item.price} ${t.coins}`}>
      {!short && t.buy} <span className={cx(s.price, short && s.priceOnly)}><CoinIcon size={13} /> {item.price}</span>
    </button>
  )
}

export function ShopScreen({ start = 'food' }: { start?: ShopTab }) {
  const { t, lang, state, view, setView } = useApp()
  const [tab, setTab] = useState<ShopTab>(start)
  const st = state!
  const all = st.shop ?? []
  // Les plats de son animal ; tant que la base n'a pas la migration 035, la portion ordinaire
  const plats = st.my_pet ? platsDe(animalOf(st.my_pet)) : []
  const foods = all.some(i => plats.includes(i.id)) ? plats : [FOOD]
  const items = (DEV_KIT && !all.some(i => i.id === CURE_KIT) ? [...all, DEV_KIT] : all).filter(i => i.kind === tab && (i.kind !== 'food' || foods.includes(i.id)))
  const rows = tab === 'food' || tab === 'care' // une ligne par objet, avec la réserve ; sinon une grille
  const species = st.my_pet?.species ?? 'chat'
  const eats = st.my_pet ? eatsAs(st.my_pet) : species
  const nameOf = (id: string) => itemName(id, eats, lang)
  const qtyOf = (id: string) => st.inventory?.find(i => i.id === id)?.qty ?? 0
  const tabs: [ShopTab, string][] = [['food', t.shopFood], ['toy', t.shopToys], ['decor', t.shopDecor], ['care', t.shopCare]]

  return (
    <Screen>
      <TopBar coins={st.me!.coins} />
      <PageHead title={t.shop} onBack={() => setView(view?.kind === 'shop' && view.from ? { kind: view.from } : null)} />
      <div className={s.tabs} role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={cx(s.tab, tab === k && s.tabOn)} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {!rows && <p className={s.lessons}>{t.lessonsPassed(st.lessons_passed ?? 0)}</p>}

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
          <BuyButton item={item} name={nameOf(item.id)} short={item.kind === 'food'} />
        </div>
      ))}

      {!rows && (
        <div className={cx(s.grid, tab === 'decor' && s.grid3)}>
          {items.map(item => {
            const img = itemImage(item.id)
            const locked = (st.lessons_passed ?? 0) < item.need_lessons
            return (
              <div key={item.id} className={cx(s.card, s.toyCard, locked && s.isLocked)}>
                {item.price >= RARE_PRICE && <span className={s.rare}><Sparkles size={13} strokeWidth={2.75} aria-hidden /> {t.rare}</span>}
                {img && <img className={s.toyImg} src={`${import.meta.env.BASE_URL}${img}`} alt="" width={56} height={56} />}
                <span className={cx(s.name, s.toyName)}>{nameOf(item.id)}</span>
                <BuyButton item={item} name={nameOf(item.id)} short />
              </div>
            )
          })}
        </div>
      )}
    </Screen>
  )
}
