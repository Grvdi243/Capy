// Sa bulle : il parle la langue qu'on apprend. La phrase seule, chaque mot s'allume avec sa voix ; un toucher donne le sens et il
// redit. Posée sur la scène, elle suit sa tête (js/parole.js placeBulle) : toujours entière, jamais sur sa tête ni sur un bouton.
// Quand il parle et ce qu'il dit : src/lib/useParole.ts. Elle interroge la scène à chaque image, la scène ne sait rien d'elle.
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Check, Lock } from 'lucide-react'
import { avecNom, gene, placeBulle } from '../../js/parole.js'
import { playSfx } from '../../js/sfx.js'
import { dis, sonAttendu, tais } from '../lib/parole'
import { fr } from '../lib/typo'
import type { Learning } from '../lib/types'
import type { Marges, PetStageHandle } from './PetStage'
import { cx } from './ui'
import s from './Parole.module.css'

export interface Dite {
  id: number
  moment: string
  langue: Learning
  t: string
  tr: string
  url: string
  ouvert?: boolean // le sens apparaît tout seul
  cadenas?: string // pas encore comprise : ce qui s'affiche à la place du sens
  // La rencontre (src/lib/useRencontre.ts)
  tenue?: boolean // elle reste jusqu'à la suivante ; sans place, tout en haut, plutôt que de se taire
  devine?: boolean // on est en train de le deviner : un toucher la redit, sans donner le sens
  qui?: { nom: string; cri: string } // un nom écrit par la personne : il s'allume sur son petit cri
  champ?: { id: string; vide: string; valide: string; recu: (texte: string) => void } // on lui répond dans sa bulle
}
const CODE: Record<Learning, string> = { lingala: 'ln', espagnol: 'es', anglais: 'en' }
const TAILLES = [1.75, 1.5, 1.375, 1.25], LARGEURS = [.86, .62, .46] // rem ; part de la scène
const RESTE = 3000, RELUE = 4000, PERDU = 400, CHERCHE = 1200 // ms : après sa voix ; après un toucher ; sans place ; pour en trouver une

