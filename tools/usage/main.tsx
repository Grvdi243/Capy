// Capy tracking : le tableau de bord (npm run usage). Trois réponses, et rien d'autre à l'écran : ce qui plaît le plus, qui fait
// quoi, où ça bloque (demande de Glady : simple, pas « les yeux partout » ; les leçons au second plan). Le reste attend derrière
// « Plus de détails ». Tous les chiffres viennent de analyse.mjs ; ici, seulement leur mise en page, dans la charte de Capy.
import { type ReactNode, StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Check, ChevronDown, RefreshCw, X } from 'lucide-react'
import '@fontsource/gabarito/800.css'
import '@fontsource-variable/reddit-sans/wght.css'
import '../../src/styles/global.css'
import { CapyLogo } from '../../src/components/Logo'
import patte from '../../design/logo/tracking/icone.svg'
import { duree, ECRANS, GOUTS, resume } from './analyse.mjs'
import { Bloc, Portrait, type Bilan, type Blocage, type Donnees, type Gout, type Ignore, type Personne, type Plait, type Resume } from './commun'
import { Chemins, Exercices, Icone, Lecons, Presence, Rangs, Visites, type Visite } from './graphiques'
import { Moments } from './ciel'
import { ditOu, Ou } from './ou'
import s from './usage.module.css'

const adresse = new URLSearchParams(location.search), DEMO = adresse.has('demo')
const PERIODES = [7, 30, 90]
const MASQUES = 'usage_masques'
const lisMasques = () => { try { return new Set<string>(JSON.parse(localStorage.getItem(MASQUES) ?? '[]')) } catch { return new Set<string>() } }
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`
const liste = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l.at(-1)}`)
const dansPhrase = (id: Gout, tous = false) => (tous && id === 'animal' ? 'leur animal' : GOUTS[id].dit)
const nomDe = (id: Gout, tous = false) => (tous && id === 'animal' ? 'Leur animal' : GOUTS[id].nom)
const ecranDe = (e?: string) => ECRANS[e as keyof typeof ECRANS] ?? e ?? ''

function ilya(ms: number | null) {
  if (!ms) return 'jamais'
  const d = new Date(ms), j = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 86_400_000)
  return j <= 0 ? "aujourd'hui" : j === 1 ? 'hier' : j < 7 ? `il y a ${j} jours` : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`
}

/** « aujourd'hui à 14 h 10 », à l'heure de la personne, là où elle était. */
function venue(p: Bilan) {
  if (!p.derniere) return ilya(null)
  const a = (tz?: string) => new Date(p.derniere!).toLocaleTimeString('fr-FR', { hour: 'numeric', minute: '2-digit', timeZone: tz }).replace(/^0(?=\d)/, '').replace(':', ' h '), laBas = a(p.dernierTz ?? p.tz)
  return `${ilya(p.derniere)} à ${laBas}${laBas === a() ? '' : ' (heure de là-bas)'}`
}

// 1. Ce qui plaît le plus : la réponse en grand, puis le classement
function Plaisir({ r, elle, jours }: { r: Resume; elle: Bilan | null; jours: number }) {
  const [un, ...suite] = r.gouts
  // Sans un oui, rien n'est noté : le dire, plutôt que laisser croire que la personne ne vient pas
  const muet = elle ? elle.accord === false && elle.nom : r.personnes.length > 0 && r.personnes.every(p => p.accord === false) && 'Personne'
  return (
    <section className={s.reponse} aria-label="Ce qui plaît le plus">
      <div className={s.reponseTexte}>
        <p>{elle ? `Ce qui intéresse le plus ${elle.nom}` : 'Ce qui les intéresse le plus'}</p>
        <h2>{un ? nomDe(un.id, !elle) : muet ? 'On ne sait pas encore' : r.chiffres.visites ? 'Rien ne se détache' : 'Aucune visite'}</h2>
        {suite.length > 0 && <p>puis {liste(suite.slice(0, 2).map(g => dansPhrase(g.id, !elle)))}</p>}
        <p className={s.faits}>{muet ? `${muet} n'a ${elle ? 'pas ' : 'encore '}donné son accord : rien n'est noté. Capy pose la question sur l'accueil` : <>{r.chiffres.visites ? `${pl(r.chiffres.visites, 'visite')} en ${jours} jours, ${duree(r.chiffres.actif)} en tout` : `Rien ces ${jours} derniers jours`}{elle ? `. Dernière visite : ${venue(elle)}${ditOu(elle) && `, ${ditOu(elle)}`}` : ''}</>}</p>
      </div>
      {elle && <Portrait p={elle} grand />}
      {r.gouts.length > 0 && <div><Rangs l={r.gouts.map((g: Plait) => ({ id: g.id, icone: g.id, nom: nomDe(g.id, !elle), part: g.part, chiffre: duree(g.secondes), precise: `${g.visites} visite${g.visites > 1 ? 's' : ''} sur ${g.sur}` }))} />{r.gouts.length > 1 && <p className={s.regle}>Compte autant le temps passé que les visites où l'on y revient.</p>}</div>}
    </section>
  )
}

