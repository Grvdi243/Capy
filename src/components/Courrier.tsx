// Les lettres en avion (migration 041, js/lettres.js).
//  - Avions : une lettre pas encore ouverte = un avion en papier par terre, dans la scène de l'animal ;
//  - LecteurLettre : on touche l'avion, il vient à nous et se déplie ; l'écriture garde les plis du papier ;
//  - BoiteBouton, BoiteSheet : la boîte à lettres, toutes celles qu'on a reçues (et le chemin de secours vers celles
//    qui attendent, si un avion est caché) ;
//  - EcrireLettre (depuis Espionner) : on écrit, la feuille se plie, sort de chez soi, traverse le ciel, arrive chez l'autre.
//    Une seule pièce en 3D à la fois (mémoire de l'iPhone) : la mienne remplace celle de l'autre derrière la feuille,
//    puis l'inverse derrière un nuage.
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { Send } from 'lucide-react'
import { useApp } from '../app/context'
import { api, NOTE_MAX } from '../lib/supabase'
import type { Letter } from '../lib/types'
import { useRetour } from '../lib/retour'
import { FICHE } from '../../js/retour.js'
import { isNight } from '../../js/behavior.js'
import { playSfx } from '../../js/sfx.js'
import { creerCalque, creerCiel, dessine, fonte, ligneDeBase, PAPIER, POLICE, taille } from '../../js/lettres.js'
import type { Moteur, PetStageHandle } from './PetStage'
import { BoiteLettres } from './Dessins'
import { Button, cx } from './ui'
import { Sheet, sheetStyles as sh } from './Sheet'
import s from './Courrier.module.css'

type Calque = ReturnType<typeof creerCalque>
type Ciel = ReturnType<typeof creerCiel>
type Stage = RefObject<PetStageHandle | null>
interface Vol { moteur: Moteur; depuis: ReturnType<Ciel['prise']>; pris: () => void } // l'avion touché
interface Lecture { lettre: Letter; vol?: Vol }

const attendre = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
// L'écriture à la main doit être chargée avant de dessiner une lettre : sinon ses lignes ne se coupent pas au même endroit
const police = () => Promise.race([document.fonts.load(`500 30px "${POLICE.nom}"`, 'Aaéœ’'), attendre(4000)]).catch(() => [])
/** La scène du cadre dès qu'elle est prête (pas : celle d'avant) ; null si elle tarde trop. */
async function scenePrete(stage: Stage, ms: number, pas?: Moteur | null) {
  for (const fin = Date.now() + ms; Date.now() < fin; await attendre(60)) {
    const m = stage.current?.moteur()
    if (m && m.renderer !== pas?.renderer) return m
  }
  return null
}

// Les avions déjà vus se poser, sur cet appareil : ils sont par terre, sans rejouer leur vol
const POSEES = 'lettres_posees'
const posees = new Set<string>(JSON.parse(localStorage.getItem(POSEES) || '[]'))
const notePosee = (id: string) => { posees.add(id); localStorage.setItem(POSEES, JSON.stringify([...posees].slice(-40))) }
// Ouvertes à l'instant : leur avion ne revient pas pendant que le serveur l'apprend
const ouvertes = new Set<string>()

