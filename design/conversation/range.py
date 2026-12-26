"""Les films de l'app, une fois tournés (film.py dort|parle <look>) : python range.py [look…]
Les copie dans public/film/, tire l'image « debout » (réveillé, au même endroit) et écrit où est sa tête (TETE de src/lib/films.ts)."""
import io, json, re, shutil, subprocess, sys
from pathlib import Path
from PIL import Image
F = __import__('imageio_ffmpeg').get_ffmpeg_exe(); D = Path(__file__).parent / 'film'; R = Path(__file__).parents[2]; P = R / 'public/film'
LOOKS = sys.argv[1:] or [f.name[:-len('-parle.mp4')] for f in sorted(D.glob('*-parle.mp4'))]
for l in LOOKS:
    for x in ('dort', 'parle'):
        for e in ('mp4', 'webp'): shutil.copyfile(D / f'{l}-{x}.{e}', P / f'{l}-{x}.{e}')
    r = subprocess.run([F, '-loglevel', 'error', '-ss', '10.6', '-i', str(D / f'{l}-dort.mp4'), '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True, check=True)
    Image.open(io.BytesIO(r.stdout)).convert('RGB').save(P / f'{l}-debout.webp', quality=80)
    print(l, round(sum((P / f'{l}-{x}.mp4').stat().st_size for x in ('dort', 'parle')) / 1e6, 1), 'Mo')
tetes = {f.name[:-len('-dort.json')]: json.loads(f.read_text())['attend'] for f in sorted(D.glob('*-dort.json'))}
ts = R / 'src/lib/films.ts'; s = ts.read_text(encoding='utf-8')
ligne = "const TETE: Record<string, [number, number]> = { " + ', '.join(f"'{k}': [{a}, {b}]" for k, (a, b) in tetes.items()) + ' }'
ts.write_text(re.sub(r'const TETE: .*', ligne, s), encoding='utf-8', newline='')
