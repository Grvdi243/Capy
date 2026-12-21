// Espionner : agir sur l'animal de l'autre (migration 010).
// Colonne de boutons à droite du cadre, comme le mode « s'occuper » :
//  - Bazar (farce) : coûte 1 jeton, gagné en réussissant une leçon ; une fiche explique et confirme.
//    Si l'autre a réussi une leçon dans les 24 h, son bouclier la bloque (le jeton est perdu).
//  - Offrir : 10 pièces → une portion de nourriture chez l'autre.
//  - Lettre : un mot doux à traduire (WriteNoteSheet, src/components/Letters.tsx).
// Après chaque action, l'autre est prévenu par le canal temps réel (son état se rafraîchit).
import { useState } from 'react'
import { Footprints, Gift, Mail, Shield } from 'lucide-react'
import { useApp, useAction } from '../app/context'
import { api, GIFT_FOOD_COINS, MAX_TOKENS } from '../lib/supabase'
import type { GameState } from '../lib/types'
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
  const [writing, setWriting] = useState(false)
  const social = state!.social
  const partner = state!.partner!.name
  if (!social) return null // migration 010 pas encore appliquée
  const tokens = social.tokens
  const messy = Boolean(social.partner_mess)

  const onPrank = () => {
    if (sick) { toast(t.sickNoPrank(petName)); return }
    if (messy) { toast(t.alreadyMess(partner)); return }
    if (tokens < 1) { toast(t.noTokens); return }
    setConfirm(true)
  }
  const doPrank = () => run(async () => {
    const next = (await api.prankMess()) as GameState
    setConfirm(false)
    route(next)
    notify('social')
    if (next.social?.partner_mess) { playSfx('splash'); toast(t.prankDone(partner)) }
    else { playSfx('bad'); toast(t.prankBlocked(partner)) } // son bouclier l'a bloquée
  })
  const onGift = () => run(async () => {
    const next = (await api.giftFood()) as GameState
    route(next)
    notify('social')
    playSfx('coins')
    toast(t.giftDone(partner))
  })

  return (
    <>
      <div className={s.actions}>
        <button className={cx(s.action, s.prank, (messy || sick) && s.done)} onClick={onPrank} disabled={busy} aria-disabled={sick || undefined}
          aria-label={`${t.prankMess} (${t.tokens(tokens)})`}>
          <span className={s.icon}><Footprints size={24} strokeWidth={2.5} aria-hidden /></span>
          <span className={s.label}>{t.prankMess}</span>
          <span className={cx(s.badge, tokens === 0 && s.badgeEmpty)} aria-hidden>{tokens}</span>
        </button>
        <button className={cx(s.action, s.gift)} onClick={onGift} disabled={busy}
          aria-label={`${t.giftFood} : ${GIFT_FOOD_COINS} ${t.coins}`}>
          <span className={s.icon}><Gift size={24} strokeWidth={2.5} aria-hidden /></span>
          <span className={s.label}>{t.giftFood}</span>
          <span className={cx(s.badge, s.price)} aria-hidden><CoinIcon size={11} />{GIFT_FOOD_COINS}</span>
        </button>
        <button className={cx(s.action, s.letter)} onClick={() => setWriting(true)}>
          <span className={s.icon}><Mail size={24} strokeWidth={2.5} aria-hidden /></span>
          <span className={s.label}>{t.letter}</span>
        </button>
      </div>

      <WriteNoteSheet open={writing} onClose={() => setWriting(false)} />
      <Sheet open={confirm} onClose={() => setConfirm(false)} label={t.prankTitle(partner)}>
        <p className={sh.title}>{t.prankTitle(partner)}</p>
        <p className={sh.text}>{t.prankText(partner)}</p>
        <p className={s.shieldNote}><Shield size={18} strokeWidth={2.5} aria-hidden /> {t.prankShield(partner)}</p>
        <div className={s.tokens} aria-label={t.tokens(tokens)}>
          {Array.from({ length: MAX_TOKENS }, (_, i) => <span key={i} className={cx(s.token, i < tokens && s.tokenOn)} />)}
          <span>{t.tokensLeft(tokens)}</span>
        </div>
        <Button variant="accent" loading={busy} onClick={doPrank}>{t.prankGo}</Button>
        <Button variant="ghost" onClick={() => setConfirm(false)}>{t.cancel}</Button>
      </Sheet>
    </>
  )
}
