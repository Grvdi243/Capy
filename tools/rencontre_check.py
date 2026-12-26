# La rencontre du premier jour, dans la vraie app (partie de test) : jouée du début à la fin, sa bulle mesurée à chaque image.
#   npx vite --config design/accueil/essai.config.mjs --port 5371, puis : python tools/rencontre_check.py --port 5371 --parcours juste|erreurs|passe|reprise
#     [--etapes 1-4 (la moitié du parcours, pour en lancer deux ensemble)] [--clavier] [--ecran se,safari,…] [--moteur webkit] [--langue lingala] [--animal cygne] [--nom "vingt lettres"] [--texte 130] [--sombre] [--calme] [--captures <dossier>]
#   --reseau muet : name_pet ne répond jamais (--etapes 6-8) ; coupe : les caresses ne partent pas (--etapes 4-5)
#   reprise : quittée à chaque étape, elle reprend là. Une minute environ par parcours : en lancer deux ensemble, chacun son port (sa partie).
import argparse, json, pathlib, re, sys, time
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
from parole_commun import BULLE, ECRANS, SUIVRE, ouvre

sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser()
ap.add_argument("--parcours", choices=["juste", "erreurs", "passe", "reprise"], default="juste"); ap.add_argument("--etapes", default="1-8"); ap.add_argument("--ecran", default="safari"); ap.add_argument("--texte", default="100")
ap.add_argument("--moteur", choices=["chromium", "webkit"], default="chromium"); ap.add_argument("--langue", default="espagnol"); ap.add_argument("--animal", default="renard-roux"); ap.add_argument("--nom", default="Biscuit"); ap.add_argument("--prenom", default="Testeur")
ap.add_argument("--sombre", action="store_true"); ap.add_argument("--calme", action="store_true"); ap.add_argument("--nuit", action="store_true"); ap.add_argument("--clavier", action="store_true"); ap.add_argument("--reseau", choices=["muet", "coupe"]); ap.add_argument("--captures"); ap.add_argument("--port", default="5371")
a = ap.parse_args(); APP = f"http://127.0.0.1:{a.port}"; defauts = []; T0 = time.time()
CLE = "parole_00000001-1111-1111-1111-111111111111"
SENS = {"espagnol": "Salut", "lingala": "Bonjour", "anglais": "Salut"}[a.langue]; SALUT = {"espagnol": "¡Hola!", "lingala": "Mbote !", "anglais": "Hi!"}[a.langue]
MOI = {"espagnol": "Me llamo ", "lingala": "Kombo na ngai ", "anglais": "My name is "}[a.langue] + a.prenom; LECON = {"espagnol": 6, "lingala": 5, "anglais": 10}[a.langue]
ELLE = a.animal in ("chat-blanc", "renard-vanille", "alpaga-beige", "lemur-cendre", "cygne"); LE = "la" if ELLE else "le" # une femelle : on parle d'elle
# Le bas : entier à l'écran, jamais sur sa tête, rien de coupé, de quoi toucher
BAS = """() => { const R = e => e.getBoundingClientRect(), b = document.querySelector('main [data-bord=bas]'), mal = []; if (!b) return mal; const S = R(document.querySelector('main [data-mien]')), t = window.__tete?.();
  for (const e of b.querySelectorAll('h2, p, button')) { const r = R(e); if (!r.width || getComputedStyle(e).opacity === '0') continue; const nom = (e.ariaLabel ?? e.textContent).slice(0, 30);
    if (r.left < 4 || r.right > innerWidth - 4 || r.bottom > innerHeight - 4) mal.push(`${nom} : hors de l'écran`);
    if (e.scrollWidth > e.clientWidth + 2) mal.push(`${nom} : texte coupé`); if (e.tagName === 'BUTTON' && r.height < 44) mal.push(`${nom} : trop petit`);
    if (t && S.left + t.x < r.right && S.left + t.x > r.left && r.top < S.top + t.y + t.r * .6) mal.push(`${nom} : sur sa tête (${Math.round(r.top)} / ${Math.round(S.top + t.y + t.r * .6)})`) }
  if (document.querySelector('main[data-defile]')) mal.push('écran qui défile'); return mal }"""

def photo(pg, nom):
    if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{nom}{'-sombre' if a.sombre else ''}{'-webkit' if a.moteur == 'webkit' else ''}{'' if a.texte == '100' else '-' + a.texte}.png"))
def la(pg, choix, quoi, s=20):
    try: pg.locator(choix).first.wait_for(state="visible", timeout=s * 1000)
    except Exception:
        defauts.append(f"{quoi} : rien en {s} s ({pg.evaluate('JSON.stringify({ etat: window.__scene?.voir(), garde: localStorage[' + json.dumps(CLE) + '], ecran: document.querySelector(`main`)?.innerText.slice(0, 200) })')})"); photo(pg, "echec"); raise SystemExit
    pg.wait_for_timeout(520); texte = pg.locator("main [data-bord=bas]").inner_text()
    if re.search(r"\bil\b|sur lui|\w-le (tout|bien)" if ELLE else r"\belle\b|\w-la\b", texte, re.I): defauts.append(f"{quoi} : il ou elle ? ({texte})")
    defauts.extend(f"{quoi} : {m}" for m in pg.evaluate(BAS)); photo(pg, f"{pg.ecran}-{quoi}"); print(f"  {time.time() - T0:5.1f} s  {quoi:14} bulle : {pg.evaluate(BULLE)}")
