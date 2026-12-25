# La leçon dans la fleur, jouée dans la vraie app (partie de test). Défaut si une part ne dit pas la note, si une question arrive
# avant la fin de la voix + 0,6 s, si une réponse se perd en quittant, si la voix parle près du micro, ou si la leçon se bloque.
#   npm run triche -- --port 5333, puis : python tools/fleur_check.py --port 5333 --partie lecon|quitter|vues|dire|lent|fin|ecrire|moities [--ecran se] [--captures <dossier>]
# fin : la dernière question d'une leçon de 15, la fête et la fiche ; --note 13, --avant (une note de la dernière fois : 10), --refaire
# (remplir les trous, la note devient 15), --film (une vidéo dans --captures, 25 images par seconde), --passe (toucher pour passer la fête),
# --animal renard-roux, --malade : qui est au centre de la fleur ; --hors : le réseau coupé à la dernière réponse. dire : la carte « À toi de dire ».
# lent : les voix n'arrivent jamais (réseau faible), la leçon avance quand même ; le livre, à la dernière réponse, termine la leçon.
# ecrire : écouter, compléter, écrire sans l'accent (« ½ point »), écrire après une erreur, et « Je ne peux pas écouter maintenant ».
# moities : la pause d'une leçon nouvelle, ses 10 pièces, « Finir plus tard », la reprise sans repayer, la fin à 20 pièces ; --entier : les
# quinze exercices joués un par un (3 minutes) ; --vue refaite|revision : la même chose depuis le carnet, « Refaire la leçon » ou « Réviser » ; --hors : le réseau coupé à la pause. Sous WebKit (sans son ici), une fausse voix joue.
# Le rythme se mesure sous Chromium seulement (le WebKit de Windows n'a pas de son). Environ une minute par partie, l'une après l'autre
# sur un même serveur : la partie de test est partagée.
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "safari": (390, 664), "android-petit": (360, 640), "couche": (844, 390), "ipad": (768, 1024)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="safari"); ap.add_argument("--captures")
ap.add_argument("--partie", choices=["lecon", "quitter", "vues", "dire", "lent", "fin", "ecrire", "moities"], default="lecon"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="chromium")
ap.add_argument("--calme", action="store_true", help="mouvements réduits"); ap.add_argument("--theme"); ap.add_argument("--sombre", action="store_true")
ap.add_argument("--note", type=int, default=13); ap.add_argument("--avant", action="store_true"); ap.add_argument("--refaire", action="store_true"); ap.add_argument("--film", action="store_true")
ap.add_argument("--passe", action="store_true"); ap.add_argument("--langue", choices=["espagnol", "lingala", "anglais"], default="espagnol"); ap.add_argument("--texte", type=int, default=100); ap.add_argument("--animal", help="ex. renard-roux"); ap.add_argument("--malade", action="store_true"); ap.add_argument("--hors", action="store_true"); ap.add_argument("--entier", action="store_true"); ap.add_argument("--vue", choices=["lesson", "refaite", "revision"], default="lesson")
a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"; W, H = ECRANS[a.ecran]
# Huit exercices notés de toutes les sortes, avec une carte « Nouveau » ; toutes les phrases d'une même leçon
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const course = COURSES.espagnol, ls = C.visibleLessons(course), l = ls.at(-1), passed = new Set(ls.slice(0, -1).map(x => x.id)), pool = C.sessionPool(course, l, passed);
const de = (sorte, items) => C.exerciseOf(sorte, { items, lessonItems: l.items, drill: l.drills[0] }, pool), mots = l.items.filter(C.canTile), fr = l.items.filter(C.canTileTr), [a, b, c, d] = l.items;
const file = [{ kind: 'new', item: mots[0] }, de('sens', [a]), de('sens', [b]), de('dire', [c]), de('dire', [d]), de('traduire', [fr.at(-1)]), de('paires', l.items.slice(0, 5)), de('grammaire'), de('construire', [mots.at(-1)])].map((s, id) => ({ ...s, id }));
console.log(JSON.stringify({ id: l.id, total: ls.length, run: C.createRun(file) }));
"""], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
if a.partie == "fin":  # la 7e leçon, 14 questions déjà faites ; la dernière est un choix, les ratées aussi si possible (faciles à refaire)
    D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const [langue, note] = process.argv.slice(1), course = COURSES[langue], ls = C.visibleLessons(course), l = ls[6], passed = new Set(ls.slice(0, 6).map(x => x.id));
const q = C.buildSession(course, l, passed).filter(C.isGraded), d = q.findLastIndex(s => s.kind === 'qcm'), file = [...q.slice(0, d), ...q.slice(d + 1), q[d]].map((s, id) => ({ ...s, id }));
const rang = s => ['drill', 'qcm', 'tiles'].indexOf(s.kind) + 1 || 9, facile = file.slice(0, -1).sort((a, b) => rang(a) - rang(b)), rates = facile.slice(0, file.length - note).map(s => s.id);
const run = C.createRun(file); run.pos = file.length - 1; for (const s of file.slice(0, -1)) run.first[s.id] = !rates.includes(s.id);
console.log(JSON.stringify({ id: l.id, total: 7, run }));
""", a.langue, str(a.note)], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
if a.partie == "ecrire":
    D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const [langue] = process.argv.slice(1), course = COURSES[langue], ls = C.visibleLessons(course), l = ls[6], pool = C.sessionPool(course, l, new Set(ls.slice(0, 6).map(x => x.id)));
