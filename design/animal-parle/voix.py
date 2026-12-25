"""La voix du bébé dans la démo, choisie par Glady le 25/12/2026 : une voix d'enfant par langue, au cran « Plus aiguë ». python voix.py → voix/<langue>-<n>-petit.mp3. Avant : node voix.mjs.
« moi » : notre réponse au salut, la voix des leçons telle quelle."""
import json
from pathlib import Path
import sys; sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
from son_propre import ecris, egal, lis, monte
CHOIX = {'espagnol': 'teddy', 'lingala': 'leo', 'anglais': 'leo'}; DEMI_TONS = 2
ICI = Path(__file__).parent; S = ICI / 'voix'; P = json.loads((ICI / 'phrases.json').read_text(encoding='utf8')); n = 0
for l, d in P.items():
    for k, x in d['dit'].items(): ecris(egal(monte(lis(ICI / f'voix/essais/{CHOIX[l]}/{l}-{k}.mp3'), DEMI_TONS)), S / f'{l}-{k}-petit.mp3'); n += 1
    ecris(egal(lis(ICI.parents[1] / 'public' / d['dit']['salut']['url'])), S / f'{l}-salut-moi.mp3'); n += 1
print(n, 'voix')
