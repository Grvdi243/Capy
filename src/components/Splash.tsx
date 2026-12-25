// Ouverture de l'app : l'écran de chargement (papier, logo couleur du thème) avec le mot « Capy » posé.
// Les données arrivent du réseau pendant ce temps, mais les écrans n'entrent qu'après (`onDone`).
// Pas prêt : le logo reste affiché. Un toucher passe l'animation (dès que l'app est prête).
// L'arrivée (demande de Glady, 25/12/2026) : une fois prêt, le mot fonce vers nous et on entre par le trou du « a » : le monde (la pièce
// de l'animal, vue du ciel) se voit dedans, le trou grandit jusqu'à remplir l'écran, des nuages viennent à notre
// rencontre, on les traverse, et la caméra de l'accueil plonge (src/lib/arrivee.ts, option plongee de js/animals.js).
// Deux entrées (demande de Glady, 25/12/2026) : les nuages ne mènent qu'à l'accueil, chez son animal (`nuages`). Vers la
// connexion ou l'inscription, le mot glisse du centre jusqu'à sa place de logo pendant que le papier s'efface.
// Le mot est dessiné sur un canvas plein écran à chaque image (net à toute taille) ; le papier est un rectangle
// du même dessin, percé du trou (evenodd).
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LETTERS, VIEWBOX } from './logoPaths'
import { textureNuage } from '../lib/nuage'
import { isNight } from '../../js/behavior.js'

const MIN_MS = 500                 // le mot se lit au moins ce temps avant de foncer
const ZOOM_S = .9                  // le mot fonce vers nous (s) ; tout, jusqu'à la caméra posée, tient en moins de 2 s
const VOILE_S = .55                // le blanc du nuage se dissipe sur la plongée (s)
const GLISSE_S = .7                // vers la connexion : le mot rejoint sa place (s)
const PAPIER_S = .45               // et le papier s'efface (s)
const [GAUCHE_MOT, HAUT_MOT, , HAUTEUR_MOT] = VIEWBOX.split(' ').map(Number) // le cadre du logo (unités)
const TROU = { x: 889.6, y: 704.8, w: 54.7, h: 46.1 } // le trou du « a » (unités du logo), calculé sur son tracé
const TROU_D = LETTERS[1].d.slice(LETTERS[1].d.lastIndexOf('M')) // son contour : le second sous-chemin du « a »
// Le papier : un rectangle de 40 000 unités autour du mot, assez pour couvrir l'écran à la plus petite taille
// (un rectangle « infini » coûtait cher à dessiner à chaque image)
const PAPIER = 'M -19000 -19000 h 40000 v 40000 h -40000 Z'
const PAPIER_PLEIN = new Path2D(PAPIER), PAPIER_PERCE = new Path2D(`${PAPIER} ${TROU_D}`), LETTRES = LETTERS.map(l => new Path2D(l.d))
// Les nuages qu'on traverse : position de départ (fraction de l'écran, depuis le centre), taille (vmin), retard (s)
const NUAGES = [
  { x: -.22, y: -.18, t: 80, d: 0, r: -8 }, { x: .26, y: .12, t: 95, d: .05, r: 14 }, { x: -.08, y: .3, t: 70, d: .11, r: 180 },
  { x: .3, y: -.28, t: 75, d: .15, r: -170 }, { x: -.3, y: .06, t: 100, d: .19, r: 6 }, { x: .05, y: -.08, t: 120, d: .25, r: 192 },
]

type Phase = 'ecrit' | 'zoom' | 'nuage' | 'glisse' | 'fini'

