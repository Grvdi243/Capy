// Où passe leur temps : le tableau de bord (npm run usage). La réponse d'abord, puis ce qui coince, puis le détail.
// Tous les chiffres viennent de analyse.mjs ; ici, seulement leur mise en page, dans la charte de Capy.
import { StrictMode, useCallback, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Check, EyeOff, RefreshCw, TriangleAlert } from 'lucide-react'
import '@fontsource/gabarito/800.css'
import '@fontsource-variable/reddit-sans/wght.css'
import '../../src/styles/global.css'
import { CapyLogo } from '../../src/components/Logo'
import { duree, ECRANS, FAMILLES, resume, SORTES } from './analyse.mjs'
import { Bloc, nomLecon, Portrait, type Donnees, type Filtre, type Personne, type Resume } from './commun'
import { Chemins, Exercices, Heures, Jours, Lecons, Part, Repartition, Visites, jourLong } from './graphiques'
import s from './usage.module.css'

const adresse = new URLSearchParams(location.search), DEMO = adresse.has('demo')
const PERIODES = [7, 30, 90]
const MASQUES = 'usage_masques'
const lisMasques = () => { try { return new Set<string>(JSON.parse(localStorage.getItem(MASQUES) ?? '[]')) } catch { return new Set<string>() } }
const va = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
const fois = (n: number) => `${n} fois`

