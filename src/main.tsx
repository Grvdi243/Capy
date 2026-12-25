import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/gabarito/800.css'
import '@fontsource-variable/reddit-sans/wght.css'
import '@fontsource-variable/caveat/wght.css' // écriture à la main des mots doux
import './styles/global.css'
import App from './App'
import { initMusic } from '../js/music.js'
import { initSfx } from '../js/sfx.js'
import { applyTheme, getTheme, suisTelephone } from './lib/theme'
import { initModeles } from './lib/modeles'
import { initVersion } from './lib/version'
import { initCarnet } from './lib/carnet'
import { initUsage } from './lib/usage'
import { initInstaller } from './lib/installer'

applyTheme(getTheme()) // avant le premier rendu : pas d'éclair de l'ancien thème
suisTelephone() // mode sombre du téléphone allumé ou éteint pendant que l'app est ouverte

initCarnet() // avant tout : l'ouverture précédente s'est-elle arrêtée d'un coup ?
initUsage() // où passe leur temps : écoute les touchers, mais ne note rien sans un oui
initVersion() // une ancienne version ressortie de la mémoire de l'iPhone se remplace d'elle-même
initInstaller() // Android : retenir la demande d'installation pour le menu
initModeles() // en ligne : modèles des compagnons lus dans l'espace privé
initMusic() // musique d'ambiance : démarre au premier toucher
initSfx() // bruitages : chargés au premier toucher

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
