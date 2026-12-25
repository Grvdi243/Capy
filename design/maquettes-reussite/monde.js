// Un décor peint et sa caméra : fx, fy = le point du décor à regarder (0 à 1), vx, vy = où il tombe à l'écran, z = zoom
import { doux } from './sons.js'
export const RATIO = 1530 / 2720
export function creeMonde(ctx, image, { sol = '#123', large = 1, ciel = 0 } = {}) {
  const m = ctx.el('div', 'monde'); ctx.scene.style.background = sol; ctx.scene.append(m)
  const img = new Image(); img.src = `img/${image}.webp`; img.alt = ''; m.append(img); if (ciel) img.style.maskImage = img.style.webkitMaskImage = 'linear-gradient(#0000,#000 7%)'
  let w = 0, h = 0, der = { fx: .5, fy: .5, z: 1, vx: .5, vy: .5 }
  const taille = () => { h = Math.max(ctx.H, ctx.L * large / RATIO); w = h * RATIO; m.style.width = `${w}px`; m.style.height = `${h}px` }
  function vise(o = {}, ms = 0, courbe = 'cubic-bezier(.45,.05,.2,1)') {
    der = { ...der, ...o }; const { fx, fy, z, vx, vy } = der
    const tx = Math.min(0, Math.max(ctx.L - w * z, vx * ctx.L - fx * w * z)), ty = Math.min(ciel * ctx.H, vy * ctx.H - fy * h * z)
    m.style.transition = ms && !doux ? `transform ${ms}ms ${courbe}` : 'none'; m.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${z})`
    return { x: fx * w * z + tx, y: fy * h * z + ty }
  }
  taille()
  const ro = new ResizeObserver(() => { taille(); vise(); m.dispatchEvent(new Event('taille')) }); ro.observe(ctx.racine)
  return { el: m, vise, p: (fx, fy) => ({ x: fx * w, y: fy * h }), ecran: (fx, fy) => { const t = new DOMMatrix(getComputedStyle(m).transform); return { x: fx * w * t.a + t.e, y: fy * h * t.a + t.f } }, get w() { return w }, get h() { return h }, fin: () => ro.disconnect() }
}