def touche_bulle(pg): r = pg.locator(".parole").bounding_box(); pg.mouse.click(r["x"] + r["width"] / 2, r["y"] + r["height"] / 2) # elle bouge avec lui : par sa place
bouton = lambda pg, nom: pg.get_by_role("button", name=nom, exact=True)
def touche_scene(pg): W, H = ECRANS[pg.ecran][:2]; pg.mouse.click(W * (.3 if W > H else .5), H * .45)

def dort(pg): la(pg, "[class*=_ensuite_][data-la]", "1-dort", 40); touche_scene(pg)
def salut(pg):
    la(pg, "[class*=_trois_] button", "2-devine")
    if a.parcours == "erreurs":
        for i, faux in enumerate(["J'ai froid", "Au revoir"]):
            bouton(pg, faux).click(); pg.wait_for_timeout(700)
            sens = pg.locator(".parole [lang=fr]").count(); print(f"          erreur {i + 1} : sens {'montré' if sens else 'caché'}")
            if bool(sens) != (i == 1): defauts.append(f"salut, erreur {i + 1} : sens {'montré' if sens else 'caché'}")
        photo(pg, f"{pg.ecran}-2-erreurs")
    else:
        touche_bulle(pg); pg.wait_for_timeout(300)
        if pg.locator(".parole [lang=fr]").count(): defauts.append("toucher la bulle donne la réponse à deviner")
    bouton(pg, SENS).click(); pg.locator("[data-juste]").wait_for(timeout=3000)
    la(pg, "[class*=_reponse_]", "2-reponds"); bouton(pg, SALUT).click(); la(pg, "[class*=_moi_]", "2-moi"); pg.wait_for_timeout(1500); photo(pg, f"{pg.ecran}-2-enfin")
def faim(pg):
    la(pg, "[class*=_objets_] button", "3-objets")
    if a.parcours == "erreurs":
        for x in (0, 2): pg.locator("[class*=_objets_] button").nth(x).click(); pg.wait_for_timeout(900); photo(pg, f"{pg.ecran}-3-erreur{x}")
    bouton(pg, "De quoi manger").click(); pg.wait_for_timeout(260); photo(pg, f"{pg.ecran}-3-vol"); la(pg, "text=Tu as compris sans traduction.", "3-compris")
def caresse(pg):
    la(pg, f"text=Caresse-{LE}.", "4-caresse"); fin = time.time() + 25
    while time.time() < fin and pg.get_by_text(f"Caresse-{LE}.").count():
        t = pg.evaluate("(() => { const t = window.__tete(), S = document.querySelector('main [data-mien]').getBoundingClientRect(); return { x: S.left + t.x, y: S.top + t.y } })()"); pg.mouse.move(t["x"], t["y"]); pg.mouse.down()
        for i in range(16): pg.mouse.move(t["x"] + (16 if i % 2 else -16), t["y"] + 10, steps=2); pg.wait_for_timeout(45)
        photo(pg, f"{pg.ecran}-4-coeurs"); pg.mouse.up()
    if a.reseau == "coupe" and pg.locator("[class*=_toast_]").count(): defauts.append("4 : des erreurs s'affichent pendant la rencontre")
    print(f"          caressé en {25 - fin + time.time():.1f} s")
def bien(pg):
    la(pg, "text=Et là ?", "5-bien"); touche_bulle(pg); pg.wait_for_timeout(500); photo(pg, f"{pg.ecran}-5-sens")
    if not pg.locator(".parole [lang=fr]").count(): defauts.append("5 : toucher la bulle ne donne pas le sens")
    bouton(pg, "Continuer").last.click()
def nom(pg):
    la(pg, "#son-nom", "6-nom"); pg.fill("#son-nom", a.nom); pg.wait_for_timeout(1300 if a.clavier else 0); photo(pg, f"{pg.ecran}-6-ecrit")
    if a.clavier:
        r = pg.evaluate("(() => { const r = document.querySelector('.parole').getBoundingClientRect(); return [r.top, r.bottom, visualViewport.height] })()"); print("          clavier ouvert, bulle et place :", [round(x) for x in r])
        if r[0] < 0 or r[1] > r[2]: defauts.append(f"6 : le clavier cache la bulle {r}")
    pg.keyboard.press("Enter")
