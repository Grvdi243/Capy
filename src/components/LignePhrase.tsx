// Une phrase apprise : la phrase, son sens dessous, et l'écoute. Sur la page du carnet, son état dans la marge ;
// en fin de leçon (« Tu sais maintenant dire »), sans.
import { useApp } from '../app/context'
import { fr } from '../lib/typo'
import { hasVoice, speak } from '../lib/voix'
import { Ecouter } from './Carte'
import type { TileItem } from './Tiles'
import { cx } from './ui'
import s from './LignePhrase.module.css'

export type Etat = 'todo' | 'fragile' | 'solid'

// L'état d'une leçon ou d'une phrase (js/notes.js) : la pastille se remplit (un fond, demie, pleine), pour ne jamais dépendre de la couleur seule
export function Pastille({ etat, nom }: { etat: Etat; nom?: string }) {
  return (
    <svg className={cx(s.pastille, s[etat])} viewBox="0 0 16 16" {...(nom ? { role: 'img', 'aria-label': nom } : { 'aria-hidden': true })}>
      <circle className={s.fond} cx="8" cy="8" r="6.75" />
      <path className={s.plein} d={{ solid: 'M8 1.25a6.75 6.75 0 1 0 0 13.5a6.75 6.75 0 1 0 0-13.5Z', fragile: 'M1.25 8a6.75 6.75 0 0 0 13.5 0Z', todo: 'M1.8 10.6a6.75 6.75 0 0 0 12.4 0Z' }[etat]} />
      <circle className={s.bord} cx="8" cy="8" r="6.75" />
    </svg>
  )
}

export function LignePhrase({ learning, item, etat, manque }: { learning: 'lingala' | 'espagnol' | 'anglais'; item: TileItem; etat?: Etat; manque?: string }) {
  const { t } = useApp()
  return (
    <li className={cx(s.ligne, etat && s.cahier)}>
      {etat && <Pastille etat={etat} nom={t.stateNames[etat]} />}
      <span className={s.texte}><b lang={{ lingala: 'ln', espagnol: 'es', anglais: 'en' }[learning]}>{fr(item.t)}</b><small>{fr(item.tr)}{manque && <> <em className={s.manque}>{manque}</em></>}</small></span>
      {hasVoice(item) && <Ecouter label={`${t.listen} : ${item.t}`} onPlay={() => speak(learning, item, { force: true })} />}
    </li>
  )
}
