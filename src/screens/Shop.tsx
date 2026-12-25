// Boutique : on dépense les pièces gagnées en apprenant. Prix et déblocage viennent du serveur
// (get_state → shop) ; noms et images de js/catalog.js. On y arrive en touchant ses pièces.
// Trois rayons (Glady, 24/12/2026 : six onglets, pas pratique) : Repas et soins, Maison (avec Aménager), Tenues.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronRight, Lock, Star } from 'lucide-react'
import { useApp, useProvenance, type ShopTab } from '../app/context'
import { api } from '../lib/supabase'
import { ageOf, animalOf, eatsAs, myTenue } from '../lib/game'
import type { GameState, ShopItem } from '../lib/types'
import { CATALOG, CURE_KIT, FOOD, itemImage, itemName, mesAffaires, seRange, shopStatus } from '../../js/catalog.js'
import { bascule, tenueDe } from '../../js/garde-robe.js'
import { gainDe, platsDe } from '../../js/plats.js'
import { playSfx } from '../../js/sfx.js'
import { CoinIcon, Screen, TopBar, cx } from '../components/ui'
import { Cabine } from '../components/Cabine'
import { Fauteuil, TeeShirt } from '../components/Dessins'
import { FoodIcon } from '../components/FoodIcon'
import s from './Shop.module.css'

const RARE_PRICE = 150 // objets des lieux : pas de rareté notée, le prix en décide
const rarityOf = (item: ShopItem) => (CATALOG as Record<string, { rarete?: number }>)[item.id]?.rarete ?? (item.price >= RARE_PRICE ? 2 : 0)
// Trois rayons, selon à quoi ça sert ; dans chacun, une liste par sorte
const RAYONS = { repas: ['food', 'care'], maison: ['toy', 'decor'], tenue: ['wear', 'jewel'] } as const satisfies Record<string, readonly ShopTab[]>
type Rayon = keyof typeof RAYONS
const LISTE = Object.keys(RAYONS) as Rayon[]
const rayonDe = (k: ShopTab) => LISTE.find(r => (RAYONS[r] as readonly ShopTab[]).includes(k))!
const slotOf = (id: string) => (CATALOG as Record<string, { slot?: string }>)[id]?.slot ?? null

// En dev, ?maladie=… : la trousse se voit dans la boutique même si la base n'a pas encore la migration 024
// (la vraie ligne, dès qu'elle existe, la remplace ; l'acheter avant échoue, sans rien débiter)
const DEV_KIT: ShopItem | null = import.meta.env.DEV && new URLSearchParams(location.search).has('maladie')
  ? { id: CURE_KIT, kind: 'care', price: 15, need_lessons: 0, max_qty: 3 } : null

interface Actions { buy: (id: string, recu?: () => void) => Promise<unknown>; use: (id: string, on: boolean) => Promise<unknown> }

function souleve(ligne: HTMLElement) {
  if (!ligne.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  ligne.querySelector(`.${s.foodIcon} > *`)?.animate([
    { transform: 'none', easing: 'cubic-bezier(.2,.8,.2,1)' },
    { transform: 'translateY(-10px) rotate(-13deg) scale(1.18)', offset: .36, easing: 'cubic-bezier(.36,0,.2,1)' },
    { transform: 'none' },
  ], { duration: 770 })
  ligne.querySelector(`.${s.gain}`)?.animate([
    { opacity: 0, transform: 'translateY(4px)' },
    { opacity: 1, transform: 'translateY(0)', offset: .23 },
    { opacity: 1, transform: 'translateY(-4px)', offset: .65 },
    { opacity: 0, transform: 'translateY(-14px)' },
  ], { delay: 120, duration: 650 })
}

function ItemButton({ item, name, st, act }: { item: ShopItem; name: string; st: GameState; act: Actions }) {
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
    <button className={s.buy} disabled={status === 'poor' || busy} aria-busy={busy || undefined} onClick={e => {
      const ligne = e.currentTarget.parentElement!
      run(act.buy(item.id, item.kind === 'food' ? () => souleve(ligne) : undefined))
    }}
      aria-label={`${t.buy} ${name} : ${item.price} ${t.coins}`}>
      <CoinIcon size={13} /> {item.price}
    </button>
  )
}

