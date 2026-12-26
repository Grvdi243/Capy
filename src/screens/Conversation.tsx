// « La conversation » : l'inscription (choix de Glady, 25/12/2026). On choisit son animal, on le réveille, on le nomme,
// et c'est lui qui pose les questions, puis demande l'email et le mot de passe pour ne pas nous oublier.
// La règle (ordre, reprise, ce que l'appareil garde, compte créé sans risque) : js/inscription.js. Les textes : i18n-inscription.ts.
// Conception : docs/superpowers/specs/2026-12-26-conversation-design.md ; maquette : design/conversation/.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode, type Ref } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { AGES, LANGUES, NIVEAUX, SUITES, apres, avant, propre, repond } from '../../js/inscription.js'
import { COMPAGNONS } from '../../js/compagnons.js'
import { createFx } from '../../js/fx.js'
import { ECRAN } from '../../js/retour.js'
import { playSfx } from '../../js/sfx.js'
import { debloqueVoix, playSequence, stopVoice } from '../../js/voice.js'
import { useApp } from '../app/context'
import { film, rends, type Film, type Morceau } from '../lib/films'
import { creeCompte, garde, oublie, type Inscription, type Reponses } from '../lib/inscription'
import { EASE_OUT } from '../lib/mouvement'
import { useRetour } from '../lib/retour'
import { fr } from '../lib/typo'
import type { Animal, Learning } from '../lib/types'
import { Flag } from '../components/Flag'
import { vibre } from '../components/moteurFleur'
import { PrivacyLink } from '../components/Privacy'
import { Reveil, estFemelle, petales } from '../components/Reveil'
import { Button, Field, IconButton, Screen, cx } from '../components/ui'
import s from './Conversation.module.css'

const attends = (ms: number) => new Promise<void>(ok => setTimeout(ok, ms))
type Dit = [texte: string, humeur: Morceau]

// Une bulle ; la mienne part de ce que je viens de toucher (de) et rejoint la conversation
function Bulle({ texte, de, ref }: { texte: string; de?: DOMRect; ref?: Ref<HTMLDivElement> }) {
  const calme = useReducedMotion()
  const p = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    if (!de || calme) return
    const b = p.current!.getBoundingClientRect()
    const x = de.left + de.width / 2 - b.left - b.width / 2, y = de.top + de.height / 2 - b.top - b.height / 2
    p.current!.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.3, .9, .25, 1)' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- à son arrivée seulement
  return (
    <motion.div ref={ref} layout={calme ? false : 'position'} className={de ? s.moi : undefined}
      initial={de ? { opacity: calme ? 0 : 1 } : { opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: .1 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 22, layout: { duration: .3, ease: EASE_OUT } }} style={{ transformOrigin: '18px 100%' }}>
      <p ref={p} className={s.bulle}>{fr(texte)}</p>
    </motion.div>
  )
}

