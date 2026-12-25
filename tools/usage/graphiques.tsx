// Les graphiques de Capy tracking : une seule idée chacun, une seule couleur, le plus important en pêche ; le chiffre est
// écrit à côté, jamais à deviner. Les trois couleurs des familles (analyse.mjs) ne servent qu'au pas à pas d'une visite.
import { type CSSProperties, type ReactNode, useState } from 'react'
import { Armchair, BookOpen, Bomb, ChevronDown, Eye, Flag as Fanion, GraduationCap, House, LogIn, LogOut, Moon, NotebookText, PawPrint, Repeat, Store, Sun, Swords, UserPlus, type LucideIcon } from 'lucide-react'
import { ACTIVITES, activiteDe, duree, ECRANS, FAMILLES, GOUTS, MOMENTS, SORTES } from './analyse.mjs'
import { Flag } from '../../src/components/Flag'
import { Bloc, langueDe, nomLecon, Portrait, type Gout, type Personne, type Resume } from './commun'
import s from './usage.module.css'

type F = keyof typeof FAMILLES
type A = keyof typeof ACTIVITES
type E = keyof typeof ECRANS
const ICONES: Record<string, LucideIcon> = { animal: PawPrint, home: House, shop: Store, amenager: Armchair, lecon: GraduationCap, revision: Repeat, boutique: Store, lesson: BookOpen, quiz: GraduationCap, review: Repeat, end: Fanion, savoir: NotebookText, duel: Bomb, games: Swords, spy: Eye, invite: UserPlus, debut: LogIn, fin: LogOut }
const coul = (f: F) => ({ '--c': FAMILLES[f].couleur }) as CSSProperties
const familleDe = (e: string): F => (e === 'debut' || e === 'fin' ? 'accueil' : ACTIVITES[activiteDe(e) as A].famille as F)
const jourDe = (j: string, o: Intl.DateTimeFormatOptions) => new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
export const jourLong = (j: string) => jourDe(j, { weekday: 'long', day: 'numeric', month: 'long' })
const heure = (ms: number, tz?: string) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: tz })
export const Icone = ({ e, size = 17 }: { e: string; size?: number }) => { const I = ICONES[e] ?? House; return <I size={size} strokeWidth={2.5} aria-hidden /> }

/** De grosses barres qui portent leur nom ; la première en pêche. droite : le chiffre, puis sa précision. */
export function Rangs({ l }: { l: { id: string; icone?: string; nom: string; part: number; chiffre: string; precise?: ReactNode }[] }) {
  const max = Math.max(...l.map(x => x.part), 1e-9)
  return (
    <ol className={s.rangs}>{l.map(x => (
      <li key={x.id}>
        <div style={{ '--p': `${Math.max(4, (x.part / max) * 100)}%` } as CSSProperties}><i aria-hidden /><b>{x.icone && <Icone e={x.icone} size={19} />}{x.nom}</b></div>
        <p><b>{x.chiffre}</b>{x.precise}</p>
      </li>
    ))}</ol>
  )
}

