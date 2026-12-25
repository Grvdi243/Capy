# Contrôle à l'écran des envies de l'animal (js/envies.js) : chasse, course folle, flânerie, bonjour, invitation.
# Ouvre l'aperçu des lieux au format téléphone, lance l'envie, relève ce que fait l'animal 5 fois par seconde
# et vérifie qu'elle a bien lieu, qu'elle se termine et que rien ne traverse un meuble.
#   python tools/envies_check.py --envie hunt --lieu chien [--toucher] [--sans-proie] [--moteur webkit] [--capture a.png]
# Le serveur des aperçus doit tourner : npx vite --config tools/vite-apercu.config.mjs --port 5247 --host 127.0.0.1
import argparse, math, sys, time
sys.stdout.reconfigure(encoding="utf-8")
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

ap = argparse.ArgumentParser()
ap.add_argument("--envie", default="hunt", choices=["hunt", "zoom", "explore", "greet", "offer"])
ap.add_argument("--lieu", default="chien", choices=["chien", "chat", "capybara"])
ap.add_argument("--moteur", default="chromium", choices=["chromium", "webkit"])
ap.add_argument("--toucher", action="store_true", help="touche l'animal à mi-parcours : il doit s'arrêter pour nous")
ap.add_argument("--sans-proie", action="store_true", help="la proie disparaît en pleine chasse : elle doit s'arrêter en 1 s")
ap.add_argument("--meuble", default="", help="déco posée dans la pièce (id du catalogue, ex. chien-niche-rouge)")
ap.add_argument("--nuit", action="store_true", help="de nuit (sinon de jour, quelle que soit l'heure)")
ap.add_argument("--capture", default="", help="image prise au milieu de l'envie")
ap.add_argument("--url", default="http://127.0.0.1:5247/Capy/design/apercu-lieux.html")
ap.add_argument("--duree", type=float, default=30)
a = ap.parse_args()

# ce qu'on attend : déplacement minimal (unités), et l'activité qui montre que l'envie est finie
ATTENDU = {"hunt": 1.0, "zoom": 5.0, "explore": 0.0, "greet": 0.0, "offer": 0.5}
erreurs = []

def dans_un_meuble(x, z, solides):
    for s in solides:
        c, n = math.cos(-s["rot"]), math.sin(-s["rot"])
        dx, dz = x - s["x"], z - s["z"]
        lx, lz = dx * c + dz * n, dz * c - dx * n
        if abs(lx) < s["hx"] - 0.08 and abs(lz) < s["hz"] - 0.08:
            return True
    return False

