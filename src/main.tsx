import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/young-serif/400.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/caveat/wght.css' // écriture à la main des mots doux
import './styles/global.css'
import App from './App'
import { initMusic } from '../js/music.js'
import { initSfx } from '../js/sfx.js'
import { applyTheme, getTheme } from './lib/theme'
import { fixAppHeight } from './lib/viewport'

applyTheme(getTheme()) // avant le premier rendu : pas d'éclair de l'ancien thème
fixAppHeight() // iPhone, app installée : la page va jusqu'en bas de l'écran (src/lib/viewport.ts)

initMusic() // musique d'ambiance : démarre au premier toucher
initSfx() // bruitages : chargés au premier toucher

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
