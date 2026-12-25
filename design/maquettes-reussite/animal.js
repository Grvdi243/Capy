// Un animal filmé depuis la vraie 3D : une planche d'images par attitude (filmer.py, filmer-tous.py)
import { doux } from './sons.js'
const planches = new Map(), listes = {}
// Le renard des cinq maquettes : une image par attitude. Les dix compagnons : un seul fichier chacun, images comprises (filmer-tous.py)
export async function chargeAnimal(look) {
  listes[look] ??= await fetch(look === 'renard' ? 'img/animal.json' : `img/animaux/${look}.json`).then(r => r.json()).then(l => l.poses ? l : { t: 400, poses: l })
  await Promise.all(Object.keys(listes[look].poses).map(async nom => { const cle = `${look}/${nom}`; if (planches.has(cle)) return; const i = new Image(); i.src = listes[look].poses[nom].url ?? `img/${look}-${nom}.webp`; await i.decode().catch(() => {}); planches.set(cle, i) }))
}
export const oublieAnimal = look => { delete listes[look]; for (const cle of [...planches.keys()]) if (cle.startsWith(`${look}/`)) planches.delete(cle) } // les images décodées pèsent lourd
export const chargeRenard = () => chargeAnimal('renard')
export function creeRenard(look = 'renard') {
  const el = document.createElement('div'); el.className = 'renard'
  el.innerHTML = '<i class="ombre"></i><canvas></canvas>'
  const c = el.lastChild, x = c.getContext('2d'), reste = document.createElement('canvas'), xr = reste.getContext('2d'), FONDU = doux ? 0 : 190
  let nom = '', debut = 0, une = null, raf = 0, ici = { x: 0, y: 0, l: 150 }, sens = 1, fondu = -1e9
  // Rien ne change d'un coup : deux images voisines se mélangent, et une attitude se fond dans la suivante
  function image(t) {
    raf = requestAnimationFrame(image)
    const f = listes[look]?.poses[nom], p = planches.get(`${look}/${nom}`); if (!f || !p?.naturalWidth) return
    const T = listes[look].t; if (c.height !== T) c.width = c.height = reste.width = reste.height = T
    let n = Math.max(0, (t - debut) / 1000 * f.fps)
    if (une !== null && n >= f.n - 1) { const s = une; une = null; joue(s); return }
    if (doux) n = une === null ? 0 : Math.floor(n)
    const i = Math.floor(n) % f.n, k = n - Math.floor(n), m = Math.min(1, (t - fondu) / (FONDU || 1)), e = m * m * (3 - 2 * m)
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, T, T); x.globalCompositeOperation = 'lighter'
    if (e < 1) { x.globalAlpha = 1 - e; x.drawImage(reste, 0, 0) }
    if (sens < 0) x.setTransform(-1, 0, 0, 1, T, 0)
    for (const [a, w] of [[i, 1 - k], [(i + 1) % f.n, k]]) if (w > .01) { x.globalAlpha = w * e; x.drawImage(p, (a % f.cols) * T, Math.floor(a / f.cols) * T, T, T, 0, 0, T, T) }
  }
  function fond() { if (!c.width || !nom) return; reste.width = c.width; reste.height = c.height; xr.drawImage(c, 0, 0); fondu = performance.now() }
  function joue(n, puis = null) { if (n === nom && puis === null && une === null) return; fond(); nom = n; une = puis; debut = performance.now() }
  const pose = () => { el.style.width = el.style.height = `${ici.l}px`; el.style.transform = `translate(${ici.x - ici.l / 2}px, ${ici.y - ici.l * .975}px)`; }
  raf = requestAnimationFrame(image); joue('repos')
  return {
    el, joue, change(l) { fond(); look = l },
    place(p) { ici = { ...ici, ...p }; el.getAnimations().forEach(a => a.cancel()); pose() },
    regarde(s) { if (s !== sens) fond(); sens = s },
    // Un bond en arc jusqu'à sa nouvelle place
    async bond(p, { ms = 620, haut = 70 } = {}) {
      const a = ici; ici = { ...ici, ...p }; const t = (q, y = 0) => `translate(${q.x - ici.l / 2}px, ${q.y - y - ici.l * .975}px)`
      el.style.width = el.style.height = `${ici.l}px`
      if (doux) { pose(); return }
      const pas = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return { transform: t({ x: a.x + (ici.x - a.x) * k, y: a.y + (ici.y - a.y) * k }, 4 * haut * k * (1 - k)) } })
      pose(); await el.animate(pas, { duration: ms, easing: 'cubic-bezier(.35,.1,.4,1)' }).finished.catch(() => {})
    },
    // Suit une trajectoire (js : t en secondes → x), exactement au rythme du film
    suit(x, duree) { const pas = Array.from({ length: Math.ceil(duree * 30) + 1 }, (_, i) => ({ transform: `translate(${x(i / 30) - ici.l / 2}px, ${ici.y - ici.l * .975}px)` })); return el.animate(pas, { duration: (pas.length - 1) / 30 * 1000, fill: 'forwards' }).finished.catch(() => {}) },
    ou: () => ici, fin() { cancelAnimationFrame(raf); el.remove() },
  }
}