export function ConversationScreen() {
  const { t, inscription, finInscription, toast } = useApp(), c = t.conv
  const calme = useReducedMotion()
  const [ins, setIns] = useState<Inscription>(() => inscription!.ins)
  const [compte, setCompte] = useState<string | null>(() => inscription!.compte)
  const rep = ins.rep, look = rep.look, femelle = look ? estFemelle(look) : false
  const animal = (look ? COMPAGNONS[look].famille : 'renard') as Animal
  // Ce qui passe devant la question : trop jeune, email déjà pris, réseau coupé…
  const [souci, setSouci] = useState<'jeune' | 'connu' | 'adresse' | 'faible' | 'coupe' | 'monde' | null>(null)
  const [ecoute, setEcoute] = useState(false) // il répond : les réponses attendent
  const [occupe, setOccupe] = useState(false) // le compte se crée
  const vit = useRef(true), tour = useRef(0), occupeRef = useRef(false)
  useEffect(() => { vit.current = true; return () => { vit.current = false; tour.current++; stopVoice() } }, [])

  // ---------- Ce qu'il dit ----------
  const question = useCallback(({ etape, rep }: Inscription): Dit => {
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
      default: return [c.langueQ, 'parle']
    }
  }, [c])
  type Mot = { id: number; texte: string; de?: DOMRect }
  const n = useRef(0)
  const [mots, setMots] = useState<Mot[]>(() => [{ id: 0, texte: compte ? c.resume(rep.prenom!) : question(ins)[0] }])
  const scene = useRef<HTMLDivElement>(null), acteur = useRef<Film | null>(null), fx = useRef<ReturnType<typeof createFx> | null>(null)
  // Deux bulles au plus : ma réponse et ce qu'il en dit ; sa phrase d'avant laisse la place
  const dis = useCallback(([texte, humeur]: Dit) => {
    setMots(m => [...(m.at(-1)?.de ? m : m.slice(0, -1)), { id: ++n.current, texte }].slice(-2))
    void acteur.current?.joue(humeur)
  }, [])
  // Le temps de lire ; un toucher passe à la suite
  const lit = (texte: string) => Promise.race([attends(750 + texte.length * 34), new Promise<void>(ok => {
    setTimeout(() => window.addEventListener('pointerdown', () => ok(), { once: true }), 350)
  })])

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
  const montre = (x: Inscription) => { setIns(x); setSouci(null); setEcoute(false); if (!['choix', 'reveil'].includes(x.etape)) dis(question(x)) }
  const reponds = async (plus: Reponses, valeur: string, de: DOMRect, reaction?: Dit, bruit?: () => void) => {
    if (ecoute) return
    const moi = ++tour.current, suivante = avance(plus)
    vibre(12); setSouci(null); setEcoute(true)
    setMots(m => [...m, { id: ++n.current, texte: valeur, de }].slice(-2))
    await attends(calme ? 120 : 460)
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
    garde(x, compte); setMots([]); montre(x)
  }
  const retour = avant(ins.etape, Boolean(compte)) !== null || ins.etape === 'choix'
  useRetour(retour, recule, ECRAN)

  // ---------- Le compte ----------
  const cree = useCallback(async (motDePasse: string, de?: DOMRect) => {
    if (occupeRef.current) return
    occupeRef.current = true; setOccupe(true); setSouci(null)
    const fini = () => { occupeRef.current = false; if (vit.current) setOccupe(false) }
    try {
      const { fin } = await creeCompte(rep, motDePasse, id => { oublie(null); garde(ins, id); if (vit.current) setCompte(id) })
      if (!vit.current) return
      if (fin === 'deja') { await finInscription(true); return }
      if (fin === 'mail') { toast(t.checkMail); await finInscription(false); return }
      if (fin === 'connu') { fini(); setSouci('connu'); dis([c.known, 'fete']); return }
      if (fin === 'faible') { fini(); setSouci('faible'); dis([c.weak, 'doute']); return }
      if (fin === 'adresse') { const x = { ...ins, etape: 'email' }; fini(); garde(x, null); setIns(x); setSouci('adresse'); dis([c.badEmail, 'doute']); return }
      if (de) setMots(m => [...m, { id: ++n.current, texte: '••••••••', de }].slice(-2))
      playSfx('streak', { volume: .5 })
      await attends(calme || !de ? 0 : 460)
      dis([c.secretR, 'doute'])
      await lit(c.secretR)
      await finInscription(true)
    } catch (e) {
      console.warn(e)
      fini()
      if (!vit.current) return
      const monde = (e as { status?: number })?.status === 429
      setSouci(monde ? 'monde' : 'coupe'); dis([monde ? c.busy : c.cut, 'doute'])
    }
  }, [ins, rep, c, t, calme, dis, finInscription, toast])
  // Page rechargée alors que le compte existe déjà : on finit tout seul, sans redemander le mot de passe
  const repris = useRef(false)
  useEffect(() => { if (compte && !repris.current && inscription?.compte) { repris.current = true; void cree('') } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Les réponses ----------
  const eclats = () => { const b = scene.current?.getBoundingClientRect(); if (b) fx.current?.burst(b.left + b.width / 2, b.top + b.height * .6, { n: 26, forme: 'petale', couleurs: petales(), v: [100, 360], poids: 260, t: [6, 12], vie: [.7, 1.1] }) }
  const coucou = () => playSfx(`hello_${animal}`, { volume: .6 })
  const choix = (cles: readonly string[], nom: (k: string) => ReactNode, prend: (k: string, de: DOMRect) => void, actuel?: string, classe?: string) => (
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
        <Reveil look={look} reveil={ins.etape === 'reveil'}
          onChoisi={l => { const x = avance({ look: l }); setIns(x) }}
          onReveille={() => { const x = avance({}); setMots([]); montre(x) }} />
      ) : (
        <>
          <motion.section className={s.scene} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .24 }}>
            <div ref={scene} className={s.film} />
            <span className={s.rive} aria-hidden />
            <div className={s.bulles} aria-live="polite">
              <AnimatePresence mode="popLayout" initial={false}>
                {mots.map(m => <Bulle key={m.id} texte={m.texte} de={m.de} />)}
              </AnimatePresence>
            </div>
          </motion.section>
          <Panneau cle={`${ins.etape}-${souci === 'jeune' || souci === 'connu' ? souci : ''}`}>{panneau()}</Panneau>
        </>
      )}
    </Screen>
  )
}