export function Splash({ ready, nuages, onDone, onWritten }: { ready: boolean; nuages: boolean; onDone: () => void; onWritten?: () => void }) {
  const still = useReducedMotion()
  const [played, setPlayed] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setPlayed(true), MIN_MS)
    return () => clearTimeout(id)
  }, [])
  // Le mot est posé : l'accueil peut se charger dessous
  useEffect(() => { if (played) onWritten?.() }, [played, onWritten])

  // Une fois parti, il ne revient jamais (se reconnecter repasse par « loading »)
  const [phase, setPhase] = useState<Phase>('ecrit')
  if (phase === 'ecrit' && ready && played) setPhase(still ? 'nuage' : nuages ? 'zoom' : 'glisse')
  useEffect(() => {
    if (phase === 'ecrit') return
    if (still) { onDone(); setPhase('fini'); return } // mouvements réduits : le fondu d'avant
    if (phase === 'glisse') { onDone(); return } // l'écran est dessous ; la fin : le dessin, plus bas
    if (phase === 'zoom') { const id = setTimeout(() => { onDone(); setPhase('nuage') }, ZOOM_S * 1000); return () => clearTimeout(id) }
    if (phase === 'nuage') { const id = setTimeout(() => setPhase('fini'), VOILE_S * 1000 + 50); return () => clearTimeout(id) }
  }, [phase, still, onDone])

  // Le mot : posé au centre à sa taille habituelle (1.9rem de haut), puis le trou du « a » vient sur nous.
  // Dessiné sur un canvas (Path2D, rendu par la carte graphique et découpé à l'écran) : en SVG, les tracés
  // immenses coûtaient 50 à 130 ms l'image sur la deuxième moitié du zoom.
  const toile = useRef<HTMLCanvasElement>(null)
  // Les textures des nuages, calculées une fois pendant que le mot est posé (avant le zoom : aucun à-coup pendant)
  // La nuit (22 h à 7 h, l'heure de l'appareil, comme la scène) : ciel marine et nuées gris-bleu
  const [nuit] = useState(() => isNight())
  const [textures, setTextures] = useState<string[]>([])
  useEffect(() => { if (!still) setTextures([0, 1, 2].map(g => textureNuage(g, nuit))) }, [still, nuit])
  const zoom = phase === 'zoom'
  useEffect(() => {
    const c = toile.current
    if (!c || phase === 'nuage' || phase === 'fini') return
    const ctx = c.getContext('2d')!
    const style = getComputedStyle(c.parentElement!)
    const papier = style.getPropertyValue('--paper').trim() || '#f7f4ee', encre = style.color
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const s0 = 1.9 * rem / HAUTEUR_MOT
    // Le trou du « a » est au centre de l'écran dès le départ (le mot est décalé de quelques pixels) : le zoom
    // est alors une pure mise à l'échelle autour du centre, sans glissement
    const taille = () => {
      const dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      return dpr
    }
    const dessine = (s: number, cx: number, cy: number, perce: boolean) => {
      taille()
      const W = innerWidth, H = innerHeight
      ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.translate(-cx, -cy)
      ctx.fillStyle = papier; ctx.fill(perce ? PAPIER_PERCE : PAPIER_PLEIN, 'evenodd')
      ctx.fillStyle = encre; for (const l of LETTRES) ctx.fill(l, 'evenodd')
    }
    if (phase === 'glisse') {
      // Le logo de l'écran d'arrivée (Brand) ; un écran sans logo : simple fondu
      const cible = document.querySelector<SVGElement>('[data-logo]')
      if (!cible) { setPhase('fini'); return }
      const couleur = getComputedStyle(cible).color
      // Un seul mot à l'écran : le vrai logo attend que le nôtre soit posé, et la bulle, sur son chemin, aussi (global.css)
      const page = document.documentElement
      page.dataset.glisse = ''
      let t = 0, avant = 0
      let id = 0
      const tic = (now: number) => {
        if (avant) t += Math.min(50, now - avant) / 1000 // téléphone occupé : le mot prend du retard, il ne saute pas
        avant = now
        const p = Math.min(1, t / GLISSE_S)
        const e = 1 - Math.pow(1 - Math.pow(p, 1.5), 3.5) // départ doux, longue traîne
        const r = cible.getBoundingClientRect(), s1 = r.height / HAUTEUR_MOT
        const s = s0 * Math.pow(s1 / s0, e)
        // où se trouve le trou du « a » : du centre de l'écran à sa place dans le logo
        const x = innerWidth / 2 + (r.left + (TROU.x - GAUCHE_MOT) * s1 - innerWidth / 2) * e
        const y = innerHeight / 2 + (r.top + (TROU.y - HAUT_MOT) * s1 - innerHeight / 2) * e
        const dpr = taille()
        ctx.globalAlpha = Math.pow(1 - Math.min(1, t / PAPIER_S), 1.5)
        ctx.fillStyle = papier; ctx.fillRect(0, 0, innerWidth, innerHeight)
        ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (x - TROU.x * s), dpr * (y - TROU.y * s))
        // sa couleur suit : celle du papier, puis celle du logo sur la scène
        for (const [c, a] of [[encre, 1], [couleur, e]] as const) { ctx.globalAlpha = a; ctx.fillStyle = c; for (const l of LETTRES) ctx.fill(l, 'evenodd') }
        ctx.globalAlpha = 1
        if (p < 1) id = requestAnimationFrame(tic)
        else { delete page.dataset.glisse; setPhase('fini') }
      }
      id = requestAnimationFrame(tic)
      return () => { cancelAnimationFrame(id); delete page.dataset.glisse }
    }
    if (!zoom) { dessine(s0, TROU.x, TROU.y, false); return }
    // Progression géométrique (on avance à vitesse constante), un élan au départ dont la vitesse se raccorde
    // sans à-coup (parabole puis droite, même pente au raccord) ; le trou finit par déborder l'écran
    const fin = 1.7 * Math.max(innerWidth / TROU.w, innerHeight / TROU.h)
    const P0 = .35, norme = 1 - P0 / 2
    const elan = (p: number) => (p < P0 ? p * p / (2 * P0) : p - P0 / 2) / norme
    const debut = performance.now()
    let id = 0
    const tic = (now: number) => {
      const p = Math.min(1, (now - debut) / (ZOOM_S * 1000))
      dessine(s0 * Math.pow(fin / s0, elan(p)), TROU.x, TROU.y, true)
      if (p < 1) id = requestAnimationFrame(tic)
    }
    id = requestAnimationFrame(tic)
    return () => cancelAnimationFrame(id)
  }, [zoom, phase])

  return (
    <>
      <AnimatePresence>
        {(phase === 'ecrit' || zoom || phase === 'glisse') && (
          <motion.div key="splash" className="splash" onPointerDown={() => setPlayed(true)} style={phase === 'glisse' ? { pointerEvents: 'none' } : undefined} exit={{ opacity: 0, transition: { duration: zoom ? .01 : .45 } }}>
            {/* le papier, percé du trou du « a » (evenodd : un rectangle moins le contour du trou) : le monde se voit au travers */}
            <canvas ref={toile} className="mot" role="img" aria-label="Capy" />
          </motion.div>
        )}
      </AnimatePresence>
      {/* Les nuages : derrière le mot, en place dès le départ (par le trou, on voit d'abord le ciel et les nuages,
          jamais le sol), ils viennent sur nous et nous enveloppent ; puis tout se dissipe sur la plongée */}
      <AnimatePresence>
        {!still && (zoom || phase === 'nuage') && (
          <motion.div key="nuages" className="nuages" data-nuit={nuit || undefined} aria-hidden
            initial={{ opacity: 1 }} animate={{ opacity: phase === 'nuage' ? 0 : 1 }}
            transition={{ duration: VOILE_S, ease: [.35, 0, .65, 1] }}>
            {NUAGES.map((n, i) => (
              <motion.i key={i} style={{ width: `${n.t}vmin`, height: `${n.t * .75}vmin`, left: `calc(50% + ${n.x * 100}vw)`, top: `calc(50% + ${n.y * 100}vh)`, backgroundImage: textures.length ? `url(${textures[i % textures.length]})` : undefined }}
                initial={{ x: '-50%', y: '-50%', scale: .4, rotate: n.r }}
                animate={{ x: `${-50 + n.x * 260}%`, y: `${-50 + n.y * 260}%`, scale: 3.6, rotate: n.r + (i % 2 ? 9 : -9) }}
                transition={{ delay: n.d, duration: ZOOM_S + VOILE_S - n.d, ease: [.55, 0, .85, .55] }} />
            ))}
            {/* le blanc du passage : seulement au tout dernier instant, quand on est dans la nuée */}
            <motion.b initial={{ opacity: 0 }} animate={{ opacity: .92 }} transition={{ delay: ZOOM_S - .12, duration: .14, ease: 'easeIn' }} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
