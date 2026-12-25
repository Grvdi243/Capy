// Les exercices à l'oreille et au clavier (la leçon en deux moitiés, 25/12/2026) : écouter (le sens sans voir la phrase), compléter
// (le mot qui manque) et écrire ce qu'on entend (js/dictee.js : un demi-point pour une petite faute). Chacun pose sa carte (Carte.tsx) ;
// c'est Lesson.tsx qui note la réponse et fait avancer. « Je ne peux pas écouter maintenant » : src/lib/ecoute.ts, 15 minutes.
// Ce qu'on tape ne quitte jamais l'appareil. Démo validée par Glady (« c'est parfait ») : design/ecouter-ecrire/.
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import { Volume2 } from 'lucide-react'
import { useApp } from '../app/context'
import { tileWords } from '../../js/course.js'
import { corrige } from '../../js/dictee.js'
import { onVoix, phraseKey, wordKey } from '../../js/voice.js'
import { fr } from '../lib/typo'
import { speak } from '../lib/voix'
import { Carte, Ecouter, Phrase, Recto, Verso } from './Carte'
import type { TileItem } from './Tiles'
import { cx, Button } from './ui'
import s from './Oreille.module.css'

export interface CarteProps { titre: string; secoue: boolean; encore: string | null }
export interface EcouteStep { kind: 'ecoute'; item: TileItem; answer: string; choices: string[] }
export interface TrouStep { kind: 'trou'; item: TileItem; mot: string; pos: number; choices: string[]; answer: string }
export interface DicteeStep { kind: 'dictee'; item: TileItem }
interface Mot { w: string; etat: 'juste' | 'accent' | 'frappe' | 'espace' | 'faux' }
interface Corrigee { ok: boolean; points: number; mots: Mot[]; espaces: 'colles' | 'coupes' | null }

// Réécouter sans fermer le clavier : le bouton ne prend pas le focus quand on écrit
const gardeClavier = (e: PointerEvent) => { if (document.activeElement?.tagName === 'INPUT') e.preventDefault() }