// 2. Qui fait quoi : une ligne par personne
function Gens({ l, onQui }: { l: Bilan[]; onQui: (id: string) => void }) {
  return (
    <Bloc titre="Qui fait quoi" sous="Touche une personne pour la suivre">
      <ul className={s.gensListe}>{l.map(p => (
        <li key={p.id}><button onClick={() => onQui(p.id)}>
          <Portrait p={p} />
          <span className={s.gensNom}><b>{p.nom}</b><em>{p.accord === false ? "n'a pas donné son accord" : <>{p.visites ? pl(p.visites, 'visite') : 'pas de visite'}, {p.derniere ? `dernière ${venue(p)}` : 'rien depuis son accord'}</>}</em>{p.accord !== false && ditOu(p) && <em>{ditOu(p)}</em>}</span>
          {p.accord === false ? <span className={s.gensFait} data-muet><span>rien n'est noté</span></span> : <>
          <span className={s.gensFait}><em>Aime surtout</em>{p.gouts.length ? p.gouts.slice(0, 2).map(g => <b key={g.id}><Icone e={g.id} size={16} /> {GOUTS[g.id].nom}</b>) : <span>on ne sait pas encore</span>}</span>
          <span className={s.gensFait} data-non><em>Laisse de côté</em>{p.ignore === null ? <span>trop tôt pour le dire</span> : p.ignore.length ? <span>{liste(p.ignore.map(x => GOUTS[x.id].dit))}</span> : <span>rien</span>}</span></>}
          <ArrowRight size={18} strokeWidth={2.75} aria-hidden />
        </button></li>
      ))}</ul>
    </Bloc>
  )
}

const POURQUOI: Record<Ignore['pourquoi'], (x: Ignore) => string> = {
  vite: x => `Ouvert ${x.fois} fois, refermé aussitôt : rien trouvé d'intéressant ?`,
  avant: x => `Dernière fois : ${ilya(x.at!)}. Lassé, ou oublié ?`,
  jamais: () => "Jamais ouvert : peut-être pas vu, ou pas compris",
  seul: () => "Normal : il faut être relié à quelqu'un",
}
function Delaisse({ p }: { p: Bilan }) {
  return (
    <Bloc titre="Ce qui ne prend pas" sous="Et une piste pour comprendre">
      {p.ignore === null ? <p className={s.calme}>Encore trop peu de visites pour le dire.</p> : !p.ignore.length ? <p className={s.calme}><Check size={20} strokeWidth={3} aria-hidden /> Tout sert, rien n'est laissé de côté.</p> : (
        <ul className={s.lignes}>{p.ignore.map(x => <li key={x.id}><Icone e={x.id} size={19} /><p><b>{GOUTS[x.id].nom}</b>{POURQUOI[x.pourquoi](x)}</p></li>)}</ul>
      )}
    </Bloc>
  )
}

