"""Le film de la connexion (design/film-connexion.html), tourné image par image, en boucle sans couture.
Serveur vite lancé, puis : python tools/film_connexion.py [http://127.0.0.1:5173]   (~1 min ; pip install imageio-ffmpeg)
Sortie : public/film/connexion.mp4 et connexion.webp (sa première image, montrée en attendant)."""
import base64, io, os, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
FFMPEG = os.environ.get('FFMPEG') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
R = Path(__file__).parent.parent; SORTIE = R / 'public/film'; SORTIE.mkdir(exist_ok=True)
URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173') + '/Capy/design/film-connexion.html?tournage'
IPS, FONDU = 30, 18  # images par seconde ; le décor (papillons, herbe) se raccorde en fondu, l'animal est déjà au même point
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 600, 'height': 720})
    erreurs = []; g.on('pageerror', lambda e: erreurs.append(str(e)))
    g.goto(URL); g.wait_for_function("document.title === 'Prêt'", timeout=40000)
    n = round(g.evaluate('DUREE') * IPS)
    image = lambda i: Image.open(io.BytesIO(base64.b64decode(g.evaluate('t => image(t)', i / IPS).split(',')[1]))).convert('RGB')
    debut = [image(i) for i in range(FONDU)]
    # D'abord une copie presque sans perte, puis la version légère du site
    maitre = Path(tempfile.gettempdir()) / 'capy-film-connexion.mkv'
    f = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(IPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', str(maitre)], stdin=subprocess.PIPE)
    # Le film commence après le fondu et se termine par lui : la dernière image rejoint la première
    for i in range(FONDU, n + FONDU):
        im = image(i)
        if i >= n: im = Image.blend(im, debut[i - n], (i - n + 1) / (FONDU + 1))
        if i == FONDU: im.resize((900, 1080), Image.LANCZOS).save(SORTIE / 'connexion.webp', quality=78)
        im.save(f.stdin, 'JPEG', quality=96, subsampling=0)
    f.stdin.close(); f.wait(); b.close()
assert not erreurs, erreurs
# Une seule image clé et une qualité égale partout : sinon la texture de l'herbe saute à chaque image clé et au raccord
subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', str(maitre), '-vf', 'scale=900:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '31', '-x264-params', 'aq-mode=3:aq-strength=0.8:keyint=600:scenecut=0:ipratio=1.0:mbtree=0', '-profile:v', 'high',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', str(SORTIE / 'connexion.mp4')], check=True)
print(n, 'images', *(f'{x.name} {x.stat().st_size // 1024} Ko' for x in SORTIE.iterdir()))
