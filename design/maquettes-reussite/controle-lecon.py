# Joue la démo lecon.html : python controle-lecon.py <dossier> [--depuis 0] [--jusqua 19] [--ecran 390x664] [--moteur webkit] ; deux moitiés à lancer en parallèle
# Une erreur simple (1re question notée du bout joué) et une double (4e) ; photos, débordements, et sous Chromium le silence avant chaque question.
import argparse, re, sys, pathlib
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8"); ICI = pathlib.Path(__file__).parent
ap = argparse.ArgumentParser(); ap.add_argument("dossier"); ap.add_argument("--depuis", type=int, default=0); ap.add_argument("--jusqua", type=int, default=19); ap.add_argument("--ecran", default="390x664"); ap.add_argument("--moteur", default="chromium"); ap.add_argument("--url", default="http://127.0.0.1:5313/Capy/design/maquettes-reussite/lecon.html"); ap.add_argument("--pages", action="store_true", help="choix des animaux et fin seulement"); a = ap.parse_args()
W, H = map(int, a.ecran.split("x")); ECOUTE = re.search(r'ECOUTE = """(.*?)"""', (ICI / "rythme.py").read_text(encoding="utf-8"), re.S).group(1).replace("\\\\", "\\"); defauts = []; n = 0
with sync_playwright() as p:
    b = getattr(p, a.moteur).launch(**({"args": ["--autoplay-policy=no-user-gesture-required"]} if a.moteur == "chromium" else {})); pg = b.new_context(viewport={"width": W, "height": H}, has_touch=True).new_page(); pg.set_default_timeout(9000)
    pg.on("pageerror", lambda e: defauts.append(f"erreur : {e}")); pg.on("console", lambda m: m.type == "error" and defauts.append(f"console : {m.text[:200]}")); pg.add_init_script(ECOUTE)
    def photo(nom):
        global n; n += 1; pg.screenshot(path=f"{a.dossier}/{a.moteur[0]}{H}-{a.depuis:02d}-{n:02d}-{nom}.png")
        d = pg.evaluate("""() => { const e = document.getElementById('ecran').getBoundingClientRect(), z = document.querySelector('.zone').getBoundingClientRect(); return [...document.querySelectorAll('.zone > *, .zone button')].filter(x => { const r = x.getBoundingClientRect(); return r.height && (r.bottom > e.bottom + 1 || r.top < z.top - 2 || r.left < e.left - 1 || r.right > e.right + 1 || x.scrollWidth > x.clientWidth + 1) }).map(x => (x.className || x.tagName) + ' ' + x.textContent.slice(0, 30)) }""")
        if d and nom not in ('couleur',) and not nom.startswith('fete'): defauts.append(f"{nom} : dépasse {d[:4]}")
    pg.goto(a.url); pg.locator(".zone .grand").wait_for(); pg.wait_for_timeout(700)
    if a.pages:
        photo("choix")
        for k in range(3): pg.locator(".petite").nth(1).click(); pg.wait_for_timeout(560); photo(f"moque{k}-regarde"); pg.wait_for_timeout(420); photo(f"moque{k}-furieux"); pg.wait_for_timeout(700); photo(f"moque{k}-pfff"); pg.wait_for_timeout(1500); pg.locator(".fleche.d").click(); pg.wait_for_timeout(900); photo(f"centre{k}")
        pg.locator("text=Voir la fin").click()
        for k in range(5): pg.wait_for_timeout(1100); photo(f"fete{k}")
        pg.locator(".fin").wait_for(); pg.wait_for_timeout(700); photo("fin"); pg.locator(".fin .grand").click(); pg.locator(".carte").wait_for(); pg.wait_for_timeout(500); photo("refaire"); pg.locator("#quitter").click(); pg.locator(".qui").wait_for()
    else:
        E = pg.evaluate("demo.ETAPES"); pg.evaluate("n => demo.depuis(n)", a.depuis); notees = 0
        for i in range(a.depuis, a.jusqua):
            e = E[i]; pg.wait_for_function("n => __j.filter(x => x.carte && x.carte !== 'la fête' && x.carte !== undefined).length > n", arg=pg.evaluate("window.__vues ?? 0")); pg.evaluate("window.__vues = __j.filter(x => x.carte).length"); pg.wait_for_timeout(650); photo(e["kind"] + str(i))
            if e["kind"] == "new": pg.locator(".zone .grand").click(); continue
            notees += 1; faute = 1 if notees == 1 else 2 if notees == 4 else 0; clique = lambda t: pg.locator(".zone .choix > button", has_text=re.compile("^" + re.escape(t).replace(r"\ ", r"\s") + "$")).click()
            if e["kind"] in ("qcm", "drill"):
                for c in [c for c in e["choices"] if c != e["answer"]][:faute]: clique(c); pg.wait_for_timeout(700); photo("moquerie")
                if faute < 2: clique(e["answer"])
            elif e["kind"] == "tiles":
                for k in range(faute): (pg.locator(".reserve .mot").first.click() if not k else None); pg.locator(".zone .grand").click(); pg.wait_for_timeout(700); photo("moquerie")
                if faute == 1: pg.locator(".ligne .mot").first.click(); pg.wait_for_timeout(260)
                if faute < 2:
                    for m in re.sub("[¿?¡!.,]", "", e["item"]["t"]).split(): pg.locator(".reserve .mot", has_text=re.compile("^" + m + "$", re.I)).first.click(); pg.wait_for_timeout(260)
                    pg.locator(".zone .grand").click()
            else:
                for k, q in enumerate(e["pairs"]): pg.locator(f'[data-g="1"][data-id="{q["id"]}"]').click(); pg.wait_for_timeout(200); pg.locator(f'[data-g="0"][data-id="{q["id"]}"]').click(); pg.wait_for_timeout(500 if k < 4 else 0)
            if faute == 2 and e["kind"] != "pairs": pg.locator(".correction").wait_for(); pg.evaluate("window.__vues = __j.filter(x => x.carte).length"); pg.wait_for_timeout(500); photo("correction"); pg.locator(".zone .grand").click()
            elif notees in (2, 3, 6): pg.wait_for_timeout(200); photo("couleur"); pg.wait_for_timeout(900); photo("coloree")
        if a.jusqua == len(E): pg.locator(".fin").wait_for(timeout=16000)
        else: pg.wait_for_timeout(3500)
        J = pg.evaluate("[...__j]"); K = [k for k, x in enumerate(J) if "carte" in x]
        for d, f in zip(K, K[1:]):
            v = [x for x in J[d:f] if "nom" in x]; s = (J[f]["t"] - max([x["fin"] for x in v], default=-9e9)) / 1000
            if J[d]["carte"] != "undefined" and v and not pg.evaluate("window.__sourd"): print(J[d]["carte"], f"silence {s:.2f} s"); s < .6 and J[d]["carte"] not in ("new",) and J[f]["carte"] != J[d].get("x") and defauts.append(f"{J[d]['carte']} → {J[f]['carte']} : {s:.2f} s après la voix")
    b.close()
print("\n".join("DEFAUT " + d for d in dict.fromkeys(defauts)) or "aucun défaut"); sys.exit(bool(defauts))
