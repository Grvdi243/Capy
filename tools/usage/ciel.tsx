// À quel moment : la course du soleil, de minuit à minuit. Le jour au-dessus de l'horizon, la nuit dessous ; une perle par
// tranche de trois heures. En arrivant, une journée entière défile et les perles naissent au passage ; puis le soleil (ou la
// lune) se tient à l'heure qu'il est. On peut le faire glisser. L'animation écrit des variables CSS, sans redessiner la page.
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { MOMENTS } from './analyse.mjs'
import { Bloc, type Resume } from './commun'
import s from './usage.module.css'

const TOUR = 5200, GLISSE = 700, RETOUR = 5000 // ms : la journée d'arrivée, un déplacement, l'attente avant de revenir à l'heure
const hauteur = (h: number) => 50 + Math.cos((h / 24) * 2 * Math.PI) * 28 // en % : l'horizon à 50, franchi à 6 h et à 18 h
const place = (h: number) => 8 + (h / 24) * 84 // une marge aux deux bouts, pour que la lune tienne entière à minuit
const COURSE = Array.from({ length: 49 }, (_, i) => `${i ? 'L' : 'M'}${place(i / 2).toFixed(1)} ${hauteur(i / 2).toFixed(1)}`).join('')
const doux = (t: number) => (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
const maintenant = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 }
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function Moments({ r }: { r: Resume }) {
  const { l, tranches, heure } = r.moments as { l: { id: keyof typeof MOMENTS; visites: number }[]; tranches: { de: number; visites: number }[]; heure: number | null }
  const haut = Math.max(...l.map(x => x.visites)), top = l.filter(x => x.visites === haut), max = Math.max(1, ...tranches.map(x => x.visites))
  const memeMoment = heure !== null && top[0].id === Object.keys(MOMENTS)[Math.floor(heure / 6)]
  const dit = (x: { de: number; visites: number }) => `De ${x.de} h à ${x.de === 21 ? 'minuit' : `${x.de + 3} h`} : ${x.visites ? `${x.visites} visite${x.visites > 1 ? 's' : ''}` : 'aucune visite'}`

  const ciel = useRef<HTMLDivElement>(null), curseur = useRef<HTMLInputElement>(null), va = useRef<(h: number) => void>(() => {})
  const [tenue, setTenue] = useState<number | null>(null) // la tranche qu'on montre du doigt ; null : l'heure qu'il est

  useEffect(() => {
    const c = ciel.current!, perles = [...c.querySelectorAll<HTMLElement>('li')]
    let ici = maintenant(), image = 0, retour = 0, arrive = false
    const pose = (h: number, bord = 1) => {
      ici = h
      const e = -Math.cos((h / 24) * 2 * Math.PI) // -1 à minuit, 0 à l'horizon, 1 à midi
      const v = { x: place(h), y: hauteur(h), nuit: Math.min(1, Math.max(0, (.2 - e) / .6)), aube: Math.exp(-((e / .32) ** 2)), bord }
      for (const [k, x] of Object.entries(v)) c.style.setProperty(`--${k}`, x.toFixed(3))
      if (curseur.current) curseur.current.value = String(h)
    }
    const montre = (jusque: number) => perles.forEach((p, i) => { if (i * 3 + 1.5 <= jusque) p.dataset.la = '' })
    const anime = (ms: number, etape: (t: number) => void, fin?: () => void) => {
      cancelAnimationFrame(image); const de = performance.now()
      const suite = (t: number) => { const p = Math.min(1, (t - de) / ms); etape(Math.max(0, p)); if (p < 1) image = requestAnimationFrame(suite); else fin?.() }
      image = requestAnimationFrame(suite)
    }
    const glisse = (vers: number) => { if (calme()) return pose(vers); const de = ici; anime(GLISSE, t => pose(de + (vers - de) * doux(t))) }

    // La journée d'arrivée : de minuit à minuit, puis jusqu'à l'heure qu'il est
    const journee = () => {
      if (arrive) return
      arrive = true
      if (calme()) { montre(24); return pose(maintenant()) }
      const total = 24 + maintenant()
      anime(TOUR, t => { const h = doux(t) * total; montre(h); const m = h % 24; pose(m, t < 1 ? Math.min(1, m / .9, (24 - m) / .9) : 1) }, () => pose(maintenant()))
    }
    pose(0, calme() ? 1 : 0)
    const vu = new IntersectionObserver(x => { if (x.some(e => e.isIntersecting)) { vu.disconnect(); journee() } }, { threshold: .5 })
    vu.observe(c)

    let pris = false
    va.current = h => {
      arrive = true; montre(24); vu.disconnect(); clearTimeout(retour); setTenue(Math.min(7, Math.floor(h / 3)))
      if (pris) { cancelAnimationFrame(image); pose(h) } else { pris = true; glisse(h) } // le premier toucher : il vient ; ensuite il suit le doigt
      retour = window.setTimeout(() => { pris = false; setTenue(null); glisse(maintenant()) }, RETOUR)
    }
    const minute = setInterval(() => { if (arrive && !pris && !document.hidden && ici !== maintenant()) glisse(maintenant()) }, 30_000)
    return () => { cancelAnimationFrame(image); clearTimeout(retour); clearInterval(minute); vu.disconnect() }
  }, [])

  const jour = maintenant() >= 6 && maintenant() < 18
  return (
    <Bloc id="moments" titre="À quel moment" sous={`${top.length === 1 ? `Surtout ${MOMENTS[top[0].id].replace(/^L/, 'l')}${memeMoment ? `, vers ${heure} h` : ''}. ` : ''}Une perle = trois heures`}>
      <div className={s.ciel} ref={ciel}>
        <div className={s.jour} aria-hidden><i data-aube /><i data-nuit /><Soleil /></div>
        <div className={s.nuit} aria-hidden><i data-jour /><Lune /></div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={COURSE} /></svg>
        <ol>{tranches.map(x => (
          <li key={x.de} aria-label={dit(x)} data-vide={!x.visites || undefined} data-nuit={x.de < 6 || x.de >= 18 || undefined} data-top={x.visites === max || undefined}
            style={{ left: `${place(x.de + 1.5)}%`, top: `${hauteur(x.de + 1.5)}%`, '--t': Math.max(.42, Math.sqrt(x.visites / max)) } as CSSProperties}>{x.visites || ''}</li>
        ))}</ol>
        <input ref={curseur} type="range" min={0} max={24} step={.05} defaultValue={0} aria-label="Heure de la journée" aria-valuetext={tenue === null ? 'Maintenant' : dit(tranches[tenue])} onChange={e => va.current(Number(e.target.value))} />
      </div>
      <p className={s.heures} aria-hidden><span><Moon size={15} strokeWidth={2.5} /> minuit</span><span>6 h</span><span><Sun size={15} strokeWidth={2.5} /> midi</span><span>18 h</span><span>minuit</span></p>
      <p className={s.lecture}>{tenue !== null ? dit(tranches[tenue]) : jour ? 'Le soleil est à ton heure. Fais-le glisser' : 'La lune est à ton heure. Fais-la glisser'}</p>
    </Bloc>
  )
}

