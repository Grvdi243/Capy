// Les graphiques du tableau de bord d'usage. Trois familles, trois couleurs (analyse.mjs) ; chaque barre porte son chiffre,
// une bulle précise au survol et au clavier.
import { type CSSProperties, type ReactNode, useState } from 'react'
import { Armchair, BookOpen, Bomb, ChevronDown, Eye, Flag as Fanion, GraduationCap, House, LogIn, LogOut, NotebookText, PawPrint, Repeat, Store, Swords, UserPlus, X, type LucideIcon } from 'lucide-react'
import { ACTIVITES, activiteDe, duree, ECRANS, FAMILLES, SORTES } from './analyse.mjs'
import { Flag } from '../../src/components/Flag'
import { Bloc, langueDe, nomLecon, Portrait, type Filtre, type Personne, type Resume } from './commun'
import s from './usage.module.css'

type F = keyof typeof FAMILLES
type A = keyof typeof ACTIVITES
type E = keyof typeof ECRANS
const ORDRE: F[] = ['lui', 'apprendre', 'ensemble', 'accueil']
const ICONES: Record<string, LucideIcon> = { animal: PawPrint, home: House, shop: Store, amenager: Armchair, lecon: GraduationCap, lesson: BookOpen, quiz: GraduationCap, review: Repeat, end: Fanion, savoir: NotebookText, duel: Bomb, games: Swords, spy: Eye, invite: UserPlus, debut: LogIn, fin: LogOut }
const coul = (f: F) => ({ '--c': FAMILLES[f].couleur }) as CSSProperties
const familleDe = (e: string): F => (e === 'debut' || e === 'fin' ? 'accueil' : ACTIVITES[activiteDe(e) as A].famille as F)
const jourDe = (j: string, o: Intl.DateTimeFormatOptions) => new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
export const jourLong = (j: string) => jourDe(j, { weekday: 'long', day: 'numeric', month: 'long' })
const heure = (ms: number, tz?: string) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: tz })
const Icone = ({ e, size = 17 }: { e: string; size?: number }) => { const I = ICONES[e] ?? House; return <I size={size} strokeWidth={2.5} aria-hidden /> }

const Legende = () => <ul className={s.legende}>{ORDRE.map(f => <li key={f} style={coul(f)}>{FAMILLES[f].nom}</li>)}</ul>

/** La barre des familles : en tout petit sur une carte. */
export function Part({ familles, largeur = 1 }: { familles: Record<string, number>; largeur?: number }) {
  const total = ORDRE.reduce((n, f) => n + familles[f], 0)
  return (
    <span className={s.part} role="img" aria-label={total ? ORDRE.filter(f => familles[f]).map(f => `${FAMILLES[f].nom} : ${duree(familles[f])}`).join(', ') : 'Rien'}>
      {total > 0 && <span style={{ width: `${Math.max(8, largeur * 100)}%` }}>{ORDRE.filter(f => familles[f] > 0).map(f => <i key={f} style={{ ...coul(f), flexGrow: familles[f] }} />)}</span>}
    </span>
  )
}

export function Repartition({ c }: { c: Resume['chiffres'] }) {
  const act = c.act as Record<A, number>, fam = c.familles as Record<F, number>, max = Math.max(1, ...Object.values(act))
  return (
    <div className={s.repartition}>
      {ORDRE.map(f => {
        const lignes = (Object.keys(ACTIVITES) as A[]).filter(k => ACTIVITES[k].famille === f && act[k] > 0).sort((a, b) => act[b] - act[a])
        return (
          <div key={f} style={coul(f)}>
            <h3><span>{FAMILLES[f].nom}</span><b>{duree(fam[f])}</b><em>{Math.round((fam[f] / Math.max(1, c.actif)) * 100)} %</em></h3>
            {f !== 'accueil' && lignes.map(k => (
              <p key={k} className={s.barre}><span><Icone e={k} /> {ACTIVITES[k].nom}</span><i><u style={{ width: `${(act[k] / max) * 100}%` }} /></i><b>{duree(act[k])}</b></p>
            ))}
            {f === 'accueil' && lignes.length > 0 && <p className={s.barre}><span><Icone e="home" /> Regarde la pièce</span><i><u style={{ width: `${(act.home / max) * 100}%` }} /></i><b>{duree(act.home)}</b></p>}
            {!lignes.length && <p className={s.jamais}>Pas une fois</p>}
          </div>
        )
      })}
    </div>
  )
}