// ---------------- Par terre ----------------
export function Avions({ stage, lettres, de, muet = false, onTouche, onPose }: {
  stage: Stage; lettres: Letter[]; de: string; muet?: boolean; onTouche?: (l: Letter, vol: Vol) => void; onPose?: (l: Letter) => void
}) {
  const p = useRef({ lettres, de, muet, onTouche, onPose })
  useEffect(() => { p.current = { lettres, de, muet, onTouche, onPose } })
  const besoin = lettres.length > 0
  useEffect(() => {
    if (!besoin) return
    let ciel: Ciel | null = null, cadre: HTMLElement | null = null, prochain = 0, ecriture = false
    void police().then(() => { ecriture = true })
    const trouve = (id: unknown) => p.current.lettres.find(l => l.id === id)
    // Avant l'animal : un avion sous le doigt passe d'abord
    const touche = (e: PointerEvent) => {
      const m = stage.current?.moteur()
      if (!ciel || !m?.touchable() || !p.current.onTouche || !e.isPrimary || e.target !== m.renderer.domElement) return
      const a = ciel.sous(e.clientX, e.clientY), l = a && trouve(a.lettre.id)
      if (!a || !l) return
      e.stopPropagation()
      p.current.onTouche(l, { moteur: m, depuis: ciel.prise(a), pris: () => ciel?.enlever(l.id) })
    }
    const regle = () => {
      const m = stage.current?.moteur()
      if (!m || !ecriture) return
      if (!ciel) {
        ciel = creerCiel({ ...m,
          son: (id: string, o?: object) => { if (!p.current.muet) playSfx(id, o) },
          onPose: (a: { lettre: { id: string } }) => { const l = trouve(a.lettre.id); if (l) p.current.onPose?.(l) } })
        cadre = m.renderer.domElement.parentElement
        cadre?.addEventListener('pointerdown', touche, true)
      }
      const la = p.current.lettres.filter(l => !ouvertes.has(l.id))
      for (const a of ciel.avions) if (a.etat === 'sol' && !ouvertes.has(a.lettre.id) && !la.some(l => l.id === a.lettre.id)) ciel.disparait(a.lettre.id) // l'autre l'a ouverte
      for (const l of la) {
        if (ciel.avions.some((a: { lettre: { id: string } }) => a.lettre.id === l.id)) continue
        const lettre = { id: l.id, texte: l.body, de: p.current.de }
        if (posees.has(l.id)) { ciel.poser(lettre); continue }
        if (Date.now() < prochain || !m.libre() || document.hidden) continue
        prochain = Date.now() + 520 // l'une après l'autre
        notePosee(l.id)
        if (!p.current.muet) playSfx('letter', { volume: .6, every: 3 })
        ciel.arriver(lettre)
      }
    }
    const tour = window.setInterval(regle, 150)
    return () => { clearInterval(tour); cadre?.removeEventListener('pointerdown', touche, true); ciel?.arrete() }
  }, [besoin, stage])
  return null
}

