// Une phrase dont les mots s'allument l'un après l'autre quand la voix la dit (dans une leçon). Elle écoute les voix qui partent
// (onVoix) et reconnaît la sienne au nom du fichier : rien à brancher, quel que soit le bouton qui l'a fait parler.
import { useEffect, useRef } from 'react'
import { onVoix, phraseKey, voiceProgress, wordKey } from '../../js/voice.js'
import { fr } from '../lib/typo'
import s from './Dits.module.css'

const DEBUT = .03, FIN = .93 // le petit silence au début et à la fin des fichiers

export function Dits({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const cles = [phraseKey(children), wordKey(children)]
    let raf = 0
    const mots = () => [...(ref.current?.children ?? [])] as HTMLElement[]
    const allume = (k: number) => {
      const m = mots(), poids = m.map(e => (e.textContent?.length ?? 0) + 1.6), total = poids.reduce((a, b) => a + b, 0)
      let vu = 0
      m.forEach((e, i) => { e.style.setProperty('--bord', '0%'); e.style.setProperty('--k', String(Math.min(1, Math.max(0, (k * total - vu) / poids[i])))); vu += poids[i] })
    }
    const eteint = () => { // la lumière se retire du même côté
      const debut = performance.now(); mots().forEach(e => e.style.setProperty('--bord', '100%'))
      const pas = (n: number) => { const k = Math.min(1, (n - debut) / 320); mots().forEach(e => { if (e.style.getPropertyValue('--k') !== '0') e.style.setProperty('--k', String((1 - k) ** 3)) }); raf = k < 1 ? requestAnimationFrame(pas) : 0 }
      raf = requestAnimationFrame(pas)
    }
    const arrete = onVoix((url: string | null) => {
      const mienne = url !== null && cles.some(c => url.includes(`/${c}.`))
      if (!mienne && !raf) return
      cancelAnimationFrame(raf); raf = 0
      if (!mienne) { eteint(); return }
      const debut = performance.now()
      const pas = () => {
        const p = voiceProgress()
        allume((p - DEBUT) / (FIN - DEBUT))
        if (p >= .995 || performance.now() - debut > 8000) { eteint(); return }
        raf = requestAnimationFrame(pas)
      }
      raf = requestAnimationFrame(pas)
    })
    return () => { arrete(); cancelAnimationFrame(raf) }
  }, [children])
  return <span ref={ref} data-mots>{fr(children).split(' ').flatMap((m, i) => (i ? [' ', <span key={i} className={s.mot}>{m}</span>] : [<span key={i} className={s.mot}>{m}</span>]))}</span>
}
