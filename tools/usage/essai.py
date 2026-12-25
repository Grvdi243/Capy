# Le tableau de bord d'usage, essayé pour de vrai sur l'exemple : npm run usage, puis python tools/usage/essai.py [--captures <dossier>]
import argparse, pathlib, re, sys, time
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
    verifie("cinq blocs, pas un de plus", pg.locator("section").count() == 5 and bloc("Où et sur quoi").is_visible() and bloc("À quel moment").is_visible() and bloc("Qui fait quoi").is_visible() and bloc("Où ça bloque").is_visible(), pg.locator("section").count())
    verifie("les leçons sont au second plan", pg.get_by_text("Dans les leçons").count() == 0 and "leçon" not in bloc("Où ça bloque").inner_text().lower())
    verifie("chacun : ce qu'il aime, ce qu'il laisse", bloc("Qui fait quoi").get_by_text("Aime surtout").count() == 3 and bloc("Qui fait quoi").get_by_text("Laisse de côté").count() == 3)
    ou = bloc("Où et sur quoi").inner_text(); gens = bloc("Qui fait quoi").inner_text()
    verifie("où et sur quoi : pays, villes « vers », appareils", all(m in ou for m in ("Belgique", "vers Liège", "Équateur", "iPhone", "14 Pro, 15, 15 Pro ou 16", "Galaxy S24", "Ordinateur")), ou)
    verifie("la dernière visite de chacun : quand, sur quoi, où", len(re.findall(r"dernière .+ à \d{1,2} h \d\d", gens)) == 3 and "vers " in gens and "iPhone" in gens, gens)
    bloc("Où ça bloque").locator("li button").last.click(); pg.wait_for_timeout(350); photo(pg, "fiche")
    verifie("un blocage montre les visites en cause", pg.locator("dialog[open] button[aria-expanded]").count() >= 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200); verifie("Échap referme", pg.locator("dialog").count() == 0)
    bloc("Qui fait quoi").locator("li button").nth(1).click(); pg.wait_for_timeout(300); nom = qui.nth(2).inner_text()
    verifie("toucher une personne la suit, et l'adresse la garde", qui.nth(2).get_attribute("aria-pressed") == "true" and "qui=demo-" in pg.url and nom in pg.locator("section").first.inner_text(), pg.url)
    pg.reload(); pg.locator("nav").wait_for(); pg.wait_for_timeout(400); verifie("rechargée : la même personne", qui.nth(2).get_attribute("aria-pressed") == "true"); photo(pg, "personne", True)
    verifie("ce qui ne prend pas, avec une piste", bloc("Ce qui ne prend pas").locator("li").count() >= 1 and "Jamais ouvert" in bloc("Ce qui ne prend pas").inner_text())
    visites = bloc("Ses dernières visites"); visites.locator("button[aria-expanded]").first.click(); verifie("une visite se lit pas à pas", visites.get_by_text("Quitte Capy").is_visible()); photo(pg, "visite", True)
    bouton("Toutes").click(); pg.wait_for_timeout(300); verifie("toutes ses visites", pg.locator("dialog[open] button[aria-expanded]").count() > 3); bouton("Fermer").click(); pg.wait_for_timeout(200)
    bouton("Masquer").click(); pg.wait_for_timeout(300); verifie("masquer un compte", qui.count() == 4 and pg.get_by_text("Un compte masqué").is_visible())
    bouton("Réafficher").click(); verifie("le réafficher", qui.count() == 5)
    bouton("30 jours").click(); pg.wait_for_timeout(300); verifie("30 jours", "jours=30" in pg.url)
    bouton("Plus de détails").click(); pg.wait_for_timeout(400); photo(pg, "details", True)
    verifie("le reste, seulement si on le demande", pg.locator("#lecons").count() == 1 and pg.locator("#chemins").count() == 1)
    perle = pg.locator("button[aria-label*='décembre']").last; perle.scroll_into_view_if_needed(); perle.hover()
    verifie("une perle dit qui, quand, combien", "décembre" in pg.locator("[role=status]").inner_text() and "visite" in pg.locator("[role=status]").inner_text())
    def justes(x):  # la surface d'une perle suit le temps passé (les toutes petites gardent une taille visible)
        l = x.evaluate("() => [...document.querySelectorAll('button[aria-label*=\"visite\"] > i')].map(i => [i.offsetWidth, i.parentElement.getAttribute('aria-label')])")
        def sec(t):
            t = t.split(" : ")[1]; h = re.match(r"(\d+) h(?: (\d+))?", t); m = re.match(r"(\d+) (min|s)", t)
            return int(h[1]) * 3600 + int(h[2] or 0) * 60 if h else int(m[1]) * (60 if m[2] == "min" else 1)
        l = [(w, sec(t)) for w, t in l]; w0, s0 = max(l, key=lambda v: v[1])
        return len(l) > 3 and all(abs(w - max(.16, (s / s0) ** .5) * w0) <= max(3, w0 * .06) for w, s in l), l[:6]
    ok, vu = justes(pg); verifie("30 jours : la taille des perles dit vrai", ok, vu)
    perle.click(); pg.wait_for_timeout(300); verifie("toucher une perle : les visites de ce jour", pg.locator("dialog[open] h3").count() == 1); bouton("Fermer").click(); pg.wait_for_timeout(200)
    pg.locator("#chemins ul button").first.click(); pg.wait_for_timeout(200); verifie("toucher une bulle la met au centre", pg.locator("#chemins select").input_value() != "home" and pg.locator("#chemins li").count() >= 1)
    # Peu de visites, comme aux premiers jours : une seule par personne
    d = pg.request.post(f"http://127.0.0.1:{a.port}/__usage", data={"demo": True}).json(); d.pop("demo")
    pg2 = page(1366, 768, "?demo=1&qui=demo-d"); verifie("sans accord : on le dit, rien d'autre", pg2.get_by_text("David n'a pas donné son accord").is_visible() and pg2.locator("section").count() == 1); photo(pg2, "sans-accord"); pg2.close()
    d["personnes"], tous = [q for q in d["personnes"] if q.get("accord") is not False], d["personnes"]
    d["visites"] = [[v for v in d["visites"] if v["user_id"] == q["id"]][-1] for q in d["personnes"]]
    for v in d["visites"]: v["at"] = int(time.time() * 1000) - 3600_000
    COUPES = """() => [...document.querySelectorAll('ol li > div:has(> i + b)')].filter(e => { const i = e.firstElementChild, c = getComputedStyle(i).clipPath, w = i.offsetWidth, r = document.createRange(); r.selectNodeContents(i.nextElementSibling);
      const n = c.match(/inset\\(\\S+ (.+?) 0px 0px round/)?.[1] ?? '0px', px = Function('w', `return ${n.replace(/^calc/, '').replace(/([\\d.]+)%/g, '($1/100*w)').replaceAll('px', '')}`)(w), bord = i.getBoundingClientRect().left + w - px, b = r.getBoundingClientRect(); return bord < b.right + 4 }).map(e => e.textContent)"""
    for nom, l, h in [("ordinateur", 1366, 768), ("telephone", 390, 844), ("petit telephone", 360, 640)]:
        x = b.new_page(viewport={"width": l, "height": h}, locale="fr-FR"); x.route("**/__usage", lambda r: r.fulfill(json=d)); x.goto(URL); x.locator("nav").wait_for(); x.wait_for_timeout(1200)
        t = x.evaluate(COUPES); verifie(f"peu de visites, {nom} : aucune barre ne coupe son nom", x.locator("ol li").count() >= 3 and not t, t); photo(x, "peu-" + nom.replace(" ", "-")); x.close()
    x = b.new_page(viewport={"width": 390, "height": 844}, locale="fr-FR"); x.route("**/__usage", lambda r: r.fulfill(json={"personnes": [{**q, "accord": False} for q in tous], "visites": []})); x.goto(URL); x.locator("nav").wait_for(); x.wait_for_timeout(600)
    verifie("le premier jour : tout le monde est là, personne n'a encore dit oui", x.locator("nav button").count() == 5 and x.get_by_text("Personne n'a encore donné son accord").is_visible() and "Aime surtout" not in x.locator("body").inner_text()); photo(x, "premier-jour", True); x.close()
    # Le ciel : la journée d'arrivée finie, toutes les perles sont là ; à midi le soleil, la nuit la lune, un seul à la fois
    ciel, curseur = pg.locator("#moments"), pg.locator("#moments input"); ciel.scroll_into_view_if_needed(); pg.wait_for_timeout(6000)
    verifie("la journée passée, toutes les perles sont là", ciel.locator("li[data-la]").count() == 8)
    def astres(h):
        curseur.fill(str(h)); pg.wait_for_timeout(1100)
        return ciel.evaluate("""b => [...b.querySelectorAll('svg[viewBox^="-50"]')].map(e => { const a = e.getBoundingClientRect(), c = e.parentElement.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)) / a.height * 100) })""")
    m = {h: astres(h) for h in (1, 6, 12, 22.5)}
    verifie("midi : le soleil ; la nuit : la lune ; à 6 h, la moitié de chacun", m[12] == [100, 0] and m[1][0] == 0 and m[1][1] == 100 and m[22.5][0] == 0 and abs(m[6][0] - 50) <= 3 and abs(m[6][1] - 50) <= 3, m)
    tailles = ciel.evaluate("""b => [Math.max(...[...b.querySelectorAll('li')].map(e => e.getBoundingClientRect().width)), b.querySelector('svg[viewBox^="-50"] circle[r="29"]').getBoundingClientRect().width]""")
    verifie("aucune perle ne cache le soleil ni la lune", tailles[1] >= tailles[0] + 10, tailles)
    verifie("il dit les visites du moment montré", "De 21 h à minuit" in ciel.inner_text())
    pg.wait_for_timeout(6000); verifie("puis il revient à l'heure qu'il est", "à ton heure" in ciel.inner_text())
    pg.locator("#lecons button[aria-label^='Arrêt']").first.click(); pg.wait_for_timeout(300); verifie("un point de leçon ouvre sa visite", pg.locator("dialog[open] [aria-expanded]").count() >= 1); bouton("Fermer").click(); pg.wait_for_timeout(200)
    bouton("Voir le tableau").click(); verifie("les perles en tableau", pg.locator("table tbody tr").count() > 5)
    for nom, l, h, q in [("30 jours, telephone", 390, 844, "?demo=1&jours=30"), ("90 jours", 1440, 900, "?demo=1&jours=90"), ("tablette", 1024, 768, "?demo=1&jours=30"), ("telephone", 390, 844, "?demo=1"), ("telephone, une personne", 390, 844, "?demo=1&qui=demo-c")]:
        x = page(l, h, q); x.get_by_role("button", name="Plus de détails").click(); x.wait_for_timeout(900); ok, vu = justes(x); verifie(f"{nom} : la taille des perles dit vrai", ok, vu); r = x.evaluate("""() => ({ large: document.documentElement.scrollWidth - innerWidth,
          coupes: [...document.querySelectorAll('main *, section *, nav b')].filter(e => e.children.length === 0 && e.textContent.trim() && !e.closest('label, svg, [data-dates], #lecons button') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent).slice(0, 5) })""")
        verifie(f"{nom} : rien ne dépasse", r["large"] <= 0 and not r["coupes"], r); 
        # Dans « Et après ? », chaque bulle, son nom et le centre restent lisibles : rien ne se touche ni ne sort du bloc
        for e in ["home", "quiz", "savoir"]:
            x.locator("#chemins select").select_option(e); x.wait_for_timeout(500)
            t = x.locator("#chemins").evaluate("""b => { const c = b.getBoundingClientRect(), l = [...b.querySelectorAll('li > *')].map(e => { const k = [...e.children].map(o => o.getBoundingClientRect()); return [Math.min(...k.map(o => o.left)), Math.min(...k.map(o => o.top)), Math.max(...k.map(o => o.right)), Math.max(...k.map(o => o.bottom)), e.textContent] });
              for (const o of [b.querySelector('label'), b.querySelector('label').previousSibling]) { const r = o.getBoundingClientRect(); l.push([r.left, r.top, r.right, r.bottom, 'centre']) }
              const f = []; l.forEach((a, i) => { if (a[0] < c.left || a[2] > c.right || a[1] < c.top || a[3] > c.bottom) f.push(a[4] + ' sort'); l.slice(i + 1).forEach(d => { if (a[4] !== d[4] && a[0] < d[2] - 1 && d[0] < a[2] - 1 && a[1] < d[3] - 1 && d[1] < a[3] - 1) f.push(a[4] + ' touche ' + d[4]) }) }); return f }""")
            verifie(f"{nom} : les bulles autour de « {e} » ne se touchent pas", not t, t)
        photo(x, nom.replace(" ", ""), True); x.close()
    verifie("sans JSON, les données sont refusées", pg.request.get(f"http://127.0.0.1:{a.port}/__usage").status == 405)
    verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
