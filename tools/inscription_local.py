"""L'inscription par l'animal, de bout en bout, dans la vraie app et sur la base locale (PGlite) : rien ne touche la base en ligne.
  1. npx vite --port 5352 --config tools/vite-apercu.config.mjs   (APERCU_CACHE=node_modules/.vite-inscription si un autre serveur tourne)
  2. node tools/faux_supabase.mjs   3. python tools/inscription_local.py --partie … [--moteur webkit] [--taille 390x664] [--sombre] [--calme] [--captures dossier]
--partie tout (par défaut) : de la connexion à l'accueil, --look et --langue au choix ; --par double pour passer par son double
         recharge : la page rechargée à chaque question ; retour : la touche Retour, de question en question ; jeune : moins de 13 ans
         connu : email déjà pris (mauvais mot de passe, puis le bon) ; coupe : le réseau tombe à chacun des temps du compte
         tailles : chaque question à chaque taille d'écran, rien ne défile ni ne se cache"""
import argparse, base64, json, pathlib, re, sys, time, urllib.error, urllib.request, uuid
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

ap = argparse.ArgumentParser()
ap.add_argument("--partie", default="tout"); ap.add_argument("--look", default="renard-roux"); ap.add_argument("--langue", default="espagnol", choices=["lingala", "espagnol", "anglais"])
ap.add_argument("--moteur", default="chromium"); ap.add_argument("--taille", default="390x844"); ap.add_argument("--port", default="5352"); ap.add_argument("--captures"); ap.add_argument("--sombre", action="store_true"); ap.add_argument("--calme", action="store_true"); ap.add_argument("--theme"); ap.add_argument("--quand", default="avant,apres")
a = ap.parse_args(); sys.stdout.reconfigure(encoding="utf-8")
out = pathlib.Path(a.captures) if a.captures else None
if out: out.mkdir(parents=True, exist_ok=True)
URL, BASE = f"http://localhost:{a.port}/Capy/", "http://127.0.0.1:5299"
FAMILLE = {"chat-blanc": "Chat", "chat-gris": "Chat", "renard-vanille": "Renard", "renard-roux": "Renard", "alpaga-beige": "Alpaga", "alpaga-noir": "Alpaga", "lemur-cendre": "Lémur", "lemur-roux": "Lémur", "cygne": "Canard", "caneton": "Canard"}
FEMELLE = {"chat-blanc", "renard-vanille", "alpaga-beige", "lemur-cendre", "cygne"}
defauts = 0
def dit(ok, texte):
    global defauts
    defauts += not ok; print("ok    " if ok else "ERREUR", texte, flush=True)

# ---------- Le serveur : les vraies fonctions SQL ; les comptes, eux, sont tenus ici ----------
def appelle(chemin, corps=b"", uid=""):
    r = urllib.request.Request(BASE + chemin, data=corps, headers={"x-uid": uid}, method="POST")
    try:
        with urllib.request.urlopen(r, timeout=20) as x: return 200, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
