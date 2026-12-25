# Le niveau des leçons dans la vraie app (partie de test) : carnet varié, erreurs refaites jusqu'à 15, leçon en cours
# qui devient solide et ouvre la suivante, note gardée réseau coupé.
#   npm run triche -- --port 5297, puis : python tools/notes_check.py --port 5297 [--ecran se] [--captures <dossier>]
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "android-petit": (360, 640), "couche": (844, 390), "ordinateur": (1366, 768)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15")
ap.add_argument("--captures"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="webkit")
ap.add_argument("--vues", action="store_true", help="seulement les écrans, sans jouer")
ap.add_argument("--anciens", action="store_true", help="un joueur d'avant cette règle")
ap.add_argument("--chapitres", action="store_true", help="aussi les chapitres qui se déroulent (avance la partie de test)")
ap.add_argument("--sans-preparer", action="store_true", help="partie déjà prête : plusieurs --vues en même temps"); a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"
W, H = ECRANS[a.ecran]
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const ls = C.visibleLessons(COURSES.espagnol);
console.log(JSON.stringify({ noms: ls.map(l => l.title), items: ls.map(l => l.items.map(i => i.t)), tout: Object.fromEntries(ls.flatMap(x => x.items).map(i => [i.t, i.tr])) }));
"""], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
fautes = 0
def verifie(nom, ok, detail=""):
    global fautes
    fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else detail)
nu = lambda t: re.sub(r"\s+", " ", t).strip()

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, device_scale_factor=2)
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}).json()
    if not a.sans_preparer: triche("recommencer"); triche("lecons", 6); triche("notes")
    c.add_init_script("""localStorage.notify = "0"; sessionStorage.name_later = 1; localStorage.voice_muted = 1; localStorage.speech_off_until = Date.now() + 9e6;
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""")
    pg = c.new_page(); erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    # « Je peux t'appeler ? » arrive quand la pièce 3D est prête, parfois bien après : fermée dès qu'elle gêne un toucher
    pg.add_locator_handler(bouton("^Plus tard"), lambda b: b.click())
    texte = lambda: nu(pg.locator("main[class*=_screen_]").last.inner_text())
    def photo(nom):
        pg.wait_for_timeout(700)
        d = pg.evaluate("""() => { const m = [...document.querySelectorAll('main')].at(-1); return { defile: m.dataset.defile ?? null, trop: m.scrollHeight - m.clientHeight,
          hors: [...m.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && r.bottom > innerHeight + 1 && !b.closest("[class*=_liste_], [class*=_lignes_]") }).map(b => b.textContent) } }""")
        verifie(f"{nom} : tout tient à l'écran", d["defile"] is None and d["trop"] <= 1 and not d["hors"], d)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{nom}.png"))
    def accueil():
        pg.goto(f"{APP}/Capy/", wait_until="commit"); pg.locator("[class*=_lesson_]").first.wait_for(timeout=60000); pg.wait_for_timeout(900)
    carnet = lambda: (bouton("^Carnet").click(), pg.locator("button[class*=_titre_]").first.wait_for(), pg.wait_for_timeout(600))
    def lecon(i): pg.locator("button[class*=_ligne_]").nth(i).click(); pg.locator("[class*=_feuillet_]").wait_for(); pg.wait_for_timeout(600)
    def refais(n):  # n erreurs « que veut dire », toutes justes
        bouton(r"^Refaire (mon|mes)").click()
        for _ in range(n):
            pg.wait_for_function("(() => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && !s[0].dataset.vu && s[0].querySelector('[class*=_choice_]') })()"); pg.evaluate("document.querySelector('[class*=_step_]').dataset.vu = 1"); pg.wait_for_timeout(1000)
            q = nu(pg.locator("[class*=_phrase_]").first.inner_text()); bonne = nu(next(v for k, v in D["tout"].items() if nu(k) == q))
            tous = pg.locator("[class*=_choice_]"); tous.nth([nu(x) for x in tous.all_inner_texts()].index(bonne)).click()  # la suivante attend la fête
        pg.locator("[data-note]").wait_for(); pg.wait_for_timeout(1500)
    ligne = lambda i: nu(pg.locator("button[class*=_ligne_]").nth(i).get_attribute("aria-label"))  # « Saluer. Niveau de la leçon : solide, 15/15 »

    if a.anciens:
        # Un joueur d'avant : 10, 8 et 9 sur 10, et des phrases ratées dans l'ancienne mémoire de son téléphone
        triche("recommencer"); triche("lecons", 3)
        rates = [D["items"][0][0], *D["items"][1][:2]]
        pg.goto(f"{APP}/Capy/manifest.json"); pg.evaluate("r => localStorage.setItem('practice_espagnol', JSON.stringify(Object.fromEntries(r.map(t => [t, { s: 1, m: 1 }]))))", rates)
        accueil(); pg.wait_for_timeout(1200); carnet()
        for i, (nom, attendu) in enumerate([("10/10, une phrase ratée depuis", "14/15"), ("8/10, deux points sur trois expliqués", "12/15"), ("9/10, rien de retenu", "14/15")]):
            verifie(f"{nom} : {attendu}", f"solide, {attendu}" in ligne(i), ligne(i))
        photo("ancien-carnet")
        lecon(1); verifie("les phrases ratées sont marquées", texte().count("à revoir") == 2, texte()[:300]); photo("ancien-lecon")
        accueil(); pg.wait_for_timeout(800); carnet(); verifie("à la réouverture, rien ne redescend", "14/15" in ligne(0) and "12/15" in ligne(1), ligne(0) + ligne(1))
        verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
        print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
    accueil(); carnet(); t = texte()
    chapitre = lambda i: pg.locator("button[class*=_titre_]").nth(i)
    verifie("un seul bouton, qui dit quoi", t.startswith("Carnet Réviser 13 phrases choisies pour toi") and "Refaire" not in t, t[:300])
    verifie("les points sont expliqués", "solide fragile à revoir" in t.split("Les bases")[0], t[:200])
    verifie("un seul chapitre : ouvert, avec sa leçon la plus faible", chapitre(0).get_attribute("aria-expanded") == "true" and "Les bases" in chapitre(0).inner_text() and chapitre(0).get_by_label("à revoir").count() == 1)
    verifie("solide à 15", "solide, 15/15" in ligne(0), ligne(0))
    verifie("fragile à 11, à revoir à 8", "fragile, 11/15" in ligne(3) and "à revoir, 8/15" in ligne(4), ligne(3) + ligne(4))
    verifie("la leçon en cours y est, à 10", "fragile, 10/15" in ligne(6), ligne(6)); photo("carnet")
    lecon(4); verifie("ce qui a été raté est dit", texte().count("à construire") == 4, texte()[:400]); photo("lecon-a-revoir"); bouton("^Retour").click(); pg.wait_for_timeout(700)
    lecon(2); photo("lecon-solide")
    if not a.vues:
        refais(1); verifie("14 refaite : 15 sur 15", "solide, 15/15" in texte(), texte()); photo("fin-15")
        pg.route("**/rpc/note_lessons", lambda r: r.abort())
        accueil(); carnet(); verifie("la note est restée, sans faute", "15/15" in ligne(2), ligne(2))
        verifie("la leçon suivante est fermée", D["noms"][6] in ligne(6) and pg.locator("button[class*=_ligne_]").count() == 7)
        lecon(6); refais(2); verifie("10 refaite, réseau coupé : la note monte ici", "solide, 15/15" in texte(), texte())
        pg.unroute("**/rpc/note_lessons"); accueil(); pg.wait_for_timeout(1500)
        carte = nu(pg.locator("[class*=_lesson_]").first.inner_text())
        verifie("réussie en refaisant ses erreurs : la carte du jour se calme", "bon pour aujourd" in carte, carte); photo("jour-fait")
        bouton("^Encore une").click(); pg.wait_for_timeout(1500)
        verifie("réseau revenu : solide ouvre la leçon suivante", nu(D["noms"][7]) in texte(), texte()[:200])
        # Un mois sans revenir : les leçons s'effacent un peu, jamais sous 10
        for _ in range(10): triche("memoire", 3)
        accueil(); carnet(); pg.wait_for_timeout(500); v = ligne(0)
        verifie("après un mois, elle a baissé mais n'est pas à revoir", "à revoir" not in v and "15/15" not in v, v); photo("un-mois-apres")
        lecon(0); verifie("et sa page le dit", "à rafraîchir" in texte(), texte()[:200])
        accueil(); carnet(); bouton("^Réviser").click(); pg.locator("[class*=_step_]").wait_for(); verifie("la révision s'ouvre", True)
    if a.chapitres:
        # Deux chapitres : fermés en arrivant, un seul ouvert à la fois, retrouvé au retour d'une leçon
        ouverts = lambda: [chapitre(i).get_attribute("aria-expanded") for i in range(chapitre(0).page.locator("button[class*=_titre_]").count())]
        triche("lecons", 25); accueil(); carnet(); verifie("deux chapitres, fermés", ouverts() == ["false", "false"] and not pg.locator("button[class*=_ligne_]").first.is_visible(), ouverts()); photo("chapitres")
        chapitre(0).click(); pg.wait_for_timeout(700); verifie("le premier se déroule", ouverts() == ["true", "false"] and pg.locator("button[class*=_ligne_]").first.is_visible(), ouverts()); photo("chapitre-1")
        chapitre(1).scroll_into_view_if_needed(); chapitre(1).click(); pg.wait_for_timeout(1200)
        haut = pg.evaluate("() => { const l = document.querySelector('[class*=_liste_]').getBoundingClientRect(), c = document.querySelectorAll('section[class*=_chapitre_]')[1].getBoundingClientRect(); return [c.top - l.top, l.height - (c.bottom - l.top)] }")
        verifie("le second referme le premier, son titre en vue", ouverts() == ["false", "true"] and haut[0] >= -1, (ouverts(), haut)); photo("chapitre-2")
        derniere = pg.locator("button[class*=_ligne_]").last; derniere.scroll_into_view_if_needed(); place = lambda: pg.evaluate("document.querySelector('[class*=_liste_]').scrollTop"); avant = place()
        derniere.click(); pg.locator("[class*=_feuillet_]").wait_for(); pg.wait_for_timeout(600); bouton("^Retour").click(); chapitre(0).wait_for(); pg.wait_for_timeout(700)
        verifie("au retour d'une leçon, tout est resté en place", ouverts() == ["false", "true"] and abs(place() - avant) < 2, (ouverts(), avant, place()))
        bouton("^Retour").click(); pg.locator("button[class*=_lesson_]").wait_for(); pg.wait_for_timeout(700); carnet(); verifie("rouvert depuis l'accueil : fermés", ouverts() == ["false", "false"], ouverts())
        pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); pg.keyboard.press("Tab"); foc = pg.evaluate("document.activeElement.className"); verifie("au clavier, on ne tombe pas dans un chapitre fermé", "_ligne_" not in foc, foc)
    verifie("aucune erreur dans la page", not erreurs, erreurs)
    b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
