# Rien ne défile pour rien : la vraie app (partie de test), aux tailles d'iPhone et d'Android, encoche comprise.
# Un mouchard note, image par image, tout ce qui défile ; à l'arrêt, aucun bouton ne doit sortir de l'écran.
#   npm run triche, puis : python tools/defilement_check.py --quoi lecon|ecrans|explications [--langue anglais]
#     [--ecran iphone15] [--texte 130] [--cartes 9-14] [--captures <dossier>] [--port 5188]
# --quoi lecon : une séance faite des cartes les plus longues de la langue (la progression de la partie de test est
# réglée toute seule, et partagée : une seule langue à la fois). Android est ouvert avec le moteur de Chrome, iPhone avec
# celui de Safari ; --texte 130 : le texte agrandi des réglages d'Android.
# Ont le droit de défiler : une conversation, une liste (boutique, carnet, phrases d'une leçon, affaires), le menu téléphone couché,
# et la grammaire d'une leçon du carnet couché ou en texte agrandi.
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {  # moteur, largeur, hauteur, encoche, barre du bas
    "safari": ("webkit", 390, 664, 0, 0), "se": ("webkit", 375, 667, 20, 0), "mini": ("webkit", 375, 812, 50, 34),
    "iphone15": ("webkit", 393, 852, 59, 34), "pro": ("webkit", 402, 874, 59, 34), "ipad": ("webkit", 768, 1024, 24, 20), "max": ("webkit", 430, 932, 59, 34), "couche": ("webkit", 844, 390, 0, 21),
    "android-petit": ("chromium", 360, 640, 0, 0), "android": ("chromium", 412, 823, 24, 24), "android-boutons": ("chromium", 412, 915, 24, 48),
}
ap = argparse.ArgumentParser()
ap.add_argument("--quoi", choices=["lecon", "ecrans", "explications"], default="lecon")
ap.add_argument("--langue", choices=["espagnol", "lingala", "anglais"], default="espagnol")
ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15")
ap.add_argument("--texte", default="100")
ap.add_argument("--cartes", help="seulement ces cartes de la séance, ex. 9-14 (plus court)")
ap.add_argument("--captures")
ap.add_argument("--port", default="5188")
a = ap.parse_args()
MOTEUR, W, H, HAUT, BAS = ECRANS[a.ecran]
APP = f"http://127.0.0.1:{a.port}"

# Les deux cartes les plus longues de chaque sorte, prises dans toutes les leçons ; vingt tirages, car les mots en trop changent à chaque fois.
# Sans la pause : les exercices ratés ici reviendraient tous avant elle. Elle se mesure avec fleur_check.py --partie moities --ecran …
DEROULE = """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const course = COURSES[process.argv[1]], ls = C.visibleLessons(course), avant = n => new Set(ls.slice(0, n).map(l => l.id)), sortes = {};
const nom = s => s.item?.t ?? s.prompt ?? long(s);
const long = s => JSON.stringify([s.prompt, s.answer, s.choices, s.tiles, s.item?.t, s.item?.tr, s.pairs]).length;
for (let n = 0; n < 20; n++) for (const s of ls.flatMap((l, i) => C.buildSession(course, l, avant(i))).filter(s => s.kind !== 'pause')) (sortes[s.kind + (s.native ?? '') + (s.reverse ?? '')] ??= []).push(s);
const file = Object.values(sortes).flatMap(v => v.sort((x, y) => long(y) - long(x)).filter((s, i, t) => t.findIndex(x => nom(x) === nom(s)) === i).slice(0, 2));
console.log(JSON.stringify({ id: ls.at(-1).id, total: ls.length, run: C.createRun(file.map((s, i) => ({ ...s, id: 1000 + i }))) }));
"""
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", DEROULE, a.langue], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
if a.cartes:
    de, au = map(int, a.cartes.split("-")); D["run"]["queue"] = D["run"]["queue"][de:au + 1]

