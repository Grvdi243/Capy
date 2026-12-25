// La fleur de la leçon, hors de React : la réponse juste se décolle de son bouton, devient pétale et ouvre sa part (js/fleur-vue.js),
// le ciel s'éclaircit, l'animal au centre réagit et celui de l'autre passe se moquer (js/scene-fleur.js). Démo validée par Glady le
// 25/12/2026 : design/maquettes-reussite/cinetic.html ; durées, tailles et couleurs viennent d'elle.
// creeMoteur({ moi, autre }) → poignée ; monte(toile, dessus) la branche à la page, demonte() rend tout.
import { place, pleine } from '../../js/fleur.js'
import { accord, souffle } from '../../js/fleur-son.js'
import { COEUR, creeFleurVue, creeVol } from '../../js/fleur-vue.js'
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

const VEINE = `<svg viewBox="-32 -32 64 64" aria-hidden="true">${[0, 90, 180, 270].map(a => `<path d="M7 24V13q0-6 6-6h11" transform="rotate(${a})"/>`).join('')}</svg>`
const MIN = 282  // plus petite, on ne reconnaîtrait plus l'animal (88 px)
const REMPLI = 230 // ms : la couleur remplit la réponse sous le doigt (.choiceGood), avant de s'en décoller

const attends = (ms: number) => new Promise<void>(ok => { window.setTimeout(ok, ms) })
const POP = ressorts({ e: [0, 13, .55] }, [[0, { e: 1 }]], .8) as (t: number) => { e: number }
const popPas = Array.from({ length: 37 }, (_, i) => ({ scale: Math.max(0, POP(i / 60).e) }))
/** Vibration : Android ; l'iPhone n'en permet pas à une page. */
export const vibre = (motif: number | number[]) => { try { navigator.vibrate?.(motif) } catch { /* refusé */ } }

