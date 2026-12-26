// Quand mon animal parle, à l'accueil : une horloge regarde s'il a quelque chose à dire (js/parole.js) et si c'est le moment.
// Il ne dérange jamais ce qu'on fait : fiche, menu, message, farce, urgence, lettre… il attend, ou se tait.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { aDit, paroleUrl, phraseDe, prochain, repond, secretDe, textesDits } from '../../js/parole.js'
import { sfxEnabled, sfxReady } from '../../js/sfx.js'
import type { PetStageHandle } from '../components/PetStage'
import type { Dite } from '../components/Parole'
import { memoireParole, prepareVoix, retiens, type MemoireParole } from './parole'
import type { Learning } from './types'

const TIC = 250, RETOUR = 2000, REESSAI = 5000, ANNONCE = 9000, RESTE = 60_000 // ms
let numero = 0

interface Vu {
  langue: Learning
  course: unknown
  passed: Set<string>
  femelle: boolean
  hunger: number
  love: number
  sick: boolean
  pret: boolean // l'accueil est posé, rien d'ouvert par-dessus
  occupe: boolean // un message flottant
}
export function useParole(stage: RefObject<PetStageHandle | null>, vu: Vu) {
  const [dite, setDite] = useState<Dite | null>(null)
  const [annonce, setAnnonce] = useState(false)
  const etat = useRef({ vu, dite, attente: null as { moment: string; jusque: number } | null, suivi: null as { quoi: 'mange' | 'soigne'; vu: boolean; jusque: number } | null, caresses: [] as number[], va: 0, pasAvant: 0, memoire: null as MemoireParole | null })
  useEffect(() => { etat.current.vu = vu; etat.current.dite = dite })

  useEffect(() => {
    const e = etat.current, monte = Date.now()
    e.pasAvant = monte + RETOUR
    prepareVoix(textesDits(vu.langue).map(t => paroleUrl(vu.langue, t)))
    let la = true
    const rafraichis = () => { void memoireParole().then(m => { if (la) e.memoire = m }) }
    rafraichis()

    const commence = (moment: string) => {
      const { langue, femelle, course } = e.vu
      const phrase = phraseDe(langue, moment, { femelle, heure: new Date().getHours() })
      stage.current?.setParle(true) // tout de suite : le temps que sa bulle arrive, il serait reparti chasser
      const sens = moment === 'secret' ? secretDe(langue, course as never).sens : undefined
      setDite({ id: ++numero, moment, langue, t: phrase.t, tr: sens ?? phrase.tr, url: paroleUrl(langue, phrase.t), ouvert: Boolean(sens) })
    }
    const tic = () => {
      const m = e.memoire, scene = stage.current, lui = scene?.etat(), t = Date.now(), v = e.vu
      if (!m || !scene || !lui) return
      const secret = !m.garde.secret && v.passed.has(secretDe(v.langue, v.course as never).id) && (sfxReady() || !sfxEnabled()) // elle ne se dit qu'une fois : autant l'entendre
      // Son bonjour ou sa phrase secrète passe avant une promenade ou une sieste ; pas plus d'une minute, si quelque chose l'empêche de parler
      scene.setReste(t - monte < RESTE && (m.seance.bonjour || secret))
      // Ce qu'on fait pour lui : il répondra quand il aura fini
      if (e.suivi) {
        if (lui[e.suivi.quoi]) e.suivi.vu = true
        else if (e.suivi.vu) { e.suivi = null; e.attente = { moment: 'merci', jusque: t + 12_000 } }
        if (e.suivi && t > e.suivi.jusque) e.suivi = null
      }
      if (v.sick && lui.touche < .6 && !e.attente) e.attente = { moment: 'malade', jusque: t + 5000 }
      if (e.attente && t > e.attente.jusque) e.attente = null
      if (e.dite || !v.pret || v.occupe || t < e.pasAvant || document.hidden || document.querySelector('[role=dialog]')) return
      if (e.va) { // il vient nous dire sa phrase secrète
        if (lui.vient && t - e.va < 9000) return
        e.va = 0
        if (lui.libre) commence('secret')
        return
      }
      if (!lui.libre || lui.vient || lui.cri < 1.1) return // il accourt, ou vient de pousser son petit cri
      if (e.attente) {
        const { moment } = e.attente
        e.attente = null
        if (repond(m.seance, t)) { commence(moment); return }
      }
      const quoi = prochain(m.seance, { maintenant: t, faim: v.hunger < 35, ennui: v.love < 35, malade: v.sick, secret, rencontre: typeof m.garde.rencontre === 'number' })
      if (!quoi) return
      if (quoi === 'secret' && scene.viens()) { e.va = t; return }
      commence(quoi)
    }
    const id = window.setInterval(tic, TIC)
    // Essais (fenêtre de triche) : ce moment tout de suite
    if (import.meta.env.DEV) Object.assign(window, { __tete: () => stage.current?.tete(), __parole: (moment: string) => {
      const lui = stage.current?.etat()
      if (e.dite || !stage.current || !lui?.libre || lui.vient || lui.cri < 1.1) return false
      if (moment === 'secret' && stage.current.viens()) e.va = Date.now(); else commence(moment)
      return true
    } })
    document.addEventListener('visibilitychange', rafraichis)
    return () => { la = false; clearInterval(id); document.removeEventListener('visibilitychange', rafraichis) }
  }, [stage, vu.langue])

  const id = dite?.id, moment = dite?.moment
  // La bulle a trouvé sa place : c'est dit (sinon il réessaiera un peu plus tard)
  const onMontre = useCallback(() => {
    const m = etat.current.memoire
    if (!m || !moment) return
    aDit(m.seance, moment, Date.now())
    if (moment === 'bonjour') retiens(m, { bonjour: Date.now() })
    if (moment === 'secret') retiens(m, { secret: true })
    if (!m.garde.annonce && m.garde.rencontre === null) { retiens(m, { annonce: true }); setAnnonce(true) } // un compte d'avant
  }, [moment])
  const onFin = useCallback(() => { etat.current.pasAvant = Date.now() + REESSAI; setDite(d => (d?.id === id ? null : d)) }, [id])
  useEffect(() => {
    if (!annonce) return
    const x = window.setTimeout(() => setAnnonce(false), ANNONCE)
    return () => clearTimeout(x)
  }, [annonce])

  const suis = useCallback((quoi: 'mange' | 'soigne') => { etat.current.suivi = { quoi, vu: false, jusque: Date.now() + 40_000 } }, [])
  // Trois caresses comptées de suite : il le dit ; une fois comprise, sa phrase secrète aussi
  const caresse = useCallback(() => {
    const e = etat.current, t = Date.now()
    e.caresses = [...e.caresses.filter(x => t - x < 9000), t]
    if (e.vu.sick || e.caresses.length < 3) return
    e.caresses = []
    e.attente = { moment: e.memoire?.garde.secret && Math.random() < .5 ? 'encore' : 'bien', jusque: t + 5000 }
  }, [])
  return { dite, annonce, onMontre, onFin, suis, caresse }
}
