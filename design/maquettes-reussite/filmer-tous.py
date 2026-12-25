# Les dix compagnons pour la démo « une vraie leçon » (lecon.html) : img/animaux/<look>.json (hors git), images comprises.
#   npx vite --port 5313 --config tools/vite-apercu.config.mjs, puis : python filmer-tous.py [look…]   (environ 30 s, trois à la fois)
import json, pathlib, sys
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
ICI = pathlib.Path(__file__).resolve().parent; T = 300
LOOKS = "chat-blanc chat-gris renard-vanille renard-roux alpaga-beige alpaga-noir lemur-cendre lemur-roux cygne caneton".split()
POSES = "repos ecoute fier saut danse vexe desole court rire dos".split()
def filme(looks):
    dit = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
        for look in looks:
            pg = b.new_page(); pg.on("pageerror", lambda e: dit.append(f"ERREUR {look} {e}"))
            pg.goto(f"http://127.0.0.1:5313/Capy/design/maquettes-reussite/filmer.html?look={look}&t={T}"); pg.wait_for_function("document.title === 'Prêt'", timeout=40000)
            d = ICI / "img" / "animaux"; d.mkdir(parents=True, exist_ok=True)
            t = json.dumps({"t": T, "poses": {nom: pg.evaluate("n => filme(n)", nom) for nom in POSES}}); (d / f"{look}.json").write_text(t); dit.append(f"{look} {len(t) // 1024} Ko"); pg.close()
        b.close()
    return dit
if __name__ == "__main__":
    v = sys.argv[1:] or LOOKS
    with ProcessPoolExecutor(3) as ex:
        for dit in ex.map(filme, [x for x in (v[0::3], v[1::3], v[2::3]) if x]): print(*dit, sep="\n")
