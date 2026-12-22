"""Vignettes des compagnons (public/compagnons/<look>.webp, 320 px, fond transparent).
Serveur vite lancé, puis : python tools/compagnons_portraits.py [http://127.0.0.1:5173]
--grand : seulement les grands portraits de la connexion (public/compagnons/grand/, 1080 px, un par famille)."""
import io, re, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright
R = Path(__file__).parent.parent
GRAND = '--grand' in sys.argv
ADRESSE = [a for a in sys.argv[1:] if a != '--grand']
BASE = (ADRESSE[0] if ADRESSE else 'http://127.0.0.1:5173') + '/Capy/design/apercu-compagnons.html?portrait='
LOOKS = re.findall(r'^  "([a-z-]+)": \[|, "([a-z-]+)": \[', (R / 'js/compagnons.js').read_text('utf-8'), re.M)
LOOKS = list(dict.fromkeys(a or b for a, b in LOOKS))
if GRAND: LOOKS = ['chat-blanc', 'renard-roux', 'alpaga-beige', 'lemur-cendre', 'caneton']  # ceux de Welcome.tsx
COTE, SORTIE = (1080, R / 'public/compagnons/grand') if GRAND else (320, R / 'public/compagnons')
SORTIE.mkdir(exist_ok=True)
NET = 4 if GRAND else 2  # points par pixel
def lot(looks):
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 384, 'height': 384}, device_scale_factor=NET, reduced_motion='reduce')  # sans clignement
        for look in looks:
            g.goto(f'{BASE}{look}&net={NET}'); g.wait_for_function("document.title==='Prêt'", timeout=40000)
            im = Image.open(io.BytesIO(g.locator('canvas').screenshot(omit_background=True))).convert('RGBA')
            im = im.crop(im.getbbox()); c = Image.new('RGBA', (max(im.size) + 24,) * 2); c.paste(im, ((c.width - im.width) // 2, c.height - im.height - 12))
            c.resize((COTE, COTE), Image.LANCZOS).save(SORTIE / f'{look}.webp', quality=84); print(look, im.size)
        b.close()
with ThreadPoolExecutor(4) as x: list(x.map(lot, [LOOKS[i::4] for i in range(4)]))
print(len(LOOKS), 'vignettes')
