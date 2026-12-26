// « La conversation » : l'inscription (choix de Glady, 25/12/2026). On choisit son animal, on le réveille, on le nomme,
// et c'est lui qui pose les questions, puis demande l'email et le mot de passe pour ne pas nous oublier.
// La règle (ordre, reprise, ce que l'appareil garde, compte créé sans risque) : js/inscription.js. Les textes : i18n-inscription.ts.
// Conception : docs/superpowers/specs/2026-12-26-conversation-design.md ; maquette : design/conversation/.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode, type Ref } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { BriefcaseBusiness, CalendarDays, ChevronLeft, Clapperboard, Coffee, CookingPot, GraduationCap, House, MessageCircle, MessagesSquare, Moon, Music, PartyPopper, Plane, Smile, Sprout, Users, type LucideIcon } from 'lucide-react'
import { AGES, LANGUES, NIVEAUX, SUITES, apres, avant, essaie, propre, repond } from '../../js/inscription.js'
import { echelle, hauteur, planDe, suivant } from '../../js/niveau.js'
import { COURSES } from '../../js/lessons.js'
import { COMPAGNONS, COULEURS } from '../../js/compagnons.js'
import { createFx } from '../../js/fx.js'
import { ECRAN } from '../../js/retour.js'
import { playSfx } from '../../js/sfx.js'
import { debloqueVoix, playSequence, stopVoice, voiceEnd } from '../../js/voice.js'
import { useApp } from '../app/context'
import { film, rends, type Film, type Morceau } from '../lib/films'
import { creeCompte, garde, gardeDepart, oublie, type Inscription, type Reponses } from '../lib/inscription'
import { pieceArrivee, prechauffer } from '../lib/modeles'
import { EASE_OUT } from '../lib/mouvement'
import { useRetour } from '../lib/retour'
import { api } from '../lib/supabase'
import type { Animal, Learning } from '../lib/types'
import { Epreuve, Plan, type Exercice } from '../components/Epreuve'
import { Flag } from '../components/Flag'
import { Mots } from '../components/Mots'
import { vibre } from '../components/moteurFleur'
import { Pagne } from '../components/Pagne'
import { PrivacyLink } from '../components/Privacy'
import { Reveil, estFemelle, petales } from '../components/Reveil'
import { Button, Field, IconButton, Screen, cx } from '../components/ui'
import s from './Conversation.module.css'

const attends = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms))
type Dit = [texte: string, humeur: Morceau]

// Ce que je viens de toucher : ma bulle en part, avec sa place et ses couleurs. C'est le même objet, qu'on suit des yeux
interface Depart { boite: DOMRect; fond: string; encre: string }
const depuis = (e: HTMLElement): Depart => { const c = getComputedStyle(e); return { boite: e.getBoundingClientRect(), fond: c.backgroundColor, encre: c.color } }
const VOL = 520, POSEE = 330 // ms : le vol de ma réponse ; elle touche sa place
const vol = (k: number) => 1 - (1 - k) ** 3 // part vite ; ne dépasse pas : elle se pose tout en haut de l'écran

// Ses dessins : une réponse se reconnaît avant d'être lue
const DESSINS: Record<string, LucideIcon> = {
  famille: Users, voyage: Plane, travail: BriefcaseBusiness, plaisir: Smile,
  amour: Smile, parents: Users, anciens: House, amis: PartyPopper, bientot: Plane, annee: CalendarDays, jour: Moon,
  collegues: Coffee, examen: GraduationCap, emploi: BriefcaseBusiness, musique: Music, cuisine: CookingPot, films: Clapperboard, gens: MessagesSquare,
  debut: Sprout, mots: MessageCircle, debrouille: MessagesSquare,
}
const TEINTES = [1, 3, 4, 6, 5] // les couleurs de la fleur (--fleur-*)