// Des graduations rondes, en minutes (ou en heures)
const pas = (max: number) => [60, 120, 300, 600, 900, 1800, 3600, 7200, 14_400, 28_800].find(p => max / p <= 4) ?? 57_600

export function Jours({ r, choisi, onJour }: { r: Resume; choisi?: string; onJour: (j: string) => void }) {
  const [table, setTable] = useState(false), [vu, setVu] = useState<number | null>(null)
  const l = r.calendrier, max = Math.max(60, ...l.map((d: { actif: number }) => d.actif)), p = pas(max), haut = Math.ceil(max / p) * p
  const chaque = l.length <= 7 ? 1 : l.length <= 30 ? 5 : 15, d = vu === null ? null : l[vu]
  return (
    <Bloc titre="Jour par jour" sous="Touche un jour pour voir ses visites" outil={<button className={s.outil} aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Voir le graphique' : 'Voir le tableau'}</button>}>
      {table ? (
        <div className={s.defile}><table className={s.table}><thead><tr><th>Jour</th>{ORDRE.map(f => <th key={f}>{FAMILLES[f].nom}</th>)}<th>Total</th></tr></thead>
          <tbody>{[...l].reverse().filter(x => x.visites).map(x => <tr key={x.jour}><th>{jourDe(x.jour, { weekday: 'short', day: 'numeric', month: 'short' })}</th>{ORDRE.map(f => <td key={f}>{x.familles[f] ? duree(x.familles[f]) : '–'}</td>)}<td><b>{duree(x.actif)}</b></td></tr>)}</tbody></table></div>
      ) : (
        <>
          <Legende />
          <div className={s.jours} onPointerLeave={() => setVu(null)}>
            <div className={s.regles} aria-hidden>{Array.from({ length: haut / p + 1 }, (_, i) => <span key={i} style={{ bottom: `${(i * p / haut) * 100}%` }}><em>{i ? duree(i * p) : '0'}</em></span>)}</div>
            <div className={s.colonnes} data-serre={l.length > 30 || undefined}>
              {l.map((x: Resume['calendrier'][number], i: number) => (
                <button key={x.jour} disabled={!x.visites} aria-pressed={choisi === x.jour} aria-label={`${jourLong(x.jour)} : ${x.visites ? `${duree(x.actif)}, ${x.visites} visite${x.visites > 1 ? 's' : ''}` : 'pas de visite'}`}
                  onPointerEnter={() => setVu(i)} onFocus={() => setVu(i)} onBlur={() => setVu(null)} onClick={() => onJour(x.jour)}>
                  <span style={{ height: `${(x.actif / haut) * 100}%` }}>{[...ORDRE].reverse().filter(f => x.familles[f] > 0).map(f => <i key={f} style={{ ...coul(f), flexGrow: x.familles[f] }} />)}</span>
                  {(l.length - 1 - i) % chaque === 0 && <em>{l.length <= 7 ? <><span>{jourDe(x.jour, { weekday: 'short' })}</span> {Number(x.jour.slice(8))}</> : jourDe(x.jour, { day: 'numeric', month: 'short' })}</em>}
                </button>
              ))}
            </div>
            {d && vu !== null && <div className={s.bulle} role="status" style={{ '--x': `${((vu + .5) / l.length) * 100}%` } as CSSProperties} data-cote={vu / l.length > .6 ? 'gauche' : 'droite'}>
              <b>{jourLong(d.jour)}</b>{d.visites ? <><p>{duree(d.actif)} en {d.visites} visite{d.visites > 1 ? 's' : ''}</p>{ORDRE.filter(f => d.familles[f]).map(f => <p key={f} style={coul(f)} className={s.puce}>{FAMILLES[f].nom}<b>{duree(d.familles[f])}</b></p>)}</> : <p>Pas de visite</p>}
            </div>}
          </div>
        </>
      )}
    </Bloc>
  )
}

export function Heures({ r }: { r: Resume }) {
  const l = r.heures as { heure: number; visites: number }[], max = Math.max(1, ...l.map(h => h.visites)), top = l.filter(h => h.visites === max)
  return (
    <Bloc titre="À quelle heure" sous={top.length <= 2 && max > 1 ? `Capy s'ouvre surtout vers ${top.map(h => `${h.heure} h`).join(' et ')}` : 'Le début de chaque visite'}>
      <ol className={s.heures}>{l.map(h => <li key={h.heure} title={`${h.heure} h : ${h.visites} visite${h.visites > 1 ? 's' : ''}`}><span style={{ height: `${(h.visites / max) * 100}%` }}>{h.visites === max && <b>{h.visites}</b>}</span>{h.heure % 6 === 0 && <em>{h.heure} h</em>}</li>)}</ol>
    </Bloc>
  )
}

// Et après ? Un écran au milieu, d'où l'on vient à gauche, où l'on va à droite ; toucher un écran le met au milieu
export function Chemins({ r, ecran, onEcran }: { r: Resume; ecran: string; onEcran: (e: string) => void }) {
  const che = r.chemins as Record<string, { avant: Record<string, number>; apres: Record<string, number>; fois: number; secondes: number; vite: number }>
  const ici = che[ecran] ? ecran : 'home', o = che[ici] ?? { avant: {}, apres: {}, fois: 0, secondes: 0, vite: 0 }
  const cote = (l: Record<string, number>, titre: string) => {
    const total = Object.values(l).reduce((a, b) => a + b, 0)
    return (
      <div><h3>{titre}</h3><ul>
        {Object.entries(l).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([e, n]) => {
          const dedans = <><span><Icone e={e} /> {ECRANS[e as E] ?? e}</span><b>{Math.round((n / total) * 100)} %</b><i style={{ width: `${(n / total) * 100}%` }} /></>
          return <li key={e} style={coul(familleDe(e))} title={`${n} fois sur ${total}`}>{che[e] ? <button onClick={() => onEcran(e)}>{dedans}</button> : <p>{dedans}</p>}</li>
        })}
      </ul></div>
    )
  }
  return (
    <Bloc id="chemins" titre="Les chemins" sous="Touche un écran pour le mettre au milieu et suivre le fil">
      <div className={s.chemins}>
        {cote(o.avant, 'On vient de')}
        <div className={s.centre} style={coul(familleDe(ici))}>
          <span className={s.rond}><Icone e={ici} size={24} /></span>
          <label><span className={s.cache}>Écran</span><select value={ici} onChange={e => onEcran(e.target.value)}>{(Object.keys(ECRANS) as E[]).filter(e => che[e]).map(e => <option key={e} value={e}>{ECRANS[e]}</option>)}</select><ChevronDown size={17} strokeWidth={3} aria-hidden /></label>
          <p>ouvert {o.fois} fois<br />{duree(o.secondes / Math.max(1, o.fois))} à chaque fois</p>
        </div>
        {cote(o.apres, 'On va vers')}
      </div>
    </Bloc>
  )
}

