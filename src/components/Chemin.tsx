// Le chemin des leçons, dans le carnet (demande de Glady, 25/12/2026) : ce qui est fait, où l'on en est, ce qui vient.
// Chaque leçon est une fleur, avec autant de pétales colorés que sa note ; mon animal attend sur celle en cours.
// À l'ouverture, on part de ce qu'on avait vu la dernière fois sur cet appareil : les pétales gagnés s'ouvrent, les perdus
// tombent, le chapitre suivant se déverrouille et l'animal y saute. React écrit le contenu ; les places (px) sont posées
// par `pose`, sur une seule horloge (`va`). Où va chaque chose : js/chemin.js.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ArrowDown, ArrowUp, ChevronDown } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useApp } from '../app/context'
import { aTravailler, adouci, centre, changements, chapitresDe, dispose, entre, estFerme, lisVu, mele, NOMS_A, trait, vise } from '../../js/chemin.js'
import { etatDe, SUR } from '../../js/notes.js'
import { createSceneFleur } from '../../js/scene-fleur.js'
import { playSfx } from '../../js/sfx.js'
import { fr } from '../lib/typo'
import type { Etat } from './LignePhrase'
import { MiniFleur, type Effet } from './MiniFleur'
import type { Bete } from './moteurFleur'
import { cx } from './ui'
import s from './Chemin.module.css'

export interface Etape { id: string; title: string; chapitre: number }
export interface PlaceCarnet { chapitre?: number | null; top?: number } // le chapitre ouvert et le défilement, retrouvés au retour d'une leçon
type Notes = Record<string, number>
type Dispo = ReturnType<typeof dispose>
interface Vue { courant: number; ouvert: number | null; n: Notes; effets: Record<string, Effet>; libere?: number }

const TAILLE = 84 // le carré de l'animal (px)
const lis = (cle: string | null) => { try { return cle && localStorage.getItem(cle) } catch { return null } }

function Cadenas() {
  return (
    <svg className={s.cadenas} viewBox="0 0 40 40" aria-hidden>
      <circle className={s.fond} cx="20" cy="20" r="20" /><path className={s.anse} d="M14.2 19v-4.2a5.8 5.8 0 0 1 11.6 0V19" />
      <rect className={s.corps} x="10.5" y="18" width="19" height="14" rx="4.2" /><path className={s.serrure} d="M20 23.4a1.9 1.9 0 0 1 1 3.5v1.9h-2v-1.9a1.9 1.9 0 0 1 1-3.5Z" />
    </svg>
  )
}

