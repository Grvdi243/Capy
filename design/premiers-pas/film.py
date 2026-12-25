"""Le film de l'essai (film-essai.html), tourné image par image : python design/premiers-pas/film.py [--photo dossier]
Serveur : npx vite --port 5331 --config tools/vite-apercu.config.mjs. Sortie : film/essai.mp4, essai.webp et morceaux.json (début et fin de chacun)."""
import base64, io, json, subprocess, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
FFMPEG = __import__('imageio_ffmpeg').get_ffmpeg_exe()
ICI = Path(__file__).parent; S = ICI / 'film'; S.mkdir(exist_ok=True); IPS = 30
photo = Path(sys.argv[2]) if '--photo' in sys.argv else None
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 600, 'height': 720})
    err = []; g.on('pageerror', lambda e: err.append(str(e))); g.goto('http://127.0.0.1:5331/Capy/design/premiers-pas/film-essai.html?tournage')
    try: g.wait_for_function("document.title === 'Prêt'", timeout=45000)
    except Exception: sys.exit(f'pas prêt : {err}')
    M = g.evaluate('MORCEAUX'); im = lambda n, t: Image.open(io.BytesIO(base64.b64decode(g.evaluate('([n,t]) => image(n,t)', [n, t]).split(',')[1]))).convert('RGB')
    if photo:
        for n, t in [('attend', 0), ('parle', .6), ('fete', .35), ('fete', 2.9), ('doute', 1)]: im(n, t).resize((480, 576)).save(photo / f'film-{n}-{t}.jpg')
        b.close(); print(M, err); sys.exit()
    maitre = S / 'maitre.mkv'; sortie = {}; k = 0
    f = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(IPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', str(maitre)], stdin=subprocess.PIPE)
    for nom, d in M.items():
        n = round(d * IPS); sortie[nom] = [round(k / IPS, 4), round((k + n) / IPS, 4)]
        for i in range(n):
            x = im(nom, i / IPS)
            if k == 0: x.save(S / 'essai.webp', quality=80)
            x.save(f.stdin, 'JPEG', quality=96, subsampling=0); k += 1
    f.stdin.close(); f.wait(); b.close(); assert not err, err
# Une image clé au début de chaque morceau : on y saute tout de suite
cles = ','.join(str(a) for a, _ in sortie.values())
subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', str(maitre), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
    '-force_key_frames', cles, '-x264-params', 'aq-mode=3:aq-strength=0.8:keyint=600:scenecut=0:ipratio=1.0:mbtree=0', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', str(S / 'essai.mp4')], check=True)
maitre.unlink(); (S / 'morceaux.json').write_text(json.dumps(sortie)); print(sortie, (S / 'essai.mp4').stat().st_size // 1024, 'Ko')
