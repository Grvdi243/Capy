"""La voix du bébé dans la démo : python voix.py leo|teddy|mishi 0|1|2 [dossier] → voix/<langue>-<n>-petit.mp3. Avant : node voix.mjs. Le chiffre : demi-tons en plus.
« moi » : notre réponse au salut, la voix des leçons telle quelle."""
import json, sys
from pathlib import Path
from son_propre import ecris, egal, lis, monte
ICI = Path(__file__).parent; v, h = sys.argv[1], float(sys.argv[2]); S = Path(sys.argv[3]) if len(sys.argv) > 3 else ICI / 'voix'; S.mkdir(exist_ok=True); P = json.loads((ICI / 'phrases.json').read_text(encoding='utf8')); n = 0
for l, d in P.items():
    for k, x in d['dit'].items(): ecris(egal(monte(lis(ICI / f'voix/essais/{v}/{l}-{k}.mp3'), h)), S / f'{l}-{k}-petit.mp3'); n += 1
    ecris(egal(lis(ICI.parents[1] / 'public' / d['dit']['salut']['url'])), S / f'{l}-salut-moi.mp3'); n += 1
print(n, 'voix')
