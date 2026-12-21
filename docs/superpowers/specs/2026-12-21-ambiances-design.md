# Une ambiance unique par lieu

**Pourquoi** : Glady trouve que les trois lieux se ressemblent (même ciel, même lune, mêmes nuages, même papillon) et refuse tout voile jaune. Validé le 21/12/2026.

| | Lagune (capybara) | Salon (chat) | Prairie (chien) |
|---|---|---|---|
| Idée | Source chaude dans la jungle | Maison perchée au-dessus des nuages | Grand vent, cerfs-volants |
| Jour | Brume blanche, vapeur, lumière verte | Mer de nuages, montgolfière ou baleine volante | Ciel bleu vif, nuages rapides, herbe en vagues |
| Nuit | Eau bleue lumineuse, méduses | Pluie d'étoiles, planète géante, reflets violets | Aurore boréale, lanternes |
| Couleurs | Turquoise, jade | Lilas, bleu pâle | Bleu franc, vert vif |

- **Ne change pas** : animaux, meubles, achats, farces, urgences, zone de jeu.
- **Approches** : teinter seulement les lumières (trop timide), refaire les lieux dans Blender (lourd, casse les zones de jeu), ou **effets en code par lieu au-dessus des modèles existants** (retenu).
- `js/ambiances.js` : lumières, brume et ciel de chaque lieu. Un module d'effets par lieu.
- Mouvements réduits : mêmes éléments, immobiles.
- **Ordre** : lagune, validation de Glady, puis salon et prairie.
