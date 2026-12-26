# Les gestes de l'accueil, faits pour de vrai dans l'app (partie de test) : soigner, régler les trois urgences, ouvrir une
# lettre par terre, nourrir, caresser, Aménager, Appeler, un coup de folie, un défi qui arrive (la vue glisse sans saut).
#   npx vite --config design/accueil/essai.config.mjs [--port 5291], puis :
#   python tools/accueil_gestes.py [--gestes soin,rideau] [--ecran petit] [--moteur webkit] [--captures <dossier>] [--port 5291]
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
from vue_posee import vue_posee

sys.stdout.reconfigure(encoding="utf-8")
ECRANS = {"grand": (390, 844), "petit": (375, 667), "couche": (844, 390)}
GESTES = ["soin", "rideau", "averse", "guepes", "lettre", "nourrir", "caresse", "amenager", "appeler", "folie", "defi"]
ap = argparse.ArgumentParser()
ap.add_argument("--gestes", default=",".join(GESTES)); ap.add_argument("--ecran", choices=list(ECRANS), default="petit")
ap.add_argument("--moteur", choices=["chromium", "webkit"], default="chromium"); ap.add_argument("--captures"); ap.add_argument("--port", default="5290")
a = ap.parse_args()
APP, (W, H) = f"http://127.0.0.1:{a.port}", ECRANS[a.ecran]
# Où sont, dans la page, les objets de ce nom ; dessus : ce que le doigt touche vraiment à cet endroit
OU = """nom => { const c = document.querySelector('main canvas'), r = c.getBoundingClientRect(), cam = __scene.camera, la = [];
  __scene.scene.traverse(o => { if (o.name !== nom) return; const v = o.position.clone(); o.parent.updateWorldMatrix(true, false); o.parent.localToWorld(v); if (nom === 'palmier') v.y += 1; if (nom === 'coussin') v.y += .15; v.project(cam);
    const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height; la.push({ x, y, dessus: document.elementFromPoint(x, y) === c }) }); return la }"""
