// La fin de l'inscription (src/screens/Conversation.tsx) : une phrase du petit test, puis le plan. Un seul essai, jamais de note,
// et le droit de ne pas savoir. Quelles phrases, quelle leçon de départ : js/niveau.js, pur et testé.
import { useEffect, useRef, useState } from 'react'
import { phraseUrls, warm } from '../../js/voice.js'
import { useApp } from '../app/context'
import { fr } from '../lib/typo'
import type { Learning } from '../lib/types'
import { hasVoice, speak } from '../lib/voix'
import { Ecouter } from './Carte'
import { Tiles, type TileItem } from './Tiles'
import { playSfx } from '../../js/sfx.js'
import s from './Epreuve.module.css'

export interface Exercice { sorte: 'c' | 'd' | 'b'; item: TileItem; bon: string; choix: string[]; tuiles: string[] }

export function Epreuve({ x, langue, arret, onRepond, onArrete }: { x: Exercice; langue: Learning; arret: boolean; onRepond: (ok: boolean, ou: HTMLElement | null) => void; onArrete: () => void }) {
  const { t } = useApp(), c = t.conv
  const [pris, setPris] = useState<string | null>(null) // '' : je ne sais pas
  const minuterie = useRef(0)
  useEffect(() => {
    if (hasVoice(x.item)) warm(phraseUrls(langue, x.item.t))
    if (x.sorte === 'c') minuterie.current = window.setTimeout(() => speak(langue, x.item), 700)
    return () => clearTimeout(minuterie.current)
  }, [x, langue])
  const repond = (choix: string, ok: boolean, ou: HTMLElement | null) => {
    if (pris !== null) return
    clearTimeout(minuterie.current)
    setPris(choix)
    if (x.sorte !== 'c' && (x.sorte === 'd' || !choix)) speak(langue, x.item) // la bonne réponse, dite (Tiles dit déjà la sienne)
    onRepond(ok, ou)
  }
  return (
    <div className={s.exercice}>
      {x.sorte === 'b' && pris !== '' ? (
        <Tiles item={x.item} words={x.tuiles} locked={pris !== null} voice={langue} onAnswer={ok => repond('mots', ok, document.querySelector<HTMLElement>('main [data-ligne]'))}
          cadre={ligne => <div className={s.phrase}><p>{fr(`« ${x.item.tr} »`)}</p>{ligne}</div>} />
      ) : (
        <>
          <div className={s.phrase}>
            <p>{x.sorte === 'c' ? fr(x.item.t) : fr(`« ${x.item.tr} »`)}</p>
            {x.sorte === 'c' && hasVoice(x.item) && <Ecouter label={t.listen} onPlay={() => speak(langue, x.item, { force: true })} />}
          </div>
          {x.sorte === 'b' ? <p className={s.corrige}>{fr(x.item.t)}</p> : (
            <div className={s.choix} data-fini={pris !== null || undefined}>
              {x.choix.map(k => (
                <button key={k} type="button" disabled={pris !== null} data-juste={(pris !== null && k === x.bon) || undefined} data-faux={(pris === k && k !== x.bon) || undefined}
                  onClick={e => repond(k, k === x.bon, e.currentTarget)}>{fr(k)}</button>
              ))}
            </div>
          )}
        </>
      )}
      <div className={s.sorties} inert={pris !== null}>
        <button type="button" onClick={() => { playSfx('tap'); repond('', false, null) }}>{c.testPasse}</button>
        {arret && <button type="button" onClick={() => { playSfx('tap'); onArrete() }}>{c.testArret}</button>}
      </div>
    </div>
  )
}

export function Plan({ langue, pour, rang, titre, plusLoin }: { langue: Learning; pour: string; rang: number; titre: string; plusLoin?: string }) {
  const { t } = useApp(), c = t.conv
  return (
    <div className={s.plan}>
      <p className={s.souvenir}>{c.souvenir(langue, pour)}</p>
      <p className={s.ici}><small>{fr(c.planIci(rang))}</small><b>{fr(titre)}</b></p>
      {plusLoin && <p className={s.loin}><small>{c.planLoin}</small><b>{fr(plusLoin)}</b></p>}
      {rang > 1 && <p className={s.avant}>{c.planAvant}</p>}
    </div>
  )
}
