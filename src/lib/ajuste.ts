// Un écran tient sans défiler. On mesure sa mise en page (offsetTop / offsetHeight : ni les animations, ni les
// décors en position absolue ne comptent). Trop haut : il se resserre (data-serre="1", "2" puis "3" ; les règles sont dans les
// CSS des écrans). Toujours trop haut : alors seulement il défile (data-defile).
// Une règle @media ne suffit pas : elle ne voit ni l'encoche ni la barre du bas (93 px sur un iPhone 15), ni la longueur du texte.
import { useLayoutEffect, type RefObject } from 'react'

const CRANS = 3
const horsFlux = (e: Element) => ['absolute', 'fixed'].includes(getComputedStyle(e).position)

function deborde(ecran: HTMLElement) {
  const enfants = ([...ecran.children] as HTMLElement[]).filter(e => !horsFlux(e) && e.offsetHeight > 0)
  if (!enfants.length) return false
  const c = getComputedStyle(ecran)
  // Marges comprises : « Recommencer » en a une négative
  const haut = Math.min(...enfants.map(e => e.offsetTop - parseFloat(getComputedStyle(e).marginTop)))
  const bas = Math.max(...enfants.map(e => e.offsetTop + e.offsetHeight + parseFloat(getComputedStyle(e).marginBottom)))
  return bas - haut + parseFloat(c.paddingTop) + parseFloat(c.paddingBottom) > ecran.clientHeight + 1
}

export function useAjuste(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const ecran = ref.current
    if (!ecran) return
    // neuf : autre contenu ou autre taille d'écran, on repart de la version confortable.
    // Sinon on ne fait que resserrer : rien ne regrandit sous le doigt au milieu d'un exercice.
    const ajuste = (neuf: boolean) => {
      if (neuf) { delete ecran.dataset.serre; delete ecran.dataset.defile }
      for (let n = Number(ecran.dataset.serre ?? 0); deborde(ecran); ) {
        if (n === CRANS) { ecran.dataset.defile = ''; return }
        ecran.dataset.serre = String(++n)
      }
      delete ecran.dataset.defile
    }
    let taille = ''
    const tailles = new ResizeObserver(() => {
      const t = `${ecran.clientWidth}x${ecran.clientHeight}`, neuf = t !== taille
      taille = t
      ajuste(neuf)
    })
    const suivre = () => { tailles.disconnect(); tailles.observe(ecran); for (const e of ecran.children) tailles.observe(e) }
    const contenu = new MutationObserver(() => { suivre(); ajuste(true) })
    contenu.observe(ecran, { childList: true })
    suivre(); ajuste(true)
    return () => { tailles.disconnect(); contenu.disconnect() }
  }, [ref])
}