/** Le grand bouton d'écoute (les barres bougent pendant la voix), « Lentement », et dessous « Je ne peux pas écouter maintenant ». */
export function GrandeEcoute({ learning, item, onCant }: { learning: string; item: TileItem; onCant?: () => void }) {
  const { t } = useApp()
  const [joue, setJoue] = useState<'' | 'normal' | 'lent'>('')
  const lent = useRef(false)
  useEffect(() => {
    const cles = [phraseKey(item.t), wordKey(item.t)]
    return onVoix((url: string | null) => setJoue(url !== null && cles.some(c => url.includes(`/${c}.`)) ? (lent.current ? 'lent' : 'normal') : ''))
  }, [item.t])
  const dis = (ralenti: boolean) => { lent.current = ralenti; speak(learning, item, { lent: ralenti }) }
  return (
    <div className={s.ecoute}>
      <button type="button" className={s.grand} aria-label={t.listen} data-joue={joue === 'normal' ? '' : undefined} onPointerDown={gardeClavier} onClick={() => dis(false)}>
        <Volume2 size={26} strokeWidth={2.5} aria-hidden />
        <span className={s.barres} aria-hidden>{Array.from({ length: 15 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</span>
      </button>
      <button type="button" className={s.lent} data-joue={joue === 'lent' ? '' : undefined} onPointerDown={gardeClavier} onClick={() => dis(true)}>{t.slowly}</button>
      {onCant && <button type="button" className={s.cant} onClick={onCant}>{t.cantListen}</button>}
    </div>
  )
}

/** Écouter : la phrase n'est pas écrite ; juste (revele), elle apparaît. Les sens à choisir sont dessous (Lesson.tsx). */
export function CarteEcoute({ step, card, learning, revele, onCant }: { step: EcouteStep; card: CarteProps; learning: string; revele: boolean; onCant?: () => void }) {
  const { t } = useApp()
  return (
    <Carte {...card}>
      <Recto ton="appris" className={s.recto}>
        {revele ? <><Phrase>{step.item.t}</Phrase><Ecouter label={t.listen} onPlay={() => speak(learning, step.item)} /></> : <GrandeEcoute learning={learning} item={step.item} onCant={onCant} />}
      </Recto>
    </Carte>
  )
}

/** Compléter : la phrase avec un trou (ponctuation gardée), le sens dessous ; juste (rempli), le mot se pose dans le trou. */
export function CarteTrou({ step, card, learning, rempli }: { step: TrouStep; card: CarteProps; learning: string; rempli: boolean }) {
  const { t } = useApp()
  // Les morceaux de la phrase (les espaces insécables devant « ? ! » restent collés au mot) ; le pos-ième qui porte un mot a le trou
  const morceaux: { m: string; trou: boolean }[] = []
  for (const m of fr(step.item.t).split(/(?<![¿¡])[ \u00a0](?![?!:;»])/)) morceaux.push({ m, trou: tileWords(m).length > 0 && morceaux.filter(x => tileWords(x.m).length > 0).length === step.pos })
  return (
    <Carte {...card}>
      <Recto ton="appris">
        <p className={s.enonce}>
          {morceaux.map(({ m, trou }, i) => {
            if (!trou) return <span key={i}>{m}</span>
            const k = m.indexOf(step.mot)
            return <span key={i}>{m.slice(0, k)}<span className={s.trou} data-plein={rempli ? '' : undefined}>{rempli ? step.mot : '\u00a0'}</span>{m.slice(k + step.mot.length)}</span>
          })}
        </p>
      </Recto>
      <Verso>
        <p className={s.sens}>{fr(step.item.tr)}</p>
        <Ecouter label={t.listen} onPlay={() => speak(learning, step.item)} />
      </Verso>
    </Carte>
  )
}

const accents = (w: string, i: number) => <span key={i} data-mot="accent">{[...w].map((c, k) => (c.normalize('NFD').length > 1 ? <mark key={k}>{c}</mark> : c))}</span>

/**
 * Écrire ce qu'on entend. onAnswer(ok, given, final, demi) comme les étiquettes (Tiles.tsx) : raté une fois, les mots reconnus
 * s'affichent et on corrige ; raté deux fois (final), Lesson.tsx montre la correction ; juste, la phrase apparaît avec une remarque.
 */
export function Dictee({ step, card, learning, lexique, missed, locked, onAnswer, onCant }: {
  step: DicteeStep; card: CarteProps; learning: string; lexique: Set<string>; missed: boolean; locked: boolean
  onAnswer: (ok: boolean, given: string, final: boolean, demi: boolean) => void; onCant?: () => void
}) {
  const { t } = useApp()
  const [value, setValue] = useState('')
  const [vu, setVu] = useState<Corrigee | null>(null)     // la dernière réponse corrigée, mot par mot
  const [fini, setFini] = useState<Corrigee | null>(null) // juste
  const [faux, setFaux] = useState(false)                  // la dernière réponse envoyée était fausse (jusqu'à ce qu'on retouche)
  const input = useRef<HTMLInputElement>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const given = value.trim()
    if (!given || locked || fini) return
    const r = corrige(step.item, given, lexique) as Corrigee
    input.current?.blur()
    if (r.ok) { setFini(r); setVu(null); onAnswer(true, given, true, r.points < 1); return }
    setVu(r); setFaux(true); onAnswer(false, given, missed, false)
  }
  const petits = fini?.mots.filter(m => m.etat === 'accent') ?? [], apostrophe = petits.length > 0 && petits.every(m => /['’]/.test(m.w))
  const remarque = !fini ? null : fini.points === 1 ? t.dicteeJuste : fini.espaces === 'colles' ? t.dicteeColles : fini.espaces ? t.dicteeCoupes
    : petits.length ? t.dicteeAccents(petits.length, apostrophe) : t.dicteeFrappe
  return (
    <Carte {...card}>
      <Recto ton="appris" className={s.recto}>
        {fini ? <><Phrase>{step.item.t}</Phrase><Ecouter label={t.listen} onPlay={() => speak(learning, step.item)} /></> : <GrandeEcoute learning={learning} item={step.item} onCant={onCant} />}
      </Recto>
      <div className={s.ecrit} data-ligne data-juste={fini ? '' : undefined}>{/* juste, c'est elle qui s'envole vers la fleur */}
      <Verso>
        {fini ? (
          <>
            <p className={s.remarque} role="status">{fr(remarque!)}{fini.points < 1 && <span className={s.demi}>{t.halfPoint}</span>}</p>
            <p className={s.reconnu} aria-hidden>{fini.mots.map((m, i) => (m.etat === 'accent' ? accents(m.w, i) : <span key={i} data-mot={m.etat}>{m.w}</span>))}</p>
            <p className={s.sens}>{fr(step.item.tr)}</p>
          </>
        ) : (
          <form className={s.saisie} onSubmit={submit}>
            {vu && <p className={s.reconnu} aria-live="polite">{vu.mots.map((m, i) => (m.etat === 'accent' ? accents(m.w, i) : <span key={i} data-mot={m.etat}>{m.etat === 'faux' ? '…' : m.w}</span>))}</p>}
            <input ref={input} type="text" value={value} onChange={e => { setValue(e.target.value); setFaux(false) }} placeholder={t.typeHere} aria-label={t.writeWhatYouHear}
              autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done" maxLength={80} disabled={locked}
              className={cx(faux && s.faux)} />
            <Button type="submit" disabled={!value.trim() || locked}>{t.check}</Button>
          </form>
        )}
      </Verso>
      </div>
    </Carte>
  )
}