// Le papier du bas : sa hauteur suit ce qu'il contient, en douceur
function Panneau({ cle, children }: { cle: string; children: ReactNode }) {
  const calme = useReducedMotion()
  const boite = useRef<HTMLElement>(null)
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
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={cle} ref={etape} className={s.etape} tabIndex={-1}
          initial={{ opacity: 0, y: calme ? 0 : 18 }} animate={{ opacity: 1, y: 0, transition: { duration: .3, ease: EASE_OUT, delay: .07 } }} exit={{ opacity: 0, y: calme ? 0 : 8, transition: { duration: .12 } }}>
          {children}
        </motion.div>
      </AnimatePresence>
    </section>
  )
}

function Reponses({ cles, nom, prend, actuel, classe, fige }: { cles: readonly string[]; nom: (k: string) => ReactNode; prend: (k: string, de: DOMRect) => void; actuel?: string; classe?: string; fige: boolean }) {
  const [pris, setPris] = useState<string | null>(null)
  return (
    <div className={cx(s.reponses, classe)} data-n={cles.length} inert={fige}>
      {cles.map(k => (
        <button key={k} type="button" aria-pressed={actuel === k} data-pris={(fige && pris === k) || undefined}
          onClick={(e: MouseEvent<HTMLButtonElement>) => { playSfx('tap'); setPris(k); prend(k, e.currentTarget.getBoundingClientRect()) }}>
          {nom(k)}
        </button>
      ))}
    </div>
  )
}

// Un champ et son bouton. Au doigt, le clavier ne s'ouvre pas tout seul : il cacherait la question
function Forme({ children, ok, fige, occupe, envoie }: { children: ReactNode; ok: string; fige: boolean; occupe?: boolean; envoie: (valeur: string, de: DOMRect) => void }) {
  const forme = useRef<HTMLFormElement>(null)
  const champ = () => forme.current!.querySelector<HTMLInputElement>('input:not([readonly])')!
  useEffect(() => { if (matchMedia('(pointer: fine)').matches) champ().focus({ preventScroll: true }) }, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (fige || occupe) return
    const i = champ(), de = i.getBoundingClientRect()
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
function Nom({ vide, ok, depart = '', auto = 'off', fige, prend }: { vide: string; ok: string; depart?: string; auto?: string; fige: boolean; prend: (x: string, de: DOMRect) => void }) {
  const [x, setX] = useState(depart)
  const net = propre(x)
  return (
    <Forme ok={ok} fige={fige} envoie={(_, de) => { if (net) prend(net, de) }}>
      <Field label={vide} hideLabel placeholder={vide} value={x} onChange={e => setX(e.target.value)} maxLength={20} autoComplete={auto} autoCapitalize="words" enterKeyHint="done" required />
    </Forme>
  )
}
