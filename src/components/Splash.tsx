// Ouverture de l'app : l'écran de chargement (papier, logo couleur du thème) où « Capy » s'écrit au stylo.
// Chaque lettre est la vraie forme du logo, découverte par un trait épais (`pen`) dans un masque.
// Les données arrivent du réseau pendant ce temps, mais les écrans n'entrent qu'après (`onDone`) :
// charger la scène 3D en même temps figeait l'écriture. Pas prêt : le logo reste affiché.
// Un toucher passe l'animation (dès que l'app est prête).
// DÉMO (jetable) : une fois prêt, le mot fonce vers nous, on entre dans les lettres, on traverse un nuage,
// et la caméra de l'accueil plonge vers le lieu de l'animal (src/lib/arrivee.ts, option plongee de js/animals.js).
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LETTERS, VIEWBOX } from './logoPaths'

const START = [.1, .48, .84, 1.24] // début de chaque lettre (s)
const WRITE = [.42, .42, .46, .42] // durée de chaque lettre (s)
const DONE_MS = 1950               // tout est écrit : on peut entrer
const ZOOM_S = 1.4                 // le mot fonce vers nous (s)
const NUAGE_IN = [.85, 1.38]       // le nuage se forme (s, depuis le départ du mot)
const NUAGE_OUT_S = .95            // puis se dissipe sur la plongée (s)
const [x, y, width, height] = VIEWBOX.split(' ')

type Phase = 'ecrit' | 'zoom' | 'nuage' | 'fini'

export function Splash({ ready, onDone, onWritten }: { ready: boolean; onDone: () => void; onWritten?: () => void }) {
  const still = useReducedMotion()
  const [played, setPlayed] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setPlayed(true), still ? 600 : DONE_MS)
    return () => clearTimeout(id)
  }, [still])
  // DÉMO : le mot est écrit, l'accueil peut se charger dessous (la pièce 3D figeait l'écriture)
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
            <motion.svg viewBox={VIEWBOX} role="img" aria-label="Capy" style={{ transformOrigin: '39% 56%' }}
              animate={zoom ? { scale: [1, 1.5, 3.2, 8, 22, 70] } : { scale: 1 }} // progression géométrique : on avance à vitesse constante, un léger élan au départ
              transition={{ scale: { duration: ZOOM_S, ease: 'linear', times: [0, .26, .46, .65, .83, 1] } }}>
              {!still && (
                <defs>
                  {LETTERS.map((l, i) => (
                    <mask key={l.id} id={`pen-${l.id}`} maskUnits="userSpaceOnUse" x={x} y={y} width={width} height={height}>
                      <motion.path
                        d={l.pen} fill="none" stroke="#fff" strokeWidth={170} strokeLinecap="round" strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          pathLength: { delay: START[i], duration: WRITE[i], ease: [.45, .05, .4, 1] },
                          opacity: { delay: START[i], duration: .01 },
                        }}
                      />
                    </mask>
                  ))}
                </defs>
              )}
              {/* Écrite, la lettre perd son masque : la forme exacte du logo */}
              {LETTERS.map(l => (
                <path key={l.id} d={l.d} fill="currentColor" fillRule="evenodd" mask={still || played ? undefined : `url(#pen-${l.id})`} />
              ))}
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