sql = lambda q: json.loads(appelle("/sql", q.encode())[1])
b64 = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*"}
class Serveur:
    def __init__(s): s.comptes, s.coupe, s.appels = {}, None, []
    def session(s, id, email):
        fin = int(time.time()) + 36000
        user = {"id": id, "aud": "authenticated", "email": email, "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z", "identities": []}
        return {"access_token": f'{b64({"alg": "HS256", "typ": "JWT"})}.{b64({"sub": id, "exp": fin, "role": "authenticated"})}.x', "refresh_token": id, "token_type": "bearer", "expires_in": 36000, "expires_at": fin, "user": user}
    def compte(s, email, mdp):
        id = str(uuid.uuid4()); sql(f"insert into auth.users values ('{id}')"); s.comptes[email] = (id, mdp); return id
    def repond(s, route):
        q = route.request
        if q.method == "OPTIONS": return route.fulfill(status=204, headers=CORS)
        m = re.search(r"/rest/v1/rpc/(\w+)", q.url); nom = m[1] if m else "signup" if "/signup" in q.url else "token" if "/token" in q.url else "autre"
        s.appels.append(nom); coupe = s.coupe and s.coupe[0] == nom and s.coupe[1]
        if coupe: s.coupe = None
        if coupe == "avant": return route.abort("internetdisconnected")
        code, corps = 200, {}
        if m:
            uid = json.loads(base64.urlsafe_b64decode(q.headers.get("authorization", "Bearer .e30.").split(".")[1] + "==")).get("sub", "")
            code, corps = appelle("/rpc/" + nom, (q.post_data or "").encode(), uid); corps = json.loads(corps)
        elif nom == "signup":
            d = json.loads(q.post_data)
            if d["email"] in s.comptes: code, corps = 422, {"code": 422, "error_code": "user_already_exists", "msg": "User already registered"}
            else: corps = s.session(s.compte(d["email"], d["password"]), d["email"])
        elif nom == "token":
            d = json.loads(q.post_data)
            if "refresh_token" in d and "email" not in d: corps = s.session(d["refresh_token"], "x@example.com")
            elif s.comptes.get(d["email"], (0, None))[1] == d["password"]: corps = s.session(s.comptes[d["email"]][0], d["email"])
            else: code, corps = 400, {"code": 400, "error_code": "invalid_credentials", "msg": "Invalid login credentials"}
        if coupe == "apres": return route.abort("internetdisconnected")
        route.fulfill(status=code, headers={**CORS, "content-type": "application/json", "x-supabase-api-version": "2024-01-01"}, body=json.dumps(corps))

