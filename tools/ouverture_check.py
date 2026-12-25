# Contrôle des deux entrées de l'app (Splash.tsx) : vers la connexion, le mot glisse jusqu'à sa place de logo, sans nuage ;
# chez soi, on traverse les nuages.
#   npm run triche -- --port 5410, puis python tools/ouverture_check.py --port 5410 [--captures <dossier>] [--moteur webkit]
#   --cas telephone,sombre,se,couche,ordi,calme,sans-animal,chez (tous par défaut ; plusieurs commandes peuvent tourner en même temps)
import argparse, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

a = argparse.ArgumentParser(); a.add_argument("--port", default="5410"); a.add_argument("--captures"); a.add_argument("--moteur", default="chromium")
a.add_argument("--cas", default="telephone,sombre,se,couche,ordi,calme,sans-animal,chez"); a = a.parse_args(); CAS = a.cas.split(",")
sys.stdout.reconfigure(encoding="utf-8")
URL = f"http://127.0.0.1:{a.port}/Capy/"
# À chaque image : les nuages, l'ouverture, le vrai logo, et le temps depuis la précédente
SUIVI = """(() => { window.__o = []; let avant = performance.now()
  const f = t => { const l = document.querySelector('[data-logo]'), r = l?.getBoundingClientRect()
    window.__o.push({ t, dt: t - avant, page: document.querySelectorAll('main').length, nuages: !!document.querySelector('.nuages'), mot: !!document.querySelector('.splash'),
      glisse: 'glisse' in document.documentElement.dataset, logo: r ? [r.x, r.y, r.height].map(n => Math.round(n * 10) / 10).join() : '' }); avant = t; requestAnimationFrame(f) }
  requestAnimationFrame(f) })()"""
defauts = 0
def dit(ok, texte):
    global defauts
    defauts += not ok
    print("ok    " if ok else "ERREUR", texte)

with sync_playwright() as p:
    b = getattr(p, a.moteur).launch()
    def ouvre(dehors, taille=(390, 844), calme=False, sombre=False):
        c = b.new_context(viewport={"width": taille[0], "height": taille[1]}, device_scale_factor=2, locale="fr-FR",
                          reduced_motion="reduce" if calme else "no-preference", color_scheme="dark" if sombre else "light")
        if dehors: c.add_init_script("localStorage.setItem('triche_deconnecte', '1')")
        c.add_init_script(SUIVI)
        c.add_init_script("addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>#triche{display:none!important}</style>'))")
        page = c.new_page(); page.erreurs = []
        page.on("pageerror", lambda e: page.erreurs.append(str(e)))
        return page
    for nom, taille, sombre in [("telephone", (390, 844), False), ("sombre", (390, 844), True), ("se", (320, 568), False), ("couche", (844, 390), False), ("ordi", (1366, 768), False)]:
        if nom not in CAS: continue
        page = ouvre(True, taille, sombre=sombre); page.goto(URL, wait_until="commit")
        page.locator("input[type=email]").wait_for(timeout=20000)
        page.wait_for_function("window.__o.some(i => i.mot) && !window.__o.at(-1).mot", timeout=20000)
        page.wait_for_timeout(300)
        o = page.evaluate("window.__o"); g = [i for i in o if i["glisse"]]
        dit(not any(i["nuages"] for i in o), f"{nom} : aucun nuage vers la connexion")
        dit(bool(g), f"{nom} : le mot glisse ({round(g[-1]['t'] - g[0]['t']) if g else 0} ms, image la plus lente {round(max(i['dt'] for i in g[1:])) if len(g) > 1 else '?'} ms)")
        dit(len({i["logo"] for i in g}) == 1, f"{nom} : le logo visé ne bouge pas")
        dit(page.evaluate("getComputedStyle(document.querySelector('[data-logo]')).visibility") == "visible", f"{nom} : le vrai logo est là à la fin")
        dit(not page.erreurs, f"{nom} : aucune erreur {page.erreurs or ''}")
        page.locator("input[type=email]").click(timeout=2000)
        if a.captures:
            # la même, à l'heure voulue : horloge arrêtée
            page = ouvre(True, taille, sombre=sombre); page.clock.install(time=0); page.clock.pause_at(1000); page.goto(URL, wait_until="commit")
            for _ in range(600):
                page.clock.run_for(33); page.wait_for_timeout(15)
                if page.evaluate("window.__o?.at(-1)?.glisse"): break
            page.wait_for_timeout(400) # ce que l'horloge n'arrête pas (fondu de l'écran)
            for k in range(9):
                page.screenshot(path=f"{a.captures}/{nom}-{k}.png"); page.clock.run_for(90)
            page.context.close()
    if "calme" in CAS:
        page = ouvre(True, calme=True); page.goto(URL, wait_until="commit"); page.locator("input[type=email]").wait_for(timeout=20000); page.wait_for_timeout(1500)
        o = page.evaluate("window.__o"); dit(not any(i["nuages"] or i["glisse"] for i in o) and not o[-1]["mot"], "mouvements réduits : un simple fondu")
    if "sans-animal" in CAS:
        page = ouvre(False)
        def sans(route):
            r = route.fetch(); route.fulfill(response=r, json={**r.json(), "my_pet": None})
        page.route("**/__triche/rpc/get_state", sans); page.goto(URL, wait_until="commit")
        page.wait_for_function("window.__o?.some(i => i.mot) && !window.__o.at(-1).mot", timeout=20000)
        o = page.evaluate("window.__o"); dit(not any(i["nuages"] or i["glisse"] for i in o), "pas encore d'animal : un simple fondu")
        dit(all(i["page"] == 1 for i in o[-3:]) and not page.erreurs, f"pas encore d'animal : l'écran est là {page.erreurs or ''}")
        if a.captures: page.wait_for_timeout(2500); page.screenshot(path=f"{a.captures}/sans-animal.png")
    if "chez" in CAS:
        page = ouvre(False); page.goto(URL, wait_until="commit")
        page.wait_for_function("window.__o?.some(i => i.nuages) && !window.__o.at(-1).nuages", timeout=20000)
        page.wait_for_timeout(1500)
        o = page.evaluate("window.__o"); dit(not any(i["glisse"] for i in o), "chez soi : on passe par les nuages")
        dit(not page.erreurs, f"chez soi : aucune erreur {page.erreurs or ''}")
        if a.captures: page.screenshot(path=f"{a.captures}/chez-soi.png")
    b.close()
sys.exit(f"{defauts} défaut(s)" if defauts else 0)
