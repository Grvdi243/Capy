// Page « Duels » : la liste des jeux à deux (tir à la corde, La Bombe ; les suivants viendront ici).
import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useApp, useProvenance } from '../app/context'
import { IconButton, Screen, TopBar, cx } from '../components/ui'
import { DuelCards } from './Duel'
import s from './Games.module.css'

// En-tête commun des pages ouvertes depuis l'accueil (Jeux, caméra, boutique) ; par défaut, retour d'où l'on vient
export function PageHead({ title, onBack, children }: { title: string; onBack?: () => void; children?: ReactNode }) {
  const { t } = useApp()
  const { retour } = useProvenance()
  return (
    <div className={s.head}>
      <IconButton label={t.back} onClick={onBack ?? retour}><ChevronLeft size={24} strokeWidth={2.75} /></IconButton>
      <h1 className={s.title}>{title}</h1>
      {children}
    </div>
  )
}

export function GamesScreen() {
  const { t, state, partnerOnline } = useApp()
  return (
    <Screen palmes="bas" className={s.games}>
      <TopBar coins={state!.me!.coins} />
      <PageHead title={t.gamesTitle}><span className={s.online}><i className={cx(partnerOnline && s.on)} /> {state!.partner!.name}</span></PageHead>
      <DuelCards />
    </Screen>
  )
}
