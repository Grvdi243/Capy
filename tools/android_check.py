# Contrôle d'Android : la touche Retour (CloseWatcher, qu'Échap déclenche aussi dans Chromium) dans la vraie app, et
# « Installer Capy » dans le menu, au format d'un téléphone Android. Aucune base en ligne n'est touchée.
#   python tools/android_check.py --partie ecrans|connexion|installer [--url http://127.0.0.1:5188/Capy/]   (npm run triche)
#   python tools/android_check.py --partie corde|bombe --url http://127.0.0.1:5247/Capy/                 (serveur des aperçus)
# --captures <dossier> : garde les images. Ne remplace pas l'essai sur un vrai téléphone (barre de gestes, clavier, fluidité).
import argparse, pathlib, re, sys
sys.stdout.reconfigure(encoding="utf-8")
from playwright.sync_api import sync_playwright, expect

ap = argparse.ArgumentParser()
ap.add_argument("--partie", required=True, choices=["ecrans", "connexion", "installer", "corde", "bombe"])
ap.add_argument("--url", default="http://127.0.0.1:5188/Capy/")
ap.add_argument("--size", default="412x839")
ap.add_argument("--captures", default="")
a = ap.parse_args()
W, H = (int(n) for n in a.size.split("x"))
fautes = []

# Compte les guetteurs vivants : 0 = Retour quitte l'app
COMPTE = """(() => { const Vrai = window.CloseWatcher; window.__guets = 0;
  window.CloseWatcher = class { constructor() { const w = new Vrai(); window.__guets++; this.w = w; let fini = false;
    const fin = () => { if (!fini) { fini = true; window.__guets-- } };
    w.onclose = () => { fin(); this.onclose?.() }; this.destroy = () => { fin(); w.destroy() } } } })()"""