PERMIS = r"lines|lignes|list|liste" + ("|drawer|grammaire" if a.ecran == "couche" else "") + ("|grammaire" if a.texte != "100" else "")
# Une fausse voix (WebKit n'a pas de son ici) : sans elle, les exercices à l'oreille cèdent leur place et ne seraient jamais mesurés
FAUSSE_VOIX = """(() => { const P = HTMLMediaElement.prototype, ecoute = P.addEventListener; P.addEventListener = function (t, ...r) { if (t !== 'error') ecoute.call(this, t, ...r) }; let fin = 0; P.play = function () { clearTimeout(fin); setTimeout(() => this.dispatchEvent(new Event('playing')), 30);
  fin = setTimeout(() => { Object.defineProperty(this, 'ended', { value: true, configurable: true }); this.dispatchEvent(new Event('ended')) }, 200); return Promise.resolve() } })()"""
# Un faux micro : le WebKit de Windows n'en a pas, l'app y sauterait « À toi de dire » et cacherait celui des cartes « Nouveau »
FAUX_MICRO = """(() => { const m = { getUserMedia: async () => ({ getTracks: () => [] }) }; Object.defineProperty(navigator, 'mediaDevices', { value: m, configurable: true });
  window.MediaRecorder ??= class { static isTypeSupported() { return true } } })()"""
MOUCHARD = """permis => { const vus = window.__vus = {}; window.__etape = '';
  const nom = e => (e.className?.baseVal ?? e.className ?? '').toString() || e.tagName, ok = new RegExp('(^|[_ ])(' + permis + ')_');
  window.__defile = () => [...document.querySelectorAll('main, main *, [role=dialog], [role=dialog] *')].filter(e => e.scrollHeight - e.clientHeight > 1
    && ['auto', 'scroll'].includes(getComputedStyle(e).overflowY) && !ok.test(nom(e))).map(e => [nom(e).split(' ')[0], e.scrollHeight - e.clientHeight]);
  const tic = () => { for (const [n, d] of window.__defile()) { const k = window.__etape + ' | ' + n; vus[k] = Math.max(vus[k] ?? 0, d) } requestAnimationFrame(tic) }; tic() }"""
ARRET = """() => { const fiche = document.querySelector('[role=dialog]'), main = document.querySelector('main');
  const liste = e => { for (; e; e = e.parentElement) if (['auto', 'scroll'].includes(getComputedStyle(e).overflowY)) return true };
  return { defile: window.__defile(), serre: main?.dataset.serre ?? '',
    fleur: main?.dataset.nu !== undefined ? 'fleur retirée' : (h => h ? `fleur ${h}` : '')(document.querySelector('[data-decor]')?.offsetHeight),
    hors: [...(fiche ?? main).querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && (r.bottom > innerHeight + 1 || r.top < -1) && !liste(b.parentElement) }).map(b => (b.ariaLabel || b.textContent).slice(0, 30)) } }"""

def encoche(route):
    r = route.fetch(); t = r.text()
    for cote, v in (("top", HAUT), ("bottom", BAS), ("left", 0), ("right", 0)):
        t = t.replace(f"env(safe-area-inset-{cote})", f"{v}px")
    route.fulfill(response=r, body=t)

