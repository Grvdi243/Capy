// Page « Jeux » : la liste des jeux à deux. Pour l'instant, le duel ; les suivants viendront ici.
import { ChevronLeft, Sparkles } from 'lucide-react'
import { useApp } from '../app/context'
import { IconButton, Screen, TopBar } from '../components/ui'
import { DuelCard } from './Duel'
import s from './Games.module.css'

// En-tête commun des pages ouvertes depuis l'accueil (Jeux, caméra, boutique) ; retour à l'accueil par défaut
export function PageHead({ title, onBack }: { title: string; onBack?: () => void }) {
  const { t, setView } = useApp()
  return (
    <div className={s.head}>
      <IconButton label={t.back} onClick={onBack ?? (() => setView(null))}><ChevronLeft size={24} strokeWidth={2.75} /></IconButton>
      <h1 className={s.title}>{title}</h1>
    </div>
  )
}

export function GamesScreen() {
  const { t, state } = useApp()
  return (
    <Screen palmes="bas">
      <TopBar coins={state!.me!.coins} />
      <PageHead title={t.gamesTitle} />
      <DuelCard />
      <p className={s.soon}><Sparkles size={18} strokeWidth={2.5} aria-hidden /> {t.gamesSoon}</p>
    </Screen>
  )
}
