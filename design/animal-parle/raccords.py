"""Les raccords du film : l'image où un morceau s'arrête contre celle où la suite commence. python raccords.py <planche.jpg>"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
FF = __import__('imageio_ffmpeg').get_ffmpeg_exe(); S = Path(__file__).parent / 'film'; M = json.loads((S / 'liste.json').read_text())
SUITE = dict(dort='dort', reveil='attend', attend='attend', parle='attend', doute='attend', joie='attend', gamelle='faim', faim='faim', ditfaim='faim', non='faim', mange='attend', vacalin='calin', calin='calin', fincalin='attend', danse='attend', tendre='attend')
def image(n, t):
    r = subprocess.run([FF, '-loglevel', 'error', '-ss', str(max(0, t)), '-i', str(S / f'm-{n}.mkv'), '-frames:v', '1', '-vf', 'scale=300:-1', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True).stdout
    import io; return Image.open(io.BytesIO(r)).convert('RGB')
p = Image.new('RGB', (300 * 8, 324 * 4))
for i, (a, b) in enumerate(SUITE.items()):
    x, y = image(a, M[a][0] - 1.5 / 30), image(b, 0); d = ImageStat.Stat(ImageChops.difference(x, y)).mean; print(f'{a:9} → {b:7} écart {sum(d) / 3:.2f}')
    c = Image.new('RGB', (300, 324)); c.paste(x.crop((0, 150, 300, 474)).resize((150, 162)), (0, 0)); c.paste(y.crop((0, 150, 300, 474)).resize((150, 162)), (150, 0)); c.paste(ImageChops.difference(x, y).crop((0, 150, 300, 474)).resize((150, 162)), (0, 162)); p.paste(c, (300 * (i % 8), 324 * (i // 8)))
p.save(sys.argv[1], quality=88)
