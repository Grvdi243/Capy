"""Le film de la rencontre, image par image : python film.py 1/2 & python film.py 2/2, puis python film.py assemble
Serveur : npx vite --port 5341 --config tools/vite-apercu.config.mjs. Sortie : film/rencontre.mp4, rencontre.webp et morceaux.json (début, fin, boucle ?)."""
import base64, io, json, subprocess, sys, time
from pathlib import Path
from PIL import Image
FFMPEG = __import__('imageio_ffmpeg').get_ffmpeg_exe()
S = Path(__file__).parent / 'film'; S.mkdir(exist_ok=True); IPS = 30
if sys.argv[1] != 'assemble':
    from playwright.sync_api import sync_playwright
    n, sur = map(int, sys.argv[1].split('/'))
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 400, 'height': 860}); err = []
        g.on('pageerror', lambda e: err.append(str(e))); g.goto('http://localhost:5341/Capy/design/animal-parle/film-rencontre.html?tournage'); g.wait_for_function("document.title === 'Prêt'", timeout=40000)
        M = g.evaluate('MORCEAUX'); t0 = time.time(); k = 0
        for nom in list(M)[n - 1::sur]:
            for _ in range(24): g.evaluate('n => { image(n, 0, .1) }', nom) # la pose de départ, bien posée
            f = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(IPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', str(S / f'm-{nom}.mkv')], stdin=subprocess.PIPE)
            for i in range(round(M[nom][0] * IPS)):
                x = base64.b64decode(g.evaluate('([n,t]) => image(n,t)', [nom, i / IPS]).split(',')[1]); k += 1; f.stdin.write(x)
                if nom == 'dort' and i == 0: Image.open(io.BytesIO(x)).save(S / 'rencontre.webp', quality=80)
            f.stdin.close(); f.wait()
        (S / 'liste.json').write_text(json.dumps(M)); b.close(); print(k, 'images', round(time.time() - t0), 's', err)
else:
    M = json.loads((S / 'liste.json').read_text()); sortie = {}; k = 0
    for nom, (d, b) in M.items(): n = round(d * IPS); sortie[nom] = [round(k / IPS, 4), round((k + n) / IPS, 4), b]; k += n
    (S / 'liste.txt').write_text(''.join(f"file 'm-{nom}.mkv'\n" for nom in M)); cles = ','.join(str(a) for a, *_ in sortie.values())
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-f', 'concat', '-i', str(S / 'liste.txt'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-r', str(IPS), '-c:v', 'libx264', '-preset', 'slow', '-crf', '31',
        '-force_key_frames', cles, '-x264-params', 'aq-mode=3:aq-strength=0.8:keyint=600:scenecut=0:ipratio=1.0:mbtree=0', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', str(S / 'rencontre.mp4')], check=True)
    (S / 'morceaux.json').write_text(json.dumps(sortie)); print(sortie, k, (S / 'rencontre.mp4').stat().st_size // 1024, 'Ko')
