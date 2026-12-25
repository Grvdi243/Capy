# La mémoire rendue d'un écran à l'autre, sous le moteur de Safari (js/rendu.js) : accueil <-> Espionner, quatre fois,
# ou dix leçons ouvertes puis quittées (--quoi lecon : la fleur et ses deux animaux, js/scene-fleur.js), ou huit fois le carnet
# (--quoi carnet : mon animal sur le chemin des leçons ; avoir déjà réussi une leçon).
#   npm run triche -- --port 5321, puis : python tools/memoire_check.py --port 5321   (environ une minute ; pip install psutil)
# Ne pas lancer deux navigateurs WebKit à la fois : leurs processus se mélangeraient dans la mesure.
import argparse, re, sys
import psutil
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("--port", default="5321"); ap.add_argument("--quoi", choices=["espionner", "lecon", "carnet"], default="espionner"); a = ap.parse_args()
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
    if a.quoi == "lecon":  # dix séances : quelques secondes chacune, le temps que les deux animaux soient là
        lecon = pg.locator("button[class*=_lesson_]").first
        for i in range(10):
            lecon.click(); pg.get_by_role("button", name=re.compile("^C.est parti")).first.click()  # rien de répondu : jamais « Reprendre »
            pg.locator("[class*=_animaux_][data-pret]").wait_for(state="attached", timeout=15000); pg.wait_for_timeout(1400); e = carte()
            pg.get_by_role("button", name=re.compile("^Quitter")).first.click(); spy.wait_for(); pg.wait_for_timeout(700); fin = carte()
            print(f"leçon {i + 1} : {e} Mo, accueil {fin} Mo", flush=True)
    if a.quoi == "carnet":
        for i in range(8):
            pg.locator("button[class*=_carnet_]").click(); pg.locator("[class*=_animal_][data-pret]").wait_for(state="attached", timeout=15000); pg.wait_for_timeout(1200); e = carte()
            pg.get_by_role("button", name=re.compile("^Retour")).first.click(); spy.wait_for(); pg.wait_for_timeout(700); fin = carte()
            print(f"carnet {i + 1} : {e} Mo, accueil {fin} Mo", flush=True)
    for i in range(4 if a.quoi == "espionner" else 0):
        spy.click(); pg.wait_for_timeout(5000); e = carte()
        pg.get_by_role("button", name=re.compile("^Retour")).first.click(); pg.wait_for_timeout(4000); fin = carte()
        print(f"aller-retour {i + 1} : Espionner {e} Mo, accueil {fin} Mo")
    b.close()
ok = fin - debut < MARGE
print("TOUT EST BON" if ok else "DEFAUT", f": +{fin - debut} Mo (limite {MARGE})"); sys.exit(not ok)