// ---------------- Lire ----------------
function LecteurLettre({ lecture: { lettre, vol }, de, onClose }: { lecture: Lecture; de: string; onClose: () => void }) {
  const { t } = useApp()
  const hote = useRef<HTMLDivElement>(null), feuille = useRef<HTMLDivElement>(null), calque = useRef<Calque | null>(null)
  const [lue, setLue] = useState(false)
  const [plate, setPlate] = useState(false) // pas de 3D sur cet appareil : la feuille simple
  const [part, setPart] = useState(false)
  useEffect(() => {
    let fini = false, c: Calque | null = null
    const papier = feuille.current! // gardé : l'animation finit un instant après le démontage
    void police().then(() => {
      if (fini) return
      try {
        c = calque.current = creerCalque(hote.current!)
        c.regarde(vol?.moteur ?? null)
        c.deplier({ lettre: { texte: lettre.body, de }, rect: () => papier.getBoundingClientRect(), depuis: vol?.depuis, pris: vol?.pris, son: playSfx })
          .then(() => { if (!fini) setLue(true) })
      } catch (e) { console.error(e); vol?.pris(); setPlate(true); setLue(true) }
    })
    return () => { fini = true; c?.liberer(); calque.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const fermer = () => {
    if (part || !lue) return
    setPart(true)
    void (calque.current?.ranger() ?? Promise.resolve()).then(onClose)
  }
  useRetour(true, fermer, FICHE)
  return createPortal(
    <div className={cx(s.plein, s.dessus)} role="dialog" aria-modal="true" aria-label={t.letterFrom(de)}>
      <div className={cx(s.voile, !part && s.la)} />
      <div ref={hote} className={s.calque} />
      <Feuille ref={feuille} className={plate ? undefined : s.fantome} texte={lettre.body} de={de} />
      {lue && !part && (
        <motion.div className={s.gestes} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          {lettre.meaning && <p className={s.sens}><b>{t.letterMeaning}</b> {lettre.meaning}</p>}
          <Button onClick={fermer}>{t.letterClose}</Button>
        </motion.div>
      )}
    </div>, document.body)
}

// La feuille de l'écran, aux mesures du papier (PAPIER). Derrière la feuille en 3D, elle sert aux lecteurs d'écran.
function Feuille({ texte, de, className, ref }: { texte: string; de: string; className?: string; ref: RefObject<HTMLDivElement | null> }) {
  const [fond] = useState(() => `url(${dessine({}, 2).toDataURL()})`)
  return (
    <div ref={ref} className={cx(s.feuille, className)} style={{ backgroundImage: fond }}>
      <p className={s.main} style={styleTexte(texte)}>{texte}</p>
      <p className={s.signe} style={styleSigne}>{de}</p>
    </div>
  )
}
const styleTexte = (texte: string) => { const px = taille(texte); return { font: fonte(px), top: PAPIER.base - ligneDeBase(px) } }
const styleSigne = { font: fonte(POLICE.signe), top: PAPIER.h - 24 - PAPIER.ligne * .72 }

// ---------------- Mon courrier : ce qui attend, la boîte, la lettre qu'on lit ----------------
export function useCourrier() {
  const { t, state, route, fail, toast, notify } = useApp()
  const [lecture, setLecture] = useState<Lecture | null>(null)
  const [boite, setBoite] = useState(false)
  const social = state!.social
  const nonLues = social?.letters ?? []
  const de = state!.partner?.name ?? ''
  const ouvrir = useCallback((lettre: Letter, vol?: Vol) => {
    setLecture({ lettre, vol })
    if (lettre.opened) return
    ouvertes.add(lettre.id)
    api.openNote(lettre.id).then(st => { route(st); notify('social') }, e => { ouvertes.delete(lettre.id); fail(e) }) // pas partie : l'avion revient
  }, [route, notify, fail])
  const onPose = useCallback(() => toast(t.letterLanded(de)), [toast, t, de])
  return {
    nonLues, de, ouvrir, onPose, lit: lecture !== null,
    aUneBoite: Boolean(social) && (nonLues.length > 0 || (social?.letters_read ?? 0) > 0),
    ouvrirBoite: () => setBoite(true),
    fiches: (
      <>
        <BoiteSheet open={boite} onClose={() => setBoite(false)} nonLues={nonLues} de={de} onOuvrir={ouvrir} />
        {lecture && <LecteurLettre lecture={lecture} de={de} onClose={() => setLecture(null)} />}
      </>
    ),
  }
}

export function BoiteBouton({ nombre, onClick }: { nombre: number; onClick: () => void }) {
  const { t } = useApp()
  const nom = nombre > 0 ? `${t.mailbox} (${t.lettersWaiting(nombre)})` : t.mailbox
  return (
    <button className={s.boite} aria-label={nom} title={t.mailbox} onClick={() => { playSfx('tap'); onClick() }}>
      <BoiteLettres pleine={nombre > 0} />
      {nombre > 0 && <span className={s.nombre} aria-hidden>{nombre}</span>}
    </button>
  )
}

function BoiteSheet({ open, onClose, nonLues, de, onOuvrir }: { open: boolean; onClose: () => void; nonLues: Letter[]; de: string; onOuvrir: (l: Letter) => void }) {
  const { t } = useApp()
  return (
    <Sheet open={open} onClose={onClose} label={t.mailbox}>
      <p className={sh.title}>{t.mailbox}</p>
      <BoiteListe nonLues={nonLues} de={de} onOuvrir={onOuvrir} />
      <Button variant="ghost" onClick={onClose}>{t.close}</Button>
    </Sheet>
  )
}

function BoiteListe({ nonLues, de, onOuvrir }: { nonLues: Letter[]; de: string; onOuvrir: (l: Letter) => void }) {
  const { t, lang, state, fail } = useApp()
  const [lues, setLues] = useState<Letter[] | null>(null)
  const compte = state!.social?.letters_read ?? 0 // une lettre ouverte depuis la fiche : elle passe parmi les lues
  useEffect(() => {
    let la = true
    api.myLetters().then(l => { if (la) setLues(l.map(x => ({ ...x, opened: true }))) }, e => { if (la) { setLues([]); fail(e) } })
    return () => { la = false }
  }, [compte, fail])
  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'es' ? 'es' : 'fr', { day: 'numeric', month: 'long' })
  const attend = [...nonLues].reverse(), vues = lues?.filter(l => !attend.some(n => n.id === l.id))
  if (!attend.length && !vues) return null // le temps de la demander
  return (
    <ul className={s.liste}>
      {[...attend, ...(vues ?? [])].map(l => (
        <li key={l.id}>
          <button className={cx(s.ligne, !l.opened && s.neuve)} onClick={() => { playSfx('tap'); onOuvrir(l) }}>
            <span className={s.extrait}>{l.opened ? l.body : t.letterFrom(de)}</span>
            <span className={s.date}>{l.opened ? date(l.created_at) : t.letterUnread}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// ---------------- Écrire ----------------
const BROUILLON = 'lettre_brouillon' // gardé tant qu'elle n'est pas partie
type Phase = 'ecrit' | 'envoi' | 'vol' | 'ciel'

/** stage : le cadre d'Espionner ; onMaison(true) : y montrer ma maison ; onFin : elle est partie (id), ou on a annulé (null). */
export function EcrireLettre({ stage, onMaison, onFin }: { stage: Stage; onMaison: (moi: boolean) => void; onFin: (id: string | null) => void }) {
  const { t, state, route, fail, notify } = useApp()
  const vers = state!.partner!.name, moi = state!.me!.name
  const [texte, setTexte] = useState(() => sessionStorage.getItem(BROUILLON) ?? '')
  const [phase, setPhase] = useState<Phase>('ecrit')
  const [cachee, setCachee] = useState(false) // la feuille en 3D a pris le relais
  const [voile, setVoile] = useState(true)
  const [fond] = useState(() => `url(${dessine({}, 3).toDataURL()})`)
  const plein = useRef<HTMLDivElement>(null), hote = useRef<HTMLDivElement>(null), feuille = useRef<HTMLDivElement>(null), zone = useRef<HTMLTextAreaElement>(null)
  const calque = useRef<Calque | null>(null), ciel = useRef<Ciel | null>(null), maison = useRef<Promise<Moteur | null> | null>(null)
  const essai = useRef<{ id: string; texte: string } | null>(null) // même lettre renvoyée après une coupure : même id, pas de doublon
  const vivant = useRef(true)

  // Ma maison se prépare derrière la feuille pendant qu'on écrit (une fois la feuille montée, sans à-coup)
  useEffect(() => {
    vivant.current = true
    zone.current?.focus({ preventScroll: true })
    try { calque.current = creerCalque(hote.current!) } catch (e) { console.error(e) } // sans 3D, la lettre part quand même
    const dans = window.setTimeout(() => {
      const avant = stage.current?.moteur()
      onMaison(true)
      maison.current = scenePrete(stage, 8000, avant)
      void maison.current.then(m => { if (m && vivant.current) void calque.current?.prepare() })
    }, 650)
    return () => {
      vivant.current = false
      clearTimeout(dans)
      ciel.current?.arrete(); ciel.current = null
      calque.current?.liberer(); calque.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Le clavier de l'iPhone recouvre la page sans la réduire : la feuille et ses boutons tiennent au-dessus de lui.
  // Une fois envoyée, plus rien ne bouge : elle se plie là où elle était.
  useEffect(() => {
    const vv = window.visualViewport, e = plein.current!
    if (!vv || phase !== 'ecrit') return
    const place = () => { e.style.setProperty('--vh', `${vv.height}px`); e.style.setProperty('--vt', `${vv.offsetTop}px`) }
    place()
    vv.addEventListener('resize', place); vv.addEventListener('scroll', place)
    return () => { vv.removeEventListener('resize', place); vv.removeEventListener('scroll', place) }
  }, [phase])

  const ecrire = (e: HTMLTextAreaElement) => {
    e.style.font = fonte(taille(e.value))
    if (e.scrollHeight > PAPIER.lignes * PAPIER.ligne + 4 && e.value.length > texte.length) { e.value = texte; e.style.font = fonte(taille(texte)); return } // la feuille est pleine
    setTexte(e.value)
    sessionStorage.setItem(BROUILLON, e.value)
  }
  const annuler = () => { if (phase === 'ecrit') { onMaison(false); onFin(null) } }
  useRetour(true, annuler, FICHE)

  const envoyer = async () => {
    if (phase !== 'ecrit' || !texte.trim()) return
    const rect = feuille.current!.getBoundingClientRect() // le clavier va se fermer : la feuille se plie là où elle est
    setPhase('envoi')
    if (essai.current?.texte !== texte) essai.current = { id: crypto.randomUUID(), texte }
    const { id } = essai.current
    try {
      route(await api.sendLetter(id, texte))
      notify('social') // tout de suite : si l'app s'arrête pendant le vol, l'autre la reçoit quand même
    } catch (e) { setPhase('ecrit'); fail(e); return }
    sessionStorage.removeItem(BROUILLON)
    zone.current?.blur()
    const c = calque.current, lettre = { id, texte: texte.trim(), de: moi }
    const [m] = await Promise.all([maison.current, police()])
    if (!vivant.current) return
    if (!c) { onMaison(false); onFin(id); return }
    try {
      const chezMoi = m ? ciel.current = creerCiel({ ...m, son: playSfx }) : null
      c.regarde(m ?? null)
      setPhase('vol')
      window.setTimeout(() => setVoile(false), 1700)
      await c.plier({ lettre, rect, pret: () => setCachee(true), son: playSfx })
      if (chezMoi) {
        const vol = chezMoi.lancer(lettre, c.enMain())
        requestAnimationFrame(() => requestAnimationFrame(() => c.cache()))
        await vol
      }
      setPhase('ciel')
      await c.voyage({ lettre, nuit: isNight(), proche: async () => { // tout est blanc : on change de maison
        ciel.current?.arrete(); ciel.current = null
        onMaison(false)
        await scenePrete(stage, 8000, m)
      } })
    } catch (e) { console.error(e); onMaison(false) } // l'animation a lâché : la lettre, elle, est partie
    if (vivant.current) onFin(id)
  }

  return createPortal(
    <div ref={plein} className={s.plein} role="dialog" aria-modal="true" aria-label={t.writeTo(vers)}>
      <div className={cx(s.voile, voile && s.la)} />
      <div ref={hote} className={s.calque} />
      <div className={s.cadre}>
        <div ref={feuille} className={cx(s.feuille, s.monte, cachee && s.cachee)} style={{ backgroundImage: fond }}>
          <textarea ref={zone} className={s.main} style={styleTexte(texte)} value={texte} maxLength={NOTE_MAX} readOnly={phase !== 'ecrit'} spellCheck={false}
            aria-label={t.writeTo(vers)} placeholder={t.writeTo(vers)} onChange={e => ecrire(e.target)} />
          <p className={s.signe} style={styleSigne}>{moi}</p>
        </div>
      </div>
      {phase === 'ciel' && <motion.p className={s.route} role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{t.letterFlying(vers)}</motion.p>}
      {(phase === 'ecrit' || phase === 'envoi') && (
        <div className={cx(s.gestes, s.deux)}>
          <Button variant="secondary" disabled={phase === 'envoi'} onClick={annuler}>{t.cancel}</Button>
          <Button loading={phase === 'envoi'} disabled={!texte.trim()} onClick={() => void envoyer()}><Send size={20} strokeWidth={2.5} aria-hidden /> {t.letterSend}</Button>
        </div>
      )}
    </div>, document.body)
}
