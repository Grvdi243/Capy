"""Images des affiches de la page Duels (public/duel/), prises dans les vraies scènes par design/affiches.html.
Serveur lancé (npx vite --config tools/vite-apercu.config.mjs), puis : python tools/affiches.py. À refaire si le cirque, la kermesse, la bombe ou la corde changent."""
import io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
OUT = Path(__file__).resolve().parents[1] / "public/duel"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-gl=angle"]); g = b.new_page(viewport={"width": 1200, "height": 660}, device_scale_factor=2); g.on("pageerror", lambda e: print("ERREUR", e))
    for quoi in ("affiche-bomb", "affiche-tug", "bombe", "corde"):
        g.goto("http://127.0.0.1:5173/Capy/design/affiches.html?quoi=" + quoi); g.wait_for_function("document.title === 'Prêt'", timeout=30000)
        im = Image.open(io.BytesIO(g.locator("canvas").screenshot(omit_background=True)))
        if quoi.startswith("affiche"): im = im.convert("RGB").resize((1200, 660), Image.LANCZOS)
        else: im = im.convert("RGBA"); im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()); im.thumbnail((420, 420) if quoi == "bombe" else (1200, 1200), Image.LANCZOS)
        im.save(OUT / f"{quoi}.webp", quality=84, method=6); print(quoi, im.size, (OUT / f"{quoi}.webp").stat().st_size // 1024, "Ko")
    b.close()
