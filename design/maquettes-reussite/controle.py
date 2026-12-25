# Joue une maquette de bout en bout et la photographie : python controle.py <id> <dossier> [--moteur webkit] [--ecran 390x664] [--url …]
# Une erreur est faite exprès (« soy / estoy »), puis refaite à la fin jusqu'au sans-faute.
import argparse, sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("id"); ap.add_argument("dossier"); ap.add_argument("--moteur", default="webkit"); ap.add_argument("--ecran", default="390x844")
ap.add_argument("--url", default="http://127.0.0.1:5313/Capy/design/maquettes-reussite/index.html"); a = ap.parse_args()
W, H = map(int, a.ecran.split("x")); BON = {"Je suis à la maison", "enfermo", "Où es-tu ?", "Soy", "Muy bien, ¿y tú?"}; n = 0; defauts = []
nu = lambda t: t.replace("\u00a0", " ").strip()
with sync_playwright() as p:
    b = getattr(p, a.moteur).launch(); pg = b.new_context(viewport={"width": W, "height": H}, has_touch=True, device_scale_factor=1).new_page()
    pg.on("pageerror", lambda e: defauts.append(f"erreur : {e}")); pg.on("console", lambda m: m.type == "error" and defauts.append(f"console : {m.text[:200]}"))
    def photo(nom):
        global n; n += 1; pg.screenshot(path=f"{a.dossier}/{a.id}-{H}-{n:02d}-{nom}.png")
        d = pg.evaluate("""() => { const e = document.getElementById('ecran').getBoundingClientRect(), z = document.querySelector('.zone')?.getBoundingClientRect(); return [...document.querySelectorAll('.zone > *, .zone button')].filter(x => { const r = x.getBoundingClientRect(); return r.height && !x.disabled && (r.bottom > e.bottom + 1 || r.top < z.top - 2 || r.left < e.left - 1 || r.right > e.right + 1) }).map(x => (x.className || x.tagName) + ' ' + x.textContent.slice(0, 30)) }""")
        if d: defauts.append(f"{nom} : dépasse {d[:4]}")
    pg.goto(a.url); pg.wait_for_function("!!window.ouvre"); pg.evaluate("i => { ouvre(i, 'accueil') }", a.id)
    pg.locator(".zone .grand").wait_for(); pg.wait_for_timeout(700); photo("bonjour"); pg.locator(".zone .grand").click()
    for i in range(4):
        pg.locator(".zone .choix button:enabled").nth(1).wait_for(); pg.wait_for_timeout(420)
        if i in (0, 3): photo(f"question{i + 1}")
        pg.locator(".zone .choix button").nth([0, 1, 1, 2][i]).click()
        if i == 1: pg.wait_for_timeout(900); photo("note")
        pg.wait_for_function("i => document.querySelectorAll('.zone .notes li').length > i || document.querySelector('.plan')", arg=i); pg.wait_for_function("i => document.querySelector('.plan') || [...document.querySelectorAll('.zone .choix button')].some(b => !b.disabled)", arg=i)
    pg.locator(".plan").wait_for(); pg.wait_for_timeout(1300); photo("plan"); pg.locator(".zone .grand").click()
    def joue(erreur):
        t = nu(pg.locator(".carte").inner_text()); mots = pg.locator(".zone .reserve")
        if mots.count():
            photo("mots")
            for m in ["La", "comida", "está", "rica"]: pg.locator(f".reserve .mot >> text=/^{m}$/").click(); pg.wait_for_timeout(60)
            pg.locator(".zone .grand").click(); return
        c = pg.locator(".zone .choix button"); x = [nu(v) for v in c.all_inner_texts()]
        if erreur and "Soy" in x: c.nth(x.index("Estoy")).click(); pg.wait_for_timeout(350); photo("erreur")
        c.nth(next(i for i, v in enumerate(x) if v in BON)).click()
    for i in range(6):
        pg.locator(".carte").wait_for(timeout=12000); pg.wait_for_function("!document.querySelector('.zone [data-etat=juste]') && document.querySelectorAll('.carte').length === 1", timeout=12000); pg.wait_for_timeout(560)
        if i in (0, 1): photo(f"exercice{i + 1}")
        joue(True)
        if i == 1: pg.wait_for_timeout(1700); photo("dialogue")
        if i in (0, 2):
            for k in range(4): pg.wait_for_timeout(130); photo(f"juste{i + 1}-{k}")
    pg.wait_for_function("document.querySelector('#ecran').dataset.phase === 'fete'", timeout=12000)
    for k in range(6): pg.wait_for_timeout(560); photo(f"fete{k}")
    pg.locator(".fin").wait_for(timeout=12000); pg.wait_for_timeout(1900); photo("mieux"); print(nu(pg.locator(".fin").inner_text()).replace("\n", " | "), "| bourse", pg.locator(".bourse b").inner_text())
    pg.locator(".fin .grand").click(); pg.locator(".carte").wait_for(); pg.wait_for_timeout(560); joue(False)
    pg.wait_for_function("document.querySelector('#ecran').dataset.phase === 'fete'", timeout=12000); pg.wait_for_timeout(3300); photo("parfait"); pg.wait_for_timeout(900); photo("parfait2")
    pg.locator(".fin").wait_for(timeout=12000); pg.wait_for_timeout(900); photo("sans-faute"); print(nu(pg.locator(".fin h2").inner_text()))
    pg.locator("#quitter").click(); pg.wait_for_timeout(200)
    if not pg.locator("#galerie").is_visible(): defauts.append("on ne revient pas au choix")
    b.close()
print("\n".join("DEFAUT " + d for d in dict.fromkeys(defauts)) or "aucun défaut"); sys.exit(bool(defauts))