# ---------- Le parcours ----------
class Parcours:
    def __init__(p, nav, serveur, taille=None, email=None):
        w, h = map(int, (taille or a.taille.split(",")[0]).split("x")); p.s, p.n = serveur, 0
        p.email = email or f"{uuid.uuid4().hex[:8]}@exemple.com"
        p.c = nav.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, locale="fr-FR", has_touch=w < 900, reduced_motion="reduce" if a.calme else "no-preference", color_scheme="dark" if a.sombre else "light")
        if a.theme: p.c.add_init_script(f"localStorage.setItem('theme', '{a.theme}')")
        p.c.set_default_timeout(25000); g = p.g = p.c.new_page(); p.err = []
        g.route(re.compile(r"supabase\.co/(rest|auth|functions|storage)/"), serveur.repond); g.route_web_socket(re.compile(r"supabase\.co/realtime"), lambda ws: None)
        g.on("pageerror", lambda e: p.err.append(str(e)[:300]))
        g.on("console", lambda m: m.type == "error" and not re.search("404|ERR_INTERNET|Failed to load|access control|due to", m.text) and p.err.append(m.text[:300]))
    def photo(p, nom, attend=450):
        if not out: return
        p.g.wait_for_timeout(attend); p.n += 1; p.g.screenshot(path=str(out / f"{p.n:02}-{nom}.png"))
    def ouvre(p):
        p.g.goto(URL, wait_until="commit", timeout=90000); p.g.get_by_text("Inscription", exact=True).click(timeout=90000)
        p.g.get_by_text("Qui vas-tu réveiller").wait_for()
    def bouton(p, nom): return p.g.get_by_role("button", name=nom, exact=True)
    def choisit(p, look):
        p.g.get_by_role("radio", name=FAMILLE[look], exact=True).click(); p.g.wait_for_timeout(700)
        femelle = look in FEMELLE
        if not p.bouton("C'est elle" if femelle else "C'est lui").count(): p.g.locator("button[aria-label^='Voir son double']").click(); p.g.wait_for_timeout(500)
        p.photo(f"choix-{look}", 900); p.bouton("C'est elle" if femelle else "C'est lui").click()
    def reveille(p):
        p.g.locator("button[aria-label^='Touche-l']").wait_for(); p.photo("dort", 900); p.g.locator("button[aria-label^='Touche-l']").click()
        p.g.get_by_text("bonjour, toi").wait_for(); p.photo("reveille", 300); p.bouton("Faire connaissance").click()
    def passe(p):
        "Un toucher sur la scène : on ne lit pas toute sa réponse"
        p.g.wait_for_timeout(950); p.g.mouse.click(30, 300) if not a.moteur == "webkit" else p.g.touchscreen.tap(30, 300)
    SUITE = ["langue", "nom", "prenom", "pourquoi", "suite", "age", "niveau", "email"]
    BULLE = {"langue": "quelle langue", "nom": "pas encore de nom", "prenom": "quoi ton prénom", "pourquoi": "Pourquoi", "suite": "surprendre", "age": "quel âge", "niveau": "déjà un peu", "email": "t'oublier", "secret": "mot de passe. Un secret"}
    def question(p, q): p.g.get_by_text(p.BULLE[q]).last.wait_for(); p.g.wait_for_timeout(350)
    def repond(p, q):
        g = p.g
        if q == "langue": p.bouton({"lingala": "Lingala", "espagnol": "Espagnol", "anglais": "Anglais"}[a.langue]).click()
        elif q == "nom": g.get_by_placeholder("Son nom").fill("  Bis  cuit "); g.locator("button[type=submit]").click()
        elif q == "prenom": g.get_by_placeholder("Ton prénom").fill("Camille"); g.locator("button[type=submit]").click()
        elif q == "email": g.get_by_placeholder("Ton email").fill(p.email); g.locator("button[type=submit]").click()
        else: p.bouton({"pourquoi": "Pour mes proches", "suite": "Mes grands-parents", "age": "18 à 29 ans", "niveau": "Quelques mots"}[q]).click()
        if q != "pourquoi": p.photo(f"{q}-reponse", 750); p.passe()
    def jusqua(p, fin, photos=True):
        for q in p.SUITE:
            p.question(q)
            if photos: p.photo(q)
            if q == fin: return
            p.repond(q)
        p.question("secret"); photos and p.photo("secret")
    def secret(p, mdp="soleil2026"): p.g.get_by_placeholder(re.compile("Ton mot de passe")).fill(mdp); p.g.locator("button[type=submit]").click()
    def chez_lui(p):
        p.g.get_by_text(re.compile("Chapitre 1 · Leçon")).first.wait_for(timeout=60000)
        id = p.s.comptes[p.email][0]
        return sql(f"select p.name, p.learning, t.name as animal, t.look from public.profiles p join public.pets t on t.owner_id = p.user_id where p.user_id = '{id}'")
    def saute(p, etape):
        "Directement à une question, comme une page rechargée : ce qui précède est contrôlé ailleurs"
        rep = {"look": a.look, "langue": a.langue, "nom": "Bis cuit", "prenom": "Camille", "pourquoi": "famille", "suite": "anciens", "age": "jeune", "niveau": "mots", "email": p.email}
        p.g.goto(URL, wait_until="commit", timeout=90000)
        p.g.evaluate("([e, r]) => localStorage.setItem('inscription', JSON.stringify({ v: 1, at: Date.now(), etape: e, rep: r, test: [] }))", [etape, rep]); p.g.reload(); p.question(etape)
    def garde(p): return p.g.evaluate("Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('inscription')))")
    def ferme(p, quoi=""): dit(not p.err, f"{quoi} : aucune erreur dans la page {p.err or ''}"); p.c.close()

