# D'une page à l'autre, dans la vraie app (partie de test) : on revient toujours d'où l'on vient, et un bouton fait ce qu'il dit.
#   npm run triche -- --port 5312, puis : python tools/enchainements_check.py --port 5312 --partie carnet|lecon|duels
# Règle : js/nav.js (`from`, precedente). Trois parties indépendantes, moins d'une minute chacune. La partie de test est
# partagée : pour les lancer ensemble, un serveur chacune (TRICHE_CACHE et port à elle, --bypass-lock).
import argparse, json, pathlib, re, subprocess, sys, time
from playwright.sync_api import sync_playwright, TimeoutError as Trop
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "android-petit": (360, 640), "couche": (844, 390), "ordinateur": (1366, 768)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15")
ap.add_argument("--partie", choices=["carnet", "lecon", "duels"], required=True)
ap.add_argument("--captures"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="webkit")
a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"
W, H = ECRANS[a.ecran]
# presque : la leçon en cours, à la dernière question, déjà ratée ; revision : une révision quittée à la 3e question
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const course = COURSES.espagnol, ls = C.visibleLessons(course);
const qcms = (l, passed, n) => { const vus = new Set(), out = []; for (let i = 0; i < 60 && out.length < n; i++) for (const s of C.buildSession(course, l, passed))
  if (out.length < n && s.kind === 'qcm' && !s.reverse && !vus.has(s.item.t) && l.items.some(x => x.t === s.item.t)) { vus.add(s.item.t); out.push(s) } return out.map((s, id) => ({ ...s, id })) };
const passed = new Set(ls.slice(0, 6).map(x => x.id));
console.log(JSON.stringify({ noms: ls.map(l => l.title), tout: Object.fromEntries(ls.flatMap(x => x.items).map(i => [i.t, i.tr])),
  presque: { id: ls[6].id, run: { ...C.createRun(qcms(ls[6], passed, 5)), pos: 4, first: { 0: false, 1: false, 2: true, 3: true } } },
  revision: { id: 'review', run: { ...C.createRun(qcms(ls[0], new Set(), 5)), pos: 2, first: { 0: true, 1: true } } },
  relue: { id: 'review:' + ls[1].id, run: { ...C.createRun(qcms(ls[1], new Set([ls[0].id]), 5)), pos: 2, first: { 0: true, 1: true } } } }));
