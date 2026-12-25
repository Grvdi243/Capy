# La mémoire rendue d'un écran à l'autre, sous le moteur de Safari (js/rendu.js) : accueil <-> Espionner, quatre fois.
#   npm run triche -- --port 5321, puis : python tools/memoire_check.py --port 5321   (environ une minute ; pip install psutil)
# Ne pas lancer deux navigateurs WebKit à la fois : leurs processus se mélangeraient dans la mesure.
import argparse, re, sys
import psutil
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("--port", default="5321"); a = ap.parse_args()
MARGE = 500  # Mo : ce que quatre allers-retours peuvent ajouter (avant la correction : 2 280 ; après : 417)

with sync_playwright() as p:
    avant = {q.pid for q in psutil.process_iter()}
    b = p.webkit.launch(); c = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=3, locale="fr-FR", has_touch=True)
    c.add_init_script("localStorage.notify='0';localStorage.voice_muted=1;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#triche{display:none!important}';document.head.append(s)})")
    def carte():
        n = 0
        for q in psutil.process_iter(["name"]):
            try:
                if q.pid not in avant and "WebKitGPU" in (q.info["name"] or ""): n += q.memory_info().private
            except psutil.Error: pass
        return round(n / 1048576)
    pg = c.new_page(); pg.set_default_timeout(40000); pg.goto(f"http://127.0.0.1:{a.port}/Capy/", wait_until="commit")
    spy = pg.get_by_role("button", name=re.compile("^Espionner")); spy.wait_for(); pg.wait_for_timeout(7000)
    for _ in range(3):  # une fiche ouverte d'elle-même
        f = pg.locator('[class*="_backdrop_"]')
        if f.count(): f.first.click(position={"x": 15, "y": 15}); pg.wait_for_timeout(500)
    debut = carte(); print("accueil", debut, "Mo")
    for i in range(4):
        spy.click(); pg.wait_for_timeout(5000); e = carte()
        pg.get_by_role("button", name=re.compile("^Retour")).first.click(); pg.wait_for_timeout(4000); fin = carte()
        print(f"aller-retour {i + 1} : Espionner {e} Mo, accueil {fin} Mo")
    b.close()
ok = fin - debut < MARGE
print("TOUT EST BON" if ok else "DEFAUT", f": +{fin - debut} Mo (limite {MARGE})"); sys.exit(not ok)
