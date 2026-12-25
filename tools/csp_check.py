# L'app construite, avec sa protection du navigateur (tools/csp.mjs) : rien de légitime ne doit être bloqué.
#   npm run build && npx vite preview --port 4173, puis : python tools/csp_check.py [--moteur webkit] [--env chemin/.env]
# Connecté au compte de test A, passe par l'accueil, une leçon, le carnet, la boutique et les duels.
import argparse, pathlib, re, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser()
ap.add_argument("--moteur", choices=["chromium", "webkit"], default="chromium"); ap.add_argument("--env", default=".env")
ap.add_argument("--url", default="http://localhost:4173/Capy/"); ap.add_argument("--captures")
a = ap.parse_args()
env = dict(l.split("=", 1) for l in pathlib.Path(a.env).read_text(encoding="utf-8").splitlines() if re.match(r"\w+=", l))
bloques, erreurs, vues, demandes = [], [], [], []
with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR", has_touch=True)
    c.expose_binding("bloque", lambda _, x: bloques.append(x))
    c.add_init_script("""document.addEventListener('securitypolicyviolation', e => window.bloque(e.violatedDirective + ' ' + e.blockedURI));
      localStorage.notify_later = Date.now(); localStorage.speech_off_until = Date.now() + 9e6""")
    pg = c.new_page(); pg.set_default_timeout(20000)
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.on("response", lambda r: demandes.append((r.status, r.url)))
    pg.goto(a.url)
    pg.locator('input[type="email"]').fill(env["CAPY_TEST_A_EMAIL"].strip()); pg.locator('input[type="password"]').fill(env["CAPY_TEST_PASSWORD"].strip())
    pg.locator('button[type="submit"]').click()
    pg.get_by_role("button", name=re.compile(r"^Men[uú]$")).wait_for(); pg.wait_for_timeout(7000)
    def photo(n):
        vues.append(n)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.moteur}-{n}.png"))
    photo("accueil")
    noms = [x.get_attribute("aria-label") or x.inner_text().replace("\n", " ")[:40] for x in pg.get_by_role("button").all()]
    print("boutons :", noms)
    for n, motif in (("boutique", "Boutique"), ("duels", "Duels"), ("carnet", "Carnet"), ("lecon", "Continuer|Commencer|Reprendre|Leçon")):
        try:
            for _ in range(3):
                fond = pg.locator('[class*="_backdrop_"]')
                if not fond.count(): break
                fond.first.click(position={"x": 20, "y": 20}); pg.wait_for_timeout(500)
            pg.get_by_role("button", name=re.compile(motif, re.I)).first.click(timeout=5000); pg.wait_for_timeout(2500); photo(n)
            pg.reload(); pg.get_by_role("button", name=re.compile(r"^Men[uú]$")).wait_for(); pg.wait_for_timeout(3500)
        except Exception as e: print("pas ouvert :", n, str(e).splitlines()[0])
    # La protection agit vraiment : un script ajouté et un envoi ailleurs sont refusés
    avant = len(bloques)
    pg.evaluate("""() => { const s = document.createElement('script'); s.textContent = 'window.pirate = 1'; document.head.append(s);
      fetch('https://example.com/vol').catch(() => {}) }"""); pg.wait_for_timeout(800)
    refuse = pg.evaluate("window.pirate") is None and len(bloques) >= avant + 2
    b.close()
print("vues :", ", ".join(vues)); print("modèles et sons reçus :", sum(s == 200 and bool(re.search(r"storage/v1|\.mp3|\.glb", u)) for s, u in demandes))
print("bloqués à tort :", bloques[:avant] or "rien"); print("erreurs :", erreurs or "aucune"); print("script et envoi pirates refusés :", refuse)
sys.exit(bool(bloques[:avant] or erreurs or not refuse))