defauts = 0
with sync_playwright() as p:
    b = p.webkit.launch() if MOTEUR == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    android = {"user_agent": "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36"} if MOTEUR == "chromium" else {}
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, **android)
    pg = c.new_page(); pg.route(re.compile(r"\.css"), encoche)
    def triche(nom, v):
        c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v})
    triche("langue", a.langue)
    etat = c.request.post(f"{APP}/__triche/etat", data={}).json()  # après : les leçons réussies sont comptées par langue
    if a.quoi != "explications" and etat["lecons"] != D["total"] - 1: triche("lecons", D["total"] - 1)
    c.add_init_script(FAUSSE_VOIX); c.add_init_script(FAUX_MICRO)
    c.add_init_script("""if (!sessionStorage.pret) { sessionStorage.pret = 1; sessionStorage.name_later = 1; localStorage.notify = '0'; localStorage.music = 'on'; localStorage.sfx = 'on';
      const quiz = %s; if (quiz) localStorage['quiz_' + quiz.langue + '_lesson'] = JSON.stringify({ id: quiz.id, at: Date.now(), run: quiz.run }) }
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important } html { font-size: %s%% }'; document.head.append(s) })"""
      % (json.dumps({"langue": a.langue, "id": D["id"], "run": D["run"]}) if a.quoi == "lecon" else "null", a.texte))

    def etape(nom): pg.evaluate("n => { window.__etape = n }", nom)
    def bouton(nom, ou=None): return (ou or pg).get_by_role("button", name=re.compile(nom)).first
    def controle(nom):
        global defauts
        for _ in range(4):  # ordinateur chargé : l'arrivée de l'écran n'est peut-être pas finie
            m = pg.evaluate(ARRET); mal = m["defile"] or m["hors"]
            if not mal: break
            pg.wait_for_timeout(500)
        defauts += bool(mal)
        print("DEFAUT" if mal else "ok    ", nom, f"(serré {m['serre']})" if m["serre"] else "", m["fleur"], m if mal else "", flush=True)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{a.langue}-{re.sub(r'[^a-z0-9]+', '-', nom.lower())}.png"))
    def ouvre():
        pg.goto(f"{APP}/Capy/", wait_until="commit"); pg.locator("button[class*=_lesson_]").wait_for(timeout=60000); pg.evaluate(MOUCHARD, PERMIS)
    texte = lambda t: re.compile(r"^\s*" + r"\s".join(map(re.escape, t.split())) + r"\s*$")

    if a.quoi == "lecon":
        ouvre(); etape("explication"); pg.locator("button[class*=_lesson_]").click()  # leçon commencée : l'accueil ouvre l'exercice
        bouton("^Revoir l.explication").click(); pg.wait_for_timeout(1100); controle("explication")
        bouton("Reprendre").click()
        # La question suivante attend la fête : on marque l'exercice affiché, puis on attend qu'un autre l'ait remplacé
        def suite():
            pg.wait_for_function("(() => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && !s[0].dataset.vu })()", timeout=12000)
            pg.evaluate("document.querySelector('[class*=_step_]').dataset.vu = 1"); pg.wait_for_timeout(1000)
        rates = any(s["kind"] == "tiles" or s["kind"] == "dictee" or s["kind"] in ("qcm", "drill", "ecoute", "trou") and i % 2 for i, s in enumerate(D["run"]["queue"]))
        for i, s in enumerate(D["run"]["queue"]):
            k = s["kind"]; nom = f"{i} {k}"; etape(nom)
            suite()
            if k == "say" and pg.locator("[role=dialog]").count():  # la première fois : l'accord pour le micro
                controle(nom + " accord"); bouton("^D.accord").click(); pg.locator("[role=dialog]").wait_for(state="detached"); pg.wait_for_timeout(400)
            controle(nom)
            if k in ("new", "scene", "say"):
                for oeil in pg.locator("[class*=_textToggle_]").all(): oeil.click()
                if k == "scene": pg.wait_for_timeout(250); controle(nom + " textes")
                bouton("^Suivant").click()
            elif k == "dictee":  # une petite faute de plus à lire, ou deux erreurs et la correction
                champ = pg.locator("main form input"); t = s["item"]["t"]
                if i % 2: champ.fill(t.replace(" ", "")); bouton("^Vérifier").click(); pg.wait_for_timeout(1300); controle(nom + " presque")
                else:
                    champ.fill("zzz " + " ".join(t.split()[1:])); bouton("^Vérifier").click(); pg.wait_for_timeout(850); controle(nom + " encore un essai")
                    champ.fill("zzz " + t); bouton("^Vérifier").click(); suite(); controle(nom + " correction"); bouton("^Continuer").click()
            elif k in ("qcm", "drill", "ecoute", "trou"):
                choix = lambda t: pg.locator("[class*=_choice_]", has_text=texte(t)).first
                if i % 2:  # deux erreurs : la fiche de correction
                    for faux in [x for x in s["choices"] if x != s["answer"]][:2]: choix(faux).click(); pg.wait_for_timeout(300)
                    suite(); controle(nom + " correction"); bouton("^Continuer").click()
                else:
                    choix(s["answer"]).click()
                    if k in ("ecoute", "trou"): pg.wait_for_timeout(500); controle(nom + " juste")
            elif k == "pairs":
                for q in s["pairs"]:
                    cartes = pg.locator("[class*=_grid_] button")
                    cartes.nth(s["left"].index(q["id"]) * 2).click(); cartes.nth(s["right"].index(q["id"]) * 2 + 1).click()
            else:  # tous les mots posés, puis deux erreurs
                mots = pg.locator("[class*=_slot_]")
                for j in range(mots.count()): mots.nth(j).locator("button").click()
                pg.wait_for_timeout(350); controle(nom + " tout posé")
                bouton("^Vérifier").click(); pg.wait_for_timeout(850); controle(nom + " encore un essai"); bouton("^Vérifier").click(); suite(); controle(nom + " correction")
                bouton("^Continuer").click()
        if rates: etape("rattrapage"); suite(); controle("rattrapage")
    elif a.quoi == "explications":  # chaque leçon, avec et sans « Recommencer »
        for n in range(D["total"]):
            triche("lecons", n); ouvre(); etape(f"explication {n + 1}"); pg.locator("button[class*=_lesson_]").click(); pg.wait_for_timeout(700); controle(f"explication {n + 1}")
    else:
        ouvre(); pg.wait_for_timeout(1000); controle("accueil")
        def visite(nom, ouvrir, puis=None):
            etape(nom); ouvrir(); pg.wait_for_timeout(1000); controle(nom)
            if puis: puis()
            etape("retour"); pg.keyboard.press("Escape")
            pg.locator("button[class*=_lesson_]").wait_for(timeout=15000); pg.wait_for_timeout(700)
        def onglets(ou="boutique"):
            for o in pg.get_by_role("tab").all(): nom = f"{ou}, {o.inner_text().strip()}"; etape(nom); o.click(); pg.wait_for_timeout(500); controle(nom)
        visite("menu", bouton("^Menu$").click); 
        def une_lecon():  # la première, puis la dernière (la liste défile), retour au carnet à chaque fois
            lignes = pg.locator("button[class*=_ligne_]")
            for quel, ligne, titre in (("première", lignes.first, 0), ("dernière", lignes.last, -1)):
                t = pg.locator("button[class*=_titre_]").nth(titre)
                if t.get_attribute("aria-expanded") == "false": t.click(); pg.wait_for_timeout(700); controle(f"carnet, chapitre de la {quel} leçon")
                nom = f"carnet, {quel} leçon"; etape(nom); ligne.click(); pg.wait_for_timeout(1000); onglets(nom)
                etape("retour au carnet"); pg.keyboard.press("Escape"); ligne.wait_for(timeout=15000); pg.wait_for_timeout(700)
        visite("carnet", pg.locator("button[class*=_carnet_]").click, une_lecon)
        visite("boutique", pg.locator("[class*=_coinsBtn_]").click, onglets)
        visite("duels", bouton("^Duels").click); visite("espionner", bouton("^Espionner").click); visite("aménager", lambda: (pg.locator("[class*=_coinsBtn_]").click(), pg.get_by_role("tab").nth(1).click(), bouton("^Aménager").click()))
    vus = pg.evaluate("window.__vus")
    b.close()
for k, v in vus.items(): print(f"DEFAUT défilement en passant, {k} : {v} px")
sys.exit(f"{defauts + len(vus)} défaut(s), {a.ecran} {a.langue}" if defauts or vus else 0)
