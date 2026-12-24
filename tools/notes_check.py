# Le niveau des leçons dans la vraie app (partie de test) : carnet varié, erreurs refaites jusqu'à 15, leçon en cours
# qui devient solide et ouvre la suivante, note gardée réseau coupé.
#   npm run triche -- --port 5297, puis : python tools/notes_check.py --port 5297 [--ecran se] [--captures <dossier>]
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "android-petit": (360, 640), "couche": (844, 390), "ordinateur": (1366, 768)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15")
ap.add_argument("--captures"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="webkit")
ap.add_argument("--vues", action="store_true", help="seulement les écrans, sans jouer")
ap.add_argument("--anciens", action="store_true", help="un joueur d'avant cette règle")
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
    c.add_init_script("""localStorage.voice_muted = 1; localStorage.speech_off_until = Date.now() + 9e6;
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""")
    pg = c.new_page(); erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    texte = lambda: nu(pg.locator("main[class*=_screen_]").last.inner_text())
    def photo(nom):
        pg.wait_for_timeout(700)
        d = pg.evaluate("""() => { const m = [...document.querySelectorAll('main')].at(-1); return { defile: m.dataset.defile ?? null, trop: m.scrollHeight - m.clientHeight,
          hors: [...m.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && r.bottom > innerHeight + 1 && !b.closest("[class*=_liste_], [class*=_lignes_]") }).map(b => b.textContent) } }""")
        verifie(f"{nom} : tout tient à l'écran", d["defile"] is None and d["trop"] <= 1 and not d["hors"], d)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{nom}.png"))
    def accueil():
        pg.goto(f"{APP}/Capy/", wait_until="commit"); pg.locator("button[class*=_lesson_]").wait_for(timeout=60000); pg.wait_for_timeout(900)
        for _ in range(2):
            try:
                if bouton("^Plus tard").is_visible(): bouton("^Plus tard").click(timeout=3000); pg.wait_for_timeout(500)
            except Exception: pass  # fermée entre-temps (une autre vue de la même partie)
    carnet = lambda: (bouton("^Carnet").click(), pg.locator("[class*=_etiquette_]").wait_for(), pg.wait_for_timeout(600))
    def lecon(i): pg.locator("button[class*=_ligne_]").nth(i).click(); pg.locator("[class*=_feuillet_]").wait_for(); pg.wait_for_timeout(600)
    def refais(n):  # n erreurs « que veut dire », toutes justes
        bouton(r"^Refaire (mon|mes)").click()
        for _ in range(n):
            pg.wait_for_function("document.querySelectorAll('[class*=_step_]').length === 1 && document.querySelector('[class*=_choice_]')"); pg.wait_for_timeout(450)
            q = nu(pg.locator("[class*=_phrase_]").first.inner_text()); bonne = nu(next(v for k, v in D["tout"].items() if nu(k) == q))
            tous = pg.locator("[class*=_choice_]"); tous.nth([nu(x) for x in tous.all_inner_texts()].index(bonne)).click(); pg.wait_for_timeout(1300)
        pg.locator("[class*=_scoreRing_]").wait_for(); pg.wait_for_timeout(1500)
    ligne = lambda i: nu(pg.locator("button[class*=_ligne_]").nth(i).inner_text())

    if a.anciens:
        # Un joueur d'avant : 10, 8 et 9 sur 10, et des phrases ratées dans l'ancienne mémoire de son téléphone
        triche("recommencer"); triche("lecons", 3)
        rates = [D["items"][0][0], *D["items"][1][:2]]
        pg.goto(f"{APP}/Capy/favicon.ico"); pg.evaluate("r => localStorage.setItem('practice_espagnol', JSON.stringify(Object.fromEntries(r.map(t => [t, { s: 1, m: 1 }]))))", rates)
        accueil(); pg.wait_for_timeout(1200); carnet()
        for i, (nom, attendu) in enumerate([("10/10, une phrase ratée depuis", "14/15"), ("8/10, deux points sur trois expliqués", "12/15"), ("9/10, rien de retenu", "14/15")]):
            verifie(f"{nom} : {attendu}", f"solide · {attendu}" in ligne(i), ligne(i))
        verifie("ses trois erreurs à refaire", bouton("^Refaire mes 3 erreurs").is_visible()); photo("ancien-carnet")
        lecon(1); verifie("les phrases ratées sont marquées", texte().count("à revoir") == 2, texte()[:300]); photo("ancien-lecon")
        accueil(); pg.wait_for_timeout(800); carnet(); verifie("à la réouverture, rien ne redescend", "14/15" in ligne(0) and "12/15" in ligne(1), ligne(0) + ligne(1))
        verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
        print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
    accueil(); carnet(); t = texte()
    verifie("le bilan du carnet", all(x in t for x in ["7 leçons", "4 solides", "2 fragiles", "1 à revoir"]), t[:300])
    verifie("sa force et sa faiblesse", a.ecran == "couche" or "À travailler : construire les phrases." in t and "Ton point fort" in t, t[:300])
    verifie("la leçon où il coince, et sa séance du jour", (a.ecran == "couche" or any(nu(D["noms"][i]) in t.split("Chapitre")[0] for i in (3, 4))) and re.search(r"Ma séance du jour \d+ à travailler", t), t[:400])
    verifie("sans faute à 15", "Sans faute" in ligne(0) and "15/15" in ligne(0), ligne(0))
    verifie("fragile à 11, à revoir à 8", "fragile · 11/15" in ligne(3) and "à revoir · 8/15" in ligne(4), ligne(3) + ligne(4))
    verifie("la leçon en cours y est, à 10", "fragile · 10/15" in ligne(6), ligne(6)); photo("carnet")
    lecon(4); verifie("ce qui a été raté est dit", texte().count("à construire") == 4, texte()[:400]); photo("lecon-a-revoir"); bouton("^Retour").click(); pg.wait_for_timeout(700)
    lecon(2); photo("lecon-solide")
    if not a.vues:
        refais(1); verifie("14 refaite : 15 sur 15", "solide, 15/15" in texte(), texte()); photo("fin-15")
        pg.route("**/rpc/note_lessons", lambda r: r.abort())
        accueil(); carnet(); verifie("la note est restée, sans faute", "Sans faute" in ligne(2), ligne(2))
        verifie("la leçon suivante est fermée", D["noms"][6] in ligne(6) and pg.locator("button[class*=_ligne_]").count() == 7)
        lecon(6); refais(2); verifie("10 refaite, réseau coupé : la note monte ici", "solide, 15/15" in texte(), texte())
        pg.unroute("**/rpc/note_lessons"); accueil(); pg.wait_for_timeout(1500)
        carte = nu(pg.locator("button[class*=_lesson_]").inner_text())
        verifie("réseau revenu : solide ouvre la leçon suivante", nu(D["noms"][7]) in carte, carte)
        # Un mois sans revenir : les leçons s'effacent un peu, jamais sous 10
        for _ in range(10): triche("memoire", 3)
        accueil(); carnet(); pg.wait_for_timeout(500); v = ligne(0)
        verifie("après un mois, à rafraîchir mais pas à revoir", "à rafraîchir" in v and "à revoir" not in v and "15/15" not in v, v); photo("un-mois-apres")
        bouton("^Ma séance du jour").click(); pg.locator("[class*=_step_]").wait_for(); verifie("la séance s'ouvre", True)
    verifie("aucune erreur dans la page", not erreurs, erreurs)
    b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
