# Le suivi d'usage dans la vraie app (partie de test) : rien avant le oui, le chemin noté, la page rechargée, l'arrêt.
#   npm run triche -- --port 5321, puis : python tools/usage_check.py --port 5321 [--ecran se] [--captures <dossier>] [--moteur chromium]
import argparse, json, pathlib, re, subprocess, sys
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
RACINE = pathlib.Path(__file__).resolve().parent.parent
ECRANS = {"iphone15": (393, 759), "se": (375, 647), "android-petit": (360, 640), "ordinateur": (1366, 768)}
ap = argparse.ArgumentParser()
ap.add_argument("--port", default="5188"); ap.add_argument("--ecran", choices=list(ECRANS), default="iphone15")
ap.add_argument("--captures"); ap.add_argument("--moteur", choices=["webkit", "chromium"], default="webkit")
ap.add_argument("--texte", type=int, default=100, help="taille du texte, en %%")
a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"
W, H = ECRANS[a.ecran]
fautes = 0
def verifie(nom, ok, detail=""):
    global fautes
    fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else detail)

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": W, "height": H}, locale="fr-FR", has_touch=True, device_scale_factor=2, **({} if a.ecran == "ordinateur" else {"user_agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1"}))
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}).json()
    triche("recommencer"); triche("lecons", 3)
    c.add_init_script("""localStorage.usage_dev = 1; localStorage.notify = "0"; localStorage.voice_muted = 1; localStorage.speech_off_until = Date.now() + 9e6;
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important } html { font-size: %d%% }'; document.head.append(s) })""" % a.texte)
    pg = c.new_page(); pg.set_default_timeout(8000); erreurs, envois, reponses = [], [], []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.on("request", lambda r: envois.append(json.loads(r.post_data)) if r.url.endswith("/rpc/save_visit") else None)
    pg.on("request", lambda r: reponses.append(json.loads(r.post_data)) if r.url.endswith(("/rpc/set_usage", "/rpc/reponds_lieu")) else None)
    bouton = lambda nom: pg.get_by_role("button", name=re.compile(nom)).first
    def photo(nom):
        pg.wait_for_timeout(500)
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{nom}.png"))
    def cache(on):  # l'app passe à l'arrière-plan : le moment où la visite part à coup sûr
        pg.evaluate("on => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }", on); pg.wait_for_timeout(500)
    def accueil(): pg.goto(f"{APP}/Capy/", wait_until="commit"); pg.locator("[class*=_lesson_]").first.wait_for(timeout=60000)

    accueil()
    bouton("^Oui, d'accord").wait_for(timeout=30000); photo("fiche")
    boites = [bouton(n).bounding_box() for n in ("^Non merci", "^Oui, d'accord")]
    verifie("oui et non ont la même taille", abs(boites[0]["width"] - boites[1]["width"]) < 1 and boites[0]["height"] == boites[1]["height"], boites)
    fiche = pg.locator("[class*=_contenu_]").last.evaluate("e => [e.scrollHeight, e.clientHeight]")
    verifie("la fiche tient sans défiler", fiche[0] <= fiche[1] + 1, fiche)
    verifie("rien n'est parti ni gardé avant le oui", not envois and not pg.evaluate("Object.keys(localStorage).some(k => /^usage_0/.test(k))"))
    bouton("^Oui, d'accord").click(); pg.wait_for_timeout(700)

    # Un peu avec lui, la boutique, une leçon commencée, son explication, puis on la quitte
    x, y = W / 2, H * .42
    pg.mouse.click(x, y); pg.wait_for_timeout(3000)
    pg.locator("[class*=_coins_]").first.click(); pg.wait_for_timeout(2500)
    bouton("^Retour").click(); pg.wait_for_timeout(1200)
    pg.locator("button[class*=_lesson_]").first.click(); pg.wait_for_timeout(1500)
    bouton("^C.est parti").click(); pg.wait_for_timeout(1500)
    for _ in range(2): bouton("^Suivant").click(); pg.wait_for_timeout(1300)
    photo("exercice")
    pg.locator("[class*=_head_] button").nth(1).click(); pg.wait_for_timeout(1300)
    bouton("^Reprendre").click(); pg.wait_for_timeout(1500)
    bouton("^Quitter").click(); pg.wait_for_timeout(1200)
    cache(True); cache(False)
    etapes = envois[-1]["p_info"]["etapes"]; print("      ", json.dumps(envois[-1], ensure_ascii=False)[:1500])
    chemin = [e["e"] for e in etapes]
    verifie("le chemin, dans l'ordre", chemin == ["home", "shop", "home", "lesson", "quiz", "lesson", "quiz", "home"], chemin)
    verifie("le temps avec lui", etapes[0].get("m", 0) >= 2, etapes[0])
    q = [e for e in etapes if e["e"] == "quiz"]
    verifie("la leçon, ses exercices, pas finie", all(e["l"] and e["n"] > 10 and e["x"] and not e["fini"] for e in q) and q[1]["x"][0]["i"] >= 2, q)
    verifie("l'ouverture d'avant l'accord n'est pas mesurée", "ouverture" not in envois[-1]["p_info"])

    i = envois[-1]["p_info"]
    verifie("le lieu et l'appareil, après ce oui", i.get("lieu") == {"pays": "BE", "ville": "Liège", "rayon": 20} and i.get("tz") and (a.ecran == "ordinateur" or (i["telephone"] == "iPhone" and i.get("ecran") == f"{W}x{H}@2")), i)

    # Et le tableau de bord la lit : mêmes secondes, une leçon laissée en route une seule fois
    lu = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import { resume } from './tools/usage/analyse.mjs'; import { readFileSync } from 'node:fs';