// Qui vient, et quand : un collier par personne, une perle par jour (par semaine sur 90 jours). Sa taille = le temps passé.
type Case = { de: string; a: string; secondes: number; visites: string[] }
const court = (j: string) => jourDe(j, { day: 'numeric', month: 'short' })
export function Presence({ r, parId, onVoir }: { r: Resume; parId: Map<string, Personne>; onVoir: (titre: string, ids: string[]) => void }) {
  const [table, setTable] = useState(false), [vu, setVu] = useState('')
  const { large, max } = r.presence, lignes = r.presence.lignes as { qui: string; cases: Case[] }[], n = lignes[0]?.cases.length ?? 0
  const nomme = (x: Case) => (large > 1 ? `du ${court(x.de)} au ${court(x.a)}` : jourLong(x.de)), chaque = n <= 7 ? 1 : n <= 13 ? 3 : 5
  const dit = (qui: string, x: Case) => `${parId.get(qui)?.nom}, ${nomme(x)} : ${x.visites.length ? `${duree(x.secondes)} en ${x.visites.length} visite${x.visites.length > 1 ? 's' : ''}` : 'pas de visite'}`
  const fin = (d: HTMLDivElement | null) => { if (d) d.scrollLeft = d.scrollWidth } // au téléphone, on arrive sur les derniers jours
  return (
    <Bloc titre="Qui vient, et quand" sous={`Une perle par ${large > 1 ? 'semaine' : 'jour'} : plus elle est grosse, plus on est resté`} outil={<button className={s.outil} aria-pressed={table} onClick={() => setTable(!table)}>{table ? 'Voir les perles' : 'Voir le tableau'}</button>}>
      {table ? (
        <div className={s.defile}><table className={s.table}><thead><tr><th>{large > 1 ? 'Semaine' : 'Jour'}</th>{lignes.map(x => <th key={x.qui}>{parId.get(x.qui)?.nom}</th>)}</tr></thead>
          <tbody>{(lignes[0]?.cases ?? []).map((x, i) => ({ x, i })).reverse().filter(({ i }) => lignes.some(y => y.cases[i].secondes)).map(({ x, i }) => <tr key={x.de}><th>{nomme(x)}</th>{lignes.map(y => <td key={y.qui}>{y.cases[i].secondes ? duree(y.cases[i].secondes) : '–'}</td>)}</tr>)}</tbody></table></div>
      ) : (
        <>
          <div className={s.colliers} ref={fin} style={{ '--n': n, '--mini': n > 13 ? '27px' : '0px' } as CSSProperties} onPointerLeave={() => setVu('')}>
            {lignes.map(y => (
              <div key={y.qui} className={s.collier}>
                <span className={s.attache}>{parId.get(y.qui) && <Portrait p={parId.get(y.qui)!} />}</span>
                {y.cases.map((x, i) => {
                  const d = dit(y.qui, x), t = Math.max(.16, Math.sqrt(x.secondes / max)) // la surface dit le temps
                  return x.visites.length ? (
                    <button key={x.de} aria-label={d} onPointerEnter={() => setVu(d)} onFocus={() => setVu(d)} onBlur={() => setVu('')} onClick={() => onVoir(`${parId.get(y.qui)?.nom}, ${nomme(x)}`, x.visites)}>
                      <i style={{ '--t': t, transitionDelay: `${Math.round((i / n) * 220)}ms` } as CSSProperties} />{n <= 7 && <em>{duree(x.secondes)}</em>}
                    </button>
                  ) : <span key={x.de} className={s.vide0} aria-hidden />
                })}
              </div>
            ))}
            <div className={s.collier} data-dates aria-hidden><span className={s.attache} />{(lignes[0]?.cases ?? []).map((x, i) => <span key={x.de}>{(n - 1 - i) % chaque === 0 && (n <= 7 ? <>{jourDe(x.a, { weekday: 'short' }).replace('.', '')}<br />{Number(x.a.slice(8))}</> : court(x.a))}</span>)}</div>
          </div>
          <p className={s.lecture} role="status">{vu || 'Touche une perle pour voir ce qui a été fait'}</p>
        </>
      )}
    </Bloc>
  )
}

// À quel moment : la course du soleil, de minuit à minuit. Le jour au-dessus de l'horizon, la nuit dessous ; une perle par
// tranche de trois heures.
const soleil = (h: number) => 50 + Math.cos((h / 24) * 2 * Math.PI) * 31 // hauteur, en % : l'horizon à 50, franchi à 6 h et à 18 h
const place = (h: number) => 3 + (h / 24) * 94 // une marge aux deux bouts, pour que la dernière perle tienne
const COURSE = Array.from({ length: 49 }, (_, i) => `${i ? 'L' : 'M'}${place(i / 2).toFixed(1)} ${soleil(i / 2).toFixed(1)}`).join('')
export function Moments({ r }: { r: Resume }) {
  const { l, tranches, heure: h } = r.moments as { l: { id: keyof typeof MOMENTS; visites: number }[]; tranches: { de: number; visites: number }[]; heure: number | null }
  const haut = Math.max(...l.map(x => x.visites)), top = l.filter(x => x.visites === haut), max = Math.max(1, ...tranches.map(x => x.visites))
  const memeMoment = h !== null && top[0].id === Object.keys(MOMENTS)[Math.floor(h / 6)]
  return (
    <Bloc titre="À quel moment" sous={top.length === 1 ? `Surtout ${MOMENTS[top[0].id].replace(/^L/, 'l')}${memeMoment ? `, vers ${h} h` : ''}` : 'Quand Capy s\'ouvre'}>
      <div className={s.ciel}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d={COURSE} /></svg>
        <ol>{tranches.map(x => {
          const dit = `De ${x.de} h à ${x.de + 3} h : ${x.visites ? `${x.visites} visite${x.visites > 1 ? 's' : ''}` : 'aucune visite'}`
          return <li key={x.de} title={dit} aria-label={dit} data-vide={!x.visites || undefined} data-nuit={x.de < 6 || x.de >= 18 || undefined} data-top={x.visites === max || undefined} style={{ left: `${place(x.de + 1.5)}%`, top: `${soleil(x.de + 1.5)}%`, '--t': Math.max(.42, Math.sqrt(x.visites / max)) } as CSSProperties}>{x.visites || ''}</li>
        })}</ol>
      </div>
      <p className={s.heures} aria-hidden><span><Moon size={15} strokeWidth={2.5} /> minuit</span><span>6 h</span><span><Sun size={15} strokeWidth={2.5} /> midi</span><span>18 h</span><span>minuit</span></p>
      <p className={s.lecture}>Dans chaque perle, les visites de trois heures</p>
    </Bloc>
  )
}

