"""Une planche d'instants du film, sans tourner : python design/animal-parle/photos.py <sortie.jpg> morceau:instant … [--q "bol=.35&h=1.4"]"""
import base64, io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
a = sys.argv[1:]; q = ''
if '--q' in a: i = a.index('--q'); q = '&' + a[i + 1]; del a[i:i + 2]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 500, 'height': 1080}); err = []
    g.on('pageerror', lambda e: err.append(str(e))); g.goto('http://localhost:5341/Capy/design/animal-parle/film-rencontre.html?tournage' + q)
    try: g.wait_for_function("document.title === 'Prêt'", timeout=20000)
    except Exception: sys.exit(f'pas prêt : {err}')
    ims = []
    for x in a[1:]:
        n, t = x.split(':'); t = float(t)
        for i in range(max(0, round(t * 30) - 24), round(t * 30)): g.evaluate('([n,t]) => { image(n, t, .1) }', [n, i / 30]) # l'élan qui précède
        ims.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([n,t]) => image(n,t)', [n, t]).split(',')[1]))).convert('RGB').resize((300, 648))); print(x, g.evaluate('tete()'), g.evaluate('bolEcran()'))
    s = Image.new('RGB', (300 * min(6, len(ims)), 648 * -(-len(ims) // 6)))
    for i, m in enumerate(ims): s.paste(m, (300 * (i % 6), 648 * (i // 6)))
    s.save(a[0], quality=88); b.close(); print(err)
