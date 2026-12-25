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

    pg = page(1366, 768, "?demo=1"); photo(pg, "tous", True); bouton = lambda nom: pg.get_by_role("button", name=nom)
    qui, bloc = pg.locator("nav button"), lambda titre: pg.locator("section").filter(has=pg.get_by_role("heading", name=titre, exact=True))
    gros = pg.locator("section h2").first
    verifie("ce qui plaît le plus se lit sans défiler", gros.is_visible() and gros.bounding_box()["y"] < 500 and pg.locator("ol li").first.is_visible())
    verifie("l'exemple dit qu'il est inventé", pg.get_by_text("sont inventés").is_visible())
    verifie("trois blocs, pas un de plus", pg.locator("section").count() == 3 and bloc("Qui fait quoi").is_visible() and bloc("Où ça bloque").is_visible(), pg.locator("section").count())
    verifie("les leçons sont au second plan", pg.get_by_text("Dans les leçons").count() == 0 and "leçon" not in bloc("Où ça bloque").inner_text().lower())
    verifie("chacun : ce qu'il aime, ce qu'il laisse", bloc("Qui fait quoi").get_by_text("Aime surtout").count() == 3 and bloc("Qui fait quoi").get_by_text("Laisse de côté").count() == 3)
    bloc("Où ça bloque").locator("li button").last.click(); pg.wait_for_timeout(350); photo(pg, "fiche")
    verifie("un blocage montre les visites en cause", pg.locator("dialog[open] button[aria-expanded]").count() >= 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200); verifie("Échap referme", pg.locator("dialog").count() == 0)
    bloc("Qui fait quoi").locator("li button").nth(1).click(); pg.wait_for_timeout(300); nom = qui.nth(2).inner_text()
    verifie("toucher une personne la suit, et l'adresse la garde", qui.nth(2).get_attribute("aria-pressed") == "true" and "qui=demo-" in pg.url and nom in pg.locator("section").first.inner_text(), pg.url)
    pg.reload(); pg.locator("nav").wait_for(); pg.wait_for_timeout(400); verifie("rechargée : la même personne", qui.nth(2).get_attribute("aria-pressed") == "true"); photo(pg, "personne", True)
    verifie("ce qui ne prend pas, avec une piste", bloc("Ce qui ne prend pas").locator("li").count() >= 1 and "Jamais ouvert" in bloc("Ce qui ne prend pas").inner_text())
    visites = bloc("Ses dernières visites"); visites.locator("button[aria-expanded]").first.click(); verifie("une visite se lit pas à pas", visites.get_by_text("Quitte Capy").is_visible()); photo(pg, "visite", True)
    bouton("Toutes").click(); pg.wait_for_timeout(300); verifie("toutes ses visites", pg.locator("dialog[open] button[aria-expanded]").count() > 3); bouton("Fermer").click(); pg.wait_for_timeout(200)
    bouton("Masquer").click(); pg.wait_for_timeout(300); verifie("masquer un compte", qui.count() == 3 and pg.get_by_text("Un compte masqué").is_visible())
    bouton("Réafficher").click(); verifie("le réafficher", qui.count() == 4)
    bouton("30 jours").click(); pg.wait_for_timeout(300); verifie("30 jours", "jours=30" in pg.url)
    bouton("Plus de détails").click(); pg.wait_for_timeout(400); photo(pg, "details", True)
    verifie("le reste, seulement si on le demande", pg.locator("#lecons").count() == 1 and pg.locator("#chemins").count() == 1)
    jour = pg.locator("button[aria-label*='visite']:not([disabled])[aria-label*='décembre']").last; jour.scroll_into_view_if_needed(); jour.hover()
    verifie("la bulle du jour", pg.locator("[role=status]").inner_text().count("min") >= 1)
    jour.click(); pg.wait_for_timeout(300); verifie("toucher un jour : ses visites seulement", pg.locator("dialog[open] h3").count() == 1); bouton("Fermer").click(); pg.wait_for_timeout(200)
    pg.locator("#chemins ul button").first.click(); pg.wait_for_timeout(200); verifie("les chemins suivent le fil", pg.locator("#chemins select").input_value() != "home")
    pg.locator("#lecons button[aria-label^='Arrêt']").first.click(); pg.wait_for_timeout(300); verifie("un point de leçon ouvre sa visite", pg.locator("dialog[open] [aria-expanded]").count() >= 1); bouton("Fermer").click(); pg.wait_for_timeout(200)
    bouton("Voir le tableau").click(); verifie("le tableau des jours", pg.locator("table tbody tr").count() > 5)
    for nom, l, h, q in [("90 jours", 1440, 900, "?demo=1&jours=90"), ("tablette", 1024, 768, "?demo=1&jours=30"), ("telephone", 390, 844, "?demo=1"), ("telephone, une personne", 390, 844, "?demo=1&qui=demo-c")]:
        x = page(l, h, q); x.get_by_role("button", name="Plus de détails").click(); x.wait_for_timeout(300); r = x.evaluate("""() => ({ large: document.documentElement.scrollWidth - innerWidth,
          coupes: [...document.querySelectorAll('main *, section *, nav b')].filter(e => e.children.length === 0 && e.textContent.trim() && !e.closest('label, svg, #lecons button') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent).slice(0, 5) })""")
        verifie(f"{nom} : rien ne dépasse", r["large"] <= 0 and not r["coupes"], r); photo(x, nom.replace(" ", ""), True); x.close()
    verifie("sans JSON, les données sont refusées", pg.request.get(f"http://127.0.0.1:{a.port}/__usage").status == 405)
    verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
