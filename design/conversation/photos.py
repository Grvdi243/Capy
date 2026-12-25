"""Des photos d'essai avant de tourner : python photos.py <dossier> essai|rencontre [look…]   (serveur : npx vite --port 5351 --config tools/vite-apercu.config.mjs)"""
import base64, io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
D, quoi, looks = Path(sys.argv[1]), sys.argv[2], [x for x in sys.argv[3:] if ':' not in x] or ['chat-gris', 'renard-roux', 'alpaga-noir', 'lemur-roux', 'caneton']; D.mkdir(parents=True, exist_ok=True)
VUES = [(a, float(b)) for a, b in (x.split(':') for x in sys.argv[4:])] if ':' in ''.join(sys.argv[4:]) else {'essai': [('attend', 1), ('parle', .6), ('fete', .35), ('fete', 2.9), ('doute', 1)], 'rencontre': [('dort', 1), ('reveil', 1.4), ('reveil', 2.1), ('attend', 1), ('joie', .3), ('gamelle', 2), ('faim', 1), ('mange', 1.6), ('mange', 4.9), ('calin', 1), ('danse', 1.6), ('tendre', 2)]}[quoi]
l = 360 if quoi == 'essai' else 240
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    for look in looks:
        g = b.new_page(viewport={'width': 400, 'height': 860}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.goto(f'http://localhost:5351/Capy/design/conversation/film-{quoi}.html?tournage&look={look}&l={l * 2}')
        try: g.wait_for_function("document.title === 'Prêt'", timeout=60000)
        except Exception: print(look, 'pas prêt', err); g.close(); continue
        ims = []
        for n, t in VUES:
            for i in range(int(t * 30) if quoi == 'rencontre' else 1): x = g.evaluate('([n,t]) => image(n,t)', [n, i / 30 if quoi == 'rencontre' else t]) if quoi != 'rencontre' or i == int(t * 30) - 1 else g.evaluate('([n,t]) => { image(n,t,.1) }', [n, i / 30])
            ims.append(Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB').resize((l, l * 12 // 10 if quoi == 'essai' else int(l * 2.16))))
        w, h = ims[0].size; pl = Image.new('RGB', (len(ims) * w, h))
        for k, i in enumerate(ims): pl.paste(i, (k * w, 0))
        pl.save(D / f'{quoi}-{look}.jpg', quality=85); print(look, 'ok', err, g.evaluate('typeof tete === "function" ? tete() : null')); g.close()
    b.close()
