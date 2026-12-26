"""La page pour comparer les voix d'enfant : python ecoute.py → paquet-voix/ (hors git). Avant : node voix.mjs. Chaque extrait enchaîne six phrases de la rencontre."""
import json, shutil, subprocess
from pathlib import Path
import numpy as np
from son_propre import FF, HZ, ecris, egal, lis, monte
ICI = Path(__file__).parent; D = ICI / 'paquet-voix'; D.mkdir(exist_ok=True); P = json.loads((ICI / 'phrases.json').read_text(encoding='utf8')); T = {}
[f.unlink() for f in D.glob('*.mp3')]
for v, h in [(v, h) for v in ('leo', 'teddy', 'mishi') for h in (0, 1, 2)]:
    for l, d in P.items():
        x, dits = np.zeros(int(.1 * HZ), np.float32), []
        for n in ('salut', 'faim', 'bien', 'quelnom', 'tonnom', 'secret'):
            s = egal(monte(lis(ICI / f'voix/essais/{v}/{l}-{n}.mp3'), h)); dits.append([round(len(x) / HZ, 2), d['dit'][n]['t'], d['dit'][n]['tr']]); x = np.concatenate([x, s, np.zeros(int(.75 * HZ), np.float32)])
        ecris(x, D / f'{v}-{l}-{h}.mp3'); T[f'{v}-{l}-{h}'] = dits
M = json.loads((ICI / 'film/morceaux.json').read_text(encoding='utf8'))
(D / 'dits.js').write_text('const DITS = ' + json.dumps(T, ensure_ascii=False) + '\n', encoding='utf8')
for f in ('gabarito', 'reddit-sans'): shutil.copy(ICI / f'paquet/police/{f}.woff2', D)
shutil.copy(ICI / 'ecoute.html', D / 'index.html'); a = M['attend']; t = a[0] if isinstance(a, list) else a['de'] if 'de' in a else list(a.values())[0]
subprocess.run([FF, '-y', '-loglevel', 'error', '-ss', str(t + .3), '-i', str(ICI / 'film/rencontre.mp4'), '-frames:v', '1', '-q:v', '3', str(D / 'renard.jpg')], check=True); print(len(T), 'extraits', t)
