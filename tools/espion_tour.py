"""Tout ce que la caméra cachée d'Espionner peut montrer : les deux coins, tournés d'un bout à l'autre et levés au plus haut.
Serveur des aperçus lancé, puis : python tools/espion_tour.py <dossier> [--lieu prairie lagune salon] [--nuit] [--bas] [--taille 390x844]
Une planche par lieu : en haut le coin droit, en bas le coin gauche ; de l'extérieur vers le milieu du décor."""
import argparse
import base64
import io
from pathlib import Path
import silence  # noqa: F401
from playwright.sync_api import sync_playwright
from PIL import Image

LIEUX = {"prairie": "renard-roux", "lagune": "caneton", "salon": "chat-blanc"}
a = argparse.ArgumentParser()
a.add_argument("dossier", type=Path)
a.add_argument("--lieu", nargs="*", default=list(LIEUX))
a.add_argument("--nuit", action="store_true")
a.add_argument("--bas", action="store_true", help="regard à mi-hauteur au lieu du plus haut")
a.add_argument("--taille", default="390x844")
a.add_argument("--port", default="5334")
o = a.parse_args()
o.dossier.mkdir(parents=True, exist_ok=True)
w, h = map(int, o.taille.split("x"))
VUES = """async bas => {
  const C = await import('/Capy/js/cameras.js'), { renderer, scene: s, camera } = window.__scene, lieu = window.__lieu, out = [];
  const c = camera.clone(), aspect = innerWidth / innerHeight;
  c.clear(); c.clearViewOffset(); c.fov = C.ouverture(aspect); c.aspect = aspect; c.updateProjectionMatrix(); s.add(c);
  for (const nom of ['droite', 'gauche']) for (let i = 0; i < 5; i++) {
    const [p, q] = C.limites(nom, aspect).lacet, lacet = p + (q - p) * i / 4, haut = C.plusHaut(lieu, lacet, aspect);
    const site = bas ? (haut - 1.19) / 2 : haut, v = C.placeDe(lieu, nom), d = C.direction({ lacet, site });
    c.position.set(v.x, v.y, v.z); c.lookAt(v.x + d.x, v.y + d.y, v.z + d.z); c.updateMatrixWorld();
    renderer.render(s, c); out.push(renderer.domElement.toDataURL('image/jpeg', .9));
  }
  return out;
}"""
with sync_playwright() as p:
    nav = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    pages = []
    for lieu in o.lieu:
        g = nav.new_page(viewport={"width": w, "height": h})
        g.on("pageerror", lambda e: print("ERREUR", e))
        g.goto(f"http://localhost:{o.port}/Capy/design/apercu-espion.html?c={LIEUX[lieu]}&nuit={int(o.nuit)}")
        pages.append((lieu, g))
    for lieu, g in pages:
        g.bring_to_front()
        g.wait_for_function("window.prete", timeout=60000)
        g.wait_for_timeout(1200)
        g.evaluate("n => { window.__lieu = n }", {"prairie": "chien", "lagune": "capybara", "salon": "chat"}[lieu])
        im = [Image.open(io.BytesIO(base64.b64decode(u.split(",")[1]))).resize((w, h)) for u in g.evaluate(VUES, o.bas)]
        planche = Image.new("RGB", (5*w, 2*h))
        for k, i in enumerate(im):
            planche.paste(i, (k % 5*w, k//5*h))
        nom = f"{lieu}{'-nuit' if o.nuit else ''}{'-bas' if o.bas else ''}.jpg"
        planche.save(o.dossier / nom, quality=88)
        print(nom)
    nav.close()
