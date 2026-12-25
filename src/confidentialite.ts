// La page de confidentialité (confidentialite.html) : seulement ses polices et son habillage, clair ou sombre
import '@fontsource/gabarito/800.css'
import '@fontsource-variable/reddit-sans/wght.css'
import './styles/global.css'
import './styles/confidentialite.css'
import { applyTheme, getTheme, suisTelephone } from './lib/theme'

applyTheme(getTheme())
suisTelephone()
