// L'arrivée (Splash.tsx) : une texture de nuage, dessinée une fois sur un canvas (bruit de valeur fractal, 5 octaves),
// blanche et cotonneuse au cœur, effilochée au bord, un peu bleutée dans les creux. Renvoie une data URL.
// nuit : nuée gris-bleu, éclairée par la lune sur les bosses, pour un ciel de nuit (js/behavior.js isNight).
export function textureNuage(graine: number, nuit = false, w = 512, h = 384): string {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(w, h), d = img.data
  // Grille de valeurs aléatoires (déterministe par graine), interpolée en douceur
  const N = 64, grille = new Float32Array(N * N)
  let s = graine * 7919 + 17
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
  for (let i = 0; i < grille.length; i++) grille[i] = rnd()
  const lisse = (t: number) => t * t * (3 - 2 * t)
  const bruit = (x: number, y: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = lisse(x - x0), fy = lisse(y - y0)
    const v = (i: number, j: number) => grille[((j % N) + N) % N * N + ((i % N) + N) % N]
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * fx
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * fx
    return a + (b - a) * fy
  }
  const fbm = (x: number, y: number) => {
    let somme = 0, amp = .5, freq = 1
    for (let o = 0; o < 5; o++) { somme += amp * bruit(x * freq, y * freq); amp *= .5; freq *= 2.1 }
    return somme
  }
  const cx = w / 2, cy = h / 2
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbm(x / 90 + graine * 3.7, y / 90 + graine * 1.3)              // 0 à ~1
    const dx = (x - cx) / (w * .5), dy = (y - cy) / (h * .5)
    const r = Math.sqrt(dx * dx + dy * dy)
    const bord = Math.max(0, 1 - r * r)                                       // s'efface vers le bord de l'image
    const seuil = Math.min(1, Math.max(0, (n * bord * 1.35 - .32) / .3))      // creux transparents, bosses pleines
    const a = lisse(seuil)
    const ombre = .78 + .22 * a                                               // creux un peu bleutés
    const i = (y * w + x) * 4
    if (nuit) { // de l'ardoise dans les creux au gris lunaire sur les bosses
      d[i] = Math.round(255 * (.42 + .3 * ombre)); d[i + 1] = Math.round(255 * (.48 + .3 * ombre)); d[i + 2] = Math.round(255 * (.6 + .28 * ombre))
    } else { d[i] = Math.round(255 * (.9 + .1 * ombre)); d[i + 1] = Math.round(255 * (.94 + .06 * ombre)); d[i + 2] = 255 }
    d[i + 3] = Math.round(255 * a)
  }
  ctx.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}