"""], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
fautes = 0
def verifie(nom, ok, detail=""):
    global fautes
    fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else f"→ {detail}")
nu = lambda t: re.sub(r"\s+", " ", t).strip()

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, device_scale_factor=2)
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}).json()
    c.add_init_script("""localStorage.voice_muted = 1; localStorage.speech_off_until = Date.now() + 9e6; localStorage.notify_later = Date.now(); localStorage.speech_ok = 1;
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""")
    pg = c.new_page(); erreurs = []; pg.set_default_timeout(12000)
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    ecran = lambda: pg.locator("main[class*=_screen_]").last
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    pg.add_locator_handler(bouton("^Plus tard"), lambda b: b.click())
    texte = lambda: nu(ecran().inner_text())
    pose = lambda ms=700: pg.wait_for_timeout(ms)
    def ou():  # le nom de la page où l'on est
        pose()
        if pg.locator("[class*=_socle_]").count(): return "accueil"
        if pg.locator("[class*=_feuillet_]").count(): return "leçon du carnet"
        if pg.locator("[data-note]").count(): return "fin"
        if pg.locator("[class*=_step_]").count(): return "exercice"
        h = ecran().locator("h1"); return nu(h.first.inner_text()) if h.count() else "?"
    def photo(nom):
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{nom}.png"))
    def accueil(garde=None):  # garde : un déroulé quitté en cours, posé sur l'appareil
        pg.goto(f"{APP}/Capy/manifest.json")
        pg.evaluate("g => { localStorage.removeItem('quiz_espagnol_review'); localStorage.removeItem('quiz_espagnol_lesson'); if (g) localStorage.setItem(g[0], JSON.stringify({ ...g[1], at: Date.now() })) }", garde)
        pg.goto(f"{APP}/Capy/", wait_until="commit"); pg.locator("[class*=_socle_]").wait_for(timeout=60000); pose(900)
    def carnet(): bouton("^Carnet").click(); pg.locator("button[class*=_titre_]").first.wait_for(); pose(600)
    def lecon(i): pg.locator("button[class*=_ligne_]").nth(i).click(); pg.locator("[class*=_feuillet_]").wait_for(); pose(600)
    def repond(n):  # n questions « que veut dire », toutes justes
        for _ in range(n):
            pg.wait_for_function("(() => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && !s[0].dataset.vu && s[0].querySelector('[class*=_choice_]') })()"); pg.evaluate("document.querySelector('[class*=_step_]').dataset.vu = 1"); pose(1000)
            q = nu(pg.locator("[class*=_phrase_]").first.inner_text()); bonne = nu(next(v for k, v in D["tout"].items() if nu(k) == q))
            tous = pg.locator("[class*=_choice_]"); tous.nth([nu(x) for x in tous.all_inner_texts()].index(bonne)).click()  # la suivante attend la fête
        pg.locator("[data-note]").wait_for()
    def essaie(nom, fn):
        try: fn()
        except Trop as e: verifie(nom, False, "bloqué : " + str(e).splitlines()[0])

    def du_carnet():
        accueil(); carnet(); bouton("^Réviser").click(); pg.locator("[class*=_step_]").wait_for(); pose()
        bouton("^Quitter").click(); verifie("carnet → réviser → quitter : le carnet", ou() == "Carnet", ou())
        accueil(); carnet(); bouton("^Réviser").click(); pg.locator("[class*=_step_]").wait_for(); pose()
        pg.keyboard.press("Escape"); verifie("carnet → réviser → touche Retour : le carnet", ou() == "Carnet", ou())
        bouton("^Retour").click(); verifie("carnet → retour : l'accueil", ou() == "accueil", ou())
    def page_de_lecon():
        accueil(); carnet(); lecon(2); bouton("^Refaire mon erreur").click(); repond(1); pose(1500); photo("fin-erreurs-ancienne-lecon")
        verifie("erreurs d'une ancienne leçon refaites : pas de « Leçon suivante » (elle n'est pas la suivante)", "Leçon suivante" not in texte(), texte())
        bouton("Terminer").click(); verifie("puis Terminer : la page de cette leçon", ou() == "leçon du carnet", ou())
        verifie("avec sa nouvelle note", "15/15" in texte(), texte()[:200])
        bouton("^Retour").click(); verifie("puis Retour : le carnet", ou() == "Carnet", ou())
        bouton("^Retour").click(); verifie("puis Retour : l'accueil", ou() == "accueil", ou())
    def pas_reussie():
        accueil(); carnet(); lecon(6); bouton("^Refaire la leçon").click(); bouton("^C.est parti").wait_for(); pose()
        bouton("^Quitter").click(); verifie("leçon du carnet → explication → quitter : la page de la leçon", ou() == "leçon du carnet", ou())
        # La réponse du serveur traîne : la leçon vient d'atteindre 12, on ne propose pas de la refaire
        accueil(); carnet(); lecon(6)
        pg.route("**/rpc/note_lessons", lambda r: (time.sleep(2.5), r.continue_()))
        bouton("^Refaire mes 2 erreurs").click(); repond(2); pose(500); t = texte(); photo("fin-solide")
        verifie("leçon remontée à 15 : pas de « Réessayer » en attendant le serveur", "15/15" in t and "Réessayer" not in t, t)
        pg.unroute("**/rpc/note_lessons"); pose(4500)
        verifie("puis la leçon suivante est proposée", "Leçon suivante" in texte(), texte())
        bouton("Leçon suivante").click(); pose(); verifie("Leçon suivante l'ouvre", nu(D["noms"][7]) in texte(), texte()[:120])
        bouton("^Quitter").click(); verifie("on a quitté le carnet pour la suite : accueil", ou() == "accueil", ou())
    def reprise():
        accueil(["quiz_espagnol_review", D["revision"]]); carnet(); t = texte(); photo("carnet-reprise")
        verifie("révision quittée en cours : le bouton le dit", "Reprendre" in t and "question 3 sur 5" in t, t[:120])
        accueil(["quiz_espagnol_review", D["relue"]]); carnet(); lecon(1); t = texte(); photo("lecon-reprise")
        verifie("leçon refaite, quittée en cours : le bouton le dit", "Reprendre" in t and "question 3 sur 5" in t, t[-160:])
    def ratee():
        accueil(["quiz_espagnol_lesson", D["presque"]]); pg.locator("button[class*=_lesson_]").click(); repond(1); pose(1800); photo("fin-ratee")
        noms = [nu(x) for x in ecran().locator("[class*=_actions_] button").all_inner_texts()]
        verifie("leçon ratée, « refais tes erreurs » : c'est le premier bouton", bool(noms) and noms[0].startswith("Refaire mes 2 erreurs") and any("Réessayer" in n for n in noms), noms)
        bouton("^Terminer|Terminer$").click(); verifie("leçon lancée de l'accueil, Terminer : l'accueil", ou() == "accueil", ou())
    def lettre():
        accueil(); bouton("^Duels").click(); pg.locator("button[class*=_poster_]").first.click(); bouton("^Lui envoyer une lettre").click()
        pg.get_by_role("textbox").wait_for(); pose(1500); bouton("^Annuler").click(); pose()
        bouton("^Retour").click(); verifie("duels → lettre → retour : les duels", ou() == "Duels", ou())
        bouton("^Retour").click(); verifie("puis retour : l'accueil", ou() == "accueil", ou())
        # Par la boutique, sans se perdre ni rouvrir la feuille
        bouton("^Duels").click(); pg.locator("button[class*=_poster_]").first.click(); bouton("^Lui envoyer une lettre").click()
        pg.get_by_role("textbox").wait_for(); pose(1500); bouton("^Annuler").click(); pose(); pg.locator("button[class*=_coinsBtn_]").click(); ou()
        bouton("^Retour").click(); verifie("espionner → boutique → retour : espionner, sans feuille", ou() == "Espionner" and pg.get_by_role("textbox").count() == 0, ou())
        bouton("^Retour").click(); verifie("puis retour : les duels", ou() == "Duels", ou())
    def amenager():
        def maison(): pg.locator("button[class*=_coinsBtn_]").click(); pg.get_by_role("tab", name="Maison").click(); pose(); bouton("^Aménager").click(); pose(1500)
        triche("animal", "renard-roux"); triche("viderSac"); accueil(); maison(); photo("amenager-vide")
        verifie("aménager sans déco : on reste à la boutique, la déco sous les yeux", ou() == "Boutique" and "Déco" in texte(), ou())
        bouton("^Retour").click(); verifie("puis retour : l'accueil", ou() == "accueil", ou())
        triche("toutAvoir"); accueil(); maison(); verifie("avec de la déco : la pièce s'ouvre", bouton("^Terminé").count() == 1)
        bouton("^Terminé").click(); verifie("puis Terminé : l'accueil", ou() == "accueil", ou())

    triche("recommencer"); triche("lecons", 6)
    if a.partie != "duels": triche("notes")
    for fn in {"carnet": [du_carnet, reprise, page_de_lecon], "lecon": [ratee, pas_reussie], "duels": [lettre, amenager]}[a.partie]: essaie(fn.__name__, fn)
    verifie("aucune erreur dans la page", not erreurs, erreurs)
    b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