const tout = pool.filter(C.peutEcrire).filter(C.canTile), accent = tout.find(x => /[áéíóúñ’']/i.test(x.t)) ?? tout[0], [x, y, z, v] = tout.filter(i => i !== accent), siens = i => ls.find(k => k.items.includes(i)).items;
const file = [C.ecouteOf(x, pool), C.trouOf(y, siens(y)), C.dicteeOf(accent), C.dicteeOf(z), C.dicteeOf(v)].map((s, id) => ({ ...s, id }));
console.log(JSON.stringify({ id: l.id, total: 7, run: C.createRun(file) }));
""", a.langue], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
if a.partie == "moities":  # sans --entier : les six premiers exercices déjà faits, puis de même après la pause
    D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const [langue, entier, vue] = process.argv.slice(1), course = COURSES[langue], ls = C.visibleLessons(course), l = ls[6], faites = new Set(ls.slice(0, vue === 'lesson' ? 6 : 7).map(x => x.id)), pool = C.sessionPool(course, l, faites);
let run = C.createRun(vue === 'revision' ? C.buildReview(course, faites, { urgency: () => 0, level: () => 1 }) : C.buildSession(course, l, faites)); const pause = run.queue.findIndex(s => s.kind === 'pause'), avant = i => { for (i--; !C.isGraded(run.queue[i]); i--); return i };
if (entier !== 'true') while (run.pos < avant(pause)) run = C.advance(run, true, pool);
console.log(JSON.stringify({ id: vue === 'revision' ? 'review' : vue === 'refaite' ? 'review:' + l.id : l.id, titre: l.title, total: vue === 'lesson' ? 7 : 8, run }));
""", a.langue, "true" if a.entier else "", a.vue], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
if a.partie == "dire": D["run"]["queue"].insert(0, {"kind": "say", "item": max((s["item"] for s in D["run"]["queue"] if s["kind"] == "tiles" and not s.get("native")), key=lambda x: len(x["t"])), "id": 900})
if a.partie == "lent": D["run"]["queue"] = [s for s in D["run"]["queue"] if s["kind"] == "qcm" and s["reverse"]][:2]
Q = D["run"]["queue"]; CASE = {"lesson": "lesson", "refaite": "refaite", "revision": "review"}[a.vue]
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
# Le WebKit de Windows ne lit aucun son : la voix y « joue » 0,6 s, sinon les exercices à l'oreille cèdent leur place
FAUSSE_VOIX = """(() => { const P = HTMLMediaElement.prototype, ecoute = P.addEventListener; P.addEventListener = function (t, ...r) { if (t !== 'error') ecoute.call(this, t, ...r) }; let fin = 0; P.play = function () { clearTimeout(fin); setTimeout(() => this.dispatchEvent(new Event('playing')), 30);
  fin = setTimeout(() => { Object.defineProperty(this, 'ended', { value: true, configurable: true }); this.dispatchEvent(new Event('ended')) }, 600); return Promise.resolve() } })()"""
FLEUR = """() => { const d = document.querySelector('[class*=_nuit_]').dataset; return { n: +d.parts, pleines: +d.justes, vides: +d.vides, demis: +d.demis } }"""  # moteurFleur.ts dis()

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--autoplay-policy=no-user-gesture-required"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, device_scale_factor=2, reduced_motion="reduce" if a.calme else "no-preference", color_scheme="dark" if a.sombre else "light", **({"record_video_dir": a.captures, "record_video_size": {"width": W, "height": H}} if a.film else {}))
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v})
    triche("recommencer")
    if a.langue != "espagnol": triche("langue", a.langue)
    triche("lecons", D["total"] - 1)
    if a.animal: triche("animal", a.animal)
    if a.malade: triche("fievre")
    if a.avant: triche("notes")
    if a.moteur == "webkit": c.add_init_script(FAUSSE_VOIX)
    c.add_init_script(ECOUTE); c.add_init_script("""if (!localStorage.pret) { localStorage.pret = 1; localStorage.notify = '0'; localStorage.music = 'off'; localStorage.speech_ok = 1; %s
        localStorage.quiz_%s = JSON.stringify({ id: %s, at: Date.now(), run: %s }) }
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""" % (f"localStorage.theme = '{a.theme}';" if a.theme else "", f"{a.langue}_{CASE}", json.dumps(D["id"]), json.dumps(D["run"])))
    if a.texte != 100: c.add_init_script("document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '%s%%' })" % a.texte)
    pg = c.new_page(); erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e))); pg.set_default_timeout(12000)
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    pg.add_locator_handler(bouton("^Plus tard"), lambda x: x.click())
    carte = pg.locator("[class*=_lesson_]").first; n_photo = 0
    def photo(nom):
        global n_photo
        n_photo += 1
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}{'-' + a.theme if a.theme else ''}{'-sombre' if a.sombre else ''}-{n_photo:02}-{nom}.png"))
    def ouvre(): pg.goto(f"{APP}/Capy/", wait_until="commit"); carte.wait_for(timeout=60000); pg.wait_for_timeout(900); carte.click()
    def au_carnet():  # « Refaire la leçon » et « Réviser » partent du carnet
        pg.goto(f"{APP}/Capy/", wait_until="commit"); carte.wait_for(timeout=60000); pg.wait_for_timeout(900); bouton("^Carnet").click(); pg.locator("button[class*=_titre_]").first.wait_for(); pg.wait_for_timeout(700)
        if a.vue == "refaite": pg.locator("button[class*=_ligne_]").nth(6).click(); pg.locator("[class*=_feuillet_]").wait_for(); pg.wait_for_timeout(600)
    if a.vue != "lesson": ouvre = lambda: (au_carnet(), bouton("question \\d+ sur 15").click())
    def titre(i):  # ce qui prouve qu'on est bien sur l'exercice i
        s = Q[i]; return s["item"]["t"] if s["kind"] == "new" else s.get("prompt") or "Associe les paires"
    def arrive(i):
        pg.wait_for_function("t => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && !document.querySelector('[data-roule]') && s[0].textContent.replace(/\\s+/g, ' ').includes(t) }", arg=nu(titre(i))[:24], timeout=12000); pg.wait_for_timeout(420)
    def choix(t):  # pendant que les mots roulent, un bouton porte deux textes : on attend le bon
        for _ in range(50):
            lus = [nu(x) for x in pg.locator("[class*=_choice_]").all_inner_texts()]
            if nu(t) in lus: return pg.locator("[class*=_choice_]").nth(lus.index(nu(t))).click()
            pg.wait_for_timeout(150)
        raise SystemExit(f"réponse introuvable : {t} dans {lus}")
    def mots(phrase):
        for m in re.findall(r"[^\s/¿?¡!.,;:]+[^\s/]*", phrase): pg.locator("[class*=_slot_] button").filter(has_text=re.compile(rf"^{re.escape(m.strip('¿?¡!.,;:'))}$", re.I)).first.click(); pg.wait_for_timeout(60)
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

    # Joue la question affichée, quelle qu'elle soit, d'après le déroulé gardé sur l'appareil
    def enregistre(): return json.loads(pg.evaluate("c => localStorage['quiz_' + c] ?? 'null'", f"{a.langue}_{CASE}"))
    def nouvelle(): pg.wait_for_function("(() => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && !s[0].dataset.vu && !document.querySelector('[data-roule]') })()", timeout=20000); pg.evaluate("document.querySelector('[class*=_step_]').dataset.vu = 1"); pg.wait_for_timeout(700)
    def ecris(t): pg.locator("main form input").fill(t); bouton("^Vérifier").click()
    def joue_etape(s):
        k = s["kind"]
        if k in ("new", "say", "scene"): pg.wait_for_timeout(200); bouton("^Suivant").click()
        elif k in ("qcm", "drill", "ecoute", "trou"): choix(s["answer"])
        elif k == "tiles": mots(s["item"]["t"])
        elif k == "dictee": ecris(s["item"]["t"])
        else:
            g = pg.locator("[class*=_grid_] button")
            for q in s["pairs"]: g.nth(s["left"].index(q["id"]) * 2).click(); g.nth(s["right"].index(q["id"]) * 2 + 1).click(); pg.wait_for_timeout(120)
    def tient(nom):
        d = pg.evaluate("() => { const m = document.querySelector('main'); return { defile: m.dataset.defile ?? null, serre: m.dataset.serre ?? 0, nu: m.dataset.nu ?? null, hors: [...m.querySelectorAll('button, input')].filter(b => b.offsetHeight && (b.getBoundingClientRect().bottom > innerHeight + 1 || b.getBoundingClientRect().top < 0)).map(b => b.textContent) } }")
        verifie(f"{nom} : tout tient (cran {d['serre']}{', sans fleur' if d['nu'] is not None else ''})", d["defile"] is None and not d["hors"], d)
    pieces = lambda: c.request.post(f"{APP}/__triche/etat", data={}).json()["pieces"]

    if a.partie == "ecrire":
        ouvre(); nouvelle(); photo("ecoute"); tient("écouter"); s = Q[0]
        verifie("la phrase à écouter n'est pas écrite", nu(s["item"]["t"]) not in nu(pg.locator("main").first.inner_text()))
        if a.moteur == "chromium":  # réécouter au ralenti plus de six secondes après l'arrivée : rien ne coupe la voix
            pg.evaluate("(() => { window.__arrets = []; const joue = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.addEventListener('pause', () => window.__arrets.push(this.ended), { once: true }); return joue.apply(this, arguments) } })()")
            for _ in range(6): bouton("^Lentement").click(); pg.wait_for_timeout(900)
            bouton("^Lentement").click(); pg.wait_for_timeout(5000); arrets = pg.evaluate("window.__arrets"); verifie("« Lentement » va jusqu'au bout", arrets and arrets[-1], arrets)
        choix(s["answer"]); pg.wait_for_timeout(700); photo("ecoute-juste"); verifie("juste : la phrase apparaît", nu(s["item"]["t"]) in nu(pg.locator("[class*=_step_]").first.inner_text()))
        nouvelle(); photo("trou"); tient("compléter"); verifie("la voix ne donne pas le mot", not [x for x in pg.evaluate("(() => { const e = window.__j.findLastIndex(x => x.exercice); return window.__j.slice(e) })()") if "voix" in x])
        choix(Q[1]["answer"]); pg.wait_for_timeout(700); photo("trou-juste")
        import unicodedata
        sans = lambda t: "".join(x for x in unicodedata.normalize("NFD", t) if unicodedata.category(x) != "Mn").replace("’", "").replace("'", "")
        nouvelle(); photo("dictee"); tient("écrire"); t = Q[2]["item"]["t"]; haut = pg.locator("main form input").bounding_box(); verifie("on écrit dans la moitié du haut", haut["y"] + haut["height"] < H * .55 or a.ecran == "couche", haut)
        pg.locator("main form input").click(); pg.locator("main form input").fill(sans(t)); photo("dictee-tapee"); demi = sans(t) != t; pg.keyboard.press("Enter")
        pg.wait_for_timeout(700); photo("dictee-vol"); pg.wait_for_timeout(700); photo("dictee-juste"); tient("écrit")
        if demi: verifie("sans l'accent : ½ point", pg.get_by_text("½ point").count() == 1); f = pg.evaluate(FLEUR); verifie("une part à moitié", (f["pleines"], f["demis"]) == (3, 1), f)
        nouvelle(); ecris("zzz " + Q[3]["item"]["t"].split()[-1]); pg.wait_for_timeout(700); photo("dictee-ratee"); tient("écrire, encore un essai"); verifie("le champ reste, avec les mots reconnus", pg.locator("main form input").count() == 1 and pg.locator("[data-mot]").count() > 0)
        verifie("plus de « Je ne peux pas » après un essai", bouton("^Je ne peux pas").count() == 0); ecris("zzz"); bouton("^Continuer").wait_for(); pg.wait_for_timeout(800); photo("dictee-correction"); tient("la correction"); bouton("^Continuer").click()
        nouvelle(); bouton("^Je ne peux pas").click(); pg.locator("[class*=_slot_]").first.wait_for(); pg.wait_for_timeout(1500); photo("remplacee"); tient("à la place : construire")
        verifie("rien ne parle pendant « je ne peux pas écouter »", not [x for x in pg.evaluate("(() => { const e = window.__j.findLastIndex(x => /^Je ne peux/.test(x.clic ?? '')); return window.__j.slice(e) })()") if "voix" in x])
        mots(Q[4]["item"]["t"]); nouvelle(); r = enregistre()["run"]; s = r["queue"][r["pos"]]; verifie("la dictée ratée revient en « comment dit-on »", s.get("retry") and s["kind"] == "qcm" and s["reverse"], s); joue_etape(s)
        fiche = pg.locator("[class*=_fiche_]"); fiche.wait_for(timeout=20000); pg.wait_for_timeout(1500); photo("fin"); note = nu(pg.locator("[data-note]").inner_text()).replace(" ", "")
        verifie("la note, arrondie en sa faveur", note == "4/5", note)
    elif a.partie == "moities":
        ouvre(); avant = pieces()
        def jusqua(fin):  # joue ce qui reste
            while True:
                nouvelle(); r = enregistre()
                if not r or fin(r["run"]["queue"][r["run"]["pos"]]): return
                s = r["run"]["queue"][r["run"]["pos"]]; print("      ", r["run"]["pos"], s["kind"], flush=True)
                derniere = r["run"]["pos"] == len(r["run"]["queue"]) - 1; joue_etape(s)
                if derniere: return
        if a.hors: nouvelle(); c.set_offline(True); r = enregistre()["run"]; joue_etape(r["queue"][r["pos"]]); nouvelle()
        else: jusqua(lambda s: s["kind"] == "pause")
        pg.locator("[data-pause]").wait_for(); pg.wait_for_timeout(1300); photo("pause"); tient("la pause"); f = pg.evaluate(FLEUR); verifie("sept parts ouvertes sur quinze", (f["n"], f["pleines"]) == (15, 7), f)
        texte = nu(pg.locator("[class*=_fiche_]").inner_text()); print("      ", texte)
        if a.hors: verifie("hors réseau : « … », pas de pièces inventées", "…" in texte and "+" not in texte, texte); c.set_offline(False); pg.evaluate("dispatchEvent(new Event('online'))"); pg.locator("main").first.get_by_text("+10").wait_for(timeout=30000)
        else: verifie("les pièces de la moitié", "+10" in texte, texte)
        verifie("dix pièces, une seule fois", pieces() - avant == 10, pieces() - avant)
        bouton("^Finir plus tard").click()
        if a.vue == "lesson": carte.wait_for(); pg.wait_for_timeout(900); photo("accueil"); verifie("l'accueil : question 8 sur 15", "question 8 sur 15" in nu(carte.inner_text()), carte.inner_text())
        else: bouton("question 8 sur 15").wait_for(); pg.wait_for_timeout(900); photo("carnet"); verifie("le carnet : question 8 sur 15", True)
        if not a.entier:  # jusqu'au dernier exercice
            r = enregistre(); run = json.loads(subprocess.run(["node", "--input-type=module", "-e", "import * as C from './js/course.js'; let r = JSON.parse(process.argv[1]); while (r.pos < r.queue.length - 1) r = C.advance(r, true, []); console.log(JSON.stringify(r))", json.dumps(r["run"])], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
            pg.evaluate("([c, r]) => { localStorage['quiz_' + c] = JSON.stringify(r) }", [f"{a.langue}_{CASE}", {**r, "run": run}])
        ouvre(); verifie("rouvrir ne repaie pas", pieces() - avant == 10); jusqua(lambda s: False)
        fiche = pg.locator("[data-note]"); fiche.wait_for(timeout=20000); pg.locator("main").first.get_by_text("+20").wait_for(timeout=30000); pg.wait_for_timeout(900); photo("fin"); tient("la fin")
        verifie("vingt pièces en tout", pieces() - avant == 20, pieces() - avant); verifie("la leçon est réussie" if a.vue == "lesson" else "la progression ne bouge pas", c.request.post(f"{APP}/__triche/etat", data={}).json()["lecons"] == 7)
    elif a.partie == "lecon":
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
                repond(i); pleines += 1; pg.wait_for_timeout(420); photo("vol"); pg.wait_for_timeout(900); photo("juste")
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
    elif a.partie == "fin":
        T = len(Q); ouvre(); arrive(T - 1); photo("derniere"); t0 = pg.evaluate("performance.now()"); c.set_offline(a.hors); repond(T - 1)
        fiche = pg.locator("[class*=_fiche_]")
        def joue(nom):  # la fête, image par image si demandé, puis la fiche
            sans = a.calme or a.ecran == "couche"  # mouvements réduits, téléphone couché : la fiche tout de suite
            if not sans: pg.locator("[class*=_moment_]").wait_for()
            if a.film or sans: fiche.wait_for(timeout=15000)
            elif a.passe: pg.wait_for_timeout(900); pg.mouse.click(W / 2, H / 2)
            else: pg.wait_for_timeout(3300); photo(f"{nom}-compte"); pg.wait_for_timeout(1500); photo(f"{nom}-fete")
            fiche.wait_for(); pg.wait_for_timeout(120); photo(f"{nom}-arrive"); pg.wait_for_timeout(1500); photo(f"{nom}-fiche")
            d = pg.evaluate("() => { const m = document.querySelector('main'); return { defile: m.dataset.defile ?? null, serre: m.dataset.serre ?? 0, nu: m.dataset.nu ?? null, hors: [...m.querySelectorAll('button')].filter(b => b.offsetHeight && b.getBoundingClientRect().bottom > innerHeight + 1).map(b => b.textContent) } }")
            verifie(f"{nom} : tout tient (cran {d['serre']})", d["defile"] is None and not d["hors"], d); verifie(f"{nom} : la fleur reste", d["nu"] is None or a.ecran == "couche", d)
            f = pg.evaluate(FLEUR); print("      ", nu(fiche.inner_text())[:420]); return f, nu(pg.locator("[data-note]").inner_text()).replace(" ", "")
        f, note = joue("fin"); verifie("la note est celle de la fleur", (f["pleines"], f["vides"], note) == (a.note, T - a.note, f"{a.note}/{T}"), (f, note))
        verifie("la dernière fois et aujourd'hui", fiche.get_by_role("img", name=re.compile("La dernière fois")).count() == int(a.avant))
        if a.refaire:
            bouton("^Refaire").click(); parts = a.note
            for i in range(T - a.note):
                pg.wait_for_function("n => { const s = document.querySelectorAll('[class*=_step_]'); return s.length === 1 && !document.querySelector('[data-roule]') && +document.querySelector('[class*=_nuit_]').dataset.justes === n && !s[0].dataset.vu && s[0].querySelector('button') }", arg=parts); pg.evaluate("document.querySelector('[class*=_step_]').dataset.vu = 1"); pg.wait_for_timeout(900)
                if i == 0: photo("trous"); f = pg.evaluate(FLEUR); verifie("la même fleur, avec ses trous", (f["n"], f["pleines"], f["vides"]) == (T, a.note, T - a.note), f)
                ici = nu(pg.locator("[class*=_phrase_]").first.inner_text()); s = next(x for x in Q if nu(x.get("prompt", "")) == ici)
                choix(s["answer"]) if s["kind"] != "tiles" else mots(s["item"]["t"]); parts += 1; pg.wait_for_timeout(1100)
            f, note = joue("refait"); verifie("tous les trous sont remplis : la note de la leçon", (f["pleines"], f["vides"], note) == (T, 0, f"{T}/{T}"), (f, note)); verifie("ses erreurs se refont une seule fois", bouton("^Refaire").count() == 0)
    elif a.partie == "lent":
        pg.route(re.compile(r"/audio/(?!sfx|musique).*\.mp3"), lambda r: None); ouvre(); arrive(0); t0 = pg.evaluate("performance.now()"); repond(0); arrive(1)
        d = pg.evaluate("performance.now()") - t0; verifie(f"la suite n'attend pas une voix qui n'arrive pas : {d / 1000:.1f} s", d < 5500)
        repond(1); pg.wait_for_timeout(300); bouton("^Revoir l.explication").click(); pg.locator("[data-note]").wait_for(); verifie("le livre, pendant la dernière fête, termine la leçon", "2/2" in nu(pg.locator("[data-note]").inner_text()).replace(" ", ""))
    elif a.partie == "dire":
        ouvre(); pg.locator("[class*=_mic_]").first.wait_for(); pg.wait_for_timeout(1500); photo("dire"); f = pg.evaluate(FLEUR); verifie("elle ne compte pas dans la fleur", f["n"] == len([x for x in Q if x["kind"] not in ("new", "say")]), f)
        verifie("aucune voix ne part toute seule", not [x for x in pg.evaluate("window.__j") if "voix" in x])
    elif a.partie == "vues":  # une demi-minute : de quoi regarder un thème, un écran, un moteur
        ouvre(); arrive(0); pg.wait_for_timeout(700); photo("nouveau"); repond(0); arrive(1); photo("question")
        repond(1); pg.wait_for_timeout(420); photo("vol"); pg.wait_for_timeout(900); photo("juste"); arrive(2)
        repond(2, False); pg.wait_for_timeout(500); photo("rate"); repond(2, False); pg.wait_for_timeout(850); photo("moquerie"); pg.wait_for_timeout(1300); photo("correction")
    else:
        ouvre()
        # Le micro touché avant le départ de la voix : elle ne part plus
        micro = pg.locator("[class*=_mic_]"); pg.locator("[class*=_step_]").wait_for()
        if micro.count():
            pg.evaluate("window.__j.length = 0"); micro.first.evaluate("b => b.click()"); pg.wait_for_timeout(1500)
            verifie("rien ne parle dans le micro", not [x for x in pg.evaluate("window.__j") if "voix" in x], pg.evaluate("window.__j"))
        else: print("       pas de micro ici : non vérifié")
        arrive(0); bouton("^Suivant").click(); arrive(1)
        # Quitter pendant la fête : la réponse est gardée, rien ne parle ni n'avance ensuite
        repond(1); pg.wait_for_timeout(250); bouton("^Quitter").click(); carte.wait_for(); pg.evaluate("window.__j.length = 0"); pg.wait_for_timeout(3000)
        verifie("quitter : plus rien ne parle ni n'avance", not [x for x in pg.evaluate("window.__j") if "voix" in x or "exercice" in x], pg.evaluate("window.__j"))
        run = pg.evaluate("JSON.parse(localStorage.quiz_espagnol_lesson).run"); verifie("la réponse est gardée", (run["pos"], run["first"]) == (2, {"1": True}), run["first"])
        # Un premier essai raté, on quitte : à la reprise la part reste vide, même si on réussit
        carte.click(); arrive(2); f = pg.evaluate(FLEUR); verifie("reprise : la fleur revient telle quelle", (f["pleines"], f["vides"]) == (1, 0), f)
        repond(2, False); pg.wait_for_timeout(300); bouton("^Quitter").click(); carte.wait_for(); pg.wait_for_timeout(600); carte.click(); arrive(2); photo("reprise")
        repond(2); pg.wait_for_timeout(1300); f = pg.evaluate(FLEUR); verifie("un premier essai raté reste un trou", (f["pleines"], f["vides"]) == (1, 1), f)
        arrive(3)
        # Pas de fichier de voix, puis plus de réseau pour elles : la leçon avance quand même
        pg.route("**/audio/espagnol/**", lambda r: r.abort()); t = pg.evaluate("performance.now()"); repond(3); arrive(4)
        verifie("voix introuvable : la leçon continue", pg.evaluate("performance.now()") - t < 7000, pg.evaluate("performance.now()") - t)
        bouton("^Couper").click(); repond(4); arrive(5); verifie("voix coupée : la leçon continue", True)
    d = pg.evaluate("() => { const m = document.querySelector('main'); return m?.dataset.defile ?? null }"); verifie("rien ne défile", d is None, d)
    verifie("aucune erreur dans la page", not erreurs, erreurs[:3]); c.close(); b.close()
sys.exit(f"{fautes} défaut(s)" if fautes else 0)
