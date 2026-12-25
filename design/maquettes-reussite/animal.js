// Le renard filmé depuis la vraie 3D : une planche d'images par attitude (filmer.py)
import { doux } from './sons.js'
const T = 400, planches = new Map()
let liste
export async function chargeRenard() {
  liste ??= await fetch('img/animal.json').then(r => r.json())
  await Promise.all(Object.keys(liste).map(async nom => { if (planches.has(nom)) return; const i = new Image(); i.src = `img/renard-${nom}.webp`; await i.decode().catch(() => {}); planches.set(nom, i) }))
}
export function creeRenard() {
  const el = document.createElement('div'); el.className = 'renard'
  el.innerHTML = '<i class="ombre"></i><canvas width="400" height="400"></canvas>'
  const c = el.lastChild, x = c.getContext('2d'); let nom = '', debut = 0, une = null, raf = 0, der = -1, ici = { x: 0, y: 0, l: 150 }, sens = 1
  function image(t) {
    raf = requestAnimationFrame(image)
    const f = liste?.[nom], p = planches.get(nom); if (!f || !p?.naturalWidth) return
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
    el, joue,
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
