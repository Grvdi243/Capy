// Nourrir : on choisit ce qu'on lui donne parmi la réserve (seulement s'il y a plusieurs choix).
import { useApp } from '../app/context'
import { eatsAs } from '../lib/game'
import { itemImage, itemName } from '../../js/catalog.js'
import { gainDe } from '../../js/plats.js'
import { playSfx } from '../../js/sfx.js'
import { Sheet, sheetStyles as sh } from './Sheet'
import { Button } from './ui'
import { FoodIcon } from './FoodIcon'
import s from './FeedSheet.module.css'

export function FeedSheet({ open, onClose, foods, petName, onPick }: {
  open: boolean; onClose: () => void; foods: { id: string; qty: number }[]; petName: string; onPick: (id: string) => void
}) {
  const { t, lang, state } = useApp()
  const eats = eatsAs(state!.my_pet!)
  return (
    <Sheet open={open} onClose={onClose} label={t.feedAsk(petName)}>
      <p className={sh.title}>{t.feedAsk(petName)}</p>
      <div className={s.grid}>
        {foods.map(f => {
          const img = itemImage(f.id)
          return (
            <button key={f.id} className={s.food} onClick={() => { playSfx('tap'); onPick(f.id) }}
              aria-label={`${itemName(f.id, eats, lang)}, ${t.foodGain(gainDe(f.id))} (${t.portions(f.qty)})`}>
              <span className={s.img} aria-hidden>
                {img ? <img src={`${import.meta.env.BASE_URL}${img}`} alt="" width={64} height={64} /> : <FoodIcon eats={eats} />}
              </span>
              <span className={s.name}>{itemName(f.id, eats, lang)}</span>
              <span className={s.gain}>{t.foodGain(gainDe(f.id))}</span>
              <span className={s.qty} aria-hidden>{f.qty}</span>
            </button>
          )
        })}
      </div>
      <Button variant="ghost" onClick={onClose}>{t.cancel}</Button>
    </Sheet>
  )
}
