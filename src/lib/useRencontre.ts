// La rencontre : le premier jour, juste après l'adoption (conception : docs/superpowers/specs/2026-12-26-animal-parle-maison-design.md ;
// démo validée par Glady : design/animal-parle). Il dort, on le réveille, il nous salue, il a faim, on le caresse, il demande un
// nom puis le nôtre, et dit une phrase qu'on ne comprend pas encore. Ici le déroulé, une étape après l'autre ; ce qu'on voit :
// src/components/Rencontre.tsx. L'étape en cours est retenue sur l'appareil : quittée, elle reprend là.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { DIT, etapeApres, etapeReprise, maReponse, paroleUrl, phraseDe, SALUT, secretDe, SENS_SALUT } from '../../js/parole.js'
import { FOOD } from '../../js/catalog.js'
import { playSfx } from '../../js/sfx.js'
import { pickVoice, wordUrl } from '../../js/voice.js'
import type { Dite } from '../components/Parole'
import type { PetStageHandle } from '../components/PetStage'
import { finitRencontre, dis, memoireConnue, prepareVoix, retiens, tais } from './parole'
import { api, FULL_BELLY } from './supabase'
import { suisGeste } from './usage'
import type { GameState, Learning } from './types'

export type Pose = 'dort' | 'ecoute' | 'faim' | 'couche'
// Ce que l'écran montre en bas
export type Bas =
  | { quoi: 'dort'; pret: boolean }
  | { quoi: 'devine'; choix: string[]; rates: string[]; juste?: string }
  | { quoi: 'reponds' | 'moi'; texte: string; demande?: string } // demande : son nom, quand il veut savoir le nôtre
  | { quoi: 'objets'; rates: string[] }
  | { quoi: 'compris'; phrase: string; sens: string }
  | { quoi: 'caresse' | 'bien' | 'nom' | 'enfin' | 'connus' }
  | { quoi: 'secret'; lecon: number }

interface Vu {
  langue: Learning
  course: unknown
  femelle: boolean
  nom: string
  prenom: string
  ventre: number
  cri: string // son petit cri (js/sfx.js)
  textes: { nom: string; valide: string; lecon: (n: number) => string }
  pret: boolean // la caméra est posée, rien par-dessus
  malade: boolean
  sait: (lecon: string) => boolean // une leçon déjà derrière nous (réussie, ou avant notre départ)
  route: (st: GameState) => void
  fini: (erreur: unknown) => void
}
interface Etat { etape: number; pose: Pose; dite: Dite | null; sens: boolean; fois: number; sort: boolean; bas: Bas | null }
const POSE: Record<number, Pose> = { 1: 'dort', 3: 'faim', 5: 'couche', 8: 'couche' }
const NOM_MAX = 4000 // ms : un réseau qui ne répond pas ne retient pas la fin
const CARESSES = 8, ERREURS = 2 // de quoi le caresser un vrai moment ; après deux erreurs, le sens se montre
let numero = 0