// Et après ? L'écran au centre, et autour les bulles des écrans où l'on va ensuite : plus on y va, plus elle est grosse
const PLACES = [[50, 15], [23, 25], [77, 25], [10, 66], [90, 66]], CENTRE = [50, 64]
export function Chemins({ r, ecran, onEcran }: { r: Resume; ecran: string; onEcran: (e: string) => void }) {
  const che = r.chemins as Record<string, { apres: Record<string, number>; fois: number; secondes: number }>
  const ici = che[ecran] ? ecran : che.home ? 'home' : Object.keys(che)[0], o = che[ici], total = Object.values(o.apres).reduce((a, b) => a + b, 0)
  const vers = Object.entries(o.apres).sort((a, b) => b[1] - a[1]).slice(0, PLACES.length), max = vers[0]?.[1] ?? 1
  return (
    <Bloc id="chemins" titre="Et après ?" sous="Où l'on va en quittant cet écran. Touche une bulle pour la suivre">
      <div className={s.chemins} key={ici}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>{vers.map(([e], i) => <line key={e} x1={CENTRE[0]} y1={CENTRE[1]} x2={PLACES[i][0]} y2={PLACES[i][1]} />)}</svg>
        <div className={s.depart} style={{ left: `${CENTRE[0]}%`, top: `${CENTRE[1]}%` }}>
          <span className={s.rond}><Icone e={ici} size={34} /></span>
          <label><span className={s.cache}>Écran</span><select value={ici} onChange={e => onEcran(e.target.value)}>{(Object.keys(ECRANS) as E[]).filter(e => che[e]).map(e => <option key={e} value={e}>{ECRANS[e]}</option>)}</select><ChevronDown size={17} strokeWidth={3} aria-hidden /></label>
        </div>
        <ul>{vers.map(([e, n], i) => {
          const dedans = <><i style={{ transitionDelay: `${i * 45}ms` }}><Icone e={e} size={22} /></i><span>{ECRANS[e as E] ?? e}</span><b>{Math.round((n / total) * 100)} %</b></>
          return <li key={e} data-top={i === 0 || undefined} title={`${n} fois sur ${total}`} style={{ left: `${PLACES[i][0]}%`, top: `${PLACES[i][1]}%`, '--t': Math.max(.52, Math.sqrt(n / max)) } as CSSProperties}>{che[e] ? <button onClick={() => onEcran(e)}>{dedans}</button> : <p>{dedans}</p>}</li>
        })}</ul>
      </div>
      <p className={s.lecture}>Ouvert {o.fois} fois, {duree(o.secondes / Math.max(1, o.fois))} à chaque fois</p>
    </Bloc>
  )
}