const v = JSON.parse(readFileSync(0, 'utf8')), r = resume({ personnes: [{ id: 'x', nom: 'X', tz: 'Europe/Brussels' }], visites: [{ user_id: 'x', id: v.p_id, at: Date.now() - v.p_age * 1000, info: v.p_info }] }, { jours: 7, maintenant: Date.now() });
console.log(JSON.stringify({ actif: r.chiffres.actif, act: r.chiffres.act, sorties: r.lecons.map(l => l.sorties.length) }))"""], input=json.dumps(envois[-1]), cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
    verifie("le tableau de bord lit la même chose", lu["actif"] == sum(e["a"] for e in etapes) and lu["sorties"] == [1] and lu["act"]["animal"] > 0 and lu["act"]["shop"] > 0 and lu["act"]["lecon"] > 0, lu)

    # Page rechargée : la même visite
    avant = envois[-1]["p_id"]; accueil(); pg.wait_for_timeout(2500); cache(True); cache(False)
    e = envois[-1]["p_info"]["etapes"]
    verifie("rechargée : la même visite continue", envois[-1]["p_id"] == avant and e[-1].get("rc") == 1 and len(e) == 9, [envois[-1]["p_id"], avant, len(e), e[-1]])
    verifie("la question n'est pas reposée", not bouton("^Oui, d'accord").is_visible())

    # Un oui d'avant, quand la question ne parlait pas du lieu : on la pose, et un non ne coupe pas le reste
    rpc = lambda nom, **x: c.request.post(f"{APP}/__triche/rpc/{nom}", data=x)
    rpc("set_usage", p_ok=False); rpc("set_usage", p_ok=True); pg.evaluate("Object.keys(localStorage).filter(k => /^usage_0/.test(k)).forEach(k => localStorage.removeItem(k)); sessionStorage.removeItem('usage_vu')")
    accueil(); bouton("^Oui, d'accord").wait_for(timeout=30000); photo("fiche-lieu")
    verifie("l'ancien oui : une question de plus, qui tient sans défiler", pg.get_by_text("Une question de plus").first.is_visible() and pg.locator("[class*=_contenu_]").last.evaluate("e => e.scrollHeight - e.clientHeight") <= 1)
    bouton("^Non merci").click(); pg.wait_for_timeout(700); pg.mouse.click(x, y); pg.wait_for_timeout(500); cache(True); cache(False)
    i = envois[-1]["p_info"]
    verifie("non au lieu : la visite continue, sans lui", reponses[-1] == {"p_ok": False} and i["etapes"] and not {"lieu", "ecran", "tz"} & set(i), i)

    # Au menu : couper efface, et plus rien ne part
    bouton("^Menu").click(); pg.wait_for_timeout(900); photo("menu")
    m = pg.locator("[class*=_drawer_]").evaluate("e => [e.dataset.defile ?? null, e.scrollHeight - e.clientHeight]")
    verifie("le menu tient sans défiler", m[0] is None and m[1] <= 1, m)
    s = pg.get_by_role("switch", name="Arrêter et tout effacer"); s.click(); pg.wait_for_timeout(700)
    verifie("couper le dit au serveur", reponses[-1] == {"p_ok": False}, reponses)
    n = len(envois); bouton("^Fermer").click(); pg.wait_for_timeout(500); pg.mouse.click(x, y); cache(True); cache(False)
    verifie("coupé : rien ne part, rien n'est gardé", len(envois) == n and not pg.evaluate("Object.keys(localStorage).some(k => /^usage_0/.test(k))"), len(envois) - n)
    bouton("^Menu").click(); pg.wait_for_timeout(900); pg.get_by_role("switch", name="Accepter que Capy note").click(); pg.wait_for_timeout(900)
    verifie("rallumer au menu montre d'abord ce qui est noté", bouton("^Oui, d'accord").is_visible() and pg.get_by_text("Tu m'aides à m'améliorer").first.is_visible() and len(envois) == n)
    erreurs = [e for e in erreurs if "access control checks" not in e]  # WebKit : les requêtes que la page rechargée a coupées
    verifie("aucune erreur dans la page", not erreurs, erreurs)
    b.close()
print("TOUT EST BON" if not fautes else f"{fautes} défaut(s)"); sys.exit(bool(fautes))
