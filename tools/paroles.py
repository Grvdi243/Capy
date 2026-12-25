"""La voix de l'animal, du brut (tools/gen_paroles.mjs) au fichier de l'app : +2 demi-tons, même volume pour tous.
python tools/paroles.py [mot du nom de fichier…] : refait ce qui a un brut (tout, ou seulement ces fichiers). Avant : node tools/gen_paroles.mjs."""
import sys
from pathlib import Path
from son_propre import ecris, egal, lis, monte
DEMI_TONS = 2  # « Plus aiguë », choisi par Glady le 25/12/2026 ; jamais ralentir ensuite
R = Path(__file__).resolve().parents[1]; B = R / 'design/voix/brut/animal'; n = 0
for f in sorted(B.rglob('*.mp3')):
    if len(sys.argv) > 1 and not any(m in f.name for m in sys.argv[1:]): continue
    x = R / 'public/audio/animal' / f.relative_to(B); x.parent.mkdir(parents=True, exist_ok=True)
    ecris(egal(monte(lis(f), DEMI_TONS)), x); n += 1
print(n, 'voix')
