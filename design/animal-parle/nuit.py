"""Le renard la nuit, pour l'écran verrouillé : python nuit.py → img/nuit.webp"""
import base64, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
S = Path(__file__).parent / 'img'; S.mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 400, 'height': 860})
    g.goto('http://localhost:5341/Capy/design/animal-parle/film-rencontre.html?tournage&nuit&debut=faim'); g.wait_for_function("document.title === 'Prêt'", timeout=40000)
    for i in range(20): g.evaluate("i => { image('faim', i / 30, .1) }", i)
    Image.open(io.BytesIO(base64.b64decode(g.evaluate("image('faim', .7)").split(',')[1]))).resize((900, 1944)).save(S / 'nuit.webp', quality=82); b.close()
