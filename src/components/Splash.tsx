// Ouverture de l'app : l'écran de chargement (papier, logo couleur du thème) avec le mot « Capy » posé.
// Les données arrivent du réseau pendant ce temps, mais les écrans n'entrent qu'après (`onDone`).
// Pas prêt : le logo reste affiché. Un toucher passe l'animation (dès que l'app est prête).
// DÉMO (jetable, demande de Glady : plus d'écriture manuscrite) : une fois prêt, le mot fonce vers nous, on entre
// dans les lettres, on traverse un nuage, et la caméra de l'accueil plonge vers le lieu de l'animal
// (src/lib/arrivee.ts, option plongee de js/animals.js).
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LETTERS, VIEWBOX } from './logoPaths'

const MIN_MS = 700                 // le mot se lit au moins ce temps avant de foncer
const ZOOM_S = 1.4                 // le mot fonce vers nous (s)
const NUAGE_IN = [.85, 1.38]       // le nuage se forme (s, depuis le départ du mot)
const NUAGE_OUT_S = .95            // puis se dissipe sur la plongée (s)

type Phase = 'ecrit' | 'zoom' | 'nuage' | 'fini'

export function Splash({ ready, onDone, onWritten }: { ready: boolean; onDone: () => void; onWritten?: () => void }) {
  const still = useReducedMotion()
  const [played, setPlayed] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setPlayed(true), MIN_MS)
    return () => clearTimeout(id)
  }, [])
  // DÉMO : le mot est posé, l'accueil peut se charger dessous
  useEffect(() => { if (played) onWritten?.() }, [played, onWritten])

  // Une fois parti, il ne revient jamais (se reconnecter repasse par « loading »)
  const [phase, setPhase] = useState<Phase>('ecrit')
  if (phase === 'ecrit' && ready && played) setPhase(still ? 'nuage' : 'zoom')
  useEffect(() => {
    if (phase === 'ecrit') return
    if (still) { onDone(); setPhase('fini'); return } // mouvements réduits : le fondu d'avant
    if (phase === 'zoom') { const id = setTimeout(() => { onDone(); setPhase('nuage') }, NUAGE_IN[1] * 1000); return () => clearTimeout(id) }
    if (phase === 'nuage') { const id = setTimeout(() => setPhase('fini'), NUAGE_OUT_S * 1000 + 50); return () => clearTimeout(id) }
  }, [phase, still, onDone])

  const zoom = phase === 'zoom'
  return (
    <>
      <AnimatePresence>
        {(phase === 'ecrit' || zoom) && (
          <motion.div key="splash" className="splash" onPointerDown={() => setPlayed(true)}
            animate={zoom ? { backgroundColor: 'rgba(255,255,255,0)' } : undefined} // le papier s'efface : le monde apparaît entre les lettres
            transition={{ backgroundColor: { delay: .55, duration: .45 } }}
            exit={{ opacity: 0, transition: { duration: still ? .45 : .01 } }}>
            {/* Le mot grandit en progression géométrique : on avance à vitesse constante, un léger élan au départ.
                C'est sa taille (height) qui change, pas un transform : le tracé est redessiné net à chaque image
                (agrandi par transform, il restait une petite image étirée, floue) */}
            <motion.svg viewBox={VIEWBOX} role="img" aria-label="Capy"
              animate={zoom ? { height: ['1.9rem', '2.85rem', '5.7rem', '13.3rem', '30.4rem', '76rem'] } : { height: '1.9rem' }}
              transition={{ height: { duration: ZOOM_S, ease: 'linear', times: [0, .26, .46, .65, .83, 1] } }}>
              {LETTERS.map(l => <path key={l.id} d={l.d} fill="currentColor" fillRule="evenodd" />)}
            </motion.svg>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!still && (zoom || phase === 'nuage') && (
          <motion.div key="nuage" className="nuage" aria-hidden
            initial={{ opacity: 0, scale: .75 }}
            animate={phase === 'nuage' ? { opacity: 0, scale: 2.1 } : { opacity: 1, scale: 1.25 }}
            transition={phase === 'nuage'
              ? { opacity: { duration: NUAGE_OUT_S, ease: [.3, 0, .7, 1] }, scale: { duration: NUAGE_OUT_S, ease: 'easeOut' } }
              : { opacity: { delay: NUAGE_IN[0], duration: NUAGE_IN[1] - NUAGE_IN[0], ease: 'easeIn' }, scale: { delay: NUAGE_IN[0], duration: NUAGE_IN[1] - NUAGE_IN[0], ease: 'easeIn' } }}
            exit={{ opacity: 0, transition: { duration: .01 } }} />
        )}
      </AnimatePresence>
    </>
  )
}
