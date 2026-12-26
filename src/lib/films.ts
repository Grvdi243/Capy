// L'animal de l'inscription : des films de la vraie 3D, car les modèles ne sont donnés qu'une fois connecté (src/lib/modeles.ts).
// Un film = des morceaux qui commencent et finissent sur la même pose. Deux lecteurs du même film : l'un joue, l'autre attend
// déjà sur le morceau suivant, et on passe de l'un à l'autre sans couture. Hors de React.
// Tournés par design/conversation/film.py. Film absent, économie d'énergie ou mouvements réduits : l'image, et tout le parcours marche.
export type Sorte = 'dort' | 'parle'
export type Morceau = 'dort' | 'reveil' | 'attend' | 'joie' | 'parle' | 'fete' | 'doute'

const V = 1 // films refaits : changer, sinon l'appareil garde les anciens
const adresse = (nom: string, ext: 'mp4' | 'webp') => `${import.meta.env.BASE_URL}film/${nom}.${ext}?v=${V}`
/** L'image d'un animal : dort (chez lui, endormi), debout (au même endroit, réveillé), parle (devant nous). */
export const image = (look: string, pose: Sorte | 'debout') => adresse(`${look}-${pose}`, 'webp')

/** Celui qu'on voit en premier. */
export const PREMIER = 'renard-roux'
/** Son image est là (1,2 s au plus) : on n'ouvre pas la page sur un ciel vide, il ne se réveille pas dans le vide. */
export function imageLa(look: string, pose: Sorte | 'debout' = 'dort') {
  const i = new Image()
  i.src = image(look, pose)
  return Promise.race([i.decode().catch(() => {}), new Promise<void>(ok => setTimeout(ok, 1200))])
}

// Où commence et finit chaque morceau (s) : ce qu'écrit film.py
const MORCEAUX: Record<Sorte, Partial<Record<Morceau, [number, number]>>> = {
  dort: { dort: [0, 4], reveil: [4, 8.6], attend: [8.6, 12.2667], joie: [12.2667, 15.3667] },
  parle: { attend: [0, 7.3333], parle: [7.3333, 9.1333], fete: [9.1333, 13.6333], doute: [13.6333, 15.5333] },
}
/** Une image du film de nuit : 1200 × 2592. Le haut de sa tête une fois réveillé (part de la largeur, de la hauteur), pour y poser sa bulle. */
export const CADRE = { l: 1200, h: 2592 }
const TETE: Record<string, [number, number]> = { 'alpaga-beige': [0.51, 0.36], 'alpaga-noir': [0.51, 0.355], 'caneton': [0.51, 0.361], 'chat-blanc': [0.524, 0.37], 'chat-gris': [0.556, 0.381], 'cygne': [0.522, 0.455], 'lemur-cendre': [0.509, 0.353], 'lemur-roux': [0.51, 0.355], 'renard-roux': [0.577, 0.378], 'renard-vanille': [0.577, 0.378] }
export const tete = (look: string) => TETE[look] ?? [.55, .365]

// ---------- Les fichiers : en mémoire pour sauter d'un morceau à l'autre sans attendre, un seul animal à la fois ----------
const fichiers = new Map<string, Promise<string>>()
const lisible = (u: string) => new Promise<boolean>(ok => {
  const v = document.createElement('video')
  v.muted = true; v.preload = 'metadata'
  v.onloadedmetadata = () => ok(true); v.onerror = () => ok(false)
  setTimeout(() => ok(true), 1500)
  v.src = u; v.load()
})
async function va(url: string) {
  const r = await fetch(url)
  if (!r.ok || !r.headers.get('content-type')?.startsWith('video')) throw new Error(`film absent : ${url}`)
  const u = URL.createObjectURL(await r.blob())
  if (await lisible(u)) return u
  URL.revokeObjectURL(u) // un navigateur qui refuse de le lire ainsi : le fichier en direct
  return url
}
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** Télécharge un film à l'avance (un échec se rejoue au prochain essai). */
export function precharge(look: string, sorte: Sorte) {
  const url = adresse(`${look}-${sorte}`, 'mp4')
  let f = fichiers.get(url)
  if (!f) { f = va(url); fichiers.set(url, f); f.catch(() => fichiers.delete(url)) }
  return f
}
/** Rend les films des autres animaux ; sans argument, tous. */
export function rends(sauf?: string) {
  for (const [url, f] of fichiers) if (!sauf || !url.includes(`/${sauf}-`)) {
    fichiers.delete(url)
    f.then(u => { if (u.startsWith('blob:')) URL.revokeObjectURL(u) }, () => {})
  }
}

