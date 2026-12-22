// Espionner : agir sur l'animal de l'autre.
// Colonne de boutons à droite du cadre, comme le mode « s'occuper » :
//  - Farces : choisir la farce selon l'animal visé, puis confirmer le prix même en cas de bouclier.
//  - Offrir : 10 pièces → une portion de nourriture chez l'autre.
//  - Lettre : un mot doux à traduire (WriteNoteSheet, src/components/Letters.tsx).
// Après chaque action, l'autre est prévenu par le canal temps réel (son état se rafraîchit).
import { useState } from 'react'
import { FaceGrinning, Gift, Mail, Shield } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api, GIFT_FOOD_COINS, MESS_COINS } from '../lib/supabase'
import type { MessLevel } from '../lib/types'
import { playSfx } from '../../js/sfx.js'
import { Button, CoinIcon, cx } from './ui'
import { Sheet, sheetStyles as sh } from './Sheet'
import { WriteNoteSheet } from './Letters'
import s from './SpyActions.module.css'

// sick : son animal est malade, pas de bazar (le serveur refuse aussi, sans prendre le jeton)
export function SpyActions({ sick, petName }: { sick: boolean; petName: string }) {
  const { t, state, route, toast, notify } = useApp()
  const { busy, run } = useAction()
  const [confirm, setConfirm] = useState(false)
  const [level, setLevel] = useState<MessLevel>(1)
  const [writing, setWriting] = useState(false)
  const social = state!.social
  const pet = state!.partner_pet
  if (!social || !pet || !state!.partner) return null
  const partner = state!.partner.name
  const choices = t.pranks[pet.species]
  const price = MESS_COINS[level]
  const canPay = state!.me!.coins >= price
  const messy = Boolean(social.partner_mess)

  const onPrank = () => {
    if (sick) { toast(t.sickNoPrank(petName)); return }
    if (messy) { toast(t.alreadyMess(partner)); return }
    setLevel(1)
    setConfirm(true)
  }
  const doPrank = () => run(async () => {
    const next = await api.prankMess(level)
    setConfirm(false)
    route(next)
    notify('social')
    if (next.social?.partner_mess) toast(t.prankDone(partner))
    else { playSfx('bad'); toast(t.prankBlocked(partner, price)) }
  })
  const onGift = () => run(async () => {
    const next = await api.giftFood()
    route(next)
    notify('social')
    playSfx('coins')
    toast(t.giftDone(partner))
  })

  return (
    <>
      <div className={s.actions}>
        <button className={cx(s.action, s.prank, (messy || sick) && s.done)} onClick={onPrank} disabled={busy} aria-disabled={sick || undefined}>
          <span className={s.icon}><FaceGrinning size={24} strokeWidth={2.5} aria-hidden /></span>
          <span className={s.label}>{t.prankMess}</span>
        </button>
        <button className={cx(s.action, s.gift)} onClick={onGift} disabled={busy}
          aria-label={`${t.giftFood} : ${GIFT_FOOD_COINS} ${t.coins}`}>
          <span className={s.icon}><Gift size={24} strokeWidth={2.5} aria-hidden /></span>
          <span className={s.label}>{t.giftFood}</span>
          <span className={s.badge} aria-hidden><CoinIcon size={11} />{GIFT_FOOD_COINS}</span>
        </button>
        <button className={cx(s.action, s.letter)} onClick={() => setWriting(true)}>
          <span className={s.icon}><Mail size={24} strokeWidth={2.5} aria-hidden /></span>
          <span className={s.label}>{t.letter}</span>
        </button>
      </div>

      <WriteNoteSheet open={writing} onClose={() => setWriting(false)} />
      <Sheet open={confirm} onClose={() => setConfirm(false)} label={t.prankTitle(partner)}>
        <p className={cx(sh.title, s.title)}>{t.prankTitle(partner)}</p>
        <p className={cx(sh.text, s.intro)}>{t.prankText}</p>
        <div className={s.levels}>
          {([1, 2, 3] as const).map(n => (
            <Button key={n} className={s.level} variant="secondary" selected={level === n}
              aria-pressed={level === n} onClick={() => setLevel(n)} disabled={busy}
              aria-label={`${t.level(n)} · ${choices[n].mystery} · ${MESS_COINS[n]} ${t.coins}`}>
              <span className={s.number}>{n}</span>
              <span>{choices[n].mystery}</span>
              <span className={s.cost}><CoinIcon />{MESS_COINS[n]}</span>
            </Button>
          ))}
        </div>
        <p className={s.shieldNote}><Shield size={18} strokeWidth={2.5} aria-hidden /> {t.prankShield(price)}</p>
        <Button className={s.confirm} variant="accent" loading={busy} disabled={!canPay || messy} onClick={doPrank}>
          {messy ? t.alreadyMess(partner) : canPay ? `${t.prankGo} · ${price} ${t.coins}` : t.notEnoughCoins}
        </Button>
        <Button variant="ghost" onClick={() => setConfirm(false)}>{t.cancel}</Button>
      </Sheet>
    </>
  )
}
