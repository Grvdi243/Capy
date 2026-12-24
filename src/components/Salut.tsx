// La bulle de la connexion : le renard souhaite la bienvenue dans une langue, puis dans une autre.
// Les changements suivent son film (public/film/connexion.mp4, une boucle de 18 s) : deux fois il lance son ballon,
// et les lettres s'envolent du même côté. Film arrêté (économie d'énergie, mouvements réduits) : une horloge le remplace.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { EASE_OUT } from '../lib/mouvement'
import { useApp } from '../app/context'
import { Flag } from './Flag'
import { cx } from './ui'
import h from '../screens/Home.module.css'
import s from './Salut.module.css'

const BOUCLE = 18
// a : seconde du film où la phrase arrive ; sens : côté où partent les lettres de la précédente (-1 gauche, 1 droite)
const SALUTS = [
  { a: 0, sens: 1, of: 'français', langue: 'Français', mot: 'Salut !', suite: 'Bienvenue chez Capy.' },
  { a: 5, sens: -1, of: 'lingala', langue: 'Lingala', mot: 'Mbote !', suite: 'Boye malamu na Capy.' },       // le ballon part à gauche
  { a: 8.1, sens: 1, of: 'espagnol', langue: 'Español', mot: '¡Hola!', suite: 'Te doy la bienvenida a Capy.' }, // le ballon part à droite
  { a: 11.4, sens: -1, of: 'anglais', langue: 'English', mot: 'Hi!', suite: 'Welcome to Capy.' },             // il se couche
  { a: 14.7, sens: 1, of: 'portugais', langue: 'Português', mot: 'Olá!', suite: 'Boas-vindas ao Capy.' },     // il se relève
] as const

// Numéro de la phrase à montrer. Un seul minuteur, réglé sur le prochain changement et recalé sur le film au passage
function usePhrase(film: RefObject<HTMLVideoElement | null>) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const debut = performance.now()
    let minuteur = 0
    const suivre = () => {
      const v = film.current
      const t = v && !v.paused && v.readyState > 1 ? v.currentTime : (performance.now() - debut) / 1000 % BOUCLE
      const i = SALUTS.findLastIndex(x => x.a <= t)
      setN(Math.max(0, i))
      const reste = (SALUTS[i + 1]?.a ?? BOUCLE) - t
      minuteur = window.setTimeout(suivre, Math.min(400, Math.max(20, reste * 1000)))
    }
    suivre()
    return () => clearTimeout(minuteur)
  }, [film])
  return n
}

// Les lettres sautent l'une après l'autre ; celles d'avant sont soufflées du côté du ballon
const lettre = {
  avant: ({ sens }: { sens: number }) => ({ opacity: 0, y: 24, rotate: -16 * sens, scale: .7 }),
  la: ({ i }: { i: number }) => ({
    opacity: 1, y: 0, rotate: 0, scale: 1,
    transition: { type: 'spring' as const, stiffness: 520, damping: 15, delay: .03 + i * .035, opacity: { duration: .1, delay: .03 + i * .035 } },
  }),
  apres: (sens: number) => ({ opacity: 0, x: 26 * sens, y: -30, rotate: 32 * sens, transition: { duration: .24, ease: EASE_OUT } }),
}
const mot = {
  avant: { opacity: 0, y: 12 },
  la: (i: number) => ({ opacity: 1, y: 0, transition: { duration: .3, ease: EASE_OUT, delay: .16 + i * .05 } }),
  apres: { opacity: 0, transition: { duration: .1 } },
}
const etiquette = {
  avant: { opacity: 0, rotateX: -90 },
  la: { opacity: 1, rotateX: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 17, delay: .08 } },
  apres: { opacity: 0, rotateX: 90, transition: { duration: .12, ease: EASE_OUT } },
}

// Mouvements réduits : un simple fondu, rien ne se déplace
const fondu = { avant: { opacity: 0 }, la: { opacity: 1, transition: { duration: .3, delay: .15 } }, apres: { opacity: 0, transition: { duration: .15 } } }

export function Salut({ film, className }: { film: RefObject<HTMLVideoElement | null>; className?: string }) {
  const { t } = useApp()
  const calm = useReducedMotion()
  const n = usePhrase(film)
  const { sens, of, langue, mot: salut, suite } = SALUTS[n]
  const [bulle, animate] = useAnimate<HTMLDivElement>()
  const [large, setLarge] = useState<number | 'auto'>('auto')

  // La bulle prend la largeur de sa phrase (et la reprend quand la police arrive)
  const mesure = useCallback((el: HTMLElement | null) => {
    if (!el) return
    const o = new ResizeObserver(() => setLarge(el.offsetWidth))
    o.observe(el)
    return () => o.disconnect()
  }, [])

  // Le coup du ballon : elle se soulève, penche du même côté et retombe
  const vue = useRef(n)
  useEffect(() => {
    if (vue.current === n) return
    vue.current = n
    if (calm) return
    animate(bulle.current, { y: [0, -9, 0], rotate: [0, 2.4 * sens, 0], scaleY: [1, 1.05, 1] }, { duration: .55, times: [0, .3, 1], ease: ['easeOut', [.34, 1.56, .64, 1]] })
  }, [n, sens, calm, animate, bulle])

  return (
    // Un lecteur d'écran entend la bienvenue une fois, pas une langue toutes les trois secondes
    <motion.div
      className={cx(s.salut, className)} role="img" aria-label={t.capyHello}
      initial={{ scale: .6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 18 } }}
      exit={{ scale: .85, opacity: 0, transition: { duration: .1 } }}
    >
      <div ref={bulle} className={cx(h.bubble, s.bulle)}>
        <motion.div className={s.place} initial={false} animate={{ width: large }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 24 }}>
          <AnimatePresence initial={false} custom={sens}>
            <motion.div key={n} ref={mesure} className={s.phrase} initial="avant" animate="la" exit="apres">
              <span className={s.mot} data-connu={of === 'français' || undefined}>
                {Array.from(salut, (c, i) => (
                  <motion.span key={i} custom={{ i, sens }} variants={calm ? fondu : lettre}>{c}</motion.span>
                ))}
              </span>
              <span className={s.suite}>
                {suite.split(' ').map((m, i) => <motion.span key={i} custom={i} variants={calm ? fondu : mot}>{m}</motion.span>)}
              </span>
            </motion.div>
          </AnimatePresence>
        </motion.div>
        <div className={s.langues}>
          <AnimatePresence initial={false}>
            <motion.span key={n} className={s.langue} variants={calm ? fondu : etiquette} initial="avant" animate="la" exit="apres">
              <Flag of={of} size={20} /> {langue}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