export interface Film {
  charge: Promise<boolean>                 // false : pas de film, l'image reste
  joue: (m: Morceau) => Promise<void>      // rend quand le morceau est fini, ou remplacé par un autre
  image: () => void                        // on n'attend plus son film : l'image, réveillé
  arrete: () => void
}
/** Pose un animal dans cette boîte. Il dort ou il attend en boucle, tant qu'on ne lui demande rien. */
export function film(boite: HTMLElement, look: string, sorte: Sorte): Film {
  const M = MORCEAUX[sorte]
  let quoi: Morceau = sorte === 'dort' ? 'dort' : 'attend'
  const repos = (m: Morceau): Morceau => (m === 'dort' ? 'dort' : 'attend')
  const photo = new Image()
  photo.alt = ''; photo.src = image(look, sorte)
  const v = [0, 1].map(() => {
    const x = document.createElement('video')
    x.muted = true; x.playsInline = true; x.disablePictureInPicture = true; x.tabIndex = -1; x.setAttribute('aria-hidden', 'true')
    return x
  })
  boite.replaceChildren(photo, ...v)
  let ici = 0, fin = 0, demande = 0, vit = true, marche = false
  let fini = () => {}
  // Sans film, il ouvre quand même les yeux
  const eveille = () => { if (sorte === 'dort') photo.src = image(look, 'debout') }
  const place = (x: HTMLVideoElement) => new Promise<void>(ok => {
    if (!x.seeking && x.readyState > 1) return ok()
    x.addEventListener('seeked', () => ok(), { once: true })
    setTimeout(ok, 700)
  })
  async function joue(m: Morceau): Promise<void> {
    if (!marche || !vit) { if (m !== 'dort') eveille(); return }
    const moi = ++demande, x = v[1 - ici], [a, b] = M[m]!
    if (Math.abs(x.currentTime - a - .01) > .02) x.currentTime = a + .01
    await place(x)
    if (moi !== demande || !vit) return
    try { await x.play() } catch { if (m !== 'dort') eveille(); return } // économie d'énergie : l'image, et la suite marche
    if (moi !== demande || !vit) { x.pause(); return }
    fini()
    quoi = m; fin = b
    x.dataset.la = ''; delete v[ici].dataset.la
    const vieux = v[ici]
    ici = 1 - ici
    vieux.pause(); vieux.currentTime = M[repos(m)]![0] + .01
    if (m !== 'dort') eveille()
    return new Promise(ok => { fini = ok })
  }
  const suit = () => {
    if (!vit) return
    const x = v[ici]
    if (fin && x.currentTime >= fin - .05) { x.pause(); fin = 0; fini(); void joue(repos(quoi)) }
    requestAnimationFrame(suit)
  }
  const charge = calme() ? Promise.resolve(false) : precharge(look, sorte).then(u => {
    if (!vit) return false
    for (const x of v) { x.src = u; x.load() }
    marche = true
    suit(); void joue(quoi)
    return true
  }, () => false)
  const arrete = () => {
    if (!vit) return
    vit = false; fini()
    for (const x of v) { x.pause(); x.removeAttribute('src'); x.load() } // Safari le gardait en mémoire
  }
  return { charge, joue: async m => { await charge; return joue(m) }, image() { arrete(); eveille(); boite.dataset.la = '' }, arrete }
}
