// « Mes affaires » (Aménager) : tout ce qu'on possède, déco, jouets, habits et bijoux. Toucher un objet le sort ou le
// range ; rangé, il reste à soi mais ne se voit plus, chez l'autre non plus (use_item, migration 033).
import { Check } from 'lucide-react'
import { useApp } from '../app/context'
import { itemImage, itemName, mesAffaires } from '../../js/catalog.js'
import { playSfx } from '../../js/sfx.js'
import { Sheet, sheetStyles as sh } from './Sheet'
import { Button } from './ui'
import s from './ThingsSheet.module.css'

export function ThingsSheet({ open, onClose, busy, onUse }: {
  open: boolean; onClose: () => void; busy: boolean; onUse: (id: string, on: boolean) => void
}) {
  const { t, lang, state } = useApp()
  const pet = state!.my_pet!
  const titles: Record<string, string> = { decor: t.shopDecor, toy: t.shopToys, wear: t.shopWear, jewel: t.shopJewels }
  return (
    <Sheet open={open} onClose={onClose} label={t.myThings}>
      <p className={sh.title}>{t.myThings}</p>
      <p className={sh.text}>{t.myThingsHelp}</p>
      <div className={s.list} aria-busy={busy || undefined}>
        {mesAffaires(state!.inventory ?? [], pet.species, pet.look ?? null).map(({ kind, items }) => (
          <section key={kind} aria-label={titles[kind]}>
            <h2 className={s.kind}>{titles[kind]}</h2>
            <div className={s.grid}>
              {items.map(({ id, used }) => (
                <button key={id} className={s.thing} aria-pressed={used} disabled={busy} onClick={() => { playSfx('tap'); onUse(id, !used) }}>
                  <img src={`${import.meta.env.BASE_URL}${itemImage(id)}`} alt="" width={56} height={56} />
                  <span className={s.name}>{itemName(id, pet.species, lang)}</span>
                  <span className={s.state}>
                    {used && <Check size={13} strokeWidth={3.25} aria-hidden />}
                    {!used ? t.thingAway : kind === 'wear' || kind === 'jewel' ? t.thingWorn : t.thingOut}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <Button onClick={onClose}>{t.done}</Button>
    </Sheet>
  )
}