/** null : pas de rencontre (compte d'avant, déjà vécue). */
export function useRencontre(stage: RefObject<PetStageHandle | null>, vu: Vu) {
  const [etat, setEtat] = useState<Etat | null>(() => {
    const m = memoireConnue(), etape = m && etapeReprise(m.garde.rencontre, { nom: vu.nom })
    if (!etape) return null
    // Quittée il y a longtemps, retrouvé malade : on le soigne, ce n'est plus le premier jour
    if (vu.malade) { retiens(m, { rencontre: 'finie' }); return null }
    return { etape, pose: POSE[etape] ?? 'ecoute', dite: null, sens: false, fois: 0, sort: false, bas: null }
  })
  const vuRef = useRef(vu)
  useEffect(() => { vuRef.current = vu })
  const geste = useRef<(v: string) => void>(() => {}), voixFinie = useRef(() => {}), caresses = useRef(0), passer = useRef(() => {})
  const la = etat !== null

  useEffect(() => {
    const m = memoireConnue()
    const depart = m && etapeReprise(m.garde.rencontre, { nom: vuRef.current.nom })
    if (!la || !m || !depart) return
    const { langue, course, femelle, prenom, cri, textes } = vuRef.current
    let vivant = true, nom = vuRef.current.nom, erreur: unknown = null, nomEnvoye = true
    const connu = nom // choisi à l'inscription : il ne le redemande pas
    // Partie (« Passer », autre écran) : ce qui attend n'arrive jamais, rien d'autre à vérifier
    const tant = <T,>(p: Promise<T>) => new Promise<T>((ok, non) => { p.then(v => { if (vivant) ok(v) }, e => { if (vivant) non(e) }) })
    const attends = (ms: number) => tant(new Promise<void>(ok => { setTimeout(ok, ms) }))
    const quand = async (vrai: () => boolean, max: number) => { for (const fin = Date.now() + max; Date.now() < fin && !vrai();) await attends(100) }
    const change = (quoi: Partial<Etat>) => setEtat(e => e && { ...e, ...quoi })
    const bas = (b: Bas | null) => change({ bas: b })
    const touche = () => tant(new Promise<string>(ok => { geste.current = v => { geste.current = () => {}; ok(v) } }))
    const note = (etape: number) => { retiens(m, { rencontre: etape }); change({ etape }) }
    const envoie = (p: Promise<GameState>) => { p.then(st => vuRef.current.route(st), e => { erreur ??= e }); return p }

    // ---------- Sa bulle ----------
    const parle = (moment: string, plus: Partial<Dite> = {}) => {
      const { t, tr } = phraseDe(langue, moment, { femelle, rand: () => 0 })
      const fini = tant(new Promise<void>(ok => { voixFinie.current = ok }))
      change({ dite: { id: ++numero, moment, langue, t, tr, url: paroleUrl(langue, t), tenue: true, ...plus }, sens: false, sort: false })
      return Promise.race([fini, attends(9000)]) // sans voix ni image, on avance quand même
    }
    const redis = () => setEtat(e => e && { ...e, fois: e.fois + 1 })
    const seTait = async () => { change({ sort: true }); await attends(170); change({ dite: null, sort: false }) }

    // Trois choix, un seul juste ; une erreur ne coûte rien
    const trouve = async (juste: string, montre: (rates: string[]) => Bas, doute: () => void) => {
      const rates: string[] = []
      for (;;) {
        bas(montre([...rates]))
        const choix = await touche()
        if (choix === juste) return
        rates.push(choix)
        playSfx('bad', { volume: .5 })
        doute()
        if (rates.length >= ERREURS) change({ sens: true })
        redis()
      }
    }

    const ETAPES: Record<number, () => Promise<void>> = {
      async 1() { // il dort
        bas({ quoi: 'dort', pret: false })
        await attends(900)
        bas({ quoi: 'dort', pret: true })
        await touche()
        playSfx('huff', { volume: .5 })
        bas(null)
        change({ pose: 'ecoute' })
        await attends(1500)
        playSfx(cri, { volume: .7 })
        await attends(900)
      },
      async 2() { // son premier mot, et on lui répond
        const { seul } = SALUT[langue], choix = SENS_SALUT[langue], juste = DIT[langue].salut.tr
        await parle('salut', { t: seul, devine: true })
        await trouve(juste, rates => ({ quoi: 'devine', choix, rates }), () => stage.current?.emeut('doute'))
        playSfx('good')
        change({ sens: true, bas: { quoi: 'devine', choix, rates: [], juste } })
        await attends(1300)
        await seTait()
        bas({ quoi: 'reponds', texte: seul })
        await touche()
        bas({ quoi: 'moi', texte: seul })
        await attends(260)
        const duree = await tant(dis(wordUrl(langue, DIT[langue].salut.t, pickVoice(langue))))
        await attends(Math.max(900, (duree ?? 0) * 1000 + 250))
        bas({ quoi: 'enfin' })
        stage.current?.emeut('joie')
        playSfx('streak', { volume: .7 })
        await attends(3000)
      },
      async 3() { // il a faim : personne ne traduit, il montre
        bas(null)
        await attends(1500)
        await parle('faim', { devine: true })
        await trouve('repas', rates => ({ quoi: 'objets', rates }), () => stage.current?.refuse())
        await attends(420) // l'objet s'envole jusqu'à lui
        note(4) // la portion est partie : on ne la redonne pas
        if (vuRef.current.ventre < FULL_BELLY) void envoie(api.eat(FOOD)).then(() => suisGeste('nourrir'), () => {})
        const { t, tr } = phraseDe(langue, 'faim', { rand: () => 0 })
        stage.current?.eat()
        change({ sens: true, pose: 'ecoute', bas: { quoi: 'compris', phrase: t, sens: tr } })
        playSfx('good')
        const debut = Date.now()
        await attends(1100)
        await seTait()
        await quand(() => !stage.current?.etat()?.mange, 12_000)
        await attends(Math.max(0, 4200 - (Date.now() - debut)))
      },
      async 4() { // on le caresse, pour de vrai
        caresses.current = 0
        bas({ quoi: 'caresse' })
        while (caresses.current < CARESSES) await attends(120)
        await tant(Promise.race([new Promise(ok => { window.addEventListener('pointerup', ok, { once: true }) }), attends(2500)]))
        bas(null)
        await attends(500)
      },
      async 5() { // il se couche contre nous
        await attends(900)
        await parle('contente')
        bas({ quoi: 'bien' })
        await touche()
        await seTait()
      },
      async 6() { // il demande un nom
        bas(null)
        stage.current?.emeut('doute')
        await attends(500)
        let ecrit: (nom: string) => void = () => {}
        const donne = tant(new Promise<string>(ok => { ecrit = ok }))
        void parle('quelnom', { champ: { id: 'son-nom', vide: textes.nom, valide: textes.valide, recu: v => ecrit(v) } })
        bas({ quoi: 'nom' })
        nom = await donne
        nomEnvoye = false
        void envoie(api.namePet(nom)).then(() => { nomEnvoye = true }, () => {})
        playSfx('tap')
        bas(null)
        await attends(350) // le clavier se range
        await seTait()
      },
      async 7() { // il dit comment il s'appelle, puis demande le nôtre
        bas(null)
        stage.current?.emeut('joie')
        playSfx('lesson_win', { volume: .6 })
        await attends(600)
        await parle('monnom', { tr: DIT[langue].monnom.tr.replace('…', ` ${nom}`), qui: { nom, cri } })
        change({ sens: true })
        await attends(1900)
        await seTait()
        stage.current?.emeut('doute')
        await attends(300)
        await parle('tonnom')
        const texte = maReponse(langue, prenom)
        bas({ quoi: 'reponds', texte, demande: nom })
        await touche()
        playSfx('good')
        bas({ quoi: 'moi', texte })
        await attends(1500)
        await seTait()
      },
      async 8() { // il nous connaît, et dit ce qu'on ne comprend pas encore
        change({ pose: 'ecoute', bas: { quoi: 'connus' } })
        stage.current?.emeut('saut')
        await parle('salut', { t: SALUT[langue].avec, qui: { nom: prenom, cri } })
        await attends(1700)
        await seTait()
        change({ bas: null, pose: 'couche' })
        await attends(1100)
        const { id, lecon } = secretDe(langue, course as never)
        if (vuRef.current.sait(id)) { // parti plus loin que sa leçon : ce n'est plus un secret, il nous le dit
          await parle('secret')
          retiens(m, { secret: true })
          bas({ quoi: 'bien' })
          await touche()
          bas(null)
          await seTait()
          return
        }
        await parle('secret', { cadenas: textes.lecon(lecon) })
        change({ sens: true })
        await attends(500)
        bas({ quoi: 'secret', lecon })
        await touche()
        bas(null)
        await seTait()
      },
    }
    const deroule = async () => {
      prepareVoix([...['salut', 'faim', 'contente', 'quelnom', 'monnom', 'tonnom', 'secret'].map(k => paroleUrl(langue, phraseDe(langue, k, { femelle, rand: () => 0 }).t))])
      await quand(() => vuRef.current.pret, 30_000)
      for (let etape: number | string = depart; typeof etape === 'number'; etape = etapeApres(etape, { nom: connu })) {
        note(etape)
        change({ pose: POSE[etape] ?? 'ecoute' })
        await ETAPES[etape]()
      }
      // Le nom n'est pas parti : un dernier essai, puis on le dit. Pas de réponse : l'accueil s'ouvre, et la fiche du nom le redemandera
      if (!nomEnvoye) { erreur = null; await Promise.race([tant(envoie(api.namePet(nom)).then(() => {}, () => {})), attends(NOM_MAX)]) }
      termine(erreur)
    }
    const termine = (e: unknown) => {
      vivant = false
      finitRencontre(m)
      setEtat(null)
      vuRef.current.fini(e)
    }
    passer.current = () => { tais(); termine(erreur) }
    void deroule()
    return () => { vivant = false; tais() }
  }, [la, stage])

  return {
    etat, femelle: vu.femelle, // on parle d'elle, ou de lui
    passer: useCallback(() => passer.current(), []),
    geste: useCallback((v = '') => geste.current(v), []),
    caresse: useCallback(() => { caresses.current++ }, []),
    onDit: useCallback(() => voixFinie.current(), []),
  }
}
export type Rencontre = ReturnType<typeof useRencontre>
