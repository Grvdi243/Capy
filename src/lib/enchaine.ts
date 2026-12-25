// D'une question à l'autre, dans une leçon : ce qui reste en place reste en place. La carte garde sa place (et prend sa nouvelle
// hauteur en douceur), ses mots s'en vont par le haut et les suivants montent ; pareil dans les réponses s'il y en a autant. Le reste
// tombe hors de l'écran, le nouveau monte. L'ancien exercice est déjà parti (React l'a retiré) : on fait bouger sa copie.
import { useLayoutEffect, type RefObject } from 'react'

const ROULE = { duration: 560, easing: 'cubic-bezier(.65,0,.15,1)' }, ARRIVE = 'cubic-bezier(.16,1,.3,1)', SORT = 'cubic-bezier(.7,0,.84,0)'
interface Boite { x: number; y: number; l: number; h: number }
interface Photo { etape: HTMLElement; haut: number; carte: { copie: HTMLElement; entiere: HTMLElement; b: Boite } | null; mots: (HTMLElement | undefined)[]; reste: { copie: HTMLElement; b: Boite }[]; avant?: Photo | null }
let photo: Photo | null = null
const joues = new WeakSet<HTMLElement>() // une arrivée ne se joue qu'une fois : en développement, React monte tout deux fois

const boite = (e: Element, r: DOMRect): Boite => { const b = e.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, l: b.width, h: b.height } }
const copie = (e: Element) => { const c = e.cloneNode(true) as HTMLElement; c.setAttribute('aria-hidden', 'true'); c.inert = true; c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); return c }
const face = (e: HTMLElement) => e.querySelector<HTMLElement>('[data-face]')
/** La carte, et les autres morceaux de l'exercice (les étiquettes les rangent un cran plus bas). */
function morceaux(etape: HTMLElement) {
  const carte = face(etape)?.closest<HTMLElement>('section') ?? null
  const blocs = ([...etape.children] as HTMLElement[]).flatMap(e => (carte && e !== carte && e.contains(carte) ? [...e.children] as HTMLElement[] : [e]))
  return { carte, autres: blocs.filter(e => e !== carte) }
}
const reponses = (etape: HTMLElement) => [...etape.querySelectorAll<HTMLElement>('[data-reponse]')]

function prends(etape: HTMLElement): Photo {
  const r = etape.getBoundingClientRect(), { carte, autres } = morceaux(etape), f = face(etape)
  return {
    etape, haut: r.top, carte: carte && f ? { copie: copie(f), entiere: copie(carte), b: boite(carte, r) } : null,
    mots: reponses(etape).map(b => { const m = b.querySelector('[data-mots]'); return m ? copie(m) : undefined }),
    reste: autres.filter(e => e.offsetHeight).map(e => ({ copie: copie(e), b: boite(e, r) })),
  }
}

function roule(cadre: HTMLElement, vieux: HTMLElement, delay = 0) { // le cadre ne bouge pas, son contenu change
  const neufs = [...cadre.children] as HTMLElement[]
  Object.assign(vieux.style, { position: 'absolute', left: '0', right: '0', top: '0', margin: '0', pointerEvents: 'none' })
  cadre.append(vieux); cadre.dataset.roule = ''
  const h = vieux.offsetHeight, saut = Math.max(cadre.offsetHeight, h) + 4
  vieux.style.top = `${(cadre.offsetHeight - h) / 2}px`
  for (const n of neufs) n.animate([{ transform: `translateY(${saut}px)` }, { transform: 'none' }], { ...ROULE, delay, fill: 'backwards' })
  const fin = () => { vieux.remove(); delete cadre.dataset.roule }
  vieux.animate([{ transform: 'none' }, { transform: `translateY(${-saut}px)` }], { ...ROULE, delay, fill: 'both' }).finished.then(fin, fin)
}

function joue(etape: HTMLElement, avant: Photo | null) {
  const r = etape.getBoundingClientRect(), bas = window.innerHeight - r.top, { carte, autres } = morceaux(etape), f = face(etape)
  const boutons = reponses(etape), memes = Boolean(avant && boutons.length && avant.mots.length === boutons.length && avant.mots.every(Boolean))
  const reste = carte && f && avant?.carte && !carte.hasAttribute('data-retourne') // « Nouveau » arrive de dos : une autre carte
  // Ce qui s'en va tombe
  const partent = [...(memes ? [] : avant?.reste ?? [])]
  if (avant?.carte && !reste) partent.push({ copie: avant.carte.entiere, b: avant.carte.b })
  const ecart = avant ? avant.haut - r.top : 0 // la fin n'a pas la même place que l'exercice : ce qui tombe part d'où il était
  partent.forEach(({ copie: c, b }, i) => {
    Object.assign(c.style, { position: 'absolute', left: `${b.x}px`, top: `${b.y + ecart}px`, width: `${b.l}px`, height: `${b.h}px`, margin: '0', pointerEvents: 'none', zIndex: '0' })
    etape.append(c)
    c.animate([{ transform: 'none' }, { transform: `translateY(${bas - b.y - ecart + 20}px)` }], { duration: 260, delay: i * 18, easing: SORT, fill: 'both' }).finished.then(() => c.remove(), () => c.remove())
  })
  // La fiche de fin est haute : elle part de sous l'écran, sinon elle apparaîtrait d'un coup
  const saut = (e: HTMLElement) => (e.offsetHeight > bas * .6 ? bas - (e.getBoundingClientRect().top - r.top) : 0)
  const monte = (e: HTMLElement, rang: number) => e.animate([{ transform: `translateY(${Math.max(bas * .45 + rang * 26, saut(e))}px)` }, { transform: 'none' }], { duration: 760, delay: (partent.length ? 110 : 0) + Math.min(rang, 5) * 30, easing: ARRIVE, fill: 'backwards' })
  if (reste) {
    const a = avant!.carte!, b = boite(carte, r), marge = parseFloat(getComputedStyle(carte).marginBottom) || 0
    a.copie.dataset.fantome = ''; delete a.copie.dataset.face; roule(f, a.copie)
    const cadre = (y: number, h: number) => ({ transform: `translateY(${y}px)`, height: `${h}px`, marginBottom: `${marge + b.h - h}px` })
    const y = a.b.y - b.y + ecart // l'exercice est posé en bas : plus haut ou plus court, il ne commence pas au même endroit
    if (Math.abs(y) > .5 || Math.abs(a.b.h - b.h) > .5) carte.animate([cadre(y, a.b.h), cadre(0, b.h)], ROULE)
  } else if (carte) monte(carte, 0)
  if (memes) boutons.forEach((b, i) => roule(b, avant!.mots[i]!, 50 + i * 34))
  else {
    let rang = 1
    for (const e of autres) for (const x of (e.dataset.liste !== undefined ? [...e.children] as HTMLElement[] : [e])) monte(x, rang++)
  }
}

/** À poser sur l'exercice (une clé par exercice). */
export function useEnchaine(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const etape = ref.current!, avant = photo?.etape === etape ? photo.avant ?? null : photo
    let parti = false
    photo = null
    // Après ajuste.ts, prévenu par le même changement : la place mesurée est la bonne. Toujours avant l'affichage
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) queueMicrotask(() => { if (parti || joues.has(etape)) return; joues.add(etape); joue(etape, avant) })
    return () => {
      parti = true
      const p = photo = { ...prends(etape), avant: joues.has(etape) ? null : avant }
      window.setTimeout(() => { if (photo === p) photo = null }, 400) // on quitte la leçon : rien à enchaîner
    }
  }, [ref])
}