// Dessinés à la main, dans les couleurs de Capy. Le même endroit pour les deux : l'horizon cache l'un et découvre l'autre.
const Soleil = () => (
  <svg className={s.astre} viewBox="-50 -50 100 100">
    <circle r="49" fill="#ffd98a" opacity=".38" />
    <g className={s.rayons}>{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d={i % 2 ? 'M-4 -31L0 -41L4 -31Z' : 'M-5 -31L0 -47L5 -31Z'} fill="#f2a63c" stroke="#f2a63c" strokeWidth="3" strokeLinejoin="round" />)}</g>
    <circle r="29" fill="#f7bd52" /><circle r="22" fill="#fbd27c" />
  </svg>
)
const Lune = () => (
  <svg className={s.astre} viewBox="-50 -50 100 100">
    <circle r="49" fill="#cfe0f5" opacity=".14" /><circle r="39" fill="#cfe0f5" opacity=".16" />
    <circle r="29" fill="#f3efe4" /><path d="M9 -27.500A29 29 0 1 1 -20 21A25 25 0 0 0 9 -27.500Z" fill="#d9d5cb" opacity=".75" />
    <circle cx="-9" cy="-9" r="5" fill="#d9d5cb" /><circle cx="6" cy="-15" r="2.800" fill="#d9d5cb" /><circle cx="-13" cy="7" r="3" fill="#d9d5cb" />
  </svg>
)