// Une bulle ; sans texte : il va parler. La mienne part de ce que je viens de toucher et rejoint la conversation
function Bulle({ texte, de, accents, ref }: { texte: string; de?: Depart; accents: (string | undefined)[]; ref?: Ref<HTMLDivElement> }) {
  const calme = useReducedMotion()
  const p = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    if (!de || calme) return
    const { boite } = de, b = p.current!.getBoundingClientRect()
    const x = boite.left + boite.width / 2 - b.left - b.width / 2, y = boite.top + boite.height / 2 - b.top - b.height / 2, t = Math.min(1.35, boite.height / b.height)
    const a = p.current!.animate(Array.from({ length: 27 }, (_, i) => {
      const k = i / 26, v = vol(k), choc = k > .62 ? Math.sin((k - .62) / .38 * Math.PI) * .07 : 0
      return { transform: `translate(${x * (1 - v) - Math.sin(Math.PI * Math.min(1, v)) * 22}px, ${y * (1 - v)}px) scale(${t + (1 - t) * v + choc}, ${t + (1 - t) * v - choc})` }
    }), { duration: VOL, easing: 'linear' })
    return () => a.cancel()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- à son arrivée seulement
  return (
    <motion.div ref={ref} layout={calme ? false : 'position'} className={de ? s.moi : undefined} aria-hidden={!texte || undefined}
      initial={de ? { opacity: calme ? 0 : 1 } : { opacity: 0, scale: .55, y: calme ? 0 : 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: .1 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 19, layout: { duration: .3, ease: EASE_OUT } }} style={{ transformOrigin: '18px 100%' }}>
      <p ref={p} className={s.bulle} style={de && { '--bulle': de.fond, color: de.encre } as CSSProperties}>
        {texte ? de ? texte : <Mots accents={accents}>{texte}</Mots> : <span className={s.pense}><i /><i /><i /></span>}
      </p>
    </motion.div>
  )
}