// La réponse en une phrase : la famille qui prend le plus de temps, l'accueil à part
function Phrase({ r, qui, jours }: { r: Resume; qui: Personne | null; jours: number }) {
  const c = r.chiffres, ici = jours === 7 ? 'ces 7 derniers jours' : `ces ${jours} derniers jours`
  const sujet = qui ? qui.nom : 'Tout le monde'
  if (!c.visites) {
    const d = qui && r.personnes.find(p => p.id === qui.id)?.derniere
    return <><p className={s.phrase}>{qui ? `Aucune visite de ${qui.nom} ${ici}.` : `Aucune visite ${ici}.`}</p>
      {d ? <p className={s.precise}>Dernière visite : {new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.</p> : null}</>
  }
  const [f, t] = (Object.entries(c.familles) as [keyof typeof FAMILLES, number][]).filter(([k]) => k !== 'accueil').sort((a, b) => b[1] - a[1])[0]
  const dit = { lui: "s'occupe surtout de son animal", apprendre: 'passe surtout son temps à apprendre', ensemble: "passe surtout son temps avec l'autre", accueil: '' }[f]
  return (
    <>
      <p className={s.phrase}>{t ? <>{sujet} {dit}.</> : <>{sujet} ouvre Capy, et regarde.</>}</p>
      <p className={s.precise}>{t ? <><b>{duree(t)}</b> sur {duree(c.actif)}, {ici}.</> : <>{duree(c.actif)} {ici}.</>}</p>
    </>
  )
}

// Un chiffre, et ce qu'il était avant. Une flèche ne dit pas si c'est bien : pas de vert ni de rouge.
function Chiffre({ nom, valeur, avant, apres, dit }: { nom: string; valeur: string; avant?: number | null; apres?: number | null; dit?: string }) {
  const d = avant && apres != null ? Math.round((apres / avant - 1) * 100) : null
  return (
    <div className={s.chiffre}>
      <dt>{nom}</dt><dd>{valeur}</dd>
      <p>{d === null ? dit ?? '\u00a0' : Math.abs(d) < 5 ? 'comme avant' : `${d > 0 ? '+' : '−'}\u00a0${Math.abs(d)}\u00a0% sur la période d'avant`}</p>
    </div>
  )
}

function ARegarder({ r, plusieurs, onEcran, onFiltre }: { r: Resume; plusieurs: boolean; onEcran: (e: string) => void; onFiltre: (f: Filtre) => void }) {
  const dis = (x: Resume['aRegarder'][number]): { titre: string; detail: string; go: () => void } => {
    if (x.quoi === 'lecon') {
      const [a, b] = [x.places![0], x.places!.at(-1)!]
      return { titre: `« ${nomLecon(x.id!)} » quittée ${fois(x.fois!)} en route`, detail: `${a === b ? `À l'exercice ${a}` : `Entre les exercices ${a} et ${b}`}. ${!x.enPlan ? 'Reprise ensuite, et finie.' : !plusieurs ? 'Pas encore reprise.' : x.enPlan > 1 ? `Pas encore reprise par ${x.enPlan} personnes.` : 'Pas encore reprise par une personne.'}`, go: () => va('lecons') }
    }
    if (x.quoi === 'ouverture') return { titre: `Capy a mis longtemps à s'ouvrir, ${fois(x.fois!)}`, detail: `Environ ${x.secondes} s avant de voir l'animal, ${fois(x.fois!)} sur ${x.sur}.`, go: () => { onFiltre({ lentes: true }); va('visites') } }
    if (x.quoi === 'exercice') return { titre: `« ${SORTES[x.id as keyof typeof SORTES]} » : raté plus d'une fois sur deux`, detail: `${Math.round(x.part! * 100)} % ratés du premier coup, sur ${x.faits} exercices.`, go: () => va('exercices') }
    return { titre: `${ECRANS[x.id as keyof typeof ECRANS]} : ouvert puis refermé aussitôt`, detail: `${fois(x.fois!)} sur ${x.sur}, en moins de 5 secondes. Ouvert par erreur, ou rien trouvé ?`, go: () => { onEcran(x.id!); va('chemins') } }
  }
  if (!r.aRegarder.length) return (
    <div className={s.calme}><span className={s.rond}><Check size={22} strokeWidth={3} aria-hidden /></span>
      <p><b>{r.chiffres.visites ? 'Rien ne coince.' : 'Rien à dire pour l\'instant.'}</b>{r.chiffres.visites ? ' Un problème apparaît ici dès qu\'il se répète.' : ' Il faut quelques visites.'}</p></div>
  )
  return (
    <ul className={s.alertes}>
      {r.aRegarder.slice(0, 5).map((x: Resume['aRegarder'][number]) => { const d = dis(x); return (
        <li key={x.quoi + (x.id ?? '')}><button onClick={d.go}><TriangleAlert size={19} strokeWidth={2.5} aria-hidden /><span><b>{d.titre}</b>{d.detail}</span><ArrowRight size={18} strokeWidth={2.75} aria-hidden /></button></li>
      ) })}
    </ul>
  )
}

function Page({ d, onRecharge, encours }: { d: Donnees; onRecharge: () => void; encours: boolean }) {
  const [masques, setMasques] = useState(lisMasques)
  const [qui, setQui] = useState<string | null>(() => adresse.get('qui'))
  const [jours, setJours] = useState(() => (PERIODES.includes(Number(adresse.get('jours'))) ? Number(adresse.get('jours')) : 7))
  const [ecran, setEcran] = useState('home')
  const [filtre, setFiltre] = useState<Filtre>({})
  const elle = d.personnes.find(p => p.id === qui && !masques.has(p.id)) ?? null
  const r = useMemo(() => resume(d, { qui: elle?.id ?? null, jours, maintenant: Date.now(), masques }) as Resume, [d, elle?.id, jours, masques])
  // Le choix reste dans l'adresse : recharger ou garder un favori retrouve la même vue
  useEffect(() => {
    const a = new URLSearchParams(location.search)
    if (elle) a.set('qui', elle.id); else a.delete('qui')
    if (jours === 7) a.delete('jours'); else a.set('jours', String(jours))
    history.replaceState(null, '', `${location.pathname}${a.size ? `?${a}` : ''}`)
  }, [elle, jours])
  const choisis = (id: string | null) => { setQui(id); setFiltre({}) }
  const masque = (id: string | null) => {
    const m = new Set(masques); if (id) m.add(id); else m.clear()
    setMasques(m); localStorage.setItem(MASQUES, JSON.stringify([...m])); if (id === qui) choisis(null)
  }
  const c = r.chiffres, k = r.avant, max = Math.max(1, ...r.personnes.map(p => p.actif))
  const parId = useMemo(() => new Map(d.personnes.map(p => [p.id, p])), [d])
  const ouvre = useCallback((f: Filtre) => { setFiltre(f); requestAnimationFrame(() => va('visites')) }, [])

  return (
    <div className={s.page}>
      <header className={s.tete}>
        <CapyLogo className={s.logo} />
        <h1>Où passe leur temps</h1>
        <div className={s.periode} role="group" aria-label="Période">
          {PERIODES.map(j => <button key={j} aria-pressed={jours === j} onClick={() => { setJours(j); setFiltre({}) }}>{j} jours</button>)}
        </div>
        <button className={s.recharge} onClick={onRecharge} disabled={encours} aria-label="Actualiser" title="Actualiser"><RefreshCw size={19} strokeWidth={2.6} data-tourne={encours || undefined} /></button>
      </header>
      {d.demo && <p className={s.demo}>Exemple : ces personnes et ces chiffres sont inventés. <a href={location.pathname}>Voir les vrais</a></p>}

      <nav className={s.gens} aria-label="Qui">
        <button className={s.carte} aria-pressed={!elle} onClick={() => choisis(null)}>
          <span className={s.pile}>{r.personnes.slice(0, 3).map(p => <Portrait key={p.id} p={p} />)}</span>
          <span className={s.carteTexte}><b>Tout le monde</b><span>{duree(r.tous.actif)}</span></span>
          <Part familles={r.tous.familles} />
        </button>
        {r.personnes.map(p => (
          <div key={p.id} className={s.carteBoite}>
            <button className={s.carte} aria-pressed={elle?.id === p.id} onClick={() => choisis(elle?.id === p.id ? null : p.id)}>
              <Portrait p={p} />
              <span className={s.carteTexte}><b>{p.nom}</b><span>{p.visites ? duree(p.actif) : 'aucune visite'}</span></span>
              <Part familles={p.familles} largeur={p.actif / max} />
            </button>
            <button className={s.masquer} onClick={() => masque(p.id)} aria-label={`Masquer ${p.nom}`} title="Masquer (compte d'essai)"><EyeOff size={15} strokeWidth={2.5} /></button>
          </div>
        ))}
      </nav>
      {masques.size > 0 && <p className={s.note}>{masques.size > 1 ? `${masques.size} comptes masqués` : 'Un compte masqué'}, compté{masques.size > 1 ? 's' : ''} nulle part. <button className={s.lien} onClick={() => masque(null)}>Réafficher</button></p>}

      <div className={s.haut}>
        <section className={s.reponse}>
          <div className={s.reponseTexte}><Phrase r={r} qui={elle} jours={jours} />
            <dl className={s.chiffres}>
              <Chiffre nom="Temps total" valeur={duree(c.actif)} avant={k?.actif} apres={c.actif} />
              <Chiffre nom="Visites" valeur={String(c.visites)} avant={k?.visites} apres={c.visites} />
              <Chiffre nom="Une visite dure" valeur={c.parVisite === null ? '–' : duree(c.parVisite)} avant={k?.parVisite} apres={c.parVisite} />
              <Chiffre nom="Jours avec Capy" valeur={`${c.joursActifs} sur ${jours}`} avant={k?.joursActifs} apres={c.joursActifs} />
            </dl>
          </div>
          {(elle ?? r.personnes[0]) && <Portrait p={elle ?? r.personnes[0]} grand />}
        </section>
        <Bloc titre="À regarder" sous="Ce qui coince, le plus gênant d'abord"><ARegarder r={r} plusieurs={!elle} onEcran={setEcran} onFiltre={setFiltre} /></Bloc>
      </div>

      {c.visites > 0 && (
        <div className={s.grille}>
          <Bloc titre="Où passe le temps" sous="Écran allumé, doigt actif"><Repartition c={c} /></Bloc>
          <Jours r={r} choisi={filtre.jour} onJour={jour => (filtre.jour === jour ? setFiltre({}) : ouvre({ jour }))} />
          <Chemins r={r} ecran={ecran} onEcran={setEcran} />
          <Heures r={r} />
          <Lecons r={r} parId={parId} onVisite={visites => ouvre({ visites })} />
          <Exercices r={r} />
          <Visites r={r} parId={parId} seule={Boolean(elle)} filtre={filtre} onTout={() => setFiltre({})} titreJour={filtre.jour ? jourLong(filtre.jour) : ''} />
        </div>
      )}

      <footer className={s.pied}>
        <details><summary>Comment c'est compté</summary>
          <ul>
            <li><b>Avec son animal</b> : les 20 secondes qui suivent chaque toucher de la pièce, une caresse, un repas ou un soin. Regarder l'animal sans le toucher compte dans « Accueil, sans le toucher » : ce n'est pas du temps perdu.</li>
            <li><b>Téléphone posé</b> : après une minute sans toucher l'écran, le temps ne compte plus.</li>
            <li><b>Une visite</b> finit quand Capy est quittée depuis plus de 10 minutes. L'heure et le jour sont ceux de la personne.</li>
            <li><b>Quittée en route</b> : la leçon s'est arrêtée avant la fin. Ouvrir l'explication puis revenir ne compte pas.</li>
            <li>Rien n'est noté avant l'accord : l'inscription et la toute première leçon n'apparaissent jamais ici. Tout s'efface après 90 jours.</li>
          </ul>
        </details>
        {(d.sans_reponse > 0 || d.refus > 0) && <p>{[d.sans_reponse && `${d.sans_reponse} compte${d.sans_reponse > 1 ? 's' : ''} actif${d.sans_reponse > 1 ? 's' : ''} sans réponse à la question`, d.refus && `${d.refus} qui ${d.refus > 1 ? 'ont' : 'a'} dit non`].filter(Boolean).join(', ')} (30 derniers jours).</p>}
      </footer>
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
          <h1>{panne ? 'Pas de chiffres pour l\'instant' : 'Personne n\'a encore dit oui'}</h1>
          <p>{panne ?? 'Capy pose la question sur l\'accueil, après une première leçon réussie. Les visites apparaîtront ici juste après.'}</p>
          <div className={s.videBoutons}><button onClick={charge} disabled={encours}>Réessayer</button><a href="?demo=1">Voir un exemple</a></div>
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Usage /></StrictMode>)
