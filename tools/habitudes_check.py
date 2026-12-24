# La leçon et ses habitudes, dans la vraie app (partie de test) : reprise en un toucher, explication, correction, fête de mon
# animal, réseau coupé à la fin, erreurs à revoir, « Juste 3 phrases », résultat gardé d'une ouverture à l'autre.
#   npm run triche -- --port 5297, puis : python tools/habitudes_check.py --port 5297 [--ecran se] [--captures <dossier>]
# Deux parties indépendantes (--partie lecon | suite), moins d’une minute chacune, l’une après l’autre : la partie de test
# est partagée, et Vite refuse un second serveur pour le même dossier.
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "safari": (390, 664), "android-petit": (360, 640), "couche": (844, 390), "ordinateur": (1366, 768)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15")
ap.add_argument("--partie", choices=["lecon", "suite"], default="lecon"); ap.add_argument("--captures"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="webkit")
a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"
W, H = ECRANS[a.ecran]
# Quatre QCM de la dernière leçon ; le premier est déjà raté, on en est au deuxième
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const course = COURSES.espagnol, ls = C.visibleLessons(course), l = ls.at(-1), passed = new Set(ls.slice(0, -1).map(x => x.id));
const qcms = (l, passed, n) => { const vus = new Set(), out = []; for (let i = 0; i < 40 && out.length < n; i++) for (const s of C.buildSession(course, l, passed))
  if (out.length < n && s.kind === 'qcm' && !s.reverse && !vus.has(s.item.t) && vus.add(s.item.t) && l.items.some(x => x.t === s.item.t)) out.push(s); return out.map((s, id) => ({ ...s, id })) };
