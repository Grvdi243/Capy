// Couleurs proposées pour la leçon dans la fleur (Glady, 25/12/2026 : l'orange ne lui plaît pas, ni en réponse ni en plein écran).
// Essai seulement : posées par-dessus le thème Falaise par design/accueil/essai.config.mjs. ?couleur=menthe, gardé sur l'appareil ; ?couleur=orange : l'actuelle.
export const COULEURS = {
  menthe: { nom: 'Menthe', dit: 'Le vert frais de la bonne réponse. Les autres couronnes restent chaudes.', c: ['#66d6ab', '#d2f5e6', '#ff9f80', '#ffd37d', '#ffffff', '#8fcbf6'], anneau: '#c3f1de' },
  ciel: { nom: 'Ciel', dit: 'Un bleu clair, dans le ton de Capy. Le plus calme.', c: ['#86c9ff', '#d8eeff', '#ffb595', '#ffe1a6', '#ffffff', '#b3bfff'], anneau: '#cfe8ff' },
  peche: { nom: 'Pêche', dit: 'La couleur douce de Capy, à la place de l’orange vif.', c: ['#ffd0b5', '#fff1e8', '#f59c86', '#ffe0a0', '#ffffff', '#a2cff6'], anneau: '#ffd9c4' },
  soleil: { nom: 'Soleil', dit: 'Un jaune joyeux, comme une récompense.', c: ['#ffd561', '#fff1c6', '#ff9f72', '#92d2f1', '#ffffff', '#ffb7a5'], anneau: '#ffe9ad' },
}
const q = new URLSearchParams(location.search).get('couleur')
if (q) localStorage.couleur_fleur = q
const choix = COULEURS[localStorage.couleur_fleur], r = document.documentElement.style
// ?ecran=discret : la nuit se teinte à peine, au lieu d'être recouverte
const e = new URLSearchParams(location.search).get('ecran')
if (e) localStorage.ecran_fleur = e
const voile = localStorage.ecran_fleur === 'discret' ? '4d' : ''
if (choix) r.setProperty('--fleur-flot', choix.c[0] + voile)
else if (voile) r.setProperty('--fleur-flot', '#ff8f52' + voile)
if (choix) { choix.c.forEach((v, i) => r.setProperty(`--fleur-${i + 1}`, v)); r.setProperty('--fleur-anneau', choix.anneau) }
