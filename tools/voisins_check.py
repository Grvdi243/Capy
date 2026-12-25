"""Photographie les trois lieux avec leurs voisins au loin, sans compte.
npx vite --config tools/vite-apercu.config.mjs --port 5334, puis python tools/voisins_check.py <dossier> [--lieu chien] [--nuit 0|1] [--avant] [--taille 390x844] [--moteur webkit] [--loin]"""
import argparse
from pathlib import Path
import silence  # noqa: F401
from playwright.sync_api import sync_playwright

a = argparse.ArgumentParser()
a.add_argument("dossier", type=Path)
a.add_argument("--lieu", nargs="*", default=["chien", "capybara", "chat"])
a.add_argument("--nuit", nargs="*", default=["0", "1"])
a.add_argument("--avant", action="store_true")
a.add_argument("--loin", action="store_true", help="mode Aménager : vu de haut")
a.add_argument("--taille", default="390x844")
a.add_argument("--moteur", default="chromium")
a.add_argument("--port", default="5334")
o = a.parse_args()
o.dossier.mkdir(parents=True, exist_ok=True)
w, h = map(int, o.taille.split("x"))
with sync_playwright() as p:
    nav = getattr(p, o.moteur).launch(**({"args": ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]} if o.moteur == "chromium" else {}))
    pages = []
    for lieu in o.lieu:  # toutes ouvertes ensemble : elles chargent en même temps
        for nuit in o.nuit:
            page = nav.new_page(viewport={"width": w, "height": h}, device_scale_factor=2)
            page.on("console", lambda m: m.type in ("error", "warning") and print(m.type, m.text[:300]))
            page.on("pageerror", lambda e: print("ERREUR", e))
            page.goto(f"http://localhost:{o.port}/Capy/design/apercu-voisins.html?nu=1&lieu={lieu}&nuit={nuit}&avant={int(o.avant)}")
            pages.append((f"{lieu}-{'nuit' if nuit == '1' else 'jour'}{'-avant' if o.avant else ''}{'-loin' if o.loin else ''}.png", page))
    for nom, page in pages:
        page.bring_to_front()
        page.wait_for_function("document.querySelector('canvas')?.style.opacity === '1'", timeout=60000)
        if o.loin:
            page.evaluate("scene.setEditing(true)")
        page.wait_for_timeout(1800)
        page.screenshot(path=o.dossier / nom)
    nav.close()
from PIL import Image  # une planche, pour tout voir d'un coup
images = [Image.open(o.dossier / nom).convert("RGB") for nom, _ in pages]
planche = Image.new("RGB", (sum(i.width for i in images), images[0].height))
x = 0
for i in images:
    planche.paste(i, (x, 0)); x += i.width
planche.save(o.dossier / "planche.jpg", quality=90)
print(*(nom for nom, _ in pages))