const q = qcms(l, passed, 4), avant = ls.at(-2), presque = { ...C.createRun(qcms(avant, new Set(ls.slice(0, -2).map(x => x.id)), 5)), pos: 4, first: { 0: false, 1: true, 2: true, 3: true } };
console.log(JSON.stringify({ presque: { id: avant.id, run: presque }, id: l.id, total: ls.length, tout: Object.fromEntries(ls.flatMap(x => x.items).map(i => [i.t, i.tr])), run: { ...C.createRun(q), pos: 1, first: { 0: false } } }));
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
    triche("recommencer"); triche("lecons", D["total"] - 1); triche("jauge", {"nom": "ventre", "valeur": 50})
    c.add_init_script("""if (!localStorage.pret) { localStorage.pret = 1; localStorage.voice_muted = 1; localStorage.speech_off_until = Date.now() + 9e6;
        localStorage.quiz_espagnol_lesson = JSON.stringify({ id: %s, at: Date.now(), run: %s }) }
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""" % (json.dumps(D["id"]), json.dumps(D["run"])))
    pg = c.new_page(); erreurs = []; appels = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.on("request", lambda r: appels.append((r.url.split("/")[-1], r.post_data)) if "/rpc/" in r.url else None)
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    # Les fiches de l'accueil (nom, notifications) arrivent quand la pièce 3D est prête : fermées dès qu'elles gênent un toucher
    pg.add_locator_handler(bouton("^Plus tard"), lambda b: b.click())
    carte = pg.locator("button[class*=_lesson_]")
    pieces = lambda: c.request.post(f"{APP}/__triche/etat", data={}).json()["pieces"]
    def photo(nom):
        d = pg.evaluate("""() => { const m = document.querySelector('main'); return { defile: m.dataset.defile ?? null, trop: m.scrollHeight - m.clientHeight,
          hors: [...m.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.height && r.bottom > innerHeight + 1 && !b.closest("[class*=_liste_]") }).map(b => b.textContent) } }""")
        verifie(f"{nom} : tout tient à l'écran", d["defile"] is None and d["trop"] <= 1 and not d["hors"], d)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{nom}.png"))
    def pret():
        pg.wait_for_function("document.querySelectorAll('[class*=_step_]').length === 1"); pg.wait_for_timeout(450)
    def question(): return nu(pg.locator("[class*=_phrase_]").first.inner_text())
    def choix(juste=True):
        bonne = nu(D["tout"][next(t for t in D["tout"] if nu(t) == question())])
        tous = pg.locator("[class*=_choice_]"); textes = [nu(x) for x in tous.all_inner_texts()]
        tous.nth(next(i for i, x in enumerate(textes) if (x == bonne) == juste and tous.nth(i).is_enabled())).click()
    def ouvre():
        pg.goto(f"{APP}/Capy/", wait_until="commit"); carte.wait_for(timeout=60000); pg.wait_for_timeout(900)
        carte.click(trial=True)  # rien ne la cache : une fiche ouverte est fermée d'abord

    if a.partie == "lecon":
        ouvre()
        verifie("accueil : où l'on en est", "question 2 sur 4" in nu(carte.inner_text()), carte.inner_text()); photo("accueil-reprise")
        carte.click(); pret()
        verifie("un toucher ouvre l'exercice", question() == nu(D["run"]["queue"][1]["prompt"]), question()); photo("exercice")
        bouton("^Revoir l.explication").click(); bouton("^Reprendre").wait_for(); pg.wait_for_timeout(900); photo("explication")
        bouton("^Reprendre").click(); pret()
        choix(False); pg.wait_for_timeout(400); choix(False); bouton("^Continuer").wait_for(); pg.wait_for_timeout(500); bouton("^Continuer").click(); pret()
        for _ in range(2): choix(); pg.wait_for_timeout(1500); pret()
        verifie("le rattrapage arrive", pg.get_by_text("On réessaie").count() == 1)
        pg.wait_for_timeout(3000)  # le temps que mon animal soit prêt
        pg.route("**/rpc/complete_lesson", lambda r: r.abort()); pg.route("**/rpc/feed", lambda r: r.abort())
        avant = pieces(); choix(); pg.wait_for_timeout(1000)  # la 3e bonne réponse d'affilée
        venu = pg.evaluate("""() => { const v = document.querySelector('[class*=_taunt_] canvas'); if (!v) return -1; const k = document.createElement('canvas'); k.width = k.height = 60;
          return new Promise(ok => requestAnimationFrame(() => { const x = k.getContext('2d'); x.drawImage(v, 0, 0, 60, 60); ok(x.getImageData(0, 0, 60, 60).data.filter((n, i) => i % 4 === 3 && n > 40).length) })) }""")
        verifie("mon animal félicite à la 3e bonne réponse d'affilée", venu > 80, venu)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-fete.png"))
        pg.get_by_text("Ton résultat est gardé").wait_for(timeout=8000); pg.wait_for_timeout(900); photo("fin-sans-reseau")
        verifie("rien n'est payé sans réseau", pieces() == avant)
        pg.unroute("**/rpc/complete_lesson"); pg.unroute("**/rpc/feed"); bouton("^Réessayer maintenant").click()
        pg.locator("main").get_by_text("+10", exact=True).wait_for(timeout=8000); pg.wait_for_timeout(700)
        verifie("le résultat arrive : 5 / 10, 10 pièces", pieces() == avant + 10, pieces() - avant); photo("fin")
        # Les deux erreurs, puis une fin tranquille
        bouton("^Refaire mes 2 erreurs").click(); pret(); pg.wait_for_timeout(500)
        for i in range(2):
            choix(); pg.wait_for_timeout(2700)
            if i == 0: pret()
        bouton("^Terminer").wait_for(); pg.wait_for_timeout(900); photo("fin-erreurs")
        verifie("ses erreurs se revoient une seule fois", not bouton("^Revoir m").is_visible())
        pg.get_by_text("+5", exact=True).wait_for(timeout=22000); verifie("revoir ses erreurs : 5 pièces en tout", pieces() == avant + 15, pieces() - avant)
        verifie("séance courte : la bonne somme est envoyée", appels[-1][1] and json.loads(next(x[1] for x in reversed(appels) if x[0] == "feed_errors"))["correct"] == 2, appels[-3:])
        m = pg.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k => /^memoire_[0-9a-f-]+_espagnol$/.test(k))])")
        verifie("la phrase ratée reste à revoir (la revoir aussitôt ne la fait pas monter)", [x["l"] for x in m.values() if x["m"] > 0] == [1], m)
        bouton("^Terminer").click(); carte.wait_for(); pg.wait_for_timeout(900)
    else:
        ouvre()
        # Juste 3 phrases ; l'app se ferme sans réseau, le résultat part à l'ouverture suivante
        bouton("^Carnet").click(); pg.wait_for_timeout(1000); photo("carnet"); bouton("^Juste 3 phrases").click(); pret()
        pg.route("**/rpc/feed", lambda r: r.abort()); n = 0
        while pg.locator("[class*=_step_]").count() and n < 12:
            n += 1
            if n == 1: photo("trois-phrases"); choix(); pg.wait_for_timeout(2900); continue  # une bonne réponse (et peut-être la fête), puis n'importe quoi
            if pg.locator("[class*=_choice_]").count():
                pg.locator("[class*=_choice_]:enabled").first.click(); pg.wait_for_timeout(600)
                if bouton("^Continuer").is_visible(): bouton("^Continuer").click()
                elif pg.locator("[class*=_choiceGood_]").count(): pg.wait_for_timeout(1900)
                pg.wait_for_timeout(800)
            else:
                mots = pg.locator("[class*=_slot_] button:enabled")
                while mots.count() and not bouton("^Continuer").is_visible(): mots.first.click(); pg.wait_for_timeout(120)
                for _ in range(2):
                    if bouton("^Vérifier").is_enabled(): bouton("^Vérifier").click(); pg.wait_for_timeout(900)
                if bouton("^Continuer").is_visible(): bouton("^Continuer").click()
                pg.wait_for_timeout(1000)
        pg.get_by_text("Ton résultat est gardé").wait_for(timeout=8000)
        r = json.loads(pg.evaluate("localStorage.resultats"))[0]
        verifie("3 phrases, payées à la bonne réponse", r["total"] == 3 and 1 <= r["good"] == r["paie"], r)
        # Comme si une minute avait passé depuis la fermeture de l'app
        pg.evaluate("localStorage.resultats = JSON.stringify(JSON.parse(localStorage.resultats).map(r => ({ ...r, at: r.at - 60000 })))")
        pg.unroute("**/rpc/feed"); avant = pieces(); ouvre()
        verifie("envoyé à l'ouverture suivante", pieces() == avant + 2 * r["paie"] and pg.evaluate("localStorage.resultats") == "[]", pieces() - avant)
        verifie("et l'app le dit", pg.get_by_text("bien arrivé").count() == 1)
        triche("lecons", D["total"]); ouvre(); triche("memoire", 3); ouvre()
        verifie("tout réussi : la séance du jour", "Ta séance du jour" in nu(carte.inner_text()), carte.inner_text()); photo("a-jour")
        carte.click(); pret(); pg.wait_for_timeout(1200)  # « À toi de dire » se saute d'elle-même (micro coupé) : deux cartes se croisent
        photo("revision-du-jour"); verifie("elle s'ouvre d'un toucher", pg.get_by_role("progressbar").count() == 1 and pg.locator("[class*=_step_]").count() == 1, pg.locator("[class*=_step_]").count())
        # Une leçon réussie (4 sur 5) : l'écran de fin le plus chargé
        triche("lecons", D["total"] - 2); pg.evaluate("q => localStorage.quiz_espagnol_lesson = JSON.stringify({ ...q, at: Date.now() })", D["presque"]); ouvre()
        carte.click(); pret(); choix(); bouton("^Leçon suivante").wait_for(timeout=9000); pg.wait_for_timeout(1500); photo("fin-reussie")
        verifie("leçon réussie : les phrases apprises, et l'erreur à revoir", bouton("^Refaire mon erreur").is_visible() and pg.get_by_text("Tu sais maintenant dire").is_visible())
    verifie("aucune erreur dans la page", not erreurs, erreurs)
    b.close()
sys.exit(f"{fautes} défaut(s)" if fautes else 0)