const RIEN = () => {}
/** sens : le montrer maintenant. fois : un de plus, il redit. sort : elle s'en va. onDit : sa voix a fini. */
export function Bulle({ stage, marges, dite, sens: montre = false, fois: relance = 0, sort = false, onMontre = RIEN, onDit = RIEN, onFin = RIEN }: { stage: RefObject<PetStageHandle | null>; marges: Marges | null; dite: Dite; sens?: boolean; fois?: number; sort?: boolean; onMontre?: () => void; onDit?: () => void; onFin?: () => void }) {
  const boite = useRef<HTMLButtonElement & HTMLDivElement>(null)
  const [touchee, setOuvert] = useState(Boolean(dite.ouvert))
  const ouvert = (touchee && !dite.devine) || montre
  const margesRef = useRef(marges)
  const suite = useRef({ onMontre, onDit, onFin })
  const touche = useRef<() => void>(() => {}), redit = useRef<() => void>(() => {})
  useEffect(() => { margesRef.current = marges; suite.current = { onMontre, onDit, onFin } })

  useEffect(() => {
    const b = boite.current!, cadre = b.offsetParent as HTMLElement, scene = stage.current!
    const mots = [...b.querySelectorAll<HTMLElement>('[data-mot]:not([data-nom])')], nom = b.querySelector<HTMLElement>('[data-nom]'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, avant = performance.now(), la: { x: number; y: number } | null = null, sansPlace = avant, partie = false, boutons: { x: number; y: number; l: number; h: number }[] = [], image = 0, sous = false
    let minuteries: number[] = [], fin = 0, attendSon = false, forme = ''
    const plusTard = (ms: number, f: () => void) => { minuteries.push(window.setTimeout(f, ms)) }

    // ---------- La place ----------
    const mesureBoutons = () => {
      const c = cadre.getBoundingClientRect()
      boutons = [...document.querySelectorAll('main [data-bord=cotes] button')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => ({ x: r.left - c.left, y: r.top - c.top, l: r.width, h: r.height }))
    }
    // Le clavier ouvert couvre le bas : elle passe au-dessus de lui, champ compris
    const clavier = () => { const v = window.visualViewport; return v ? Math.max(0, cadre.getBoundingClientRect().bottom - v.offsetTop - v.height) : 0 }
    const place = () => {
      const tete = scene.tete(), m = margesRef.current
      return tete && placeBulle({ l: cadre.clientWidth, h: cadre.clientHeight, haut: m?.haut ?? 62, bas: Math.max(m?.bas ?? 58, dite.champ ? clavier() : 0), boutons, tete, bulle: { l: b.offsetWidth, h: b.offsetHeight }, sous })
    }
    // La plus grande taille qui tient, sur deux lignes au plus ; aucune au-dessus ni à côté de sa tête : dessous
    const taille = () => {
      const max = Math.min(460, cadre.clientWidth), p = b.querySelector<HTMLElement>('[data-phrase]')!
      for (sous of [false, true]) for (const t of TAILLES) for (const large of LARGEURS) {
        b.style.fontSize = `${t}rem`; b.style.maxWidth = `${Math.round(max * large)}px`
        if (p.offsetHeight > parseFloat(getComputedStyle(p).lineHeight) * 2.2 || p.scrollWidth > p.clientWidth + 1) continue
        const ou = place()
        if (ou) return ou
      }
      return dite.tenue && performance.now() - sansPlace > PERDU ? enHaut() : null
    }
    // La rencontre ne peut pas se taire : plutôt tout en haut, au milieu, que nulle part
    const enHaut = () => ({ x: (cadre.clientWidth - b.offsetWidth) / 2, y: (margesRef.current?.haut ?? 62) + 4, cote: 'dessus' as const, pointe: b.offsetWidth / 2 })
    const pose = (ou: NonNullable<ReturnType<typeof place>>, dt: number) => {
      const tete = la && scene.tete(), presse = la && tete && gene(la, { boutons, tete, bulle: { l: b.offsetWidth, h: b.offsetHeight } })
      const k = la && !calme ? 1 - Math.exp(-dt * (presse ? 28 : 9)) : 1
      la = la ? { x: la.x + (ou.x - la.x) * k, y: la.y + (ou.y - la.y) * k } : { x: ou.x, y: ou.y }
      b.style.translate = `${la.x.toFixed(1)}px ${la.y.toFixed(1)}px`
      b.dataset.cote = ou.cote
      b.style.setProperty('--pointe', `${(ou.pointe + (ou.cote.startsWith('dess') ? ou.x - la.x : ou.y - la.y)).toFixed(1)}px`)
    }

    // ---------- La voix, et les mots qui s'allument ----------
    const quitte = (raison: string) => {
      if (partie) return
      if (import.meta.env.DEV) Object.assign(window, { __paroleFin: `${dite.t} : ${raison}` }) // pour tools/parole_check.py
      partie = true
      minuteries.forEach(clearTimeout); clearTimeout(fin)
      if (b.dataset.la === undefined) { suite.current.onFin(); return }
      tais(); delete b.dataset.la
      window.setTimeout(() => suite.current.onFin(), 180)
    }
    let fois = 0
    const parle = async (reste: number) => {
      const moi = ++fois
      minuteries.forEach(clearTimeout); minuteries = []; clearTimeout(fin)
      for (const m of nom ? [...mots, nom] : mots) delete m.dataset.dit
      const muette = .5 + dite.t.length * .075 // sans voix : le temps de la lire
      attendSon = sonAttendu()
      const d = await dis(dite.url)
      if (partie || moi !== fois) return // redit entre-temps
      const duree = d ?? muette, poids = mots.map(m => (m.textContent?.length ?? 0) + 1.6), total = poids.reduce((a, x) => a + x, 0)
      let t = .03
      mots.forEach((m, i) => { plusTard(t * duree * 1000, () => { m.dataset.dit = '' }); t += poids[i] / total * .9 })
      plusTard(duree * 1000, () => {
        if (!nom) { suite.current.onDit(); return }
        nom.dataset.dit = ''
        if (dite.qui) playSfx(dite.qui.cri, { volume: .7 })
        if (!calme) nom.animate({ scale: ['1', '1.1', '1'] }, { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' })
        plusTard(500, () => suite.current.onDit())
      })
      if (!dite.tenue) fin = window.setTimeout(quitte, duree * 1000 + reste + (d === null ? 1000 : 0), 'dit')
    }
    touche.current = () => { if (!partie) { setOuvert(true); void parle(RELUE) } }
    redit.current = () => { if (!partie && la) void parle(RESTE) }
    // iPhone : aucun son avant le premier toucher ; n'importe où, il fait entendre ce qu'il est en train de dire
    const premier = async () => {
      if (!attendSon || partie || b.dataset.la === undefined) return
      for (let i = 0; i < 12 && sonAttendu(); i++) await new Promise(ok => { setTimeout(ok, 80) })
      if (attendSon && !partie && !sonAttendu()) { attendSon = false; void parle(RESTE) }
    }
    window.addEventListener('pointerup', premier)

    const boucle = (n: number) => {
      raf = requestAnimationFrame(boucle)
      const dt = Math.min(.05, (n - avant) / 1000); avant = n
      if (partie) return
      if (image++ % 6 === 0) mesureBoutons()
      const voulue = `${b.textContent}|${cadre.clientWidth}x${cadre.clientHeight}|${margesRef.current?.haut}/${margesRef.current?.bas}`
      let ou = null
      if (!la || forme !== voulue) { ou = taille(); if (ou) forme = voulue } else ou = place() ?? taille()
      if (!la) { // pas encore montrée : il se tait plutôt qu'une bulle coupée
        if (!dite.tenue && !scene.etat()?.libre) { quitte('occupé'); return } // reparti entre-temps : pas de bulle qui clignote
        if (!ou) { if (!dite.tenue && n - sansPlace > CHERCHE) quitte('pas de place'); return }
        pose(ou, dt); b.dataset.la = ''; sansPlace = n
        suite.current.onMontre()
        void parle(dite.ouvert ? RESTE + 3000 : RESTE)
        return
      }
      if (ou) { pose(ou, dt); sansPlace = n } else if (!dite.tenue && n - sansPlace > PERDU) quitte('place perdue')
      if (!dite.tenue && !scene.etat()?.libre) quitte('occupé')
    }
    scene.setParle(true) // il s'arrête et nous regarde : sa bulle trouve mieux sa place
    raf = requestAnimationFrame(boucle)
    return () => {
      partie = true
      cancelAnimationFrame(raf); minuteries.forEach(clearTimeout); clearTimeout(fin)
      window.removeEventListener('pointerup', premier)
      tais(); scene.setParle(false)
    }
  }, [stage, dite])
  useEffect(() => { if (relance) redit.current() }, [relance])
  useEffect(() => { if (sort) { tais(); delete boite.current?.dataset.la } }, [sort])

  const sens = dite.cadenas ?? dite.tr
  const { avant, nom, apres } = dite.qui ? avecNom(dite.t, dite.qui.nom) : { avant: dite.t, nom: '', apres: '' }
  const contenu = (
    <>
      <span data-phrase className={s.phrase} lang={CODE[dite.langue]}>
        {fr(avant).split(' ').flatMap((m, i) => [i ? ' ' : '', <span key={i} data-mot className={s.mot}>{m}</span>])}
        {nom && <>{' '}<span data-mot data-nom className={cx(s.mot, s.nom)}>{nom}{fr(apres)}</span></>}
      </span>
      {ouvert ? <span className={s.sens} lang="fr">{dite.cadenas && <Lock size={18} strokeWidth={2.75} aria-hidden />}{fr(sens)}</span>
        : !dite.devine && <span className={s.cache} lang="fr">{sens}</span>}
    </>
  )
  // On écrit dedans : un formulaire ne tient pas dans un bouton
  if (dite.champ) return (
    <div ref={boite} className={cx(s.bulle, s.avecChamp, 'parole')}>
      <button type="button" className={s.redis} onClick={() => touche.current()}>{contenu}</button>
      <Champ {...dite.champ} />
    </div>
  )
  return <button ref={boite} type="button" className={cx(s.bulle, 'parole')} onClick={() => touche.current()}>{contenu}</button>
}

function Champ({ id, vide, valide, recu }: NonNullable<Dite['champ']>) {
  const [texte, setTexte] = useState('')
  const propre = texte.trim().replace(/\s+/g, ' ')
  const envoie = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!propre) return
    e.currentTarget.querySelector('input')?.blur() // le clavier se range d'abord
    recu(propre)
  }
  return (
    <form className={s.champ} onSubmit={envoie}>
      <input id={id} value={texte} onChange={e => setTexte(e.target.value)} placeholder={vide} aria-label={vide} maxLength={20} autoComplete="off" autoCapitalize="words" enterKeyHint="done" />
      <button type="submit" disabled={!propre} aria-label={valide}><Check size={24} strokeWidth={3} aria-hidden /></button>
    </form>
  )
}