export function ConversationScreen() {
  const { t, inscription, finInscription, toast } = useApp(), c = t.conv
  const calme = useReducedMotion()
  const [ins, setIns] = useState<Inscription>(() => inscription!.ins)
  const [compte, setCompte] = useState<string | null>(() => inscription!.compte)
  const rep = ins.rep, look = rep.look, femelle = look ? estFemelle(look) : false
  const langue = rep.langue as Learning, leconsDuTest = useMemo(() => (langue ? echelle(COURSES[langue], langue) as Exercice[] : []), [langue])
  const plan = (x: Inscription) => planDe(COURSES[x.rep.langue as Learning], x.rep.langue, x.rep.pourquoi, x.test)
  const animal = (look ? COMPAGNONS[look].famille : 'renard') as Animal
  // Ce qui passe devant la question : trop jeune, email déjà pris, réseau coupé…
  const [souci, setSouci] = useState<'jeune' | 'connu' | 'adresse' | 'faible' | 'coupe' | 'monde' | null>(null)
  const [rang, setRang] = useState<number | null>(null) // la phrase du test ; null : il le propose
  const [ecoute, setEcoute] = useState(false) // il répond : les réponses attendent
  const [retours, setRetours] = useState(0) // revenu au choix : tout le monde dort de nouveau
  const [part, setPart] = useState(false), voile = useRef<HTMLDivElement>(null) // on va chez lui
  const [occupe, setOccupe] = useState(false) // le compte se crée
  const vit = useRef(true), tour = useRef(0), occupeRef = useRef(false)
  useEffect(() => { vit.current = true; return () => { vit.current = false; tour.current++; stopVoice() } }, [])

  // ---------- Ce qu'il dit ----------
  const question = useCallback((x: Inscription): Dit => {
    const { etape, rep } = x
    const l = rep.langue as Learning
    switch (etape) {
      case 'nom': return [c.nomQ, 'doute']
      case 'prenom': return [c.prenomQ, 'parle']
      case 'pourquoi': return [c.pourquoiQ(rep.prenom!, l), 'parle']
      case 'suite': return [c.suiteQ[rep.pourquoi!], 'fete']
      case 'age': return [c.ageQ, 'parle']
      case 'niveau': return [c.niveauQ(l), 'parle']
      case 'email': return [c.emailQ(rep.prenom!), 'doute']
      case 'secret': return [c.secretQ, 'parle']
      case 'test': return [c.testQ, 'parle']
      case 'plan': return [c.planQ(rep.prenom!, plan(x).rang, estFemelle(rep.look!)), 'fete']
      default: return [c.langueQ, 'parle']
    }
  }, [c])
  type Mot = { id: number; texte: string; de?: Depart }
  const n = useRef(0)
  const [mots, setMots] = useState<Mot[]>(() => [{ id: 0, texte: compte && ins.etape === 'secret' ? c.resume(rep.prenom!) : question(ins)[0] }])
  const scene = useRef<HTMLDivElement>(null), acteur = useRef<Film | null>(null), fx = useRef<ReturnType<typeof createFx> | null>(null)
  // Deux bulles au plus : ma réponse et ce qu'il en dit ; sa phrase d'avant laisse la place
  const dis = useCallback(([texte, humeur]: Dit) => {
    setMots(m => [...(m.at(-1)?.de ? m : m.slice(0, -1)), { id: ++n.current, texte }].slice(-2))
    void acteur.current?.joue(humeur)
  }, [])
  const pense = () => setMots(m => [...m, { id: ++n.current, texte: '' }].slice(-2)) // trois points : il va répondre
  // Un toucher passe à la suite
  const pause = (ms: number) => Promise.race([attends(ms), new Promise<void>(ok => {
    setTimeout(() => window.addEventListener('pointerdown', () => ok(), { once: true }), 350)
  })])
  const lit = (texte: string) => pause(850 + texte.length * 36)

  const parti = look && !['choix', 'reveil'].includes(ins.etape)
  useEffect(() => {
    if (!parti) return
    rends(look)
    const f = film(scene.current!, look, 'parle'), e = createFx()
    acteur.current = f; fx.current = e
    void f.joue('parle')
    return () => { f.arrete(); e.dispose(); acteur.current = null }
  }, [parti, look])
  useEffect(() => () => rends(), []) // arrivé chez lui : les films sont rendus

  // ---------- Avancer, reculer ----------
  // La réponse est gardée tout de suite ; l'écran, lui, attend qu'il ait fini de réagir
  const avance = (plus: Reponses) => { const x = repond(ins, plus, Date.now()); garde(x, compte); return x }
  const montre = (x: Inscription) => {
    setIns(x); setSouci(null); setEcoute(false)
    if (!['choix', 'reveil'].includes(x.etape)) dis(question(x))
    if (x.etape === 'plan') { playSfx('lesson_win', { volume: .6 }); eclats() }
  }
  // Ma réponse s'envole : sa couleur se répand derrière elle, puis elle se pose
  const envole = (valeur: string, de: Depart) => {
    onde.current?.(de)
    playSfx('zip', { volume: .35 })
    setMots([{ id: ++n.current, texte: valeur, de }]) // sa question laisse la place : elle se pose tout de suite là où elle restera
    setTimeout(() => {
      const b = scene.current?.parentElement?.querySelector(`.${s.moi}`)?.getBoundingClientRect()
      if (!b || !vit.current) return
      const x = b.left + b.width / 2, y = b.top + b.height / 2
      fx.current?.anneau(x, y, de.fond, { r0: 20, r1: b.width * .75, t: 9, vie: .5 })
      fx.current?.burst(x, y, { n: 14, forme: 'petale', couleurs: [de.fond, ...petales()], v: [120, 300], poids: 380, t: [4, 8], vie: [.5, .9] })
    }, POSEE)
  }
  const onde = useRef<((de: Depart) => void) | null>(null)
  const reponds = async (plus: Reponses, valeur: string, de: Depart, reaction?: Dit, bruit?: () => void) => {
    if (ecoute) return
    const moi = ++tour.current, suivante = avance(plus)
    vibre(12); setSouci(null); setEcoute(true)
    envole(valeur, de)
    await attends(calme ? 60 : POSEE)
    if (moi !== tour.current) return
    pense()
    await attends(calme ? 120 : 430)
    if (moi !== tour.current) return
    if (reaction) {
      dis(reaction); bruit?.()
      await lit(reaction[0])
      if (moi !== tour.current) return
    }
    montre(suivante)
  }
  const recule = () => {
    if (occupe) return
    tour.current++; stopVoice()
    if (souci === 'jeune' || ecoute) { garde(ins, compte); montre(ins); return } // il répondait encore : la même question
    const etape = avant(ins.etape, Boolean(compte))
    if (!etape) { void finInscription(false); return }
    const x = { ...ins, etape }
    if (etape === 'choix') setRetours(k => k + 1)
    garde(x, compte); setMots([]); montre(x)
  }
  const retour = avant(ins.etape, Boolean(compte)) !== null || ins.etape === 'choix'
  useRetour(retour, recule, ECRAN)

  // ---------- Le compte ----------
  // eslint-disable-next-line react-hooks/exhaustive-deps -- envole et montre ne lisent que des références
  const cree = useCallback(async (motDePasse: string, de?: Depart) => {
    if (occupeRef.current) return
    occupeRef.current = true; setOccupe(true); setSouci(null)
    const fini = () => { occupeRef.current = false; if (vit.current) setOccupe(false) }
    let sien = compte
    try {
      const { fin } = await creeCompte(rep, motDePasse, id => { sien = id; oublie(null); garde(ins, id); if (vit.current) setCompte(id) })
      if (!vit.current) return
      if (fin === 'deja') { await finInscription(true); return }
      if (fin === 'mail') { toast(t.checkMail); await finInscription(false); return }
      if (fin === 'connu') { fini(); setSouci('connu'); dis([c.known, 'fete']); return }
      if (fin === 'faible') { fini(); setSouci('faible'); dis([c.weak, 'doute']); return }
      if (fin === 'adresse') { const x = { ...ins, etape: 'email' }; fini(); garde(x, null); setIns(x); setSouci('adresse'); dis([c.badEmail, 'doute']); return }
      const suite = repond(ins, {}, Date.now())
      garde(suite, sien) // le compte est rempli : rechargée ici, la page reprend après
      if (de) { envole('••••••••', de); await attends(calme ? 0 : POSEE + 330) }
      playSfx('streak', { volume: .5 })
      dis([c.secretR, 'doute'])
      await lit(c.secretR)
      fini()
      if (vit.current) montre(suite)
    } catch (e) {
      console.warn(e)
      fini()
      if (!vit.current) return
      const monde = (e as { status?: number })?.status === 429
      setSouci(monde ? 'monde' : 'coupe'); dis([monde ? c.busy : c.cut, 'doute'])
    }
  }, [ins, rep, c, t, calme, dis, finInscription, toast, compte])
  // Page rechargée alors que le compte existe déjà : on finit tout seul, sans redemander le mot de passe
  const repris = useRef(false)
  useEffect(() => { if (compte && ins.etape === 'secret' && !repris.current && inscription?.compte) { repris.current = true; void cree('') } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Le petit test, puis le plan ----------
  // Le compte existe : sa vraie maison se télécharge pendant ce temps
  const apresLeCompte = Boolean(compte) && ['test', 'plan'].includes(ins.etape)
  useEffect(() => { if (apresLeCompte && look) prechauffer(COMPAGNONS[look].species, look) }, [apresLeCompte, look])
  const auPlan = (x: Inscription) => { tour.current++; stopVoice(); const y = repond(x, {}, Date.now()); garde(y, compte); setRang(null); setMots([]); montre(y) }
  const phrase = (x: Inscription) => {
    const i = suivant(x.test, hauteur(rep.niveau!, leconsDuTest.length), leconsDuTest.length)
    if (i === null) { auPlan(x); return }
    setRang(i); setEcoute(false); setMots([]); dis([c.consigne[leconsDuTest[i].sorte], 'parle'])
  }
  const note = async (ok: boolean, ou: HTMLElement | null) => {
    const moi = ++tour.current, x = essaie(ins, rang!, ok, Date.now()), k = x.test.filter(r => r.ok === ok).length - 1
    garde(x, compte); setIns(x); setEcoute(true); vibre(ok ? 14 : 8)
    playSfx(ok ? 'good' : 'bad', { volume: ok ? .4 : .28 })
    if (ok && ou) { const b = ou.getBoundingClientRect(); fx.current?.burst(b.left + b.width / 2, b.top + b.height / 2, { n: 22, forme: 'petale', couleurs: petales(), v: [140, 380], poids: 420, t: [5, 10], vie: [.6, 1] }) }
    const mots = ok ? c.juste(femelle) : c.rate
    dis([mots[k % mots.length], ok ? 'parle' : 'doute'])
    await pause(ok ? 1200 : 2200) // raté : le temps de lire la bonne réponse
    await voiceEnd()
    if (moi === tour.current) phrase(x)
  }
  const pars = async (lecon: string, rangDepart: number) => {
    setOccupe(true); setSouci(null)
    try {
      await Promise.race([pieceArrivee(), attends(8000)])
      await api.state() // le réseau répond : l'accueil pourra s'ouvrir
    } catch { if (vit.current) { setOccupe(false); setSouci('coupe'); dis([c.cut, 'doute']) } return }
    if (rangDepart > 1) await gardeDepart(compte!, lecon)
    // Sa rosace se lève ; la rencontre reprend la même (src/components/Rencontre.tsx) : pas d'éclair de papier entre les deux
    setPart(true)
    await attends(calme ? 160 : 420)
    const reste = voile.current?.cloneNode(true) as HTMLElement | undefined
    if (reste) { reste.style.zIndex = '-1'; document.body.append(reste); setTimeout(() => reste.remove(), 6000) }
    await finInscription(true, true)
  }

  // ---------- Les réponses ----------
  const eclats = () => { const b = scene.current?.getBoundingClientRect(); if (b) fx.current?.burst(b.left + b.width / 2, b.top + b.height * .6, { n: 26, forme: 'petale', couleurs: petales(), v: [100, 360], poids: 260, t: [6, 12], vie: [.7, 1.1] }) }
  const coucou = () => playSfx(`hello_${animal}`, { volume: .6 })
  const choix = (cles: readonly string[], nom: (k: string) => ReactNode, prend: (k: string, de: Depart) => void, actuel?: string, classe?: string) => (
    <Reponses key={ins.etape} cles={cles} nom={nom} prend={prend} actuel={actuel} classe={classe} fige={ecoute} />
  )
  const panneau = () => {
    if (souci === 'jeune') return <Button onClick={() => { garde(ins, compte); montre(ins) }}>{c.changeAge}</Button>
    if (souci === 'connu') return (
      <>
        <Button onClick={() => { void finInscription(false) }}>{c.knownLogin}</Button>
        <Button variant="secondary" onClick={() => { const x = { ...ins, etape: 'email' }; garde(x, null); setMots([]); montre(x) }}>{c.knownOther}</Button>
      </>
    )
    switch (ins.etape) {
      case 'langue': return choix(LANGUES, l => <><Flag of={l as Learning} size={46} /><span>{c.langues[l as Learning]}</span></>, (l, de) => {
        debloqueVoix(); coucou()
        void reponds({ langue: l as Learning }, c.langues[l as Learning], de, [c.langueR[l as Learning], 'fete'], () => playSequence([`audio/inscription/${l}-salut.mp3`]))
      }, rep.langue, s.langues)
      case 'nom': return <Nom key="nom" vide={c.nomPh} ok={c.nomOk(femelle)} depart={rep.nom} fige={ecoute} prend={(x, de) => { void reponds({ nom: x }, x, de, [c.nomR(x), 'fete'], () => { coucou(); eclats() }) }} />
      case 'prenom': return <Nom key="prenom" vide={c.prenomPh} ok={c.prenomOk} depart={rep.prenom} auto="given-name" fige={ecoute} prend={(x, de) => { void reponds({ prenom: x }, x, de, [c.prenomR(x), 'fete']) }} />
      case 'pourquoi': return choix(Object.keys(SUITES), k => c.pourquoi[k], (k, de) => { void reponds({ pourquoi: k }, c.pourquoi[k], de) }, rep.pourquoi)
      case 'suite': return choix((SUITES as Record<string, string[]>)[rep.pourquoi!], k => c.suite[rep.pourquoi!][k][0], (k, de) => {
        const [nom, dit] = c.suite[rep.pourquoi!][k]
        void reponds({ suite: k }, nom, de, [typeof dit === 'function' ? dit(animal) : dit, 'parle'])
      }, rep.suite)
      case 'age': return (
        <>
          {choix(AGES, k => c.age[k], (k, de) => {
            if (apres('age', { age: k })) { void reponds({ age: k }, c.age[k], de, [c.ageR[k], 'parle']); return }
            tour.current++; oublie(compte); setMots([]); setSouci('jeune'); dis([c.tooYoung, 'doute']) // plus rien n'est gardé ici
          }, rep.age)}
          <p className={s.petit}>{c.ageNote}</p>
        </>
      )
      case 'niveau': return choix(NIVEAUX, k => c.niveau[k], (k, de) => { void reponds({ niveau: k }, c.niveau[k], de, [c.niveauR(k, femelle), k === 'debut' ? 'fete' : 'parle']) }, rep.niveau)
      case 'email': return (
        <Forme key="email" fige={ecoute} ok={c.emailOk} envoie={(v, de) => { void reponds({ email: v.trim().toLowerCase() }, v.trim(), de, [c.emailR, 'fete']) }}>
          <Field label={c.emailPh} hideLabel placeholder={c.emailPh} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} defaultValue={rep.email} required />
          <p className={s.petit}>{t.privacySignup} <PrivacyLink className={s.lien} /></p>
        </Forme>
      )
      case 'test': return rang === null ? (
        <>
          <Button onClick={() => { playSfx('tap'); debloqueVoix(); phrase(ins) }}>{c.testOui}</Button>
          <Button variant="secondary" onClick={() => { playSfx('tap'); auPlan(ins) }}>{c.testNon}</Button>
        </>
      ) : <Epreuve x={leconsDuTest[rang]} langue={langue} arret={ins.test.length > 0} onRepond={(ok, ou) => void note(ok, ou)} onArrete={() => auPlan(ins)} />
      case 'plan': {
        const { rang: r, lecon, plusLoin } = plan(ins)
        return (
          <>
            <Plan langue={langue} pour={c.suite[rep.pourquoi!][rep.suite!][2]} rang={r} titre={lecon.title} plusLoin={plusLoin?.title} />
            <Button loading={occupe} onClick={() => { playSfx('tap'); void pars(lecon.id, r) }}>{souci === 'coupe' ? c.again : c.planOk}</Button>
          </>
        )
      }
      default: return compte ? (occupe ? <Button loading>{c.again}</Button> : <Button onClick={() => { void cree('') }}>{c.again}</Button>) : (
        <Forme key="secret" fige={false} occupe={occupe} ok={souci === 'coupe' || souci === 'monde' ? c.again : c.secretOk} envoie={(v, de) => { void cree(v, de) }}>
          {/* Le gestionnaire de mots de passe du téléphone range le mot de passe avec cette adresse */}
          <input className={s.cache} type="email" name="username" autoComplete="username" value={rep.email} readOnly tabIndex={-1} aria-hidden />
          <Field label={c.secretNom} hideLabel placeholder={c.secretPh} name="motdepasse" type="password" autoComplete="new-password" minLength={8} required />
        </Forme>
      )
    }
  }

  return (
    <Screen className={s.ecran}>
      {retour && <IconButton label={t.back} className={s.retour} onClick={recule}><ChevronLeft size={24} strokeWidth={2.75} /></IconButton>}
      {!parti ? (
        <Reveil key={retours} look={look} reveil={ins.etape === 'reveil'}
          onChoisi={l => { const x = avance({ look: l }); setIns(x) }}
          onReveille={() => { const x = avance({}); setMots([]); montre(x) }} />
      ) : (
        <>
          <motion.section className={s.scene} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .24 }}>
            <div ref={scene} className={s.film} />
            <span className={s.rive} aria-hidden />
            <div className={s.bulles} aria-live="polite">
              <AnimatePresence mode="popLayout" initial={false}>
                {mots.map(m => <Bulle key={m.id} texte={m.texte} de={m.de} accents={[rep.nom, rep.prenom]} />)}
              </AnimatePresence>
            </div>
          </motion.section>
          <Panneau onde={onde} cle={`${ins.etape}-${rang ?? ''}-${souci === 'jeune' || souci === 'connu' ? souci : ''}`}>{panneau()}</Panneau>
        </>
      )}
      {part && (
        <motion.div ref={voile} className={s.voile} style={{ background: COULEURS[animal].fond }} initial={{ clipPath: calme ? 'circle(150% at 50% 100%)' : 'circle(0% at 50% 100%)', opacity: calme ? 0 : 1 }} animate={{ clipPath: 'circle(150% at 50% 100%)', opacity: 1 }} transition={{ duration: calme ? .15 : .42, ease: [.5, 0, .2, 1] }}>
          <Pagne clair={COULEURS[animal].clair} sombre={COULEURS[animal].sombre} />
        </motion.div>
      )}
    </Screen>
  )
}