MESURE = """() => { const e = document.querySelector('main'), H = innerHeight, L = innerWidth, r = []
  if (e.dataset.defile !== undefined) r.push('défile')
  for (const b of e.querySelectorAll('button, input:not([readonly]), h1, p')) { const q = b.getBoundingClientRect(); if (!q.width || b.closest('[inert]')) continue
    if (q.bottom > H + 1 || q.right > L + 1 || q.top < -1 || q.left < -1) r.push(`${b.tagName} « ${(b.textContent || b.getAttribute('aria-label') || b.placeholder).slice(0, 30)} » sort (${Math.round(q.left)}, ${Math.round(q.top)}, ${Math.round(q.right)}, ${Math.round(q.bottom)})`)
    if (b.tagName === 'BUTTON' && Math.min(q.width, q.height) < 40 && !b.className.includes('lien')) r.push(`bouton trop petit : ${b.textContent}`)
    if (b.scrollWidth > b.clientWidth + 2 && getComputedStyle(b).display !== 'inline') r.push(`texte coupé : ${b.textContent.slice(0, 30)}`) }
  const bulles = [...e.querySelectorAll('[aria-live] > div')].map(x => x.getBoundingClientRect()), rive = e.querySelector('section')?.getBoundingClientRect()
  if (bulles.length && bulles.at(-1).bottom > rive.bottom) r.push('une bulle passe sous la rive')
  return [e.dataset.serre ?? '0', r] }"""
TAILLES = ["360x640", "375x667", "390x664", "390x844", "430x932", "768x1024", "844x390", "667x375", "1024x768", "1366x768", "1920x1080"]