type Sortie = { place: number; n: number; qui: string; at: number; visite: string }
export function Lecons({ r, parId, onVisite }: { r: Resume; parId: Map<string, Personne>; onVisite: (ids: string[]) => void }) {
  const [tout, setTout] = useState(false), l = r.lecons as Resume['lecons']
  // Celles qui ont posé problème d'abord
  const tri = [...l].sort((a, b) => b.sorties.length - a.sorties.length || b.secondes - a.secondes)
  return (
    <Bloc id="lecons" titre="Dans les leçons" sous="La ligne va du premier au dernier exercice. Un point : quelqu'un s'est arrêté là, touche-le pour voir sa visite">
      {!l.length ? <p className={s.jamais}>Aucune leçon commencée sur cette période.</p> : (
        <div className={s.lecons}>
          {(tout ? tri : tri.slice(0, 4)).map(x => {
            const n = Math.max(20, ...x.sorties.map((o: Sortie) => Math.max(o.n, o.place)))
            return (
              <div key={x.id}>
                <h3>{langueDe(x.id) && <Flag of={langueDe(x.id)!} size={20} />} {nomLecon(x.id)}</h3>
                <p>{x.finies ? `finie ${x.finies} fois` : 'jamais finie'}{x.enPlan.length ? `, laissée en plan${x.enPlan.length > 1 ? ` par ${x.enPlan.length}` : ''}` : ''}</p><b>{duree(x.secondes)}</b>
                {x.sorties.length > 0 && <div className={s.piste}>
                  {[...new Set((x.sorties as Sortie[]).map(o => o.place))].map(place => {
                    const l = (x.sorties as Sortie[]).filter(o => o.place === place)
                    const dit = `Arrêt à l'exercice ${place} : ${l.map(o => `${parId.get(o.qui)?.nom ?? ''} le ${new Date(o.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`).join(', ')}`
                    return <button key={place} style={{ left: `${Math.min(98, ((place - .5) / n) * 100)}%` }} title={dit} aria-label={dit} onClick={() => onVisite(l.map(o => o.visite))}>{l.length > 1 && l.length}</button>
                  })}
                </div>}
              </div>
            )
          })}
          {tri.length > 4 && <button className={s.plus} onClick={() => setTout(!tout)}>{tout ? 'Montrer moins' : `Voir les ${tri.length} leçons`}</button>}
        </div>
      )}
    </Bloc>
  )
}

export function Exercices({ r }: { r: Resume }) {
  const l = r.exercices as { sorte: string; faits: number; rates: number; secondes: number; part: number; notee: boolean }[], max = Math.max(1, ...l.map(x => x.secondes))
  return (
    <Bloc id="exercices" titre="Quels exercices prennent du temps" sous="Leçons et révisions, durée habituelle d'un exercice">
      {!l.length ? <p className={s.jamais}>Aucun exercice sur cette période.</p> : (
        <div className={s.exercices}>
          {l.map(x => <p key={x.sorte} className={s.barre} style={coul('apprendre')} title={`${x.faits} faits`}><span>{SORTES[x.sorte as keyof typeof SORTES] ?? x.sorte}</span><i><u style={{ width: `${(x.secondes / max) * 100}%` }} /></i><b>{duree(x.secondes)}</b><em data-fort={(x.notee && x.faits >= 10 && x.part >= .5) || undefined}>{x.notee ? `${Math.round(x.part * 100)} % ratés` : ''}</em></p>)}
        </div>
      )}
    </Bloc>
  )
}

type Visite = Resume['visites'][number]
type Etape = { e: string; t: number; a: number; p: number; m?: number; g?: Record<string, number>; l?: string | null; n?: number; fini?: boolean; rc?: number; x?: { i: number; r?: number }[] }
// L'accueil prend la couleur de ce qu'on y a surtout fait
const teinte = (e: Etape): F => (e.e === 'home' && e.a && (e.m ?? 0) * 2 >= e.a ? 'lui' : familleDe(e.e))
const GESTES: Record<string, [string, string]> = { caresse: ['caresse', 'caresses'], nourrir: ['repas', 'repas'], soigner: ['soin', 'soins'] }
function detail(e: Etape): ReactNode {
  const l: string[] = []
  if (e.l) l.push(`« ${nomLecon(e.l)} »`)
  if (e.x) { const r = e.x.filter(x => x.r).length; l.push(e.fini ? 'finie' : `arrêt à l'exercice ${(e.x.at(-1)?.i ?? 0) + 1} sur ${e.n}`); if (r) l.push(`${r} raté${r > 1 ? 's' : ''}`) }
  for (const [g, n] of Object.entries(e.g ?? {})) l.push(`${n} ${GESTES[g]?.[n > 1 ? 1 : 0] ?? g}`)
  if (e.p) l.push(`téléphone posé ${duree(e.p)}`)
  if (e.rc) l.push('page rechargée')
  return l.join(', ')
}

function UneVisite({ v, p, seule, ouverte }: { v: Visite; p?: Personne; seule: boolean; ouverte: boolean }) {
  const [on, setOn] = useState(ouverte), etapes = v.etapes as Etape[]
  return (
    <li className={s.visite}>
      <button aria-expanded={on} onClick={() => setOn(!on)}>
        <span className={s.quand}>{!seule && p && <Portrait p={p} />}<span><b>{heure(v.at, v.tz)}</b>{!seule && <em>{p?.nom}</em>}</span></span>
        <span className={s.ruban} role="img" aria-label={etapes.map(e => ECRANS[e.e as E]).join(', ')}>{etapes.map((e, i) => <i key={i} title={`${ECRANS[e.e as E] ?? e.e} : ${duree(e.a)}`} style={{ ...coul(teinte(e)), flexGrow: Math.max(1, e.a) }} />)}</span>
        <span className={s.long}>{duree(v.actif)}</span><ChevronDown size={18} strokeWidth={2.75} aria-hidden />
      </button>
      {on && <ol className={s.pas}>
        {v.ouverture !== null && <li style={coul('accueil')}><Icone e="debut" /><b>Ouvre Capy</b><span>{(v.ouverture / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s d'attente</span></li>}
        {etapes.map((e, i) => <li key={i} style={coul(teinte(e))}><Icone e={e.e} /><b>{ECRANS[e.e as E] ?? e.e}</b><span>{duree(e.a)}{e.m ? `, dont ${duree(e.m)} avec lui` : ''}</span><em>{detail(e)}</em></li>)}
        <li style={coul('accueil')}><Icone e="fin" /><b>Quitte Capy</b></li>
      </ol>}
    </li>
  )
}

export function Visites({ r, parId, seule, filtre, onTout, titreJour }: { r: Resume; parId: Map<string, Personne>; seule: boolean; filtre: Filtre; onTout: () => void; titreJour: string }) {
  const [n, setN] = useState(8)
  const l = (r.visites as Visite[]).filter(v => (!filtre.jour || v.jour === filtre.jour) && (!filtre.lentes || (v.ouverture ?? 0) > 6000) && (!filtre.visites || filtre.visites.includes(v.id)))
  const dit = filtre.jour ? titreJour : filtre.lentes ? 'Ouvertures lentes' : filtre.visites ? (filtre.visites.length > 1 ? `${filtre.visites.length} visites` : 'Une seule visite') : ''
  return (
    <Bloc id="visites" large titre="Les visites, une par une" sous="Touche une visite pour la lire pas à pas" outil={dit && <button className={s.outil} onClick={onTout}>{dit} <X size={15} strokeWidth={3} aria-label="Tout montrer" /></button>}>
      <Legende />
      <ul className={s.visites}>
        {l.slice(0, n).map((v, i) => (
          <li key={v.id}>{(i === 0 || l[i - 1].jour !== v.jour) && <h3>{jourLong(v.jour)}</h3>}<ul><UneVisite key={`${v.id}${filtre.visites ?? ''}`} v={v} p={parId.get(v.qui)} seule={seule} ouverte={filtre.visites?.[0] === v.id} /></ul></li>
        ))}
      </ul>
      {l.length > n && <button className={s.plus} onClick={() => setN(n + 12)}>Voir plus ({l.length - n})</button>}
    </Bloc>
  )
}