// Le bas : sa hauteur suit ce qu'il contient, en douceur. onde : la couleur de la réponse s'y répand depuis le doigt
function Panneau({ cle, onde, children }: { cle: string; onde: { current: ((de: Depart) => void) | null }; children: ReactNode }) {
  const calme = useReducedMotion()
  const boite = useRef<HTMLElement>(null), rond = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    onde.current = ({ boite: d, fond }) => {
      const b = boite.current!.getBoundingClientRect(), r = rond.current!, t = 2 * Math.hypot(b.width, b.height)
      if (calme) return
      Object.assign(r.style, { left: `${d.left + d.width / 2 - b.left - t / 2}px`, top: `${d.top + d.height / 2 - b.top - t / 2}px`, width: `${t}px`, height: `${t}px`, background: fond })
      r.animate([{ transform: 'scale(.08)', opacity: .55 }, { opacity: .3, offset: .45 }, { transform: 'scale(1)', opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.2, .7, .3, 1)' })
    }
    return () => { onde.current = null }
  }, [onde, calme])
  const etape = useCallback((e: HTMLDivElement | null) => {
    if (!e) return
    const mesure = () => { if (boite.current && e.isConnected) boite.current.style.height = `${e.offsetHeight}px` }
    const o = new ResizeObserver(mesure)
    o.observe(e); mesure()
    // Le bouton touché n'existe plus : la lecture d'écran et le clavier repartent d'ici
    if (document.activeElement === document.body) e.focus({ preventScroll: true })
    return () => o.disconnect()
  }, [])
  return (
    <section ref={boite} className={s.panneau}>
      <span className={s.fond} aria-hidden><span ref={rond} className={s.onde} /></span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={cle} ref={etape} className={s.etape} tabIndex={-1}
          initial={{ opacity: 0, y: calme ? 0 : 18 }} animate={{ opacity: 1, y: 0, transition: { duration: .3, ease: EASE_OUT, delay: .07 } }} exit={{ opacity: 0, y: calme ? 0 : 8, transition: { duration: .12 } }}>
          {children}
        </motion.div>
      </AnimatePresence>
    </section>
  )
}

