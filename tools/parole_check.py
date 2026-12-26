# Sa bulle, dans la vraie app (partie de test) : entière, lisible, jamais sur sa tête, un bouton ou les jauges ; et la vie à la maison.
#   npx vite --config design/accueil/essai.config.mjs --port 5371, puis : python tools/parole_check.py --port 5371 --partie place|vie
#     [--ecran se,safari,…] [--moteur webkit] [--texte 130] [--langue lingala] [--animal cygne] [--age 400] [--sombre] [--calme] [--captures <dossier>]
#   place : chaque phrase de la langue, sens fermé puis ouvert, mesurée à chaque image pendant qu'il vit sa vie.
#   coupe : il part chasser entre la décision et la bulle ; elle ne doit pas clignoter.
#   --promeneur : le hasard l'envoie toujours se promener ; ce qu'il a à dire (bonjour, phrase secrète) passe quand même avant.
#   ouverture, repas, secret, caresse, malade, fete (malade, et sa fête de croissance attend) : la vie à la maison, sans rien forcer (une minute chacune, à lancer ensemble sur des ports différents).
import argparse, json, pathlib, sys, time
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
from parole_commun import BULLE, ECRANS, SUIVRE, ouvre

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser()
ap.add_argument("--partie", choices=["place", "ouverture", "repas", "secret", "caresse", "malade", "fete", "coupe"], default="place"); ap.add_argument("--ecran", default="safari"); ap.add_argument("--texte", default="100")
ap.add_argument("--moteur", choices=["chromium", "webkit"], default="chromium"); ap.add_argument("--langue", default="espagnol"); ap.add_argument("--animal", default="renard-roux")
ap.add_argument("--age", type=int, default=0); ap.add_argument("--sombre", action="store_true"); ap.add_argument("--calme", action="store_true"); ap.add_argument("--nuit", action="store_true")
ap.add_argument("--moments", default="bonjour,faim,ennui,merci,bien,malade,contente,secret"); ap.add_argument("--promeneur", action="store_true"); ap.add_argument("--captures"); ap.add_argument("--port", default="5371")
a = ap.parse_args()
APP = f"http://127.0.0.1:{a.port}"; defauts = []

def attends_pret(pg):
    pg.wait_for_function("window.__parole && window.__scene?.animal() && document.querySelector('main [class*=_socle_]')", timeout=60000)
    pg.evaluate(SUIVRE)

def photo(pg, nom):
    if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{nom}{'-sombre' if a.sombre else ''}{'-webkit' if a.moteur == 'webkit' else ''}{'' if a.texte == '100' else '-' + a.texte}.png"))

# ---------- La vie à la maison ----------
def dit(pg, attendu, s, quoi):
    try: pg.wait_for_function(BULLE, timeout=s * 1000)
    except Exception: defauts.append(f"{quoi} : rien en {s} s ({pg.evaluate('JSON.stringify({ etat: window.__scene.voir(), fin: window.__paroleFin })')})"); return None
    t = pg.evaluate(BULLE); print(f"  {quoi} : {t}")
    if t is not None and attendu and t not in attendu: defauts.append(f"{quoi} : « {t} » au lieu de {attendu}")
    return t
def fini(pg): pg.wait_for_function("!document.querySelector('.parole')", timeout=20000)
def silence_de(pg, s, quoi):
    try: pg.wait_for_function(BULLE, timeout=s * 1000); defauts.append(f"{quoi} : il a parlé (« {pg.evaluate(BULLE)} »)")
    except Exception: print(f"  {quoi} : silence, {s} s")
def ouverture(pg, ecran):
    dit(pg, ["Buenas tardes"], 15, "bonjour, avant tout toucher")
    if "parle espagnol" not in pg.locator("body main").first.inner_text(): defauts.append("compte d'avant : pas d'annonce")
    if pg.evaluate("window.__voix?.length"): defauts.append("une voix est partie avant le premier toucher")
    pg.mouse.click(30, ECRANS[ecran][1] * .45); pg.wait_for_timeout(1500)
    print("  premier toucher, voix entendues :", pg.evaluate("window.__voix"))
    if not pg.evaluate("window.__voix?.length"): defauts.append("le premier toucher ne fait pas entendre son bonjour")
    fini(pg); silence_de(pg, 12, "juste après le bonjour")
    pg.get_by_role("button", name="Menu").first.click(); silence_de(pg, 9, "menu ouvert"); pg.keyboard.press("Escape")
    dit(pg, ["Tengo hambre", "Quiero comer"], 25, "il a faim")
def repas(pg, ecran):
    dit(pg, ["Buenas tardes"], 15, "bonjour"); pg.mouse.click(30, ECRANS[ecran][1] * .45); fini(pg)
    pg.get_by_role("button", name="Nourrir").first.click(); dit(pg, ["Gracias"], 30, "nourri")
    fini(pg); pg.reload(); attends_pret(pg); silence_de(pg, 8, "rouverte aussitôt : pas de second bonjour")
def secret(pg, ecran):
    dit(pg, ["Buenas tardes"], 15, "bonjour"); pg.mouse.click(30, ECRANS[ecran][1] * .45); fini(pg)
    dit(pg, ["Te quiero"], 35, "sa phrase secrète"); pg.wait_for_timeout(900); photo(pg, f"{ecran}-secret-vie")
    if "Tu me comprends" not in pg.locator(".parole").inner_text(): defauts.append("le sens de la phrase secrète ne s'affiche pas tout seul")
    fini(pg); pg.reload(); attends_pret(pg); pg.mouse.click(30, ECRANS[ecran][1] * .45); silence_de(pg, 24, "rouverte : elle ne se redit pas")