with sync_playwright() as p:
    tel = {k: v for k, v in p.devices["Pixel 7"].items() if k != "default_browser_type"}
    tel["viewport"] = {"width": W, "height": H}
    nav = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    ctx = nav.new_context(**{**tel, "device_scale_factor": 1}, locale="fr-FR")
    ctx.add_init_script(COMPTE)
    ctx.add_init_script("localStorage.setItem('notify', '0')") # pas de fiche « Je peux t'appeler ? » par-dessus l'accueil
    if a.partie == "connexion": ctx.add_init_script("localStorage.setItem('triche_deconnecte', '1')")
    page = ctx.new_page()
    page.set_default_timeout(20000)
    # « isReady » : Three.js, écran quitté pendant que sa scène se prépare (js/animals.js) ; la scène est déjà abandonnée
    page.on("pageerror", lambda e: print("connu", e) if "isReady" in str(e) else fautes.append(f"erreur de la page : {e}"))

    def bouton(nom): return page.get_by_role("button", name=re.compile(nom, re.I)).first
    def touche(nom): bouton(nom).click(); page.wait_for_timeout(700)
    def retour(): page.keyboard.press("Escape"); page.wait_for_timeout(700)
    def voit(quoi, ou, present=True):
        try: (expect(ou).to_be_visible if present else expect(ou).to_have_count)(*([] if present else [0]), timeout=8000); print("ok   ", quoi)
        except AssertionError: fautes.append(quoi); print("FAUTE", quoi)
    def vaut(quoi, vrai):
        print("ok   " if vrai else "FAUTE", quoi)
        if not vrai: fautes.append(quoi)
    def cache_triche(): page.evaluate("[...document.querySelectorAll('div')].filter(d => d.shadowRoot).forEach(d => { d.style.display = 'none' })")
    def guets(): return page.evaluate("window.__guets")
    def photo(nom):
        if a.captures: page.screenshot(path=str(pathlib.Path(a.captures) / f"{nom}.png"))
    fiche = page.get_by_role("dialog")
    menu = page.get_by_role("button", name="Menu", exact=True)

    if a.partie in ("ecrans", "installer"):
        page.goto(a.url); menu.wait_for(timeout=45000)
        cache_triche()
        page.wait_for_timeout(1500)
        while fiche.count(): retour()

    if a.partie == "ecrans":
        vaut("accueil : Retour quitte l'app", guets() == 0)
        menu.click(); voit("le menu s'ouvre", fiche)
        retour(); voit("Retour ferme le menu", fiche, False); voit("… et on reste sur l'accueil", bouton("^Duels"))
        page.locator("[class*=_coinsBtn_]").click(); voit("la boutique", page.get_by_role("tab").first)
        retour(); voit("Retour : l'accueil", bouton("^Duels"))
        page.locator("[class*=_coinsBtn_]").click(); page.wait_for_timeout(700); page.get_by_role("tab").nth(1).click(); touche("^Aménager"); fini = bouton("^Terminé")
        voit("Aménager", fini)
        touche("Mes affaires"); voit("Mes affaires", fiche)
        retour(); voit("Retour ferme la fiche", fiche, False); voit("… et on aménage toujours", fini)
        retour(); voit("Retour termine Aménager : l'accueil", bouton("^Duels"))
        vaut("de nouveau, Retour quitte l'app", guets() == 0)
        touche("Espionner"); vaut("Espionner", guets() == 1); retour(); voit("Retour : l'accueil", bouton("^Duels"))
        touche("Chapitre"); voit("la leçon", bouton("C'est parti")); vaut("… Retour y répond", guets() == 1)
        retour(); voit("Retour : l'accueil", bouton("^Duels"))
        touche("Chapitre"); touche("C'est parti"); page.wait_for_timeout(600); voit("un exercice", bouton("^Quitter")); photo("exercice")
        retour(); voit("Retour : l'accueil", bouton("^Duels")); photo("accueil")

    if a.partie == "connexion":
        page.goto(a.url); lien = bouton("Inscription"); lien.wait_for(timeout=45000)
        cache_triche()
        vaut("connexion : Retour quitte l'app", guets() == 0); photo("connexion")
        lien.click(); prenom = page.get_by_placeholder(re.compile("prénom", re.I)); prenom.fill("Test"); page.keyboard.press("Enter")
        langue = page.get_by_role("radio").first; voit("étape de la langue", langue)
        langue.click(); voit("étape du compte", page.locator('input[type="password"]')); page.wait_for_timeout(500)
        retour(); voit("Retour : la langue", langue)
        retour(); voit("Retour : le prénom, toujours rempli", prenom); vaut("… rempli", prenom.input_value() == "Test")
        retour(); voit("Retour : la connexion", bouton("Inscription")); page.wait_for_timeout(500)
        vaut("puis Retour quitte l'app", guets() == 0)

    if a.partie == "installer":
        PROPOSE = """issue => { const e = new Event('beforeinstallprompt', { cancelable: true });
          e.prompt = async () => { window.__demandes = (window.__demandes ?? 0) + 1; return { outcome: issue } }; dispatchEvent(e); return e.defaultPrevented }"""
        ligne, go = page.get_by_text("Installer Capy", exact=True), page.get_by_role("button", name="Installer Capy")
        tient = lambda: page.locator("nav[role=dialog]").evaluate("e => e.scrollHeight <= e.clientHeight + 1")
        menu.click(); voit("sans proposition du navigateur : la consigne", page.get_by_text(re.compile("Dans Chrome"))); page.wait_for_timeout(900); photo("consigne")
        if H >= 780: vaut("le menu tient sans défiler", tient())
        vaut("la proposition est retenue", page.evaluate(PROPOSE, "dismissed"))
        voit("le bouton apparaît, menu ouvert", go); page.wait_for_timeout(300); photo("bouton")
        boite = go.bounding_box(); vaut("il tient dans le menu", boite and boite["x"] + boite["width"] <= min(W * .86, 350))
        go.click(); voit("refusé : la consigne revient", page.get_by_text(re.compile("Dans Chrome")))
        vaut("la demande est partie une fois", page.evaluate("window.__demandes") == 1)
        page.evaluate(PROPOSE, "accepted"); go.click(); page.evaluate("dispatchEvent(new Event('appinstalled'))")
        voit("installée : la ligne disparaît", ligne, False)
        page.evaluate(PROPOSE, "accepted"); voit("désinstallée depuis : elle revient", go)

    if a.partie in ("corde", "bombe"):
        page.goto(f"{a.url}design/apercu-{a.partie}.html?lent=1"); touche("Accepter")
        page.wait_for_function(f"window.__{'rope' if a.partie == 'corde' else 'bomb'}"); page.wait_for_timeout(1500)
        retour(); voit("Retour en plein duel : la confirmation", fiche); photo(a.partie)
        retour(); voit("Retour : on continue la partie", fiche, False); voit("… toujours en jeu", bouton("^Quitter"))
        retour(); voit("encore Retour : la confirmation", fiche)
    nav.close()
print(f"{a.partie} : " + ("tout est bon" if not fautes else " | ".join(fautes)))
sys.exit(bool(fautes))
