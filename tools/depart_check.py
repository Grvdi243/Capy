# La leçon de départ dans la vraie app (partie de test) : départ au plus haut, carte de l'accueil, chemin, leçon déjà connue
# ouverte et réussie, boutique.   npm run triche -- --port 5297, puis : python tools/depart_check.py --port 5297 --captures <dossier>
import argparse, json, pathlib, re, sys, time
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("--port", default="5188"); ap.add_argument("--captures", required=True)
ap.add_argument("--moteur", choices=["webkit", "chromium"], default="chromium"); a = ap.parse_args()
APP, D, fautes = f"http://127.0.0.1:{a.port}", pathlib.Path(a.captures), 0; D.mkdir(parents=True, exist_ok=True)
def verifie(nom, ok, detail=""):
    global fautes; fautes += not ok; print("ok    " if ok else "DEFAUT", nom, "" if ok else detail)
with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"])
    c = b.new_context(viewport={"width": 390, "height": 664}, locale="fr-FR", has_touch=True, device_scale_factor=2)
    triche = lambda nom, v=None: c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}).json()
    rpc = lambda nom, args={}: c.request.post(f"{APP}/__triche/rpc/{nom}", data=args).json()
    triche("recommencer"); triche("depart", 99)
    c.add_init_script("""localStorage.notify = "0"; sessionStorage.name_later = 1; localStorage.voice_muted = 1;
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })""")
    g = c.new_page(); g.set_default_timeout(20000); erreurs = []; g.on("pageerror", lambda e: erreurs.append(str(e)))
    g.add_locator_handler(g.get_by_role("button", name=re.compile("^Plus tard")).first, lambda x: x.click())
    bouton = lambda n: g.get_by_role("button", name=re.compile(n)).first
    vu = lambda nom: (g.wait_for_timeout(900), g.screenshot(path=str(D / f"{nom}.png")))
    dit = lambda: re.sub(r"\s+", " ", g.locator("main[class*=_screen_]").last.inner_text())
    def accueil():
        g.goto(f"{APP}/Capy/"); g.wait_for_selector("[class*=_socle_]", timeout=30000); g.wait_for_timeout(4500) # l'ouverture et la plongée
    accueil(); vu("1-accueil"); x = dit()
    verifie("la carte montre la leçon 5 du chapitre 2", "Chapitre 2" in x and "Leçon 5" in x, x)
    bouton("Carnet").tap(); g.wait_for_selector("[class*=_chapitre_]"); vu("2-carnet"); x = dit()
    verifie("rien n'est compté comme réussi", "0 sur 25" in x and "0 / 14" in x, x[:300])
    bouton("^1 Les bases|Les bases").tap(); vu("3-chapitre1"); verifie("le chapitre 1 est dit connu", "Les bases Déjà connu 0 / 11" in dit(), dit()[:200])
    g.locator("button[aria-label^='Saluer']").tap(); vu("4-fiche"); verifie("on peut la faire, pas de « S’ouvre après »", bouton("Faire cette leçon").is_visible() and "ouvre après" not in g.locator("[role=dialog]").inner_text())
    bouton("Faire cette leçon").tap(); g.wait_for_selector("[class*=_step_]"); vu("5-lecon"); x = dit(); verifie("c'est bien « Saluer »", "Hola" in x or "tal" in x or "Buen" in x, x[:200])
    bouton("Quitter").tap(); g.wait_for_selector("[class*=_chapitre_]"); vu("6-retour")
    for n, attendu in ((9, "pas encore réussie"), (13, "réussie")): # comme la fin de la leçon : sa note part au serveur
        r = rpc("note_lessons", {"p_notes": [{"lesson": "es-saludos", "n": n, "e": [], "t": {"construire": 4}, "at": int(time.time() * 1000)}]}); une = next(l for l in r if l["lesson_id"] == "es-saludos"); verifie(f"note {n} : {attendu}", bool(une["passed"]) == (n >= 12), une); time.sleep(1.1)
    accueil(); verifie("la leçon en cours n'a pas bougé", "Leçon 5" in dit()); bouton("Carnet").tap(); g.wait_for_selector("[class*=_chapitre_]"); g.wait_for_timeout(1500); bouton("Les bases").tap(); vu("7-carnet-apres"); x = dit(); verifie("une leçon réussie", "1 sur 25" in x and "1 / 11" in x, x[:300])
    verifie("aucune erreur dans la page", not erreurs, erreurs); b.close()
print("DEFAUTS :", fautes); sys.exit(bool(fautes))
