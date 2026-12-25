"""La voix du bébé dans la démo : python voix.py leo|teddy|mishi [dossier] → voix/<langue>-<n>-petit.mp3. Avant : node voix.mjs. Seul le volume est égalisé, la hauteur ne change jamais.
« moi » : notre réponse au salut, la voix des leçons telle quelle."""
import json, sys
from pathlib import Path
from son_propre import ecris, egal, lis
ICI = Path(__file__).parent; v = sys.argv[1]; S = Path(sys.argv[2]) if len(sys.argv) > 2 else ICI / 'voix'; S.mkdir(exist_ok=True); P = json.loads((ICI / 'phrases.json').read_text(encoding='utf8')); n = 0
for l, d in P.items():
    for k, x in d['dit'].items(): ecris(egal(lis(ICI / f'voix/essais/{v}/{l}-{k}.mp3')), S / f'{l}-{k}-petit.mp3'); n += 1
    ecris(egal(lis(ICI.parents[1] / 'public' / d['dit']['salut']['url'])), S / f'{l}-salut-moi.mp3'); n += 1
print(n, 'voix')