def monnom(pg):
    pg.locator("[data-nom][data-dit]").wait_for(timeout=15000); pg.wait_for_timeout(500); photo(pg, f"{pg.ecran}-7-monnom")
    if pg.evaluate(BULLE) and a.nom not in pg.evaluate(BULLE): defauts.append(f"7 : son nom manque ({pg.evaluate(BULLE)})")
    la(pg, "[class*=_reponse_]", "7-tonnom"); bouton(pg, MOI).click(); pg.wait_for_timeout(600); photo(pg, f"{pg.ecran}-7-moi")
def secret(pg):
    la(pg, "text=Vous vous connaissez, maintenant.", "8-connus"); la(pg, "text=Celle-là, tu ne la comprends pas encore.", "8-secret")
    if f"Leçon {LECON}" not in pg.locator(".parole").inner_text(): defauts.append(f"8 : cadenas ({pg.locator('.parole').inner_text()})")
    bouton(pg, "Continuer").last.click()
ETAPES = [dort, salut, faim, caresse, bien, nom, monnom, secret]
def maison(pg, nomme):
    pg.locator("main [class*=_socle_]").wait_for(timeout=8000); pg.wait_for_timeout(1500); photo(pg, f"{pg.ecran}-9-maison")
    if pg.evaluate("getComputedStyle(document.querySelector('main [class*=_socle_]')).opacity") != "1": defauts.append("l'accueil reste caché")
    if json.loads(pg.evaluate(f"localStorage['{CLE}']"))["rencontre"] != "finie": defauts.append("pas notée finie")
    pg.wait_for_timeout(3500)
    if pg.locator("[role=dialog]").count() or pg.evaluate(BULLE): defauts.append("quelque chose se propose à la suite")
    e = pg.evaluate("fetch('/__triche/rpc/get_state', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).then(r => r.json())")["my_pet"]
    print("  à la fin :", {k: e[k] for k in ("name", "hunger", "love")}, "| voix :", len(pg.evaluate("window.__voix ?? []")))
    if e["name"] != (a.nom if nomme else None): defauts.append(f"son nom en base : {e['name']}")
    return e

with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c0 = b.new_context()
    def triche(n, v=None): r = c0.request.post(f"{APP}/__triche/agir/{n}", data={"valeur": v}); assert r.ok, r.text()
    try:
        for ecran in a.ecran.split(","):
            triche("recommencer"); triche("langue", a.langue); triche("animal", a.animal); triche("lecons", 0); triche("premierJour")
            if a.prenom != "Testeur": triche("prenom", a.prenom)
            c, pg = ouvre(b, ecran, a, defauts); pg.ecran = ecran
            if a.reseau == "muet": pg.route("**/rpc/name_pet", lambda route: None)
            if a.reseau == "coupe": pg.route("**/rpc/pet", lambda route: route.abort())
            W, H = ECRANS[ecran][:2]
            prepare = lambda n: pg.add_init_script(f"if (!sessionStorage.__r{n}) {{ sessionStorage.__r{n} = 1; sessionStorage.removeItem('name_later'); localStorage['{CLE}'] = JSON.stringify({{ rencontre: {n} }}) }}")
            if a.parcours == "reprise":
                x, y = map(int, a.etapes.split("-"))
                for n in range(x, y + 1):
                    if n == 7: triche("nommer", a.nom)
                    prepare(n); pg.goto(f"{APP}/Capy/"); ETAPES[n - 1](pg); print(f"  reprise à l'étape {n} : oui")
            else:
                x, y = map(int, a.etapes.split("-"))
                if x > 6: triche("nommer", a.nom)
                if a.clavier: pg.add_init_script("Object.defineProperty(visualViewport, 'height', { get: () => document.activeElement?.tagName === 'INPUT' ? innerHeight * .5 : innerHeight })")
                prepare(x); pg.goto(f"{APP}/Capy/"); pg.evaluate(SUIVRE)
                if a.parcours == "passe":
                    la(pg, "[class*=_ensuite_][data-la]", "1-dort", 40); bouton(pg, "Passer").click(); maison(pg, False)
                    pg.add_init_script("sessionStorage.removeItem('name_later')"); pg.reload(); pg.locator("[role=dialog]").wait_for(timeout=30000); print("  rouverte : la fiche de son nom")
                else:
                    for f in ETAPES[x - 1:y]: f(pg)
                    if y == 8 and maison(pg, a.reseau != "muet")["hunger"] < 90 and x < 4: defauts.append("le repas n'est pas parti")
                r = pg.evaluate("({ mal: window.__mal ?? {}, vues: window.__vues ?? 0 })")
                for k, v in r["mal"].items(): defauts.append(f"{ecran} : {k} ({v['n']} images sur {r['vues']}) {json.dumps({k: v.get(k) for k in ('v', 'dit', 'cote', 'act')}, ensure_ascii=False)[:300]}")
                print(f"{ecran} : {r['vues']} images de bulle mesurées, {time.time() - T0:.0f} s")
            c.close()
    except SystemExit: pass
    b.close()
for d in dict.fromkeys(defauts): print("DEFAUT", d)
sys.exit(1 if defauts else 0)
