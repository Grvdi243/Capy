# Le chemin des leçons du carnet, dans la vraie app (partie de test) : ce qui s'y lit, l'animal qui avance, le verrou, les pétales.
#   npm run triche -- --port 5397, puis : python tools/chemin_check.py --port 5397 [--partie chemin|suite] [--ecran se] [--moteur chromium] [--captures <dossier>]
#   chemin : les états, les touchers, le chapitre qui se déroule ; suite : ce qui se passe quand on a avancé depuis la dernière visite.
import argparse, pathlib, re, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "android-petit": (360, 640), "couche": (844, 390), "ordinateur": (1366, 768)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="webkit")
ap.add_argument("--partie", choices=["chemin", "suite"], default="chemin"); ap.add_argument("--captures"); ap.add_argument("--sombre", action="store_true"); ap.add_argument("--texte", default="100"); ap.add_argument("--calme", action="store_true")
a = ap.parse_args(); APP = f"http://127.0.0.1:{a.port}"; W, H = ECRANS[a.ecran]; fautes = 0
def verifie(nom, ok, detail=""):
    global fautes
    fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else detail)
nu = lambda t: re.sub(r"\s+", " ", t or "").strip()
# Ce qui dépasse, se cache ou se chevauche
FAUX = """() => { const r = [], l = document.querySelector('[class*=_liste_]').getBoundingClientRect();
  for (const b of document.querySelectorAll('[class*=_medaillon_]')) { const e = b.parentElement; if (getComputedStyle(e).visibility === 'hidden') continue;
    const m = b.getBoundingClientRect(), t = e.querySelector('[class*=_texte_]').getBoundingClientRect(), q = e.getBoundingClientRect(), n = e.textContent;
    if (t.left < m.right - 2) r.push('nom sur la fleur : ' + n); if (t.height > q.height + 1) r.push('nom trop haut : ' + n); if (t.right > l.right) r.push('nom coupé : ' + n) }
  for (const t of document.querySelectorAll('button[class*=_titre_]')) { const n = t.querySelector('[class*=_nom_]'); if (n.getBoundingClientRect().height > t.getBoundingClientRect().height) r.push('titre trop haut : ' + t.textContent);
    const p = t.querySelector('small'); if (p && p.scrollWidth > p.clientWidth + 1) r.push('phrase coupée : ' + p.textContent) }
  const m = [...document.querySelectorAll('main')].at(-1); if (m.dataset.defile !== undefined || m.scrollHeight > m.clientHeight + 1) r.push('l’écran défile'); return r }"""

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, device_scale_factor=2, color_scheme="dark" if a.sombre else "light", reduced_motion="reduce" if a.calme else "no-preference")
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}).json()
    c.add_init_script("""localStorage.notify = "0"; sessionStorage.name_later = 1; localStorage.voice_muted = 1; localStorage.speech_off_until = Date.now() + 9e6;
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important } html { font-size: """ + a.texte + """% }'; document.head.append(s) })""")
    pg = c.new_page(); erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    pg.add_locator_handler(bouton("^Plus tard"), lambda x: x.click())
    def photo(nom):
        d = pg.evaluate(FAUX) if pg.locator("[class*=_medaillon_]").count() else []
        verifie(f"{nom} : tout se lit", not d, d)
        if a.captures: pathlib.Path(a.captures).mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{'sombre-' if a.sombre else ''}{a.texte}-{nom}.png"))
    def accueil(): pg.goto(f"{APP}/Capy/", wait_until="commit"); pg.locator("[class*=_lesson_]").first.wait_for(timeout=60000); pg.wait_for_timeout(700)
    def carnet(ms=1500): bouton("^Carnet").click(); pg.locator("button[class*=_titre_]").first.wait_for(); pg.wait_for_timeout(ms)
    ici = lambda: nu(pg.locator("[aria-current=step]").get_attribute("aria-label"))
    ou = lambda: pg.evaluate("""() => { const a = document.querySelector('[class*=_animal_]').getBoundingClientRect(), m = document.querySelector('[aria-current=step] [class*=_medaillon_]').getBoundingClientRect(), l = document.querySelector('[class*=_liste_]').getBoundingClientRect();
      return { dessus: a.left >= m.left - 4 && a.right <= m.right + 4 && a.bottom <= m.bottom + 4, vu: m.top >= l.top - 1 && m.bottom <= l.bottom + 1, milieu: (m.top + m.bottom) / 2 > l.top && (m.top + m.bottom) / 2 < l.bottom } }""")
    la = lambda: ou()["dessus"] and ou()["vu"]
    ouverts = lambda: [x.get_attribute("aria-expanded") for x in pg.locator("button[class*=_titre_]").all()]
    fermes = lambda: pg.locator("section[class*=_verrou_]").count()

    triche("recommencer")
    if a.partie == "chemin":
        triche("lecons", 6); triche("notes"); accueil(); carnet()
        verifie("l'animal est là, sur sa fleur, bien en vue", la(), ou())
        try: pg.locator("[class*=_animal_][data-pret]").wait_for(timeout=20000); prete = True
        except Exception: prete = False
        verifie("mon animal en 3D", prete); pg.wait_for_timeout(300); photo("chemin")
        noms = [nu(x.get_attribute("aria-label")) for x in pg.locator("button[class*=_ligne_], button[class*=_nouvelle_]").all()]
        verifie("les 25 leçons y sont", len(noms) == 25, len(noms))
        verifie("solide, fragile, à revoir, nouvelle", "solide, 15/15" in noms[0] and "fragile, 11/15" in noms[3] and "à revoir, 8/15" in noms[4] and noms[8].endswith("Nouvelle"), noms[:9])
        verifie("un verrou sur le chapitre 2, et ce qui l'ouvre", fermes() == 1 and "S’ouvre après « Les bases »" in nu(pg.locator("section[class*=_verrou_]").inner_text()))
        verifie("le chapitre dit ce qu'il y a à revoir", "1 à revoir" in nu(pg.locator("button[class*=_titre_]").first.inner_text()))
        # Une leçon à venir : ce qu'on saura dire, sans pouvoir la commencer
        x = pg.locator("button[class*=_nouvelle_]:not([class*=_ici_])").first; x.scroll_into_view_if_needed(); x.click(); fiche = pg.get_by_role("dialog"); fiche.wait_for(); pg.wait_for_timeout(500)
        verifie("à venir : Tu sauras dire, et quand elle s'ouvre", "Tu sauras dire" in fiche.inner_text() and "S’ouvre après" in fiche.inner_text(), fiche.inner_text()); photo("a-venir")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
        # Une faite : sa page, et retour au même endroit
        place = lambda: pg.evaluate("document.querySelector('[class*=_liste_]').scrollTop"); l = pg.locator("button[class*=_ligne_]").nth(4); l.scroll_into_view_if_needed(); pg.wait_for_timeout(200); avant = place()
        l.click(); pg.locator("[class*=_feuillet_]").wait_for(); pg.wait_for_timeout(500); bouton("^Retour").click(); pg.locator("button[class*=_titre_]").first.wait_for(); pg.wait_for_timeout(900)
        verifie("retour d'une leçon : au même endroit", abs(place() - avant) < 2 and ouverts() == ["true", "false"], (avant, place(), ouverts()))
        # Le chapitre fermé se déroule quand même, pour regarder ; l'animal revient d'un toucher
        t = pg.locator("button[class*=_titre_]").nth(1); t.scroll_into_view_if_needed(); t.click(); pg.wait_for_timeout(800); verifie("un seul chapitre ouvert", ouverts() == ["false", "true"], ouverts()); photo("chapitre-2")
        pg.keyboard.press("Tab"); verifie("au clavier, jamais dans un chapitre replié", pg.evaluate("getComputedStyle(document.activeElement).visibility") == "visible")
        pg.locator("button[class*=_titre_]").first.click(); pg.wait_for_timeout(700); pg.evaluate("document.querySelector('[class*=_liste_]').scrollTop = 9999"); pg.wait_for_timeout(300)
        if bouton("^Où j.en suis").count(): bouton("^Où j.en suis").click(); pg.wait_for_timeout(700)
        verifie("« Où j'en suis » ramène à l'animal", ou()["milieu"], ou())
    else:
        triche("lecons", 3); accueil(); carnet(); verifie("première visite : rien à fêter, l'animal à la 4e", "Dire non" in ici(), ici())
        def reviens(n): triche("lecons", n); accueil(); carnet(150)
        reviens(4); verifie("on part de ce qu'on avait vu", "Dire non" in ici() or a.calme, ici()); pg.wait_for_timeout(1300); photo("petales")
        pg.wait_for_timeout(3000); verifie("puis l'animal saute sur la suivante", "Poser" in ici() and la(), (ici(), ou()))
        reviens(4); pg.wait_for_timeout(2500); verifie("revenu sans rien de neuf : rien ne rejoue", "Poser" in ici() and pg.locator("[class*=_gagne_]").count() == 0)
        reviens(10); pg.wait_for_timeout(4500); verifie("plusieurs leçons d'un coup", ici().startswith("Demander"), ici())
        reviens(11)
        if not a.calme: pg.locator("section[class*=_libere_]").wait_for(timeout=8000); pg.wait_for_timeout(250); photo("verrou-ouvre")
        pg.wait_for_timeout(4000); verifie("le chapitre 2 s'ouvre, l'animal y est", ici().startswith("Compter") and fermes() == 0 and ouverts() == ["false", "true"] and la(), (ici(), fermes(), ouverts(), ou())); photo("chapitre-suivant")
        reviens(12); pg.wait_for_timeout(500); bouton("^Retour").click(); pg.locator("[class*=_lesson_]").first.wait_for(); pg.wait_for_timeout(500); carnet(); verifie("parti au milieu de la fête : tout est à sa place", ici().startswith("Les lettres"), ici())
        reviens(25); pg.wait_for_timeout(4500); verifie("tout réussi : l'animal sur la dernière", la() and "Les jours" in ici(), (ici(), ou())); photo("fini")
        reviens(2); pg.wait_for_timeout(1500); verifie("partie recommencée : sa vraie place, sans fête", "ser" in ici(), ici())
        pg.locator("[aria-current=step]").click(); bouton("^C.est parti").wait_for(); verifie("la leçon en cours s'ouvre d'un toucher", True); pg.wait_for_timeout(500)
        bouton("^Quitter").click(); pg.locator("button[class*=_titre_]").first.wait_for(); verifie("la quitter ramène au carnet", True)
    verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
