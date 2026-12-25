// Où et sur quoi : une perle par pays, une par sorte d'appareil ; plus elle est grosse, plus on y ouvre Capy. La ville est une
// estimation d'après la connexion : toujours « vers », jamais une certitude. L'heure est à côté (ciel.tsx).
import type { CSSProperties } from 'react'
import { Bloc, type Bilan, type Resume } from './commun'
import s from './usage.module.css'

type Lieu = { pays: string; ville: string | null }
type Part = { nom: string; visites: number }
const PAYS = new Intl.DisplayNames(['fr'], { type: 'region' })
// La fonction `lieu` donne les villes en anglais ; les grandes d'ici et d'ailleurs qui changent de nom en français
const VILLES: Record<string, string> = { Brussels: 'Bruxelles', Antwerp: 'Anvers', Ghent: 'Gand', Mechelen: 'Malines', Leuven: 'Louvain', London: 'Londres', Geneva: 'Genève', Lisbon: 'Lisbonne', Barcelona: 'Barcelone', 'New York City': 'New York', Montreal: 'Montréal' }
const nomVille = (v: string) => VILLES[v] ?? v
const nomPays = (code: string) => { try { return PAYS.of(code) ?? code } catch { return code } }
export const ditLieu = (l: Lieu | null) => (l ? (l.ville ? `vers ${nomVille(l.ville)} (${nomPays(l.pays)})` : nomPays(l.pays)) : '')
/** « iPhone 12, 13, 14, 16e ou 17e, vers Liège (Belgique) » ; vide si rien n'est noté. */
export const ditOu = (p: Pick<Bilan, 'dernierSupport' | 'dernierLieu'>) => [p.dernierSupport?.nom, ditLieu(p.dernierLieu)].filter(Boolean).join(', ')

function Perles({ titre, l, seule, connus, sur, vide }: { titre: string; l: { id: string; nom: string; visites: number; gens: number; dedans: string[] }[]; seule: boolean; connus: number; sur: number; vide: string }) {
  const max = Math.max(1, ...l.map(x => x.visites))
  return (
    <div>
      <h3>{titre}</h3>
      {!l.length ? <p className={s.jamais}>{vide}</p> : <ul>{l.slice(0, 5).map((x, i) => (
        <li key={x.id} data-top={i === 0 || undefined}>
          <span className={s.perle}><i style={{ '--t': Math.max(.5, Math.sqrt(x.visites / max)) } as CSSProperties}>{x.visites}</i></span>
          <p><b>{x.nom}{!seule && <em>{x.gens} personne{x.gens > 1 ? 's' : ''}</em>}</b>{x.dedans.map(d => <span key={d}>{d}</span>)}</p>
        </li>
      ))}</ul>}
      {connus > 0 && connus < sur && <p className={s.sur}>Noté pour {connus} visite{connus > 1 ? 's' : ''} sur {sur}</p>}
    </div>
  )
}

export function Ou({ r, seule }: { r: Resume; seule: boolean }) {
  const { pays, supports, lieuxConnus, supportsConnus, sur } = r.ou as { pays: { id: string; visites: number; gens: number; villes: Part[] }[]; supports: { id: string; visites: number; gens: number; modeles: Part[] }[]; lieuxConnus: number; supportsConnus: number; sur: number }
  const suite = (l: Part[]) => { const plus = l.length - 3; return [...l.slice(0, 3).map(x => (l.length > 1 ? `${x.nom}\u00a0:\u00a0${x.visites}` : x.nom)), ...(plus > 0 ? [`et ${plus} autre${plus > 1 ? 's' : ''}`] : [])] }
  return (
    <Bloc id="ou" titre="Où et sur quoi" sous="Le chiffre d'une perle : combien de visites">
      <div className={s.ou}>
        <Perles titre="Où" seule={seule} connus={lieuxConnus} sur={sur} vide="Pas encore noté." l={pays.map(p => ({ id: p.id, nom: nomPays(p.id), visites: p.visites, gens: p.gens, dedans: p.villes.length ? suite(p.villes.map(v => ({ ...v, nom: `vers ${nomVille(v.nom)}` }))) : ['ville inconnue'] }))} />
        <Perles titre="Sur quoi" seule={seule} connus={supportsConnus} sur={sur} vide="Pas encore noté." l={supports.map(p => ({ id: p.id, nom: p.id === 'ordinateur' ? 'Ordinateur' : p.id, visites: p.visites, gens: p.gens, dedans: p.modeles.length ? suite(p.modeles.map(m => ({ ...m, nom: m.nom.replace(/^iPhone /, '') }))) : p.id === 'ordinateur' ? [] : ['modèle inconnu'] }))} />
      </div>
    </Bloc>
  )
}