export function ShopScreen({ start = 'food' }: { start?: ShopTab }) {
  const { t, lang, state, setView, route, fail, toast } = useApp()
  const { retour } = useProvenance()
  const st = state!
  const act: Actions = {
    buy: (id, recu) => api.buy(id).then(next => {
      playSfx('buy')
      route(next)
      recu?.()
      toast(t.bought(itemName(id, st.my_pet ? eatsAs(st.my_pet) : 'chat', lang)))
    }, fail),
    use: (id, on) => api.useItem(id, on).then(route, fail),
  }
  // Aménager : la pièce s'ouvre, meubles à déplacer. Rien à y mettre encore : on le dit
  const pet = st.my_pet!
  const arrange = () => {
    if ((pet.species !== 'chat' || pet.salon === undefined) && mesAffaires(st.inventory ?? [], pet.species, pet.look ?? null).length === 0) { toast(t.noDecor); return }
    setView({ kind: 'amenager' })
  }
  return <Shop st={st} act={act} first={start} onArrange={arrange} onBack={() => retour()} />
}

/** La boutique, sans rien savoir du serveur (design/apercu-garde-robe.html la montre sans compte). */
export function Shop({ st, act, onBack, onArrange, first = 'food' }: { st: GameState; act: Actions; onBack: () => void; onArrange?: () => void; first?: ShopTab }) {
  const { t, lang } = useApp()
  const [rayon, setRayon] = useState<Rayon>(() => rayonDe(first))
  // Venu pour une sorte précise (ex. la trousse, animal malade) : la liste s'ouvre dessus
  const liste = useRef<HTMLDivElement>(null)
  useEffect(() => { liste.current?.querySelector(`[data-sorte=${first}]`)?.scrollIntoView({ block: 'nearest' }) }, [first])
  // La cabine : on met et on enlève autant d'objets qu'on veut, achetés ou non, Habits et Bijoux ensemble.
  // null : rien d'essayé, on voit ce qu'il porte vraiment. vise : l'emplacement qu'on vient d'essayer (la vue s'en approche)
  const [essai, setEssai] = useState<string[] | null>(null)
  const [vise, setVise] = useState<string | null>(null)
  const all = st.shop ?? []
  // Les plats de son animal ; tant que la base n'a pas la migration 035, la portion ordinaire
  const plats = st.my_pet ? platsDe(animalOf(st.my_pet)) : []
  const foods = all.some(i => plats.includes(i.id)) ? plats : [FOOD]
  const vus = DEV_KIT && !all.some(i => i.id === CURE_KIT) ? [...all, DEV_KIT] : all
  const itemsOf = (k: ShopTab) => vus.filter(i => i.kind === k && (k !== 'food' || foods.includes(i.id)))
  const species = st.my_pet?.species ?? 'chat'
  const eats = st.my_pet ? eatsAs(st.my_pet) : species
  const look = st.my_pet?.look ?? null
  const nameOf = (id: string) => itemName(id, eats, lang)
  const qtyOf = (id: string) => st.inventory?.find(i => i.id === id)?.qty ?? 0
  const rayons = LISTE.filter(r => RAYONS[r].some(k => itemsOf(k).length > 0))
  const noms: Record<ShopTab, string> = { food: t.shopFood, care: t.shopCare, toy: t.shopToys, decor: t.shopDecor, wear: t.shopWear, jewel: t.shopJewels }
  const dessins: Record<Rayon, ReactNode> = { repas: <FoodIcon eats={eats} />, maison: <Fauteuil />, tenue: <TeeShirt /> }
  const wearing = rayon === 'tenue'
  const tenue = tenueDe(essai ?? myTenue(st), look)
  const essaie = (id: string, mettre?: boolean) => {
    const suite = bascule(tenue, id, mettre)
    setEssai(suite)
    setVise(suite.includes(id) ? slotOf(id) : null)
  }
  // Acheter, mettre ou enlever pour de vrai : la cabine suit, sans perdre le reste de l'essayage
  const suit = (id: string, on: boolean) => { if (essai && slotOf(id)) essaie(id, on) }
  const actions: Actions = { buy: (id, recu) => act.buy(id, recu).then(() => suit(id, true)), use: (id, on) => act.use(id, on).then(() => suit(id, on)) }

  return (
    <Screen className={cx(wearing && look && s.essayage)}>
      <TopBar coins={st.me!.coins} title={t.shop} onBack={onBack} />
      <div className={s.rayons} role="tablist">
        {rayons.map(r => (
          <button key={r} role="tab" aria-selected={rayon === r} className={cx(s.rayon, rayon === r && s.rayonOn)} onClick={() => { if (r === rayon) return; playSfx('tap'); setRayon(r) }}>
            <span className={s.rayonDessin}>{dessins[r]}</span>{t.shopSections[r]}
          </button>
        ))}
      </div>
      {wearing && look && <Cabine look={look} age={ageOf(st.my_pet!)} tenue={tenue} slot={vise} />}
      {/* Seule la liste défile : rayons et cabine restent en vue (key : un autre rayon repart du haut) */}
      <div key={rayon} ref={liste} className={s.liste}>
        {rayon === 'maison' && onArrange && (
          <button className={s.amenager} onClick={() => { playSfx('tap'); onArrange() }}>
            <span className={s.amenagerDessin}><Fauteuil /></span>
            <span className={s.body}><span className={s.name}>{t.arrangeRoom}</span><span className={s.amenagerSub}>{t.arrangeRoomSub}</span></span>
            <ChevronRight size={22} strokeWidth={2.75} aria-hidden />
          </button>
        )}
        {RAYONS[rayon].map((k, n) => {
          const items = itemsOf(k)
          if (!items.length) return null
          return (
            <section key={k} data-sorte={k} className={s.sorte} aria-label={noms[k]}>
              <h2 className={s.titre}>{noms[k]}{rayon !== 'repas' && n === 0 && <small>{t.lessonsPassed(st.lessons_passed ?? 0)}</small>}</h2>
              {rayon === 'repas' ? items.map(ligne) : <div className={s.grid}>{items.map(carte)}</div>}
            </section>
          )
        })}
      </div>
    </Screen>
  )

  // Un plat, une trousse : une ligne, avec la réserve
  function ligne(item: ShopItem) {
    const img = itemImage(item.id)
    return (
      <div key={item.id} className={cx(s.card, s.foodCard)}>
        <span className={s.foodIcon}>{img ? <img src={`${import.meta.env.BASE_URL}${img}`} alt="" width={56} height={56} /> : <FoodIcon eats={eats} />}</span>
        <span className={s.body}>
          <span className={s.name}>{nameOf(item.id)}</span>
          <span className={s.sub}>{item.kind === 'care' ? t.kitSub : t.foodGain(gainDe(item.id))} ·&nbsp;{qtyOf(item.id)}&nbsp;/&nbsp;{item.max_qty}
            {item.kind === 'food' && <b className={s.gain} aria-hidden>+1</b>}
          </span>
        </span>
        <ItemButton item={item} name={nameOf(item.id)} st={st} act={actions} />
      </div>
    )
  }
  // Un objet : une carte ; habits et bijoux s'essaient en touchant leur image
  function carte(item: ShopItem) {
    const img = itemImage(item.id)
    const locked = (st.lessons_passed ?? 0) < item.need_lessons && !qtyOf(item.id)
    const photo = img && <img className={s.toyImg} src={`${import.meta.env.BASE_URL}${img}`} alt="" width={56} height={56} />
    return (
      <div key={item.id} className={cx(s.card, s.toyCard, locked && s.isLocked, wearing && tenue.includes(item.id) && s.trying)}>
        {rarityOf(item) >= 2 && <span className={cx(s.rare, s[`rare${rarityOf(item)}`])}><Star size={12} fill="currentColor" strokeWidth={2} aria-hidden /> {t.rarity[rarityOf(item)]}</span>}
        {wearing
          ? <button className={s.tryBtn} aria-label={t.tryOn(nameOf(item.id))} aria-pressed={tenue.includes(item.id)} onClick={() => essaie(item.id)}>{photo}</button>
          : photo}
        <span className={cx(s.name, s.toyName)}>{nameOf(item.id)}</span>
        <ItemButton item={item} name={nameOf(item.id)} st={st} act={actions} />
      </div>
    )
  }
}
