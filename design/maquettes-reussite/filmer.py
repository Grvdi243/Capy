# Les planches du renard (img/renard-<attitude>.webp) et leur liste (animal.json), depuis la vraie 3D.
#   npx vite --port 5313 --config tools/vite-apercu.config.mjs, puis : python design/maquettes-reussite/filmer.py
import base64, json, pathlib, sys
from playwright.sync_api import sync_playwright
ICI = pathlib.Path(__file__).resolve().parent
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    pg = b.new_page(); pg.on("pageerror", lambda e: print("ERREUR", e))
    pg.goto("http://127.0.0.1:5313/Capy/design/maquettes-reussite/filmer.html", timeout=60000)
    pg.wait_for_function("document.title === 'Prêt'", timeout=60000)
    liste = {}
    for nom in sys.argv[1:] or pg.evaluate("noms"):
        f = pg.evaluate("n => filme(n)", nom); d = base64.b64decode(f.pop("url").split(",")[1])
        (ICI / "img" / f"renard-{nom}.webp").write_bytes(d); liste[nom] = f; print(nom, f, len(d) // 1024, "Ko")
    b.close()
print(json.dumps(liste))