// 3. Où ça bloque : ce qui se passe, à qui, et une piste. La piste est une question, jamais une certitude.
function dit(x: Blocage, nom: string): [string, string] {
  const e = ecranDe(x.id), fois = `${x.fois} fois`
  switch (x.quoi) {
    case 'absent': return [`${nom} ne vient plus depuis ${x.jours} jours`, `Dernier écran avant de partir : ${e}. Regarde sa dernière visite.`]
    case 'ouverture': return ["Capy met trop de temps à s'ouvrir", `${fois} sur ${x.sur}, environ ${x.secondes} s d'attente. Téléphone lent, ou mauvais réseau ?`]
    case 'relance': return ['Capy repart de zéro en pleine visite', `${fois}. Fermée par le téléphone, ou rouverte exprès ?`]
    case 'vite': return [`${e} : ouvert, puis refermé aussitôt`, `${fois} sur ${x.sur}, en moins de 5 secondes. Ouvert par erreur, ou rien trouvé ?`]
    case 'sortie': return [`${e} : c'est là qu'on ferme Capy`, `${fois} sur ${x.sur}. Fini pour cette fois, ou coincé ?`]
  }
}
function Bloque({ r, parId, seule, onVoir }: { r: Resume; parId: Map<string, Personne>; seule: boolean; onVoir: (titre: string, ids: string[]) => void }) {
  const [tout, setTout] = useState(false), l = tout ? r.bloque : r.bloque.slice(0, 3)
  return (
    <Bloc titre="Où ça bloque" sous="Touche une ligne pour voir ce qui s'est passé">
      {!l.length ? <p className={s.calme}>{r.chiffres.visites ? <><Check size={20} strokeWidth={3} aria-hidden /> Rien. Un problème apparaît ici dès qu'il se répète.</> : 'Il faut quelques visites pour le dire.'}</p> : (
        <ul className={s.lignes}>{l.map(x => {
          const noms = liste(x.gens.map(id => parId.get(id)?.nom ?? '').sort()), [titre, detail] = dit(x, noms)
          return <li key={x.quoi + (x.id ?? '') + x.gens}><button onClick={() => onVoir(titre, x.visites)}><p><b>{titre}</b>{detail}{!seule && x.quoi !== 'absent' && <em>{noms}</em>}</p><ArrowRight size={18} strokeWidth={2.75} aria-hidden /></button></li>
        })}</ul>
      )}
      {r.bloque.length > 3 && <button className={s.plus} onClick={() => setTout(!tout)}>{tout ? 'Montrer moins' : `Voir les ${r.bloque.length}`}</button>}
    </Bloc>
  )
}

// Les visites demandées, par-dessus la page : on ne perd pas l'endroit d'où l'on vient
function Fiche({ titre, onFerme, children }: { titre: string; onFerme: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal() }, [])
  return (
    <dialog ref={ref} className={s.fiche} aria-label={titre} onClose={onFerme} onClick={e => { if (e.target === ref.current) ref.current.close() }}>
      <div><header><h2>{titre}</h2><button className={s.recharge} onClick={() => ref.current?.close()} aria-label="Fermer"><X size={19} strokeWidth={2.75} /></button></header>{children}</div>
    </dialog>
  )
}

