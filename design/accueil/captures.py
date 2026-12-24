# Les vraies scènes de l'app, sans boutons, pour les maquettes de l'accueil. La fenêtre de triche doit tourner :
#   npm run triche -- --port 5290   puis   python design/accueil/captures.py
import io, pathlib, re
from PIL import Image
from playwright.sync_api import sync_playwright
ici = pathlib.Path(__file__).resolve().parent / "images"
URL = "http://127.0.0.1:5290/Capy/"
NU = "*{transition:none!important}#triche,[class*=_taunt]{display:none!important}[class*=_tage_]>:not(canvas),[class*=Stage_]>:not(canvas),header{visibility:hidden!important}"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    def page(w, h):
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, locale="fr-FR", reduced_motion="reduce")
        c.add_init_script("localStorage.setItem('triche_heure','jour');sessionStorage.setItem('name_later','1')")
        pg = c.new_page(); pg.goto(URL); pg.get_by_role("button", name=re.compile("^Menu$")).wait_for(timeout=90000)
        return c, pg
    def agir(pg, nom, v=None):
        return pg.evaluate("([n,v])=>fetch('/__triche/agir/'+n,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({valeur:v})}).then(r=>r.text())", [nom, v])
    c, pg = page(390, 844); pg.set_default_timeout(8000)
    for a in (("recommencer", None), ("lecons", 3), ("pieces", 600), ("cadenas", True), ("age", 400)): print(a[0], agir(pg, *a)[:120])
    for o in ("chat-tapis-tisse", "chat-panier-osier", "chat-lampe"):
        print(o, pg.evaluate("n=>fetch('/__triche/rpc/buy_item',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({p_item:n})}).then(r=>r.text())", o)[:90])
    c.close()
    def scene(nom, w, h):
        c, pg = page(390, 844); pg.set_default_timeout(8000)
        pg.add_style_tag(content="main{padding:0!important;max-width:none!important}[class*=_stage_]{border:0!important;border-radius:0!important;outline:0!important;box-shadow:none!important}")
        pg.get_by_role("button", name=re.compile("Agrandir")).first.evaluate("b=>b.click()"); pg.set_viewport_size({"width": w, "height": h}); pg.wait_for_timeout(6500)
        pg.add_style_tag(content=NU); pg.wait_for_timeout(300)
        Image.open(io.BytesIO(pg.locator("canvas").first.screenshot())).convert("RGB").save(ici / f"{nom}.webp", quality=88); print(nom, flush=True); c.close()
    c, pg = page(390, 844); pg.wait_for_timeout(5000)
    pg.add_style_tag(content="#triche,[class*=_layer_]{display:none!important}"); pg.wait_for_timeout(300)
    Image.open(io.BytesIO(pg.screenshot())).convert("RGB").save(ici / "actuel.webp", quality=88); c.close()
    for t in (("moi-plein", 390, 844), ("moi-carre", 390, 470)): scene(*t)
    c, pg = page(390, 844); print(agir(pg, "animal", "renard-roux")[:90]); agir(pg, "age", 170); c.close()
    for t in (("lui-large", 390, 240), ("lui-carre", 390, 430)): scene(*t)
    c, pg = page(390, 844); agir(pg, "animal", "chat-gris"); agir(pg, "age", 400); c.close()
    b.close()
