// La caméra d'Espionner a « lâché » (coup de folie « coupe », js/folies.js) : neige de télé, grain fin et doux
import { useEffect, useRef } from 'react'
import s from './Neige.module.css'

export function Neige({ label }: { label: string }) {
  const toile = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = toile.current!.getContext('2d')!, image = c.createImageData(96, 128)
    const dessine = () => {
      for (let i = 0; i < image.data.length; i += 4) {
        const g = 95 + Math.random() * 95
        image.data[i] = image.data[i + 1] = image.data[i + 2] = g
        image.data[i + 3] = 255
      }
      c.putImageData(image, 0, 0)
    }
    dessine()
    const id = setInterval(dessine, 80)
    return () => clearInterval(id)
  }, [])
  return (
    <div className={s.neige} role="status">
      <canvas ref={toile} width={96} height={128} aria-hidden />
      <p>{label}</p>
    </div>
  )
}
