# La leçon dans la fleur, jouée dans la vraie app (partie de test). Défaut si une part ne dit pas la note, si une question arrive
# avant la fin de la voix + 0,6 s, si une réponse se perd en quittant, si la voix parle près du micro, ou si la leçon se bloque.
#   npm run triche -- --port 5333, puis : python tools/fleur_check.py --port 5333 --partie lecon|quitter|vues [--ecran se] [--captures <dossier>]
# Le rythme se mesure sous Chromium seulement (le WebKit de Windows n'a pas de son). Environ une minute par partie, l'une après l'autre
# sur un même serveur : la partie de test est partagée.
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "safari": (390, 664), "android-petit": (360, 640), "couche": (844, 390), "ipad": (768, 1024)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="safari"); ap.add_argument("--captures")
ap.add_argument("--partie", choices=["lecon", "quitter", "vues"], default="lecon"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="chromium")
ap.add_argument("--calme", action="store_true", help="mouvements réduits"); ap.add_argument("--theme"); ap.add_argument("--sombre", action="store_true")
a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"; W, H = ECRANS[a.ecran]
# Huit exercices notés de toutes les sortes, avec une carte « Nouveau » ; toutes les phrases d'une même leçon
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const course = COURSES.espagnol, ls = C.visibleLessons(course), l = ls.at(-1), passed = new Set(ls.slice(0, -1).map(x => x.id)), pris = {}, veut = { new: 1, 'qcm-': 2, 'qcm+': 2, 'tiles+': 1, pairs: 1, drill: 1, 'tiles-': 1 };
for (let i = 0; i < 30; i++) for (const s of C.buildSession(course, l, passed)) { const k = s.kind + (s.kind === 'qcm' ? (s.reverse ? '+' : '-') : s.kind === 'tiles' ? (s.native ? '+' : '-') : ''); if ((pris[k] ??= []).length < (veut[k] ?? 0) && !pris[k].some(x => JSON.stringify(x.item ?? x.kind) === JSON.stringify(s.item ?? s.kind))) pris[k].push(s) }
const file = Object.keys(veut).flatMap(k => pris[k] ?? []).map((s, id) => ({ ...s, id }));
console.log(JSON.stringify({ id: l.id, total: ls.length, run: C.createRun(file) }));
"""], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
Q = D["run"]["queue"]
nu = lambda t: re.sub(r"\s+", " ", t).strip()
fautes = 0
def verifie(nom, ok, detail=""):
    global fautes
    fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else detail, flush=True)

# Écoute les voix (lecteur audio) et note l'arrivée de chaque exercice
ECOUTE = """(() => { const J = window.__j = [], P = HTMLMediaElement.prototype, joue = P.play, t = () => performance.now();
  P.play = function () { if (/audio\\//.test(this.src)) { const v = { voix: this.src.split('/').pop(), t: t(), fin: null }; J.push(v); const fin = () => { v.fin ??= t() }; this.addEventListener('ended', fin, { once: true }); this.addEventListener('pause', fin, { once: true }) } return joue.apply(this, arguments) };
  addEventListener('click', e => { const b = e.target.closest?.('button'); if (b) J.push({ clic: b.textContent.slice(0, 30), t: t() }) }, true);
  new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (typeof n.className === 'string' && /_step_/.test(n.className)) J.push({ exercice: 1, t: t() }) }))).observe(document, { childList: true, subtree: true }) })()"""
FLEUR = """() => { const parts = a => new Set([...document.querySelectorAll(`[class*=_petale_][data-p]${a}`)].map(x => x.dataset.c + '-' + x.dataset.p)); return { n: parts('').size, pleines: parts('[data-on]').size, vides: parts('[data-rate]').size } }"""

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--autoplay-policy=no-user-gesture-required"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, device_scale_factor=2, reduced_motion="reduce" if a.calme else "no-preference", color_scheme="dark" if a.sombre else "light")
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v})
    triche("recommencer"); triche("lecons", D["total"] - 1)
    c.add_init_script(ECOUTE); c.add_init_script("""if (!localStorage.pret) { localStorage.pret = 1; localStorage.music = 'off'; localStorage.speech_ok = 1; %s
        localStorage.quiz_espagnol_lesson = JSON.stringify({ id: %s, at: Date.now(), run: %s }) }
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""" % (f"localStorage.theme = '{a.theme}';" if a.theme else "", json.dumps(D["id"]), json.dumps(D["run"])))
    pg = c.new_page(); erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.set_default_timeout(12000)
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    pg.add_locator_handler(bouton("^Plus tard"), lambda x: x.click())
    carte = pg.locator("[class*=_lesson_]").first; n_photo = 0
    def photo(nom):
        global n_photo
        n_photo += 1
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}{'-' + a.theme if a.theme else ''}{'-sombre' if a.sombre else ''}-{n_photo:02}-{nom}.png"))
    def ouvre(): pg.goto(f"{APP}/Capy/", wait_until="commit"); carte.wait_for(timeout=60000); pg.wait_for_timeout(900); carte.click()
    def titre(i):  # ce qui prouve qu'on est bien sur l'exercice i
        s = Q[i]; return s["item"]["t"] if s["kind"] == "new" else s.get("prompt") or "Associe les paires"
    def arrive(i):
        pg.wait_for_function("t => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && s[0].textContent.replace(/\\s+/g, ' ').includes(t) }", arg=nu(titre(i))[:24], timeout=12000); pg.wait_for_timeout(420)
    def choix(t): pg.locator("[class*=_choice_]").nth(next(i for i, x in enumerate(pg.locator("[class*=_choice_]").all_inner_texts()) if nu(x) == nu(t))).click()
    def mots(phrase):
        for m in re.findall(r"[^\s/]+", phrase): pg.locator("[class*=_slot_] button").filter(has_text=re.compile(rf"^{re.escape(m.strip('¿?¡!.,;:'))}$", re.I)).first.click(); pg.wait_for_timeout(60)
        bouton("^Vérifier").click()
    def repond(i, juste=True):
        s = Q[i]; k = s["kind"]
        if k == "new": bouton("^Suivant").click()
        elif k in ("qcm", "drill"): choix(s["answer"] if juste else next(x for x in s["choices"] if x != s["answer"] and pg.get_by_role("button", name=x, exact=True).first.is_enabled()))
        elif k == "tiles":
            if juste: mots(s["item"]["t"])
            else: pg.locator("[class*=_slot_] button").first.click(); bouton("^Vérifier").click()
        else:
            g = pg.locator("[class*=_grid_] button")
            for q in s["pairs"]: g.nth(s["left"].index(q["id"]) * 2).click(); g.nth(s["right"].index(q["id"]) * 2 + 1).click(); pg.wait_for_timeout(120)

    if a.partie == "lecon":
        ouvre(); notees = pleines = 0
        for i, s in enumerate(Q):
            arrive(i); photo(f"{i}-{s['kind']}"); f = pg.evaluate(FLEUR)
            if i == 0: verifie("une part par question", f["n"] == len([x for x in Q if x["kind"] != "new"]), f)
            if s["kind"] == "new": pg.wait_for_timeout(900); repond(i); continue
            if i == 2:  # raté, puis réussi au deuxième essai : la part reste vide
                repond(i, False); pg.wait_for_timeout(500); photo("rate"); repond(i)
            elif i == 4:  # raté deux fois : la moquerie, la correction
                pg.wait_for_timeout(1500); repond(i, False); pg.wait_for_timeout(900); photo("moquerie"); pg.wait_for_timeout(500); photo("vexe"); repond(i, False); bouton("^Continuer").wait_for(); pg.wait_for_timeout(700); photo("correction"); bouton("^Continuer").click()
            else:
                if s["kind"] == "tiles" and not s["native"]: pg.wait_for_timeout(300)
                repond(i); pleines += 1; pg.wait_for_timeout(260); photo("inonde"); pg.wait_for_timeout(700); photo("juste")
            notees += 1; f = pg.evaluate(FLEUR)
            verifie(f"exercice {i} ({s['kind']}) : la fleur dit la note", (f["pleines"], f["vides"]) == (pleines, notees - pleines), (f, pleines, notees))
        # le rattrapage ne colore rien
        pg.get_by_text("On réessaie").wait_for(); pg.wait_for_timeout(500); photo("rattrapage"); r = pg.locator("[class*=_choice_]"); bonne = Q[4]["answer"]
        r.nth(next(i for i, x in enumerate(r.all_inner_texts()) if nu(x) == nu(bonne))).click(); pg.wait_for_timeout(600)
        f = pg.evaluate(FLEUR); verifie("un rattrapage ne colore rien", f["pleines"] == pleines, f)
        pg.get_by_text(re.compile(r"/\s*8")).first.wait_for(); pg.wait_for_timeout(900); photo("fin")
        verifie("la note est celle de la fleur", f"{pleines}/8" in nu(pg.locator("main").first.inner_text()).replace(" ", ""), pg.locator("main").first.inner_text()[:80])
        J = pg.evaluate("window.__j"); ex = [k for k, x in enumerate(J) if x.get("exercice")]; entendues = 0
        for d, f in zip(ex, ex[1:]):
            v = [x for x in J[d:f] if "voix" in x]; entendues += len(v)
            clic = [x for x in J[d:f] if "clic" in x]
            if v and clic and clic[-1]["clic"] not in ("Continuer", "Suivant") and v[-1]["fin"]:
                attente = J[f]["t"] - v[-1]["fin"]; verifie(f"silence après la voix : {attente / 1000:.2f} s", attente >= 600)
            elif v and v[-1]["fin"] is None and clic[-1]["clic"] != "Continuer": verifie("voix finie avant la suite", False, v)
        if a.moteur == "chromium": verifie(f"voix entendues : {entendues}", entendues >= 5)
    elif a.partie == "vues":  # une demi-minute : de quoi regarder un thème, un écran, un moteur
        ouvre(); arrive(0); pg.wait_for_timeout(700); photo("nouveau"); repond(0); arrive(1); photo("question")
        repond(1); pg.wait_for_timeout(260); photo("inonde"); pg.wait_for_timeout(650); photo("juste"); arrive(2)
        repond(2, False); pg.wait_for_timeout(500); photo("rate"); repond(2, False); pg.wait_for_timeout(850); photo("moquerie"); pg.wait_for_timeout(1300); photo("correction")
    else:
        ouvre(); arrive(0); pg.wait_for_timeout(200)
        # Le micro touché avant le départ de la voix : elle ne part plus
        micro = pg.locator("[class*=_mic_]")
        if micro.count():
            pg.evaluate("window.__j.length = 0"); micro.first.click(); pg.wait_for_timeout(1500)
            verifie("rien ne parle dans le micro", not [x for x in pg.evaluate("window.__j") if "voix" in x], pg.evaluate("window.__j"))
        else: print("       pas de micro ici : non vérifié")
        bouton("^Suivant").click(); arrive(1)
        # Quitter pendant la fête : la réponse est gardée, rien ne parle ni n'avance ensuite
        repond(1); pg.wait_for_timeout(250); bouton("^Quitter").click(); carte.wait_for(); pg.evaluate("window.__j.length = 0"); pg.wait_for_timeout(3000)
        verifie("quitter : plus rien ne parle ni n'avance", not [x for x in pg.evaluate("window.__j") if "voix" in x or "exercice" in x], pg.evaluate("window.__j"))
        run = pg.evaluate("JSON.parse(localStorage.quiz_espagnol_lesson).run"); verifie("la réponse est gardée", (run["pos"], run["first"]) == (2, {"1": True}), run["first"])
        # Un premier essai raté, on quitte : à la reprise la part reste vide, même si on réussit
        carte.click(); arrive(2); f = pg.evaluate(FLEUR); verifie("reprise : la fleur revient telle quelle", (f["pleines"], f["vides"]) == (1, 0), f)
        repond(2, False); pg.wait_for_timeout(300); bouton("^Quitter").click(); carte.wait_for(); pg.wait_for_timeout(600); carte.click(); arrive(2); photo("reprise")
        repond(2); pg.wait_for_timeout(1200); f = pg.evaluate(FLEUR); verifie("un premier essai raté reste un trou", (f["pleines"], f["vides"]) == (1, 1), f)
        arrive(3)
        # Pas de fichier de voix, puis plus de réseau pour elles : la leçon avance quand même
        pg.route("**/audio/espagnol/**", lambda r: r.abort()); t = pg.evaluate("performance.now()"); repond(3); arrive(4)
        verifie("voix introuvable : la leçon continue", pg.evaluate("performance.now()") - t < 7000, pg.evaluate("performance.now()") - t)
        bouton("^Couper").click(); repond(4); arrive(5); verifie("voix coupée : la leçon continue", True)
    d = pg.evaluate("() => { const m = document.querySelector('main'); return m?.dataset.defile ?? null }"); verifie("rien ne défile", d is None, d)
    verifie("aucune erreur dans la page", not erreurs, erreurs[:3]); b.close()
sys.exit(f"{fautes} défaut(s)" if fautes else 0)