with sync_playwright() as pw:
    nav = getattr(pw, a.moteur).launch(**({"channel": "chromium", "args": ["--use-gl=angle"]} if a.moteur == "chromium" else {})); s = Serveur()
    attendu = [{"name": "Camille", "learning": a.langue, "animal": "Bis cuit", "look": a.look}]
    if a.partie == "tout":
        p = Parcours(nav, s); p.ouvre(); p.choisit(a.look); p.reveille(); p.jusqua(None); p.secret(); p.photo("secret-reponse", 1100); r = p.chez_lui()
        dit(r == attendu, f"le compte : {r}"); dit(p.garde() == {}, "l'appareil a tout oublié"); dit("soleil2026" not in p.g.evaluate("JSON.stringify(localStorage)"), "mot de passe gardé nulle part")
        p.photo("accueil", 5000); dit(not p.g.locator("video").count(), "les films sont rendus"); p.ferme("tout")
    if a.partie == "recharge":
        p = Parcours(nav, s); p.ouvre(); p.choisit(a.look); p.g.reload(); p.reveille()
        for q in p.SUITE: p.question(q); p.g.reload(); p.question(q); dit(True, f"rechargée à « {q} » : même question"); p.repond(q)
        p.question("secret"); p.g.reload(); p.question("secret"); p.secret(); dit(p.chez_lui() == attendu, "le compte est rempli"); p.ferme("recharge")
        # pendant qu'il répond : la réponse est déjà gardée
        p = Parcours(nav, s); p.saute("langue"); p.bouton("Lingala").click(); p.g.wait_for_timeout(700); p.g.reload(); p.question("nom"); dit(True, "rechargée pendant sa réponse : la question d'après"); p.ferme("recharge")
    if a.partie == "retour":
        p = Parcours(nav, s); p.ouvre(); p.choisit(a.look); p.reveille(); p.jusqua(None, False)
        for q in reversed(p.SUITE): p.bouton("Retour").click(); p.question(q)
        dit(True, "de question en question"); p.photo("retour-langue"); p.bouton("Retour").click(); p.g.get_by_text("Qui vas-tu réveiller").wait_for(); dit(p.bouton("C'est elle" if a.look in FEMELLE else "C'est lui").count() == 1, "le même animal est proposé"); p.photo("retour-choix")
        p.g.keyboard.press("Escape"); p.g.get_by_text("Pas encore de compte").wait_for(); dit(p.garde() == {}, "revenu à la connexion : rien n'est gardé"); p.ferme("retour")
        p = Parcours(nav, s); p.saute("langue"); p.bouton("Lingala").click(); p.g.wait_for_timeout(700); p.bouton("Retour").click(); p.question("langue"); p.g.wait_for_timeout(2500); p.question("langue"); dit(p.bouton("Lingala").is_enabled(), "Retour pendant sa réponse : la même question, et elle y reste"); p.ferme("retour")
    if a.partie == "jeune":
        p = Parcours(nav, s); p.saute("age"); p.bouton("Moins de 13 ans").click(); p.g.get_by_text("avec un parent").wait_for(); p.photo("jeune")
        dit(p.garde() == {}, "rien n'est gardé"); dit(not set(s.appels) - {"autre"}, f"rien n'est envoyé {s.appels}")
        p.bouton("Changer ma réponse").click(); p.question("age"); p.repond("age"); p.question("niveau"); dit(True, "réponse corrigée : on continue"); p.ferme("jeune")
    if a.partie == "connu":
        email = "deja@exemple.com"; id = s.compte(email, "ancien2026")
        for fn, d in [("register", {"p_name": "Ana", "p_learning": "lingala"}), ("choose_pet", {"p_species": "chat", "p_look": "chat-gris"}), ("name_pet", {"p_name": "Momo"})]: appelle("/rpc/" + fn, json.dumps(d).encode(), id)
        p = Parcours(nav, s, email=email); p.saute("secret"); p.secret("pasLeBon1"); p.g.get_by_text("On se connaît déjà").wait_for(); p.photo("connu")
        p.bouton("Une autre adresse").click(); p.question("email"); p.repond("email"); p.question("secret"); p.secret("ancien2026"); r = p.chez_lui()
        dit(r == [{"name": "Ana", "learning": "lingala", "animal": "Momo", "look": "chat-gris"}], f"son ancien compte n'a pas bougé : {r}"); p.ferme("connu")
        p = Parcours(nav, s, email=email); p.saute("secret"); p.secret("pasLeBon1"); p.bouton("Me connecter").click(); p.g.get_by_text("Pas encore de compte").wait_for(); dit(p.garde() == {}, "« Me connecter » : ses réponses sont oubliées"); p.ferme("connu")
    if a.partie == "coupe":
        for quand in a.quand.split(","):
            for quoi in ("signup", "get_state", "register", "choose_pet", "name_pet"):
                for recharge in (False, True):
                    p = Parcours(nav, s); g = p.g; p.saute("secret")
                    s.coupe = (quoi, quand); p.secret(); g.get_by_text("plus de réseau").wait_for(timeout=40000)
                    if quoi == "choose_pet" and not recharge and quand == "avant": p.photo("coupe")
                    if recharge: g.reload()
                    if recharge and quoi == "signup": p.question("secret"); p.secret()
                    elif not recharge: p.bouton("Réessayer").click()
                    dit(p.chez_lui() == attendu, f"coupé {quand} {quoi}, {'page rechargée' if recharge else 'Réessayer'} : le compte est entier"); p.ferme(quoi)
    if a.partie == "tailles":
        for taille in TAILLES if a.taille == "390x844" else a.taille.split(','):
            p = Parcours(nav, s, taille); p.ouvre(); p.g.wait_for_timeout(1300); vus = {"choix": p.g.evaluate(MESURE)}; p.photo(f"{taille}-choix"); p.bouton("C'est lui").click(); p.reveille()
            for q in [*p.SUITE, "secret"]:
                p.question(q); p.g.wait_for_timeout(500); vus[q] = p.g.evaluate(MESURE); p.photo(f"{taille}-{q}")
                if q != "secret": p.repond(q)
            bons = [q for q, (_, r) in vus.items() if not r]
            dit(len(bons) == len(vus), f"{taille} : serré {'/'.join(v[0] for v in vus.values())} {({q: r for q, (_, r) in vus.items() if r}) or ''}"); p.ferme(taille)
    nav.close()
print("défauts :", defauts); sys.exit(1 if defauts else 0)