function Page({ d, onRecharge, encours }: { d: Donnees; onRecharge: () => void; encours: boolean }) {
  const [masques, setMasques] = useState(lisMasques)
  const [qui, setQui] = useState<string | null>(() => adresse.get('qui'))
  const [jours, setJours] = useState(() => (PERIODES.includes(Number(adresse.get('jours'))) ? Number(adresse.get('jours')) : 7))
  const [details, setDetails] = useState(false), [ecran, setEcran] = useState('home')
  const [fiche, setFiche] = useState<{ titre: string; l: Visite[] } | null>(null)
  const id = d.personnes.some(p => p.id === qui && !masques.has(p.id)) ? qui : null
  const r = useMemo(() => resume(d, { qui: id, jours, maintenant: Date.now(), masques }) as unknown as Resume, [d, id, jours, masques])
  const elle = r.personnes.find(p => p.id === id) ?? null
  // Le choix reste dans l'adresse : recharger ou garder un favori retrouve la même vue
  useEffect(() => {
    const a = new URLSearchParams(location.search)
    if (id) a.set('qui', id); else a.delete('qui')
    if (jours === 7) a.delete('jours'); else a.set('jours', String(jours))
    history.replaceState(null, '', `${location.pathname}${a.size ? `?${a}` : ''}`)
  }, [id, jours])
  const choisis = (x: string | null) => { setQui(x); scrollTo({ top: 0 }) }
  const masque = (x: string | null) => {
    const m = new Set(masques); if (x) m.add(x); else m.clear()
    setMasques(m); localStorage.setItem(MASQUES, JSON.stringify([...m])); if (x === qui) choisis(null)
  }
  const parId = useMemo(() => new Map(d.personnes.map(p => [p.id, p])), [d])
  const toutes = r.toutes as Visite[], voir = (titre: string, ids: string[]) => setFiche({ titre, l: toutes.filter(v => ids.includes(v.id)) })

  const ouQuand = r.chiffres.visites > 0 && <div className={s.deux}><Ou r={r} seule={Boolean(elle)} /><Moments r={r} /></div>

  return (
    <div className={s.page}>
      <header className={s.tete}>
        <h1><img className={s.patte} src={patte} alt="" /><CapyLogo className={s.logo} /> tracking</h1>
        <div className={s.periode} role="group" aria-label="Période">
          {PERIODES.map(j => <button key={j} aria-pressed={jours === j} onClick={() => setJours(j)}>{j} jours</button>)}
        </div>
        <button className={s.recharge} onClick={onRecharge} disabled={encours} aria-label="Actualiser" title="Actualiser"><RefreshCw size={19} strokeWidth={2.6} data-tourne={encours || undefined} /></button>
      </header>
      {d.demo && <p className={s.demo}>Exemple : ces personnes et ces chiffres sont inventés. <a href={location.pathname}>Voir les vrais</a></p>}

      <nav className={s.qui} aria-label="Qui">
        <button aria-pressed={!id} onClick={() => choisis(null)}>Tout le monde</button>
        {r.personnes.map(p => <button key={p.id} aria-pressed={id === p.id} onClick={() => choisis(p.id)}><Portrait p={p} />{p.nom}</button>)}
      </nav>

      <Plaisir r={r} elle={elle} jours={jours} />
      {elle ? elle.accord !== false && (
        <>
          <div className={s.deux}><Delaisse p={elle} /><Bloque key={elle.id} r={r} parId={parId} seule onVoir={voir} /></div>
          {toutes.length > 0 && <Bloc titre="Ses dernières visites" sous="Touche une visite pour la lire pas à pas" outil={toutes.length > 3 && <button className={s.outil} onClick={() => setFiche({ titre: `Les visites de ${elle.nom}`, l: toutes })}>Toutes</button>}>
            <Visites key={elle.id} l={toutes.slice(0, 3)} parId={parId} seule />
          </Bloc>}
        </>
      ) : <><Gens l={r.personnes} onQui={choisis} />{ouQuand}<Bloque r={r} parId={parId} seule={false} onVoir={voir} /></>}
      {elle && ouQuand}

      {r.chiffres.visites > 0 && <button className={s.details} aria-expanded={details} onClick={() => setDetails(!details)}><b>Plus de détails</b><span>qui vient et quand, chemins, leçons</span><ChevronDown size={20} strokeWidth={2.75} aria-hidden /></button>}
      {details && r.chiffres.visites > 0 && (
        <div className={s.grille}>
          <Presence r={r} parId={parId} onVoir={voir} />
          <Chemins r={r} ecran={ecran} onEcran={setEcran} />
          <Exercices r={r} />
          <Lecons r={r} parId={parId} onVisite={ids => voir('Arrêt dans une leçon', ids)} />
        </div>
      )}

      <footer className={s.pied}>
        <details><summary>Comment c'est compté</summary>
          <ul>
            <li><b>Ce qui plaît le plus</b> : pour moitié le temps passé, pour moitié le nombre de visites où l'on y revient. Une ouverture de moins de 5 secondes ne compte pas.</li>
            <li><b>Pourquoi</b> : Capy voit ce que les gens font, pas ce qu'ils pensent. Les questions sont des pistes ; la réponse, il faut la leur demander.</li>
            <li><b>Son animal</b> : les 20 secondes qui suivent chaque toucher de la pièce, une caresse, un repas ou un soin. Le regarder sans le toucher ne se voit pas.</li>
            <li><b>Téléphone posé</b> : après une minute sans toucher l'écran, le temps ne compte plus.</li>
            <li><b>Où</b> : d'après la connexion internet, au début de la visite. Le pays est assez sûr ; la ville se trompe souvent en 4G ou 5G, et un VPN fausse les deux. Trop incertaine, elle n'est pas écrite.</li>
            <li><b>Quel iPhone</b> : Apple ne le dit pas. La taille de l'écran donne les modèles possibles.</li>
            <li><b>Une visite</b> finit quand Capy est quittée depuis plus de 10 minutes. L'heure et le jour sont ceux de la personne.</li>
            <li>Rien n'est noté avant l'accord : l'inscription et la toute première leçon n'apparaissent jamais ici. « Jamais ouvert » veut dire depuis l'accord, 90 jours au plus.</li>
          </ul>
        </details>
        {elle && <p>Un compte d'essai ? <button className={s.lien} onClick={() => masque(elle.id)}>Masquer {elle.nom}</button></p>}
        {masques.size > 0 && <p>{masques.size > 1 ? `${masques.size} comptes masqués` : 'Un compte masqué'}, compté{masques.size > 1 ? 's' : ''} nulle part. <button className={s.lien} onClick={() => masque(null)}>Réafficher</button></p>}
      </footer>
      {fiche && <Fiche titre={fiche.titre} onFerme={() => setFiche(null)}><Visites l={fiche.l} parId={parId} seule={Boolean(elle)} /></Fiche>}
    </div>
  )
}

function Usage() {
  const [d, setD] = useState<Donnees | null>(null)
  const [panne, setPanne] = useState<string | null>(null)
  const [encours, setEncours] = useState(true)
  const charge = useCallback(() => {
    setEncours(true)
    fetch('/__usage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ demo: DEMO }) })
      .then(async x => { const c = await x.json(); if (!x.ok) throw new Error(c.message); setD(c); setPanne(null) })
      .catch((e: Error) => setPanne(e.message)).finally(() => setEncours(false))
  }, [])
  useEffect(charge, [charge])
  if (d?.personnes.length && !panne) return <Page d={d} onRecharge={charge} encours={encours} />
  return (
    <main className={s.vide}>
      <CapyLogo className={s.logo} />
      {encours && !d ? <p>Capy va chercher les visites…</p> : (
        <>
          <h1>{panne ? 'Pas de chiffres pour l\'instant' : 'Aucun compte pour l\'instant'}</h1>
          <p>{panne ?? 'Les personnes inscrites sur Capy apparaîtront ici.'}</p>
          <div className={s.videBoutons}><button onClick={charge} disabled={encours}>Réessayer</button><a href="?demo=1">Voir un exemple</a></div>
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Usage /></StrictMode>)