fautes = []
def vaut(quoi, vrai, plus=""):
    print("ok   " if vrai else "FAUTE", quoi, plus if not vrai else "")
    if not vrai: fautes.append(quoi)

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True)
    c.add_init_script("""localStorage.triche_heure = 'jour'; sessionStorage.name_later = 1; localStorage.notify = '0';
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""")
    pg = c.new_page(); pg.set_default_timeout(15000); pg.on("pageerror", lambda e: fautes.append(f"erreur : {e}"))
    post = lambda quoi, v=None: c.request.post(f"{APP}/__triche/{quoi}", data={"valeur": v}).json()
    triche = lambda nom, v=None: post(f"agir/{nom}", v)
    etat = lambda: c.request.post(f"{APP}/__triche/rpc/get_state", data={}).json()
    ou = lambda nom: pg.evaluate(OU, nom)
    voir = lambda js: pg.evaluate(js)
    def photo(nom):
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"geste-{a.ecran}-{nom}{'-webkit' if a.moteur == 'webkit' else ''}.png"))
    def jusqua(js, ms=12000):
        try: pg.wait_for_function(js, timeout=ms); return True
        except Exception: return False
    def serveur(vrai, essais=24):
        for _ in range(essais):
            if vrai(etat()): return True
            pg.wait_for_timeout(500)
        return False
    def glisse(de, vers):
        pg.mouse.move(de["x"], de["y"]); pg.mouse.down()
        for i in range(1, 13): pg.mouse.move(de["x"] + (vers["x"] - de["x"]) * i / 12, de["y"] + (vers["y"] - de["y"]) * i / 12); pg.wait_for_timeout(25)
        pg.mouse.up()
    def ouvre(*triches, look="chat-gris"):
        triche("recommencer"); triche("lecons", 3); triche("age", 400)
        if look != "chat-gris": triche("animal", look)
        for t, v in (("jauge", {"nom": "ventre", "valeur": 60}), ("jauge", {"nom": "amour", "valeur": 60}), *triches): triche(t, v)
        pg.goto(f"{APP}/Capy/"); pg.locator("main [class*=_socle_]").wait_for(timeout=60000)
        jusqua("window.__scene?.animal()", 60000); vue_posee(pg); pg.wait_for_timeout(1200)
    bouton = lambda nom: pg.get_by_role("button", name=nom).first

    for g in a.gestes.split(","):
        print("--", g)
        if g == "soin":
            ouvre(("fievre", None)); vaut("le flacon et le rond sont là", jusqua("__scene.inspect().cure"))
            m = voir("__scene.inspect().cure"); photo(g)
            vaut("le flacon se touche", voir(f"document.elementFromPoint({m['tool']['x']}, {m['tool']['y']})?.tagName === 'CANVAS'"), m)
            glisse(m["tool"], voir("__scene.inspect().cure.ring")); vaut("il est guéri", serveur(lambda s: not s["my_pet"]["sick"]))
        elif g in ("rideau", "averse", "guepes"):
            ouvre(("urgence", None), look={"rideau": "chat-gris", "averse": "caneton", "guepes": "renard-roux"}[g]); photo(g)
            if g == "rideau":
                o = ou("coussin"); vaut("le coussin se touche", len(o) == 1 and o[0]["dessus"], o)
                vers = voir("(() => { const v = __scene.animal().position.clone(); v.set(1.03, 0, v.z + 1.25); v.project(__scene.camera); const r = document.querySelector('main canvas').getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height } })()")
                glisse(o[0], vers)
            elif g == "averse":
                o = ou("palmier"); vaut("le palmier se touche", len(o) == 1 and o[0]["dessus"], o); pg.mouse.click(o[0]["x"], o[0]["y"])
            else:
                for _ in range(60):
                    la = [o for o in ou("guepe") if o["dessus"]]
                    if la: pg.mouse.click(la[0]["x"], la[0]["y"])
                    pg.wait_for_timeout(120)
                    if not etat()["event"]: break
            vaut("l'urgence est réglée", serveur(lambda s: not s["event"]))
            vaut("le bandeau s'en va, les boutons reviennent", jusqua("!document.querySelector('main [class*=_bandeau_]') && document.querySelector('main [class*=_cotes_]')"))
        elif g == "lettre":
            ouvre(("lettre", None)); jusqua("!!document.querySelector('main canvas')"); pg.wait_for_timeout(5000)
            o = [x for x in ou("avion") if x["dessus"]]; photo(g); vaut("l'avion est par terre, on peut le toucher", len(o) == 1, ou("avion"))
            if o: pg.mouse.click(o[0]["x"], o[0]["y"])
            vaut("la lettre s'ouvre", serveur(lambda s: not s["social"]["letters"])); pg.wait_for_timeout(1500); photo("lettre-ouverte")
        elif g == "nourrir":
            ouvre(); avant = etat()["my_pet"]["hunger"]; bouton("Nourrir").click(); vaut("il a mangé", serveur(lambda s: s["my_pet"]["hunger"] > avant + 15))
            pg.wait_for_timeout(2500); photo(g)
        elif g == "caresse":
            ouvre(); avant = etat()["my_pet"]["love"]
            for _ in range(5): # il se promène : on vise là où il est maintenant
                t = voir("(() => { const v = __scene.animal().position.clone(); v.y += .8; v.project(__scene.camera); const r = document.querySelector('main canvas').getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height } })()")
                pg.mouse.move(t["x"], t["y"]); pg.mouse.down()
                for i in range(24): pg.mouse.move(t["x"] + (14 if i % 2 else -14), t["y"]); pg.wait_for_timeout(60)
                if etat()["my_pet"]["love"] > avant + 10: break
                pg.mouse.up(); pg.wait_for_timeout(700)
            photo(g); pg.mouse.up(); vaut("il a reçu de l'amour", serveur(lambda s: s["my_pet"]["love"] > avant + 10))
        elif g == "amenager":
            ouvre(("toutAvoir", None)); pg.evaluate("fetch('/__triche/rpc/use_item', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ p_item: 'chat-gris-fauteuil-club', p_on: true }) })"); pg.wait_for_timeout(500); pg.reload()
            pg.locator("[class*=_coinsBtn_]").wait_for(timeout=60000); jusqua("window.__scene?.animal()", 60000); pg.wait_for_timeout(2500); pg.locator("[class*=_coinsBtn_]").click(); pg.get_by_role("tab", name="Maison").click(); photo("boutique-maison"); bouton("Aménager").click(); bouton("Terminé").wait_for()
            vaut("la barre d'outils", bouton("Terminé").is_visible()); pg.wait_for_timeout(2000); photo(g)
            vaut("la leçon est rangée", pg.locator("main [class*=_socle_]").count() == 0); bouton("Terminé").click(); vaut("retour à l'accueil", jusqua("document.querySelector('main [class*=_socle_]')"))
        elif g == "appeler":
            ouvre(); vide = {"x": W * .16, "y": H * .42}
            for _ in range(8): # on pousse la pièce jusqu'à ne plus voir l'animal
                glisse(vide, {"x": vide["x"] + W * .6, "y": vide["y"]}); pg.wait_for_timeout(150)
                if voir("__scene.inspect().canCall"): break
            la = jusqua("[...document.querySelectorAll('main button')].some(b => b.textContent.includes('Appeler'))", 3000); vaut("Appeler apparaît", la); photo(g)
            if la: bouton("Appeler").click(); vaut("la vue le retrouve", jusqua("!__scene.inspect().canCall"))
        elif g == "folie":
            ouvre(); vaut("il commence", jusqua("(window.__essai = (window.__essai ?? 0) + 1) % 20 === 1 && __scene.folie('ovni'); __scene.voir().act === 'folie'", 25000)); pg.wait_for_timeout(4500); photo(g)
            vaut("la leçon reste utilisable", voir("(() => { const r = document.querySelector('main button[class*=_lesson_]').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[class*=_lesson_]') })()"))
        elif g == "defi":
            ouvre(); triche("defi")
            pg.evaluate("""() => { window.__vue = []; const tic = () => { __vue.push(__scene.camera.view?.offsetY ?? 0); requestAnimationFrame(tic) }; tic(); document.dispatchEvent(new Event('visibilitychange')) }""")
            vaut("le bandeau arrive", jusqua("document.querySelector('main [class*=_bandeau_]')")); pg.wait_for_timeout(1500); photo(g)
            v = voir("__vue"); saut, total = max(abs(y - x) for x, y in zip(v, v[1:])), abs(v[-1] - v[0])
            vaut("la vue glisse sans saut", a.ecran == "couche" or (total > 15 and saut < total * .6), f"total {total:.0f} px, plus grand pas {saut:.0f} px")
            bouton("Voir").click(); vaut("la page Duels", jusqua("document.querySelector('main')?.textContent.includes('La Bombe')"))
    triche("recommencer"); b.close()
sys.exit(f"{len(fautes)} faute(s) : {fautes}" if fautes else 0)