function Reponses({ cles, nom, prend, actuel, classe, fige }: { cles: readonly string[]; nom: (k: string) => ReactNode; prend: (k: string, de: Depart) => void; actuel?: string; classe?: string; fige: boolean }) {
  const [pris, setPris] = useState<string | null>(null)
  return (
    <div className={cx(s.reponses, classe)} data-n={cles.length} inert={fige}>
      {cles.map((k, i) => { const Dessin = DESSINS[k]; return (
        <button key={k} type="button" style={{ '--teinte': `var(--fleur-${TEINTES[i % 5]})`, '--i': i } as CSSProperties} aria-pressed={actuel === k} data-pris={(fige && pris === k) || undefined}
          onClick={(e: MouseEvent<HTMLButtonElement>) => { playSfx('tap'); setPris(k); prend(k, depuis(e.currentTarget)) }}>
          {Dessin && <span className={s.dessin}><Dessin size={22} strokeWidth={2.4} aria-hidden /></span>}{nom(k)}
        </button>
      ) })}
    </div>
  )
}

// Un champ et son bouton. Au doigt, le clavier ne s'ouvre pas tout seul : il cacherait la question
function Forme({ children, ok, fige, occupe, envoie }: { children: ReactNode; ok: string; fige: boolean; occupe?: boolean; envoie: (valeur: string, de: Depart) => void }) {
  const forme = useRef<HTMLFormElement>(null)
  const champ = () => forme.current!.querySelector<HTMLInputElement>('input:not([readonly])')!
  useEffect(() => { if (matchMedia('(pointer: fine)').matches) champ().focus({ preventScroll: true }) }, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (fige || occupe) return
    const i = champ(), de = depuis(i)
    i.blur() // le clavier se range : on voit sa réaction
    envoie(i.value, de)
  }
  return (
    <form ref={forme} className={s.dedans} onSubmit={submit} inert={fige}>
      {children}
      <Button type="submit" loading={occupe}>{ok}</Button>
    </form>
  )
}
function Nom({ vide, ok, depart = '', auto = 'off', fige, prend }: { vide: string; ok: string; depart?: string; auto?: string; fige: boolean; prend: (x: string, de: Depart) => void }) {
  const [x, setX] = useState(depart)
  const net = propre(x)
  return (
    <Forme ok={ok} fige={fige} envoie={(_, de) => { if (net) prend(net, de) }}>
      <Field label={vide} hideLabel placeholder={vide} value={x} onChange={e => setX(e.target.value)} maxLength={20} autoComplete={auto} autoCapitalize="words" enterKeyHint="done" required />
    </Forme>
  )
}
