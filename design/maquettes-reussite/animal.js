// Un animal filmé depuis la vraie 3D : une planche d'images par attitude (filmer.py, filmer-tous.py)
import { doux } from './sons.js'
const planches = new Map(), listes = {}
// Le renard des cinq maquettes : une image par attitude. Les dix compagnons : un seul fichier chacun, images comprises (filmer-tous.py)
export async function chargeAnimal(look) {
  listes[look] ??= await fetch(look === 'renard' ? 'img/animal.json' : `img/animaux/${look}.json`).then(r => r.json()).then(l => l.poses ? l : { t: 400, poses: l })
  await Promise.all(Object.keys(listes[look].poses).map(async nom => { const cle = `${look}/${nom}`; if (planches.has(cle)) return; const i = new Image(); i.src = listes[look].poses[nom].url ?? `img/${look}-${nom}.webp`; await i.decode().catch(() => {}); planches.set(cle, i) }))
}
export const chargeRenard = () => chargeAnimal('renard')
export function creeRenard(look = 'renard') {
  const el = document.createElement('div'); el.className = 'renard'
  el.innerHTML = '<i class="ombre"></i><canvas></canvas>'
  const c = el.lastChild, x = c.getContext('2d'); let nom = '', debut = 0, une = null, raf = 0, der = -1, ici = { x: 0, y: 0, l: 150 }, sens = 1
  function image(t) {
    raf = requestAnimationFrame(image)
    const f = listes[look]?.poses[nom], p = planches.get(`${look}/${nom}`); if (!f || !p?.naturalWidth) return
    const T = listes[look].t; if (c.height !== T) { c.width = c.height = T; der = -1 }
    let i = Math.floor((t - debut) / 1000 * f.fps)
    if (une !== null && i >= f.n) { const s = une; une = null; joue(s); return }
    i = doux && une === null ? 0 : ((i % f.n) + f.n) % f.n
    if (i === der) return; der = i
    x.clearRect(0, 0, T, T); x.drawImage(p, (i % f.cols) * T, Math.floor(i / f.cols) * T, T, T, 0, 0, T, T)
  }
  function joue(n, puis = null) { if (n === nom && puis === null && une === null) return; nom = n; une = puis; debut = performance.now(); der = -1 }
  const pose = () => { el.style.width = el.style.height = `${ici.l}px`; el.style.transform = `translate(${ici.x - ici.l / 2}px, ${ici.y - ici.l * .975}px)`; c.style.transform = `scaleX(${sens})` }
  raf = requestAnimationFrame(image); joue('repos')
  return {
    el, joue, change(l) { look = l; der = -1 },
    place(p) { ici = { ...ici, ...p }; el.getAnimations().forEach(a => a.cancel()); pose() },
    regarde(s) { sens = s; pose() },
    // Un bond en arc jusqu'à sa nouvelle place
    async bond(p, { ms = 620, haut = 70 } = {}) {
      const a = ici; ici = { ...ici, ...p }; const t = (q, y = 0) => `translate(${q.x - ici.l / 2}px, ${q.y - y - ici.l * .975}px)`
      el.style.width = el.style.height = `${ici.l}px`
      if (doux) { pose(); return }
      const pas = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return { transform: t({ x: a.x + (ici.x - a.x) * k, y: a.y + (ici.y - a.y) * k }, 4 * haut * k * (1 - k)) } })
      pose(); await el.animate(pas, { duration: ms, easing: 'cubic-bezier(.35,.1,.4,1)' }).finished.catch(() => {})
    },
    ou: () => ici, fin() { cancelAnimationFrame(raf); el.remove() },
  }
}
