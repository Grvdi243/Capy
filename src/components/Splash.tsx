// Ouverture de l'app : l'écran de chargement (papier, logo couleur du thème) où « Capy » s'écrit au stylo.
// Chaque lettre est la vraie forme du logo, découverte par un trait épais (`pen`) dans un masque.
// Les données arrivent du réseau pendant ce temps, mais les écrans n'entrent qu'après (`onDone`) :
// charger la scène 3D en même temps figeait l'écriture. Pas prêt : le logo reste affiché.
// Un toucher passe l'animation (dès que l'app est prête).
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LETTERS, VIEWBOX } from './logoPaths'

const START = [.1, .48, .84, 1.24] // début de chaque lettre (s)
const WRITE = [.42, .42, .46, .42] // durée de chaque lettre (s)
const DONE_MS = 1950               // tout est écrit : on peut entrer
const [x, y, width, height] = VIEWBOX.split(' ')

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
  const [gone, setGone] = useState(false)
  if (!gone && ready && played) setGone(true)
  useEffect(() => { if (gone) onDone() }, [gone, onDone])

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div key="splash" className="splash" onPointerDown={() => setPlayed(true)} exit={{ opacity: 0, transition: { duration: .45 } }}>
          <svg viewBox={VIEWBOX} role="img" aria-label="Capy">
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
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
