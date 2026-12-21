// Ouverture de l'app : Capy s'écrit comme au stylo sur un fond de la couleur de l'icône (--forest),
// un trait moutarde le souligne, les lettres sautillent, puis le panneau se lève sur l'app.
// Chaque lettre est la vraie forme du logo, découverte par un trait épais (`pen`) dans un masque.
// L'app charge dessous pendant ce temps ; si elle n'est pas prête, les lettres continuent de sautiller.
// Un toucher passe l'animation (dès que l'app est prête).
import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { LETTERS } from './logoPaths'

const START = [.1, .48, .84, 1.24] // début de chaque lettre (s)
const WRITE = [.42, .42, .46, .42] // durée de chaque lettre (s)
const LINE = 1.62                  // le trait qui souligne
const WRITTEN_MS = 1950            // tout est écrit : les lettres sautillent
const DONE_MS = 2500               // au plus tôt, le panneau se lève

export function Splash({ ready }: { ready: boolean }) {
  const still = useReducedMotion()
  const [written, setWritten] = useState(false)
  const [played, setPlayed] = useState(false)

  useEffect(() => {
    const a = setTimeout(() => setWritten(true), WRITTEN_MS)
    const b = setTimeout(() => setPlayed(true), still ? 600 : DONE_MS)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [still])

  // Une fois levé, le panneau ne revient jamais (se déconnecter repasse par « loading »)
  const [gone, setGone] = useState(false)
  if (!gone && ready && played) setGone(true)

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div
          key="splash"
          className="splash"
          onPointerDown={() => setPlayed(true)}
          exit={still
            ? { opacity: 0, transition: { duration: .2 } }
            : { transform: 'translateY(-105%)', transition: { duration: .55, ease: [.7, 0, .25, 1] } }}
          initial={{ transform: 'translateY(0%)' }}
        >
          <svg viewBox="425 380 1201 600" role="img" aria-label="Capy">
            {!still && (
              <defs>
                {LETTERS.map((l, i) => (
                  <mask key={l.id} id={`pen-${l.id}`} maskUnits="userSpaceOnUse" x="425" y="380" width="1201" height="600">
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
            {LETTERS.map((l, i) => (
              <motion.g
                key={l.id}
                animate={written && !still ? { y: [0, -46, 0, -10, 0] } : undefined}
                transition={{ duration: .5, times: [0, .35, .7, .85, 1], delay: i * .07, repeat: Infinity, repeatDelay: .9 }}
              >
                {/* Écrite, la lettre perd son masque : la forme exacte du logo */}
                <path d={l.d} fill="currentColor" fillRule="evenodd" mask={still || written ? undefined : `url(#pen-${l.id})`} />
              </motion.g>
            ))}
            <motion.path
              className="splashLine"
              d="M 640 938 C 830 900 1010 962 1190 925 C 1290 905 1360 915 1420 925"
              fill="none" strokeWidth={26} strokeLinecap="round"
              initial={still ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ pathLength: { delay: LINE, duration: .4, ease: 'easeOut' }, opacity: { delay: LINE, duration: .01 } }}
            />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