with sync_playwright() as p:
    if a.moteur == "webkit":
        browser = p.webkit.launch()
    else:
        browser = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    page.on("console", lambda m: erreurs.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)  # (une icône absente de l'aperçu)
    page.on("pageerror", lambda e: erreurs.append(str(e)))
    url = f"{a.url}?grand={a.lieu}&chez=1&jouets=1&nuit={int(a.nuit)}" + (f"&maison={a.meuble}" if a.meuble else "")
    page.goto(url)
    page.wait_for_function("window.scenes?.big?.inspect().x != null", timeout=90000)
    page.evaluate("__scene.renderer.domElement.scrollIntoView({ block: 'center' })")  # le cadre agrandi, sous les trois petits
    page.wait_for_timeout(600 if a.envie == "greet" else 2500)  # la pièce apparaît, le bonjour de l'ouverture part
    voir = lambda: page.evaluate("(() => { const i = scenes.big.inspect(); return { act: i.act, envie: i.envie, phase: i.phase, how: i.how, x: i.x, z: i.z, proie: i.proie, solides: i.solides } })()")
    if a.envie == "greet":
        # le bonjour spontané de l'ouverture doit avoir eu lieu, puis ne pas repartir
        vu = False
        if a.capture: page.evaluate_handle("__scene.renderer.domElement").as_element().screenshot(path=a.capture)
        for _ in range(40):
            v = voir()
            vu = vu or v["envie"] == "greet"
            if vu and v["envie"] != "greet": break
            page.wait_for_timeout(200)
        if not vu: sys.exit("ÉCHEC : pas de bonjour à l'ouverture")
    else:
        # attendre que le bonjour soit passé et que la proie soit là (la plume du salon va et vient)
        lance = False
        for _ in range(150):
            v = voir()
            if page.evaluate("(() => { const i = scenes.big.inspect(); return i.away || Boolean(i.trip) })()"):
                page.evaluate("scenes.big.call()")  # parti se promener : on le rappelle
            elif v["envie"] != "greet" and v["act"] != "attention":
                lance = page.evaluate(f"scenes.big.envie('{a.envie}')")
                if lance: break
            page.wait_for_timeout(200)
        if not lance: sys.exit(f"ÉCHEC : envie('{a.envie}') refusée pendant 30 s ({voir()['act']})")
    releves, debut, fini, touche, sans = [], time.time(), False, False, None
    vus = set()
    if a.envie == "greet":  # déjà vu à l'ouverture ; pendant 6 s encore, il ne doit pas repartir
        vus, fini, a.duree = {"greet"}, True, 6
        print("bonjour vu à l'ouverture")
    while time.time() - debut < a.duree:
        v = voir()
        releves.append(v)
        if a.envie == "greet" and v["envie"] == "greet": sys.exit("ÉCHEC : un deuxième bonjour")
        vus.add(v["envie"])
        age = time.time() - debut
        if a.capture and len(releves) in (4, 10, 18):  # trois moments, le cadre agrandi seulement
            page.evaluate_handle("__scene.renderer.domElement").as_element().screenshot(path=a.capture.replace(".png", f"-{len(releves)}.png"))
        if a.toucher and not touche and age > 1.2 and v["envie"] == a.envie:
            box = page.evaluate("(() => { const s = __scene, v = s.animal().position.clone(); v.y += 0.35; v.project(s.camera); const r = s.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height } })()")
            page.mouse.move(box["x"], box["y"]); page.mouse.down(); page.wait_for_timeout(120)
            apres = voir(); page.mouse.up()
            touche = True
            if apres["act"] != "attention": sys.exit(f"ÉCHEC : touché en pleine envie, il fait « {apres['act']} » au lieu de s'arrêter pour nous")
            print("touché : il s'arrête pour nous"); fini = True; break
        if a.sans_proie and sans is None and age > 1.0 and v["envie"] == "hunt":
            page.evaluate("scenes.big.cacheProie()")
            sans = time.time()
        if sans and v["envie"] != "hunt":
            print(f"proie partie : chasse finie en {time.time() - sans:.1f} s"); fini = True; break
        if sans and time.time() - sans > 1.2: sys.exit("ÉCHEC : la proie est partie mais il chasse encore")
        if not a.toucher and not a.sans_proie and len(releves) > 3 and v["envie"] is None and a.envie in vus:
            if a.envie == "offer" and "offer" not in [r["act"] for r in releves]: pass
            else: fini = True; break
        page.wait_for_timeout(200)
    chemin = sum(math.hypot(b["x"] - c["x"], b["z"] - c["z"]) for b, c in zip(releves, releves[1:]))
    dedans = [r for r in releves if dans_un_meuble(r["x"], r["z"], r["solides"])]
    suite = []
    for r in releves:
        nom = f"{r['act']}{'/' + r['phase'] if r['phase'] else ''}{'/' + r['how'] if r['how'] else ''}"
        if not suite or suite[-1] != nom: suite.append(nom)
    print(f"{a.envie} · {a.lieu} · {a.moteur} : {' → '.join(suite)} ; {chemin:.1f} unités en {time.time() - debut:.1f} s")
    if a.envie not in vus: sys.exit("ÉCHEC : l'envie n'a jamais été vue")
    if not fini: sys.exit(f"ÉCHEC : pas finie après {a.duree} s")
    if not a.toucher and not a.sans_proie and chemin < ATTENDU[a.envie]: sys.exit(f"ÉCHEC : il n'a parcouru que {chemin:.1f} unités")
    if dedans: sys.exit(f"ÉCHEC : {len(dedans)} relevés à l'intérieur d'un meuble")
    if erreurs: sys.exit("ÉCHEC : erreurs de console\n" + "\n".join(erreurs[:5]))
    browser.close()
print("OK")
