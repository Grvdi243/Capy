// La fleur de la leçon, hors de React : la rosace qui se colore part après part, la couleur qui part du doigt et couvre
// l'écran, l'animal au centre et celui de l'autre qui passe se moquer (js/scene-fleur.js). Reprise de la démo validée par
// Glady (design/maquettes-reussite/lecon.js) : durées, tailles et couleurs viennent d'elle.
// creeMoteur({ moi, autre }) → poignée ; monte(toile, dessus) la branche à la page, demonte() rend tout.
import { couronnes, place, pleine } from '../../js/fleur.js'
import { accord, souffle } from '../../js/fleur-son.js'
import { createFx } from '../../js/fx.js'
import { NERF, ressorts } from '../../js/mouvement.js'
import { createSceneFleur } from '../../js/scene-fleur.js'
import { playSfx } from '../../js/sfx.js'
import { tauntSound } from '../../js/course.js'
import type { Species } from '../lib/types'
import s from './Fleur.module.css'

export interface Bete { species: Species; look?: string | null; tenue: string[]; age: number; malade?: boolean }
export interface EtatFleur { n: number; justes: number[]; ratees: number[] }
export interface Point { x: number; y: number }
export interface Cadre { y: number; h: number } // la place laissée à la fleur : son haut et sa hauteur (px, dans l'écran)
export type MoteurFleur = ReturnType<typeof creeMoteur>

// Les six couronnes du pagne : [pétales, forme]
const DESSIN: [number, string][] = [
  [14, 'M0-104 C20-122 20-142 0-158 C-20-142-20-122 0-104Z'], [28, 'M0-160 a8 8 0 1 0 .1 0Z'], [20, 'M0-180 L15-203 L0-226 L-15-203Z'],
  [20, 'M0-206 C24-226 24-252 0-270 C-24-252-24-226 0-206Z'], [40, 'M0-272 a7 7 0 1 0 .1 0Z'], [24, 'M0-288 C22-296 26-318 0-328 C-26-318-22-296 0-288Z'],
]
const ROSACE = `<svg viewBox="-330 -330 660 660" aria-hidden="true">${DESSIN.map(([nb, d], c) => `<g style="--c:var(--fleur-${c + 1})"><g class="${s.tourne}" style="animation-duration:${38 + c * 9}s;animation-direction:${c % 2 ? 'reverse' : 'normal'}">${
  Array.from({ length: nb }, (_, i) => `<g transform="rotate(${360 / nb * i + (c % 2 ? 180 / nb : 0)})"><path class="${s.petale}" d="${d}" data-c="${c}" data-i="${i}"/></g>`).join('')}</g></g>`).join('')}<circle r="96" fill="#fff"/><circle r="96" fill="none" stroke="var(--fleur-anneau)" stroke-width="9"/></svg>`
const VEINE = `<svg viewBox="-32 -32 64 64" aria-hidden="true">${[0, 90, 180, 270].map(a => `<path d="M7 24V13q0-6 6-6h11" transform="rotate(${a})"/>`).join('')}</svg>`
const MIN = 270        // plus petite, on ne reconnaîtrait plus l'animal (88 px)
const COEUR = 96 / 660 // rayon du rond blanc, en parts de la rosace

const attends = (ms: number) => new Promise<void>(ok => { window.setTimeout(ok, ms) })
const POP = ressorts({ e: [0, 13, .55] }, [[0, { e: 1 }]], .8) as (t: number) => { e: number }
const popPas = Array.from({ length: 37 }, (_, i) => ({ scale: Math.max(0, POP(i / 60).e) }))
/** Vibration : Android ; l'iPhone n'en permet pas à une page. */
export const vibre = (motif: number | number[]) => { try { navigator.vibrate?.(motif) } catch { /* refusé */ } }