type Sortie = { place: number; n: number; qui: string; at: number; visite: string }
// Des arrêts trop proches pour deux têtes côte à côte n'en font qu'une, avec leur nombre
function groupes(l: Sortie[], n: number) {
  const r: Sortie[][] = []
  for (const o of [...l].sort((a, b) => a.place - b.place)) { const g = r.at(-1); if (g && o.place - g[0].place < n * .14) g.push(o); else r.push([o]) }
  return r
}
export function Lecons({ r, parId, onVisite }: { r: Resume; parId: Map<string, Personne>; onVisite: (ids: string[]) => void }) {
  const [tout, setTout] = useState(false), l = r.lecons as Resume['lecons']
  // Celles qui ont posé problème d'abord
  const tri = [...l].sort((a, b) => b.sorties.length - a.sorties.length || b.secondes - a.secondes)
  return (
    <Bloc id="lecons" titre="Dans les leçons" sous="Une tête sur la piste : quelqu'un s'est arrêté là. Touche-la pour voir sa visite">
      {!l.length ? <p className={s.jamais}>Aucune leçon commencée sur cette période.</p> : (
        <div className={s.lecons}>
          {(tout ? tri : tri.slice(0, 4)).map(x => {
            const n = Math.max(20, ...x.sorties.map((o: Sortie) => Math.max(o.n, o.place)))
            return (
              <div key={x.id}>
                <h3>{langueDe(x.id) && <Flag of={langueDe(x.id)!} size={20} />} {nomLecon(x.id)}</h3>
                <p>{x.finies ? `finie ${x.finies} fois` : 'jamais finie'}{x.enPlan.length ? `, laissée en plan${x.enPlan.length > 1 ? ` par ${x.enPlan.length}` : ''}` : ''}</p><b>{duree(x.secondes)}</b>
                {x.sorties.length > 0 && <div className={s.piste}>
                  {groupes(x.sorties as Sortie[], n).map(l => {
                    const [a, b] = [l[0].place, l.at(-1)!.place], ici = (a + b) / 2
                    const dit = `${a === b ? `Arrêt à l'exercice ${a}` : `Arrêts entre les exercices ${a} et ${b}`} : ${l.map(o => `${parId.get(o.qui)?.nom ?? ''} le ${new Date(o.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`).join(', ')}`
                    return <button key={a} style={{ left: `${Math.min(92, ((ici - .5) / n) * 92 + 3)}%` }} title={dit} aria-label={dit} onClick={() => onVisite(l.map(o => o.visite))}>{parId.get(l[0].qui) && <Portrait p={parId.get(l[0].qui)!} />}{l.length > 1 && <b>{l.length}</b>}</button>
                  })}<Fanion size={17} strokeWidth={2.75} aria-hidden /></div>}
              </div>
            )
          })}
          {tri.length > 4 && <button className={s.plus} onClick={() => setTout(!tout)}>{tout ? 'Montrer moins' : `Voir les ${tri.length} leçons`}</button>}
        </div>
      )}
    </Bloc>
  )
}

// Un chrono par sorte d'exercice : le tour du cadran fait une minute, on lit le temps comme sur une montre
export function Exercices({ r }: { r: Resume }) {
  const l = r.exercices as { sorte: string; faits: number; secondes: number; part: number; notee: boolean }[]
  return (
    <Bloc id="exercices" titre="Le temps d'un exercice" sous="Un tour de cadran = une minute">
      {!l.length ? <p className={s.jamais}>Aucun exercice sur cette période.</p> : (
        <ul className={s.chronos}>{l.map((x, i) => (
          <li key={x.sorte} title={`${x.faits} faits`}>
            <span className={s.chrono} data-top={i === 0 || undefined} style={{ '--s': `${Math.min(100, (x.secondes / 60) * 100)}%`, transitionDelay: `${i * 40}ms` } as CSSProperties}><b>{duree(x.secondes)}</b></span>
            <span>{SORTES[x.sorte as keyof typeof SORTES] ?? x.sorte}</span>{x.notee && <em>{Math.round(x.part * 100)} % ratés</em>}
          </li>
        ))}</ul>
      )}
    </Bloc>
  )
}

export type Visite = Resume['visites'][number]
type Etape = { e: string; t: number; a: number; p: number; m?: number; g?: Record<string, number>; l?: string | null; n?: number; fini?: boolean; rc?: number; x?: { i: number; r?: number }[] }
// Pas à pas, l'accueil prend la couleur de ce qu'on y a surtout fait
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
        <span className={s.recit}>{(v.recit as Gout[]).length ? (v.recit as Gout[]).map((g, i) => <span key={i}><Icone e={g} size={16} /> {GOUTS[g].nom}</span>) : 'Seulement l\'accueil, sans rien toucher'}</span>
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

/** Des visites à lire : chacune en quelques mots, puis pas à pas si on la touche. */
export function Visites({ l, parId, seule }: { l: Visite[]; parId: Map<string, Personne>; seule: boolean }) {
  const [n, setN] = useState(12)
  return (
    <>
      <ul className={s.visites}>
        {l.slice(0, n).map((v, i) => (
          <li key={v.id}>{(i === 0 || l[i - 1].jour !== v.jour) && <h3>{jourLong(v.jour)}</h3>}<ul><UneVisite v={v} p={parId.get(v.qui)} seule={seule} ouverte={l.length === 1} /></ul></li>
        ))}
      </ul>
      {l.length > n && <button className={s.plus} onClick={() => setN(n + 12)}>Voir plus ({l.length - n})</button>}
    </>
  )
}