export function creeMoteur({ moi, autre }: { moi: Bete | null; autre: Bete | null }) {
  let racine: HTMLElement | null = null, dessus: HTMLElement | null = null
  let vue: ReturnType<typeof creeFleurVue> | null = null, vol: ReturnType<typeof creeVol> | null = null
  let scene: ReturnType<typeof createSceneFleur> | null = null, fx: ReturnType<typeof createFx> | null = null
  let etat: EtatFleur = { n: 0, justes: [], ratees: [] }, cadre: Cadre | null = null
  let humeur = 0, cote = -1, rire = '', dosAvant = false, appel = 0
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lis = (nom: string) => getComputedStyle(document.documentElement).getPropertyValue(`--fleur-${nom}`).trim()
  const couleurs = () => [1, 2, 3, 4, 5, 6].map(c => lis(String(c)))
  const L = () => racine?.clientWidth ?? 0
  const ici = () => ({ x: vue?.x ?? 0, y: vue?.y ?? 0, t: vue?.t ?? 0 })

  /** Le ciel suit les bonnes réponses : de la nuit au petit matin. Ce que la fleur montre se lit aussi dans la page (tools/fleur_check.py). */
  function dis() {
    if (!racine) return
    racine.style.setProperty('--jour', String(etat.n ? etat.justes.length / etat.n : 0))
    Object.assign(racine.dataset, { parts: etat.n, justes: etat.justes.length, vides: etat.ratees.length })
  }

  // ---------- Sa place ----------
  function cale(net = false) {
    if (!racine) return
    racine.toggleAttribute('data-sans', !cadre) // la conversation, un téléphone couché : pas de fleur
    if (cadre) vue?.camera({ x: L() / 2, y: cadre.y + cadre.h * .42, t: Math.min(L() * 1.12, Math.max(MIN, cadre.h * 2.03)) }, { net })
  }
  /** L'animal suit la fleur, image par image. */
  const suit = ({ x, y, t }: { x: number; y: number; t: number }) => {
    const r = t * COEUR
    scene?.place({ x, y: y + r * 1.02, taille: r * 2.3, autre: { y: (cadre?.y ?? 0) + (cadre?.h ?? 0), taille: Math.min(L() * .34, (cadre?.h ?? 0) * .62) } })
  }

  // ---------- Bonne réponse ----------
  const eclate = (p: Point, n: number, force: number, c: string[]) => fx?.burst(p.x, p.y, { n, forme: 'petale', couleurs: c, v: [force * .35, force], vie: [.8, 1.5], poids: 190, frein: 1.6, t: [3.5, 8] })

  function calmeTout() {
    humeur++
    scene?.calme()
    dessus?.querySelectorAll(`.${s.veine}, .${s.pfff}`).forEach(x => x.remove())
  }
  /** Ces parts s'ouvrent. source : la réponse touchée, qui s'envole ; doigt : de quel côté. Tenue quand la fête est finie. */
  async function juste(parts: number[], source: HTMLElement | null, doigt: Point) {
    calmeTout()
    const p = place(etat.n, parts[0] ?? -1)
    if (!p) { source?.setAttribute('data-parti', ''); await attends(640); return }
    etat = { ...etat, justes: [...new Set([...etat.justes, ...parts])], ratees: etat.ratees.filter(i => !parts.includes(i)) }
    const finie = parts.some(i => pleine(etat.n, place(etat.n, i)!.c, etat.justes)), toutes = couleurs(), couleur = toutes[p.c], vole = Boolean(!calme && cadre && source?.isConnected)
    accord(parts[0], etat.n, .1, [0, 7]); vibre(12); scene?.coeur('ecoute', 'ecoute', 1) // tout de suite sous le doigt : c'est juste
    if (vole) await attends(REMPLI)
    let rang = -1
    if (vole && racine && vue && cadre && source!.isConnected) {
      const b = source!.getBoundingClientRect(), page = (source!.closest('main') ?? racine).getBoundingClientRect(), sens = doigt.x >= page.left + page.width / 2 ? 1 : -1
      const cible = vue.cible(parts[0], sens, { haut: cadre.y, bas: cadre.y + cadre.h, gauche: page.left, droite: page.right })
      if (cible) {
        rang = cible.rang; souffle(); source!.setAttribute('data-parti', '')
        await vol?.vole({ de: { x: b.left, y: b.top, l: b.width, h: b.height }, ou: cible.ou, couleur, cote: sens, bords: { gauche: page.left, droite: page.right } })
        if (!racine) return
        const z = cible.ou(); vue?.onde(z.x, z.y); eclate(z, 12, 240, [couleur, '#ffffff'])
      }
    }
    source?.setAttribute('data-parti', '')
    // Le contact, tout sur la même image : la part s'ouvre, l'onde passe, l'animal saute, l'accord sonne, le ciel s'éclaircit
    parts.forEach((i, k) => vue?.ouvre(i, k ? -1 : rang)); accord(parts[0], etat.n); vibre(28); dis()
    if (finie) { // la couronne est complète : elle se ramasse, puis éclot en tournant
      scene?.coeur('saut', 'danse', 1); await attends(430); if (!racine) return
      playSfx('streak', { volume: .8 }); await vue?.eclot(.7); vibre([30, 30, 60])
      if (cadre) eclate(ici(), 46, 620, [couleur, toutes[(p.c + 2) % 6], '#ffffff'])
      await attends(1050)
    } else { scene?.coeur('saut', 'fier', 1); await attends(760) }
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
    const h = ++humeur, { x, y, t } = ici(), r = t * COEUR, encore = () => h === humeur && Boolean(racine)
    scene?.coeur('vexe', 'repos', c)
    if (calme || moi?.malade) return
    await attends(1020 / NERF); if (!encore()) return
    bulle(s.veine, VEINE, x - c * r * .95, y - r * 1.05, 720 / NERF + 60)
    await attends(1040 / NERF); if (!encore()) return
    const b = bulle(`${s.haha} ${s.pfff}`, 'Pfff !', x - c * L() * .3, y - r * .9, 900); if (b) b.dataset.cote = String(-c)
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
      const fleur = document.createElement('canvas'), boite = document.createElement('div'), envol = document.createElement('canvas')
      fleur.className = s.fleur; boite.className = s.animaux; envol.className = s.envol
      toile.append(fleur, boite); au.append(envol)
      fx = calme ? null : createFx(); scene = createSceneFleur(boite, { moi, autre }); vol = creeVol(envol)
      vue = creeFleurVue(fleur, { teintes: { couronnes: couleurs(), fond: lis('fond'), nuit: lis('nuit'), bord: lis('bord') }, calme, place: suit })
      void scene.pret.then((ok: boolean) => { if (ok) boite.dataset.pret = ''; appel = window.setTimeout(() => { void scene?.appelle() }, 1200) }) // le mien d'abord ; l'autre ne sert qu'à la 2e erreur
      vue.montre(etat); dis(); cale(true)
      const ro = new ResizeObserver(() => cale(true)); ro.observe(toile)
      return () => {
        ro.disconnect(); clearTimeout(appel); humeur++
        const [a, b, c, d] = [scene, fx, vue, vol]
        racine = dessus = scene = fx = vue = vol = null
        a?.dispose(); b?.dispose(); c?.dispose(); d?.dispose(); toile.replaceChildren(); au.replaceChildren()
      }
    },
    /** La fleur telle qu'elle est, sans animation. */
    montre(e: EtatFleur) { etat = e; vue?.montre(e); dis() },
    juste, erreur,
    /** Il oublie sa colère : c'est finalement juste. */
    calme() { calmeTout(); scene?.coeur('fier', 'repos', 1) },
    /** Ces parts resteront vides. */
    ratee(parts: number[]) {
      const perdues = parts.filter(i => !etat.justes.includes(i))
      etat = { ...etat, ratees: [...new Set([...etat.ratees, ...perdues])] }
      for (const i of perdues) vue?.rate(i)
      dis()
    },
    /** Une nouvelle question : il se repose, sauf s'il est encore en train de se vexer. */
    question() { if (!dessus?.querySelector(`.${s.veine}, .${s.haha}`)) scene?.coeur('repos', 'repos', 1) },
    cadre(c: Cadre | null) { if (c?.y === cadre?.y && c?.h === cadre?.h) return; const avant = cadre; cadre = c; cale(!avant) },
  }
}