def glisse(pg, s):
    fin = time.time() + s
    while time.time() < fin and not pg.evaluate(BULLE):
        t = pg.evaluate("window.__tete()"); x, y = t["x"], t["y"]; pg.mouse.move(x, y); pg.mouse.down()
        for i in range(24): pg.mouse.move(x + (14 if i % 2 else -14), y + 8, steps=2); pg.wait_for_timeout(60)
        pg.mouse.up()
def caresse(pg, ecran):
    dit(pg, ["Buenas tardes"], 15, "bonjour"); fini(pg); glisse(pg, 25); dit(pg, ["Estoy bien"], 6, "longue caresse")
def malade(pg, ecran):
    dit(pg, ["Buenas tardes"], 15, "bonjour"); fini(pg); triche("fievre"); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(5000)
    for _ in range(4):
        t = pg.evaluate("window.__tete()"); pg.mouse.click(t["x"], t["y"] + t["r"] * .4); pg.wait_for_timeout(700)
        if pg.evaluate(BULLE): break
    dit(pg, ["Estoy un poco enfermo"], 5, "malade, on le touche")
def fete(pg, ecran): # retrouvé malade, sa fête de croissance l'attend : il parle quand même
    dit(pg, ["Buenas tardes"], 15, "bonjour, malade"); fini(pg)
    for _ in range(4):
        t = pg.evaluate("window.__tete()"); pg.mouse.click(t["x"], t["y"] + t["r"] * .4); pg.wait_for_timeout(700)
        if pg.evaluate(BULLE): break
    dit(pg, ["Estoy un poco enfermo"], 5, "malade, on le touche")
def coupe(pg, ecran):
    dit(pg, None, 15, "bonjour"); fini(pg)
    for envie in ("hunt", "explore", "hunt"):
        r = pg.evaluate("""async nom => { const fin = performance.now() + 12000; let parti = false, vues = 0;
          while (performance.now() < fin) { if (!document.querySelector('.parole') && window.__parole('faim')) { parti = window.__scene.envie(nom); break } await new Promise(r => setTimeout(r, 30)) }
          for (const t = performance.now(); performance.now() < t + 1500; await new Promise(requestAnimationFrame)) if (document.querySelector('.parole[data-la]')) vues++;
          return { parti, vues } }""", envie)
        print(f"  {envie} :", "pas possible maintenant" if not r["parti"] else f"{r['vues']} image(s) de bulle")
        if r["parti"] and r["vues"]: defauts.append(f"{envie} : la bulle clignote ({r['vues']} images)")
        pg.wait_for_timeout(3500)
VIE = {"coupe": coupe, "ouverture": ouverture, "repas": repas, "secret": secret, "caresse": caresse, "malade": malade, "fete": fete}

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c0 = b.new_context()
    def triche(nom, v=None):
        r = c0.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}); assert r.ok, r.text()
    def jauge(nom, v): triche("jauge", {"nom": nom, "valeur": v})
    triche("recommencer"); triche("langue", a.langue); triche("animal", a.animal); triche("lecons", {"place": 12, "secret": 6}.get(a.partie, 3)); triche("age", a.age); jauge("ventre", 20 if a.partie in ("ouverture", "repas") else 70); jauge("amour", 80)
    for ecran in a.ecran.split(","):
        c, pg = ouvre(b, ecran, a, defauts)
        if a.promeneur: pg.add_init_script("Math.random = () => .73")
        if a.partie == "fete": triche("age", 100); triche("fievre"); pg.add_init_script(f"localStorage.age_vu ??= '{a.animal}:0'")
        pg.goto(f"{APP}/Capy/"); attends_pret(pg)
        if a.partie == "place":
            for m in a.moments.split(","):
                fin = time.time() + 14
                while not pg.evaluate(f"window.__parole('{m}')") and time.time() < fin: pg.wait_for_timeout(150)
                try: pg.wait_for_function(BULLE, timeout=11000 if m == "secret" else 4000)
                except Exception: print(f"  il se tait   {ecran} {m}", json.dumps(pg.evaluate("({ tete: window.__tete(), etat: window.__scene.voir(), fin: window.__paroleFin, la: Boolean(document.querySelector('.parole')) })"))[:330]); continue
                pg.wait_for_timeout(1100); dit = pg.evaluate(BULLE); photo(pg, f"{ecran}-{m}")
                if m != "secret":
                    try: pg.locator(".parole").click(timeout=1500); pg.wait_for_timeout(500); photo(pg, f"{ecran}-{m}-sens")
                    except Exception: pass
                print(f"  dit          {ecran} {m:9} {pg.evaluate('window.__px')} px  {dit}")
                pg.wait_for_function("!document.querySelector('.parole')", timeout=15000)
        else: VIE[a.partie](pg, ecran)
        r = pg.evaluate("({ mal: window.__mal, vues: window.__vues })")
        for k, v in r["mal"].items(): defauts.append(f"{ecran} : {k} ({v['n']} images sur {r['vues']}) {json.dumps({k: v.get(k) for k in ('v', 'dit', 'cote', 'act')}, ensure_ascii=False)[:260]}")
        print(f"{ecran} : {r['vues']} images mesurées"); c.close()
    b.close()
for d in defauts: print("DEFAUT", d)
sys.exit(1 if defauts else 0)
