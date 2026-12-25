# Le tableau de bord d'usage, essayé pour de vrai sur l'exemple : npm run usage, puis python tools/usage/essai.py [--captures <dossier>]
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("--port", default="5190"); ap.add_argument("--captures"); a = ap.parse_args()
URL, fautes = f"http://127.0.0.1:{a.port}/Capy/tools/usage/", 0
def verifie(nom, ok, detail=""):
    global fautes
    fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else detail)

with sync_playwright() as p:
    b = p.chromium.launch(); erreurs = []
    def page(l, h, q):
        pg = b.new_page(viewport={"width": l, "height": h}, locale="fr-FR"); pg.set_default_timeout(8000)
        pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.on("console", lambda m: erreurs.append(m.text) if m.type == "error" else None)
        pg.goto(URL + q); pg.locator("nav").wait_for(timeout=20000); pg.wait_for_timeout(600); return pg
    def photo(pg, nom, entiere=False):
        if a.captures: pg.wait_for_timeout(500); pg.screenshot(path=str(pathlib.Path(a.captures) / f"usage-{nom}.png"), full_page=entiere)

    pg = page(1440, 900, "?demo=1"); photo(pg, "haut")
    gens = pg.locator("nav button[aria-pressed]"); verifie("la réponse se lit sans rien toucher", pg.locator("nav + div p").first.is_visible())
    verifie("l'exemple dit qu'il est inventé", pg.get_by_text("sont inventés").is_visible())
    total = pg.locator("dd").first.inner_text(); gens.nth(1).click(); pg.wait_for_timeout(300)
    verifie("toucher une personne filtre la page, et l'adresse la garde", pg.locator("dd").first.inner_text() != total and "qui=demo-" in pg.url, pg.url)
    pg.reload(); pg.locator("nav").wait_for(); verifie("rechargée : la même personne", gens.nth(1).get_attribute("aria-pressed") == "true"); photo(pg, "personne", True)
    gens.nth(1).click(); pg.get_by_role("button", name="30 jours").click(); pg.wait_for_timeout(300); verifie("30 jours", "jours=30" in pg.url)
    jour = pg.locator("button[aria-label*='visite']:not([disabled])[aria-label*='décembre']").last; jour.scroll_into_view_if_needed(); jour.hover(); photo(pg, "jour")
    verifie("la bulle du jour", pg.locator("[role=status]").inner_text().count("min") >= 1)
    jour.click(); pg.wait_for_timeout(900); verifie("toucher un jour : ses visites seulement", pg.locator("#visites h3").count() == 1)
    pg.locator("#visites header button").click(); pg.wait_for_timeout(200); verifie("la croix montre tout", pg.locator("#visites h3").count() > 1)
    pg.locator("#visites button[aria-expanded]").nth(1).click(); verifie("une visite se lit pas à pas", pg.get_by_text("Quitte Capy").last.is_visible()); photo(pg, "visite")
    pg.locator("#chemins ul button").first.click(); pg.wait_for_timeout(200); verifie("les chemins suivent le fil", pg.locator("#chemins select").input_value() != "home"); photo(pg, "chemins")
    pg.locator("#lecons button[aria-label^='Arrêt']").first.click(); pg.wait_for_timeout(900); verifie("un point de leçon ouvre sa visite", pg.locator("#visites [aria-expanded=true]").count() == 1)
    pg.get_by_role("button", name="Voir le tableau").click(); verifie("le tableau des jours", pg.locator("table tbody tr").count() > 5)
    for i in range(pg.locator("section ul button:has(svg + span + svg)").count()): pg.locator("section ul button:has(svg + span + svg)").nth(i).click(); pg.wait_for_timeout(200)
    pg.locator("nav > div").first.hover(); pg.get_by_role("button", name="Masquer").first.click(); pg.wait_for_timeout(200); verifie("masquer un compte", gens.count() == 3 and pg.get_by_text("Un compte masqué").is_visible())
    pg.get_by_role("button", name="Réafficher").click(); verifie("le réafficher", gens.count() == 4)
    for nom, l, h, q in [("90 jours", 1440, 900, "?demo=1&jours=90"), ("tablette", 1024, 768, "?demo=1&jours=30"), ("telephone", 390, 844, "?demo=1")]:
        x = page(l, h, q); r = x.evaluate("""() => ({ large: document.documentElement.scrollWidth - innerWidth,
          coupes: [...document.querySelectorAll('main *, section *, nav b')].filter(e => e.children.length === 0 && e.textContent.trim() && !e.closest('label, #lecons button') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent).slice(0, 5) })""")
        verifie(f"{nom} : rien ne dépasse", r["large"] <= 0 and not r["coupes"], r); photo(x, nom.replace(" ", ""), True); x.close()
    verifie("sans JSON, les données sont refusées", pg.request.get(f"http://127.0.0.1:{a.port}/__usage").status == 405)
    verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
