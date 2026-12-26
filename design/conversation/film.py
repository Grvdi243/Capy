"""Les films d'un animal, image par image : python film.py dort|parle <look> (ceux de l'app : il dort et se réveille ; il pose ses questions), ou essai|rencontre <look> (la maquette)   (un film à la fois par animal ; deux animaux en même temps au plus)
Serveur : npx vite --port 5351 --config tools/vite-apercu.config.mjs. Sorties : film/<look>-<film>.mp4 (hors git), ses images .webp, et <look>.json (sa tête à l'écran)."""
import base64, io, json, subprocess, sys, time
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
FFMPEG = __import__('imageio_ffmpeg').get_ffmpeg_exe(); quoi, look = sys.argv[1:3]; S = Path(__file__).parent / 'film'; S.mkdir(exist_ok=True); IPS = 30
APP = quoi in ('dort', 'parle'); page = {'dort': 'rencontre', 'parle': 'essai'}.get(quoi, quoi); GARDE = ('dort', 'reveil', 'attend', 'joie') # dort : ces quatre morceaux seulement
ouvre = lambda x: Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 400, 'height': 860}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto(f'http://localhost:5351/Capy/design/conversation/film-{page}.html?tournage&look={look}'); g.wait_for_function("document.title === 'Prêt'", timeout=90000)
    M = {n: d if page == 'essai' else d[0] for n, d in g.evaluate('MORCEAUX').items() if quoi != 'dort' or n in GARDE}; debuts, k = [], 0
    for d in M.values(): debuts.append(k / IPS); k += round(d * IPS)
    f = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(IPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-threads', '6', '-crf', '31' if APP else '27' if quoi == 'essai' else '31',
        '-force_key_frames', ','.join(map(str, debuts)), '-x264-params', 'aq-mode=3:aq-strength=0.8:keyint=600:scenecut=0:ipratio=1.0:mbtree=0', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', str(S / f'{look}-{quoi}.mp4')], stdin=subprocess.PIPE)
    t0 = time.time(); tetes = {}
    for nom, d in M.items():
        if page == 'rencontre':
            for _ in range(24): g.evaluate('n => { image(n, 0, .1) }', nom) # la pose de départ, bien posée
        for i in range(round(d * IPS)):
            x = g.evaluate('([n,t]) => image(n,t)', [nom, i / IPS]); f.stdin.write(base64.b64decode(x.split(',')[1]))
            if i == 0 and (nom == 'dort' or page == 'essai' and nom == 'attend'): ouvre(x).save(S / f'{look}-{quoi}.webp', quality=80)
            if quoi == 'rencontre' and nom == 'attend' and i == 60: ouvre(x).save(S / f'{look}-debout.webp', quality=80) # les yeux ouverts, pour les cinq
            if page == 'rencontre' and i == 0 and nom in ('dort', 'attend', 'faim'):
                a, v = ouvre(x), ouvre(g.evaluate('sansLui()')); m = ImageChops.difference(a, v).convert('L').point(lambda z: 255 if z > 38 else 0); W, H = m.size; r = [y for y in range(0, H, 4) if sum(m.crop((0, y, W, y + 1)).getdata()) > 255 * 12]; h = r[0]
                xs = m.crop((0, h, W, h + W // 4)).getbbox(); tetes[nom] = [round((xs[0] + xs[2]) / 2 / W, 3), round(h / H, 3)]
    f.stdin.close(); f.wait(); b.close(); assert not err, err
if tetes: (S / f'{look}{"-dort" if APP else ""}.json').write_text(json.dumps(tetes))
print(look, quoi, k, 'images', round(time.time() - t0), 's', (S / f'{look}-{quoi}.mp4').stat().st_size // 1024, 'Ko', tetes, {n: [round(a, 4), round(a + d, 4)] for a, (n, d) in zip(debuts, M.items())})