export function creeMoteur({ moi, autre }: { moi: Bete | null; autre: Bete | null }) {
  let racine: HTMLElement | null = null, dessus: HTMLElement | null = null, rosace: HTMLElement | null = null
  let scene: ReturnType<typeof createSceneFleur> | null = null, fx: ReturnType<typeof createFx> | null = null
  let etat: EtatFleur = { n: 0, justes: [], ratees: [] }, cadre: Cadre | null = null
  let ici = { x: 0, y: 0, t: 0 }, glisse = 0, humeur = 0, cote = -1, rire = '', dosAvant = false, appel = 0
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
  const couleur = (c: number) => getComputedStyle(document.documentElement).getPropertyValue(`--fleur-${c % 6 + 1}`).trim()
  const couleurs = () => [0, 1, 2, 3, 4, 5].map(couleur)
  const L = () => racine?.clientWidth ?? 0

  // ---------- Les pétales ----------
  const petales = (part: number) => {
    const p = place(etat.n, part)
    return p && rosace ? [...rosace.querySelectorAll<SVGElement>(`[data-c="${p.c}"][data-p="${p.p}"]`)] : []
  }
  function dessine() { // sans animation : arrivée, leçon reprise
    if (!rosace) return
    const parts = couronnes(etat.n)
    for (const x of rosace.querySelectorAll<SVGElement>(`.${s.petale}`)) {
      const c = Number(x.dataset.c), nb = DESSIN[c][0]
      delete x.dataset.on; delete x.dataset.rate
      if (parts[c]) x.dataset.p = String(Math.floor(Number(x.dataset.i) / nb * parts[c])); else delete x.dataset.p // couronne en filigrane
    }
    for (const i of etat.justes) for (const x of petales(i)) x.dataset.on = ''
    for (const i of etat.ratees) for (const x of petales(i)) x.dataset.rate = ''
  }
  function colore(part: number) {
    petales(part).forEach((x, i) => {
      x.dataset.on = ''; delete x.dataset.rate
      if (!calme) x.animate([{ transform: 'scale(.2)', opacity: .1 }, { transform: 'scale(1.35)', opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: i * 34, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })
    })
  }

  // ---------- Sa place ----------
  function pose({ x, y, t }: typeof ici) {
    ici = { x, y, t }
    if (!rosace) return
    const T = rosace.offsetWidth || 1, r = t * COEUR
    rosace.style.transform = `translate(${x - T / 2}px, ${y - T / 2}px) scale(${t / T})`
    scene?.place({ x, y: y + r * 1.02, taille: r * 2.25, autre: { y: (cadre?.y ?? 0) + (cadre?.h ?? 0), taille: Math.min(L() * .34, (cadre?.h ?? 0) * .62) } })
  }
  function vers(cible: typeof ici, ms: number) { // la fleur et l'animal glissent ensemble, image par image
    cancelAnimationFrame(glisse)
    if (!ici.t || calme || !ms) { pose(cible); return }
    const de = ici, debut = performance.now()
    const pas = (n: number) => {
      const k = Math.min(1, Math.max(0, (n - debut) / ms)), e = 1 - (1 - k) ** 3
      pose({ x: de.x + (cible.x - de.x) * e, y: de.y + (cible.y - de.y) * e, t: de.t + (cible.t - de.t) * e })
      if (k < 1) glisse = requestAnimationFrame(pas)
    }
    glisse = requestAnimationFrame(pas)
  }
  function cale(ms = 420) {
    if (!racine) return
    racine.toggleAttribute('data-sans', !cadre) // la conversation, un téléphone couché : pas de fleur
    if (cadre) vers({ x: L() / 2, y: cadre.y + cadre.h * .42, t: Math.min(L() * 1.12, Math.max(MIN, cadre.h * 2.03)) }, ms)
  }

  // ---------- Bonne réponse ----------
  async function inonde(ou: Point, c: number) { // la couleur part du doigt, couvre tout, puis se retire dans la fleur
    if (calme || !racine || !cadre) return
    const f = document.createElement('i'), R = Math.hypot(L(), racine.clientHeight) * 1.05
    f.className = s.flot; f.style.cssText = `background:var(--fleur-flot, var(--fleur-${c + 1}));width:${2 * R}px;height:${2 * R}px;left:${-R}px;top:${-R}px`
    racine.append(f)
    const en = (x: number, y: number, e: number) => `translate(${x}px,${y}px) scale(${e})`
    try {
      await f.animate([{ transform: en(ou.x, ou.y, .01) }, { transform: en(ou.x, ou.y, 1) }], { duration: 330, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }).finished
      await attends(90)
      await f.animate([{ transform: en(ici.x, ici.y, 1) }, { transform: en(ici.x, ici.y, .09), opacity: 1, offset: .9 }, { transform: en(ici.x, ici.y, .07), opacity: 0 }], { duration: 430, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished
    } catch { /* écran quitté en route */ }
    f.remove()
  }
  const eclate = (n: number, force: number) => fx?.burst(ici.x, ici.y, { n, forme: 'petale', couleurs: couleurs(), v: [force * .35, force], vie: [1, 1.6], poids: 220, frein: 1.6, t: [4, 8.5] })

  function calmeTout() {
    humeur++
    scene?.calme()
    dessus?.querySelectorAll(`.${s.veine}, .${s.pfff}`).forEach(x => x.remove())
  }
  /** Ces parts se colorent ; ou : d'où part la couleur (le doigt). Tenue quand la fête est finie. */
  async function juste(parts: number[], ou: Point) {
    calmeTout()
    const p = place(etat.n, parts[0] ?? -1)
    if (!p) { await attends(640); return }
    etat = { ...etat, justes: [...new Set([...etat.justes, ...parts])], ratees: etat.ratees.filter(i => !parts.includes(i)) }
    const finie = parts.some(i => pleine(etat.n, place(etat.n, i)!.c, etat.justes)), { c } = p
    accord(parts[0], etat.n); souffle(); vibre(25)
    await inonde(ou, c)
    parts.forEach(colore)
    if (finie) { // la couronne est complète : la grande fête
      playSfx('streak', { volume: .8 }); vibre([30, 30, 60])
      scene?.coeur('saut', 'danse', 1); rosace?.setAttribute('data-vite', '')
      if (cadre) { for (const [i, d] of [0, .12, .24].entries()) fx?.anneau(ici.x, ici.y, couleur(c + i), { r0: 60, r1: L(), t: 22, vie: .9, delai: d }); eclate(60, 620) }
      await attends(1300); rosace?.removeAttribute('data-vite')
    } else {
      scene?.coeur('saut', 'fier', 1)
      if (cadre) { fx?.anneau(ici.x, ici.y, couleur(c), { r0: 60, r1: L() * .7, t: 16, vie: .7 }); eclate(22, 420) }
    }
    await attends(640)
  }

  // ---------- Erreur ----------
  function bulle(classe: string, html: string, x: number, y: number, ms: number) { // arrive sur un ressort, s'en va en douceur
    if (!dessus || !cadre) return null
    const b = document.createElement('b'); b.className = classe; b.innerHTML = html; dessus.append(b)
    b.style.translate = `${Math.min(L() - b.offsetWidth - 6, Math.max(6, x - b.offsetWidth / 2))}px ${Math.max(6, y - b.offsetHeight / 2)}px`
    if (!calme) b.animate(popPas, { duration: 600 })
    window.setTimeout(() => { b.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: .8 }], { duration: 190, easing: 'ease-in', fill: 'forwards' }).finished.then(() => b.remove(), () => b.remove()) }, ms)
    return b
  }
  async function vexe(c: number) { // il sursaute, nous fixe furieux, puis se détourne
    const h = ++humeur, r = ici.t * COEUR, encore = () => h === humeur && Boolean(racine)
    scene?.coeur('vexe', 'repos', c)
    if (calme || moi?.malade) return
    await attends(1020 / NERF); if (!encore()) return
    bulle(s.veine, VEINE, ici.x - c * r * .95, ici.y - r * 1.05, 720 / NERF + 60)
    await attends(1040 / NERF); if (!encore()) return
    const b = bulle(`${s.haha} ${s.pfff}`, 'Pfff !', ici.x - c * L() * .3, ici.y - r * .9, 900); if (b) b.dataset.cote = String(-c)
    playSfx('huff', { volume: 1.1 })
  }
  /** Raté. moquerie : c'est le moment (tauntDue) ; l'animal de l'autre vient s'il est là, sinon le mien est simplement désolé. */
  function erreur(moquerie: boolean) {
    const c = -cote, dos = !dosAvant && Math.random() < .5
    const venu = moquerie && cadre ? scene?.moque(c, dos) : null
    if (!venu) { calmeTout(); scene?.coeur('desole', 'desole', 1); return }
    cote = c; dosAvant = dos
    playSfx('zip', { volume: .6 }); rire = tauntSound(rire); playSfx(rire, { delay: .24 })
    window.setTimeout(() => { if (racine) void vexe(c) }, 130)
    const taille = Math.min(L() * .34, cadre!.h * .62)
    window.setTimeout(() => { const b = bulle(s.haha, 'HA HA', L() / 2 + c * L() * .335 - c * 22, cadre ? cadre.y + cadre.h - taille * .98 - 20 : 0, 1500 / NERF); if (b) b.dataset.cote = String(c) }, 380)
  }

  return {
    monte(toile: HTMLElement, au: HTMLElement) {
      racine = toile; dessus = au
      rosace = document.createElement('div'); rosace.className = s.rosace; rosace.innerHTML = ROSACE
      const boite = document.createElement('div'); boite.className = s.animaux
      toile.append(rosace, boite)
      fx = calme ? null : createFx(); scene = createSceneFleur(boite, { moi, autre })
      void scene.pret.then((ok: boolean) => { if (ok) boite.dataset.pret = ''; appel = window.setTimeout(() => { void scene?.appelle() }, 1200) }) // le mien d'abord ; l'autre ne sert qu'à la 2e erreur
      dessine(); cale(0)
      const ro = new ResizeObserver(() => cale(0)); ro.observe(toile)
      return () => {
        ro.disconnect(); cancelAnimationFrame(glisse); clearTimeout(appel); humeur++
        scene?.dispose(); fx?.dispose(); toile.replaceChildren(); au.replaceChildren()
        racine = dessus = rosace = scene = fx = null
      }
    },
    /** La fleur telle qu'elle est, sans animation. */
    montre(e: EtatFleur) { etat = e; dessine() },
    juste, erreur,
    /** Il oublie sa colère : c'est finalement juste. */
    calme() { calmeTout(); scene?.coeur('fier', 'repos', 1) },
    /** Ces parts resteront vides. */
    ratee(parts: number[]) { etat = { ...etat, ratees: [...new Set([...etat.ratees, ...parts.filter(p => !etat.justes.includes(p))])] }; for (const i of parts) if (!etat.justes.includes(i)) for (const x of petales(i)) x.dataset.rate = '' },
    /** Une nouvelle question : il se repose, sauf s'il est encore en train de se vexer. */
    question() { if (!dessus?.childElementCount) scene?.coeur('repos', 'repos', 1) },
    cadre(c: Cadre | null) { if (c?.y === cadre?.y && c?.h === cadre?.h) return; const avant = cadre; cadre = c; cale(avant ? 420 : 0) },
  }
}
