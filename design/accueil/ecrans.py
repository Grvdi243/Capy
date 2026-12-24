# Les vrais écrans de l'app dans la palette du moment : npm run triche -- --port 5290, puis python design/accueil/ecrans.py <dossier> [thème] [écran…]
import re, sys, pathlib
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1]); theme = sys.argv[2] if len(sys.argv) > 2 else "carnet"; voulus = sys.argv[3:]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="fr-FR", reduced_motion="reduce")
    c.add_init_script("localStorage.setItem('triche_heure','jour');sessionStorage.setItem('name_later','1');localStorage.setItem('theme','%s');addEventListener('DOMContentLoaded',()=>{const e=document.createElement('style');e.textContent='#triche{display:none!important}';document.head.append(e)})" % theme)
    pg = c.new_page(); pg.set_default_timeout(6000); pg.on("pageerror", lambda e: print("ERREUR", e))
    def agir(n, v=None): pg.evaluate("([n,v])=>fetch('/__triche/agir/'+n,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({valeur:v})}).then(r=>r.text())", [n, v])
    def t(r, att=900): pg.get_by_role("button", name=re.compile(r, re.I)).first.evaluate("b=>b.click()"); pg.wait_for_timeout(att)
    def accueil():
        pg.goto("http://127.0.0.1:5290/Capy/"); pg.get_by_role("button", name=re.compile("^Menu$")).wait_for(timeout=40000); pg.wait_for_timeout(500)
        f = pg.get_by_role("button", name=re.compile("Plus tard|Pas maintenant", re.I))
        if f.count(): f.first.evaluate("b=>b.click()"); pg.wait_for_timeout(400)
    def quiz(n):
        t("Chapitre"); t("C.est parti|Recommencer")
        for _ in range(n):
            s = pg.get_by_role("button", name=re.compile("^(Suivant|Continuer|Passer)")).last
            if s.count() and s.is_enabled(): s.evaluate("b=>b.click()"); pg.wait_for_timeout(500)
    def faux():
        quiz(12); ch = pg.locator('button[class*="_choice_"]')
        if ch.count(): ch.first.evaluate("b=>b.click()"); pg.wait_for_timeout(700)
    E = {"accueil": lambda: pg.wait_for_timeout(2500), "amenager": lambda: t("^Aménager", 2500), "menu": lambda: t("^Menu$"), "duels": lambda: t("^Duels"), "boutique": lambda: t("pièces"), "carnet": lambda: t("^Carnet"),
         "lecon": lambda: t("Chapitre"), "carte": lambda: quiz(0), "qcm": lambda: quiz(12), "faux": faux, "espionner": lambda: t("^Espionner", 3000)}
    accueil()
    if not voulus: agir("recommencer"); agir("lecons", 3); agir("pieces", 240); agir("age", 400)
    for n, f in E.items():
        if voulus and n not in voulus: continue
        try: accueil(); f(); pg.screenshot(path=str(out / f"{theme}-{n}.png"))
        except Exception as e: print("raté", n, str(e)[:160])
    b.close()