export function Chemin({ cle, etapes, courant, notes, connues, reprise, moi, depart, onPlace, onLecon }: {
  cle: string | null // où l'appareil garde ce qu'on a vu
  etapes: Etape[]
  courant: number // le rang de la leçon en cours (tout réussi : la dernière)
  notes: Notes // la note du moment de chaque leçon essayée
  connues: Set<string> // d'avant la leçon où l'inscription nous a fait commencer, jamais faites
  reprise?: string // la leçon en cours, quittée en route : « question 6 sur 15 »
  moi: Bete | null
  depart: PlaceCarnet
  onPlace: (place: PlaceCarnet) => void // à garder pour revenir au même endroit
  onLecon: (rang: number) => void
}) {
  const { t } = useApp()
  const calme = useReducedMotion() ?? false
  const chapitres = useMemo(() => chapitresDe(etapes), [etapes])
  const [vue, setVue] = useState<Vue>(() => {
    const vu = lisVu(lis(cle), etapes, courant) ?? { courant, n: notes }
    const garde = depart.chapitre !== undefined && vu.courant === courant // parti d'ici, et rien de nouveau : le même chapitre ouvert
    return { courant: vu.courant, n: vu.n, ouvert: garde ? depart.chapitre! : etapes[vu.courant].chapitre, effets: {} }
  })
  const [repere, setRepere] = useState<'haut' | 'bas' | null>(null) // l'animal est hors de vue, de ce côté
  const liste = useRef<HTMLDivElement>(null), contenu = useRef<HTMLDivElement>(null), boite = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof createSceneFleur> | null>(null)
  // Ce qui est posé à l'écran en ce moment : d'où part le prochain mouvement, même s'il en coupe un autre
  const pose = useRef<{ d: Dispo; avance: number; x: number; y: number } | null>(null)
  const horloge = useRef(0), defile = useRef(0), saut = useRef(false), versHaut = useRef<number | null>(null), vuAvant = useRef(vue.courant), vueLa = useRef(vue)
  useLayoutEffect(() => { vueLa.current = vue; onPlace({ chapitre: vue.ouvert }) }, [vue, onPlace])

  const essayee = useCallback((i: number) => vue.n[etapes[i].id] !== undefined, [vue.n, etapes])
  const ferme = (c: number, rangs: number[]) => vue.libere !== c && estFerme(rangs, vue.courant, essayee)

  // ---------- Poser ----------
  const regarde = useCallback(() => {
    const el = liste.current, p = pose.current
    if (!el || !p) return
    onPlace({ top: el.scrollTop })
    const q = centre(p.d, vueLa.current.courant), y = q.y - el.scrollTop
    setRepere(q.o < .5 ? null : y < 20 ? 'haut' : y > el.clientHeight - 10 ? 'bas' : null)
  }, [onPlace])
  const ecris = useCallback((d: Dispo, avance: number, x: number, y: number) => {
    const el = contenu.current
    if (!el) return
    pose.current = { d, avance, x, y }
    el.style.height = `${d.H}px`
    d.S.forEach((c, j) => {
      const e = el.children[j] as HTMLElement, rangs = chapitres[j].rangs, [svg, , bouquet] = e.children as unknown as [SVGElement, HTMLElement, HTMLElement]
      e.style.height = `${c.h}px`; e.style.transform = `translateY(${c.top}px)`
      svg.style.opacity = String(c.o); bouquet.style.opacity = String(1 - c.o)
      const P = rangs.map(i => { const q = c.noeuds[i]; return { x: q.x, y: q.y + q.h / 2 } })
      const segs = P.slice(1).map((p, k) => ({ d: trait(P[k], p), k: avance - rangs[k] })) // k : la part déjà parcourue de ce morceau
      const [base, fait, bout] = svg.children as unknown as SVGPathElement[], neuf = segs.find(g => g.k > 0 && g.k < 1)
      base.setAttribute('d', segs.map(g => g.d).join('')); fait.setAttribute('d', segs.filter(g => g.k >= 1).map(g => g.d).join(''))
      bout.setAttribute('d', neuf?.d ?? ''); bout.style.strokeDasharray = `${neuf?.k ?? 0} 2`
      rangs.forEach((i, k) => {
        const q = c.noeuds[i], b = e.children[3 + k] as HTMLElement
        b.style.height = `${q.h}px`; b.style.transform = `translateY(${q.y}px)`; b.style.opacity = String(c.o); b.style.visibility = c.o < .05 ? 'hidden' : '' // fermé : ni touché, ni lu
        ;(b.firstElementChild as HTMLElement).style.transform = `translate(${q.x - q.r}px, ${q.h / 2 - q.r}px) scale(${q.r / 50})`
      })
    })
    const b = boite.current!, o = centre(d, vueLa.current.courant).o
    b.style.transform = `translate(${x - TAILLE / 2}px, ${y - TAILLE}px)`; b.style.opacity = String(o)
  }, [chapitres])
  const pieds = (d: Dispo, i: number) => { const q = centre(d, i); return { x: q.x, y: q.y + q.r * .76 } }
  const calcule = useCallback((v: Vue) => dispose(chapitres, v.courant, v.ouvert, Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)), [chapitres])

  /** k de 0 à 1 ; un nouveau mouvement remplace celui d'avant. */
  const va = useCallback((ref: RefObject<number>, duree: number, fais: (k: number) => void) => {
    cancelAnimationFrame(ref.current)
    if (calme) { fais(1); return }
    let t0 = 0
    const pas = (now: number) => { t0 ||= now; const k = Math.min(1, (now - t0) / duree); fais(k); if (k < 1) ref.current = requestAnimationFrame(pas) }
    ref.current = requestAnimationFrame(pas)
  }, [calme])
  const vaVoir = useCallback((d: Dispo, i: number, duree = 420) => {
    const el = liste.current!, a = el.scrollTop, b = vise(d, i, el.clientHeight)
    if (Math.abs(a - b) > 2) va(defile, duree, k => { el.scrollTop = mele(a, b, adouci(k)) })
  }, [va])

  // Un chapitre se déroule, ou l'animal change de leçon : tout glisse de ce qui est à l'écran vers sa nouvelle place
  useLayoutEffect(() => {
    const d = calcule(vue), p = pieds(d, vue.courant), avant = pose.current, el = liste.current!
    if (!avant) { ecris(d, vue.courant, p.x, p.y); el.scrollTop = depart.top ?? vise(d, vue.courant, el.clientHeight); regarde(); return }
    const bond = saut.current; saut.current = false
    va(horloge, bond ? 820 : 300, k => {
      const e = bond ? adouci(k) : 1 - (1 - k) ** 3
      ecris(k < 1 ? entre(avant.d, d, e) : d, mele(avant.avance, vue.courant, e), mele(avant.x, p.x, e), mele(avant.y, p.y, e) - (bond ? 4 * 46 * e * (1 - e) : 0))
      if (k === 1) { if (bond) playSfx('tap'); regarde() }
    })
    // Le défilement ensuite : la liste doit déjà avoir sa hauteur (mouvements réduits : tout se pose d'un coup)
    const haut = versHaut.current, a = el.scrollTop; versHaut.current = null
    if (bond || vue.courant !== vuAvant.current) vaVoir(d, vue.courant, 820)
    else if (haut !== null) va(defile, 300, k => { el.scrollTop = mele(a, haut, 1 - (1 - k) ** 3) })
    vuAvant.current = vue.courant
  }, [vue.courant, vue.ouvert, calcule]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = liste.current!
    // Le texte agrandi ou l'écran tourné : reposé sans mouvement
    const ro = new ResizeObserver(() => { const v = vueLa.current, d = calcule(v), p = pieds(d, v.courant); cancelAnimationFrame(horloge.current); ecris(d, v.courant, p.x, p.y); regarde() })
    ro.observe(el)
    const lache = () => cancelAnimationFrame(defile.current) // le doigt prend la main
    el.addEventListener('scroll', regarde, { passive: true }); el.addEventListener('pointerdown', lache); el.addEventListener('wheel', lache, { passive: true })
    return () => { ro.disconnect(); lache(); cancelAnimationFrame(horloge.current); el.removeEventListener('scroll', regarde); el.removeEventListener('pointerdown', lache); el.removeEventListener('wheel', lache) }
  }, [calcule, ecris, regarde])

  // Mon animal, en 3D : son âge, ses habits. La même petite scène que la leçon ; sans elle, le chemin marche
  const [bete] = useState(moi)
  useEffect(() => {
    const b = boite.current!, sc = scene.current = createSceneFleur(b, { moi: bete })
    sc.place({ x: TAILLE / 2, y: TAILLE, taille: TAILLE })
    void sc.pret.then((ok: boolean) => { if (ok) b.dataset.pret = '' })
    return () => { sc.dispose(); scene.current = null; delete b.dataset.pret }
  }, [bete])

  // ---------- Ce qui est nouveau depuis la dernière fois ----------
  const premiere = useRef(true)
  useEffect(() => {
    try { if (cle) localStorage.setItem(cle, JSON.stringify({ ici: etapes[courant].id, n: notes })) } catch { /* pas de place : la fête reviendra */ }
    const v = vueLa.current, { effets, avance } = changements(v, { courant, n: notes }), change = Object.keys(effets).length > 0
    if (!change && !avance) { premiere.current = false; return }
    let fini = false
    const minuteries: number[] = [], attends = (ms: number) => new Promise<void>(ok => { minuteries.push(window.setTimeout(ok, calme ? 0 : ms)) })
    void (async () => {
      await attends(premiere.current ? 700 : 100) // l'écran arrive en glissant
      if (fini) return
      premiere.current = false
      if (avance && pose.current) vaVoir(pose.current.d, v.courant)
      const ici = etapes[v.courant].id, gagnes = Object.entries(effets).filter(([, e]) => e.depuis !== undefined)
      const plus = Math.max(0, ...gagnes.map(([id, e]) => notes[id] - e.depuis!))
      setVue(x => ({ ...x, n: notes, effets }))
      for (let k = 0; k < plus; k++) playSfx('tile', { volume: .45, delay: k * .06, rate: 1 + k * .04 })
      if (avance || notes[ici] >= 12) scene.current?.coeur('fier')
      await attends(change ? 550 + plus * 60 : 200)
      if (fini) return
      if (plus) playSfx('good', { volume: .6 })
      if (avance) {
        const c = etapes[courant].chapitre
        if (c !== etapes[v.courant].chapitre) { // le chapitre suivant : le verrou s'ouvre
          playSfx('lesson_win', { volume: .6 }); scene.current?.coeur('danse')
          await attends(700); if (fini) return
          setVue(x => ({ ...x, libere: c })); playSfx('tile')
          await attends(1300); if (fini) return
        } else { await attends(250); if (fini) return }
        saut.current = !calme; scene.current?.coeur('saut'); playSfx('zip', { volume: .4 })
        setVue(x => ({ ...x, courant, ouvert: c }))
      }
      await attends(1300)
      if (!fini) setVue(x => ({ ...x, effets: {}, libere: undefined }))
    })()
    return () => { fini = true; minuteries.forEach(clearTimeout) }
  }, [cle, courant, notes, etapes, calme]) // eslint-disable-line react-hooks/exhaustive-deps

  // Un seul chapitre ouvert. Déroulé, son titre se cale en haut
  const bascule = (c: number) => {
    playSfx('tap')
    const ouvert = c === vue.ouvert ? null : c, el = liste.current!, d = calcule({ ...vue, ouvert })
    versHaut.current = Math.max(0, Math.min(d.H - el.clientHeight, ouvert === null ? el.scrollTop : d.S.find(x => x.c === c)!.top - 2))
    setVue(x => ({ ...x, ouvert }))
  }
  const retrouve = () => { playSfx('tap'); vaVoir(pose.current!.d, vue.courant) }

  return (
    <div className={s.cadre}>
      <div className={s.liste} ref={liste}>
        <div className={s.contenu} ref={contenu}>
          {chapitres.map(({ c, rangs }, j) => {
            const clos = ferme(c, rangs), afaire = aTravailler(rangs.map(i => vue.n[etapes[i].id])), faites = rangs.filter(i => (i < courant && !connues.has(etapes[i].id)) || notes[etapes[i].id] >= 12).length
            const connu = rangs.every(i => connues.has(etapes[i].id)) // tout le chapitre : son titre le dit, pas chaque ligne
            const dit = clos ? t.opensAfter(t.chapterName(chapitres[j - 1].c)) : afaire && (afaire.sorte === 'todo' ? t.toReview(afaire.n) : t.fragileN(afaire.n)) || (connu && t.knownChapter)
            return (
              <section key={c} className={cx(s.chapitre, clos && s.verrou, vue.libere === c && s.libere)}>
                <svg className={s.trace} aria-hidden><path className={s.points} /><path className={s.fait} /><path className={s.fait} pathLength={1} /></svg>
                <h2>
                  <button className={s.titre} aria-expanded={c === vue.ouvert} onClick={() => bascule(c)}>
                    <span className={s.no}><i>{c}</i><Cadenas /></span>
                    <span className={s.nom}>{t.chapterName(c)}{dit && <small className={clos || !afaire ? undefined : s[afaire.sorte]}>{fr(dit)}</small>}</span>
                    {!clos && <b>{faites}{'\u00a0/\u00a0'}{rangs.length}</b>}<ChevronDown size={22} strokeWidth={2.75} aria-hidden />
                  </button>
                </h2>
                <div className={s.bouquet} aria-hidden>{rangs.map(i => <span key={i}><MiniFleur note={vue.n[etapes[i].id]} /></span>)}</div>
                {rangs.map(i => {
                  const { id, title } = etapes[i], n = vue.n[id], etat = n === undefined ? null : etatDe(n) as Etat, ici = i === vue.courant
                  return (
                    <button key={id} className={cx(etat ? s.ligne : s.nouvelle, ici && s.ici)} aria-current={ici ? 'step' : undefined}
                      aria-label={`${title}. ${etat ? t.lessonLevel(t.stateNames[etat], n, SUR) : ici ? reprise ?? t.begin : connues.has(id) ? t.knownLesson : t.newLesson}`} onClick={() => { playSfx('tap'); onLecon(i) }}>
                      <span className={s.medaillon}><MiniFleur note={n} ici={ici} {...vue.effets[id]} /></span>
                      <span className={s.texte} style={{ left: NOMS_A }}>{fr(title)}
                        {etat && etat !== 'solid' ? <small className={s[etat]}>{t.stateNames[etat]}</small> : !etat && (ici || (connues.has(id) && !connu)) && <small>{ici ? reprise ?? t.begin : t.knownLesson}</small>}</span>
                    </button>
                  )
                })}
              </section>
            )
          })}
          <div className={s.animal} ref={boite} aria-hidden />
        </div>
      </div>
      {repere && <button className={s.repere} onClick={retrouve}>{repere === 'haut' ? <ArrowUp size={20} strokeWidth={2.75} aria-hidden /> : <ArrowDown size={20} strokeWidth={2.75} aria-hidden />}{t.whereIAm}</button>}
    </div>
  )
}
