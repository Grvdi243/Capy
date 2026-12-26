"""L'inscription par l'animal, de bout en bout, dans la vraie app et sur la base locale (PGlite) : rien ne touche la base en ligne.
  1. npx vite --port 5352 --config tools/vite-apercu.config.mjs   (APERCU_CACHE=node_modules/.vite-inscription si un autre serveur tourne)
  2. node tools/faux_supabase.mjs   3. python tools/inscription_local.py --partie … [--moteur webkit] [--taille 390x664] [--sombre] [--calme] [--captures dossier]
--partie tout (par défaut) : de la connexion à l'accueil, --look et --langue au choix ; --par double pour passer par son double
         recharge : la page rechargée à chaque question ; rechargefin : pendant le petit test, puis au plan ; retour : la touche Retour, de question en question ; reveilretour : Retour après le réveil ; jeune : moins de 13 ans
         connu : email déjà pris (mauvais mot de passe, puis le bon) ; coupe : le réseau tombe à chacun des temps du compte (20 cas : les partager avec --quand et --quoi)
         lent : réseau lent, la page du choix ne s'ouvre pas sur un ciel vide, et il se réveille sans son film ; es : l'interface en espagnol, trois tailles serrées
         tailles : chaque question à chaque taille d'écran, rien ne défile ni ne se cache (--taille petits | couches | tablettes | ordi : une minute chacun, deux à la fois)"""
import argparse, base64, json, pathlib, re, sys, time, urllib.error, urllib.request, uuid
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

ap = argparse.ArgumentParser()
ap.add_argument("--partie", default="tout"); ap.add_argument("--look", default="renard-roux"); ap.add_argument("--langue", default="espagnol", choices=["lingala", "espagnol", "anglais"])
ap.add_argument("--moteur", default="chromium"); ap.add_argument("--taille", default="390x844"); ap.add_argument("--port", default="5352"); ap.add_argument("--captures"); ap.add_argument("--sombre", action="store_true"); ap.add_argument("--calme", action="store_true"); ap.add_argument("--theme"); ap.add_argument("--film", action="store_true"); ap.add_argument("--entier", action="store_true", help="la rencontre jusqu'au bout"); ap.add_argument("--sait", default="2", help="le petit test : non (refusé), ou combien de bonnes réponses"); ap.add_argument("--quand", default="avant,apres"); ap.add_argument("--quoi", default="signup,get_state,register,choose_pet,name_pet")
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
        p.c = nav.new_context(viewport={"width": w, "height": h}, device_scale_factor=1 if a.partie in ("tailles", "suite") else 2, locale="fr-FR", has_touch=w < 900, reduced_motion="reduce" if a.calme else "no-preference", color_scheme="dark" if a.sombre else "light", **({"record_video_dir": str(out), "record_video_size": {"width": w, "height": h}} if a.partie in ("vol", "arrivee") else {}))
        if a.theme: p.c.add_init_script(f"localStorage.setItem('theme', '{a.theme}')")
        p.c.set_default_timeout(25000); g = p.g = p.c.new_page(); p.err = []
        g.route(re.compile(r"supabase\.co/(rest|auth|functions|storage)/"), serveur.repond); g.route_web_socket(re.compile(r"supabase\.co/realtime"), lambda ws: None)
        g.on("pageerror", lambda e: p.err.append(str(e)[:300]))
        g.on("console", lambda m: m.type == "error" and not re.search("404|ERR_INTERNET|Failed to load|access control|due to", m.text) and p.err.append(m.text[:300]))
    def photo(p, nom, attend=450):
        if not out: return
        p.g.wait_for_timeout(attend); p.n += 1; p.g.screenshot(path=str(out / f"{p.n:02}-{nom}.jpg"), type="jpeg", quality=85)
    def film(p, nom, secondes):
        "Une photo tous les 90 ms environ"
        if not out: return
        t = time.time(); d = out / nom; d.mkdir(exist_ok=True)
        while time.time() - t < secondes: p.g.screenshot(path=str(d / f"{(time.time() - t) * 1000:06.0f}.jpg"), type="jpeg", quality=70)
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
        p.g.wait_for_timeout(1350); p.g.mouse.click(30, 300) if not a.moteur == "webkit" else p.g.touchscreen.tap(30, 300)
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
        if q != "pourquoi": a.partie == "tailles" or p.photo(f"{q}-reponse", 750); p.passe()
    def jusqua(p, fin, photos=True):
        for q in p.SUITE:
            p.question(q)
            if photos: p.photo(q)
            if q == fin: return
            p.repond(q)
        p.question("secret"); photos and p.photo("secret")
    def secret(p, mdp="soleil2026"): p.g.get_by_placeholder("8 caractères au moins").fill(mdp); p.g.locator("button[type=submit]").click()
    def plan(p, niveau="non", part=True):
        "Après le mot de passe : le petit test (non : refusé ; sinon, combien de bonnes réponses avant de s'arrêter), puis le plan"
        g = p.g; g.get_by_text("Tu me montres ce que tu sais").wait_for(timeout=40000); p.photo("test-propose")
        if niveau == "non": p.bouton("Non, on part du début").click()
        else: p.bouton("Je te montre").click(); p.phrases(niveau)
        p.bouton("C'est parti !").wait_for(timeout=30000); p.photo("plan", 1500)
        if part: p.bouton("C'est parti !").click()
    def phrases(p, juste, mesure=None):
        "juste : combien de phrases réussies ; ensuite, des erreurs jusqu'à ce que le test s'arrête"
        g = p.g; vues = 0
        while True:
            g.wait_for_function("() => document.querySelector('main [class*=exercice] [class*=choix]:not([data-fini]), main [class*=exercice] [data-ligne]') && !document.querySelector('main [class*=sorties][inert]') || [...document.querySelectorAll('button')].some(b => b.textContent === \"C'est parti !\")", timeout=40000)
            if p.bouton("C'est parti !").count(): return vues
            g.wait_for_timeout(700); vues += 1; p.photo(f"phrase-{vues}", 0); mesure and mesure(f"phrase-{vues}")
            etat = g.evaluate("""async juste => { const [{ COURSES }, { echelle }] = await Promise.all([import('/Capy/js/lessons.js'), import('/Capy/js/niveau.js')])
              const boite = document.querySelector('main [class*=exercice]'), l = Object.values(JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('inscription_'))[1]))[3].langue
              const p = boite.querySelector('p').textContent.replace(/[«»]/g, '').replace(/\u00a0/g, ' ').trim(), x = echelle(COURSES[l], l).find(x => (x.sorte === 'c' ? x.item.t : x.item.tr).replace(/\u00a0/g, ' ').trim() === p)
              const net = t => t.replace(/\u00a0/g, ' ')
              if (x.sorte === 'b') return { mots: juste ? x.item.t.replace(/[¿?¡!.,]/g, '').trim().split(/\\s+/) : [] }
              const b = [...boite.querySelectorAll('[class*=choix] button')].find(b => (net(b.textContent) === net(x.bon)) === juste); return { choix: b.textContent } }""", vues <= juste)
            if etat.get("choix"): g.get_by_role("button", name=etat["choix"], exact=True).click()
            elif not etat["mots"]: p.bouton("Je ne sais pas").click()
            else:
                for m in etat["mots"]: g.locator("main [class*=pool] button").filter(has_text=re.compile(rf"^\W*{re.escape(m)}\W*$", re.I)).first.click(); g.wait_for_timeout(120)
                p.bouton("Vérifier").click()
            p.photo(f"phrase-{vues}-apres", 500)
    def rencontre(p, tout=False):
        "Il est déjà réveillé et nommé : il nous salue dans la langue apprise. tout : jusqu'à sa phrase secrète ; sinon « Passer »"
        g = p.g; trois = g.locator("main [class*=_trois_] button"); trois.first.wait_for(timeout=60000); p.photo("rencontre", 900)
        dit(not g.get_by_text("Touche-l").count(), "il ne dort plus : déjà réveillé à l'inscription")
        if not tout: p.bouton("Passer").click(); return
        suite = p.bouton("Continuer").last; trois.filter(has_text=re.compile("^(Salut|Bonjour)$")).click(); g.locator("main [class*=_reponse_]").first.click(timeout=20000)
        g.locator("main [class*=_repas_]").click(timeout=40000); g.get_by_text("Caresse-l").wait_for(timeout=40000); g.wait_for_timeout(1200)
        fin = time.time() + 25
        while time.time() < fin and g.get_by_text("Caresse-l").count():  # sur sa tête, où qu'elle soit
            x, y = g.evaluate("(() => { const t = window.__tete(), S = document.querySelector('main [data-mien]').getBoundingClientRect(); return [S.left + t.x, S.top + t.y] })()"); g.mouse.move(x, y); g.mouse.down()
            for i in range(16): g.mouse.move(x + (16 if i % 2 else -16), y + 10, steps=2); g.wait_for_timeout(45)
            g.mouse.up()
        dit(not g.get_by_text("Caresse-l").count(), "caressé"); p.photo("caresse", 0)
        suite.click(timeout=40000); dit(not g.locator("main input").count(), "il ne redemande pas son nom")
        g.get_by_text("Vous vous connaissez, maintenant").first.wait_for(timeout=40000); g.get_by_text("Vous vous connaissez, maintenant").first.wait_for(state="hidden", timeout=40000); suite.wait_for(timeout=40000); p.photo("secret", 700); bas = g.locator("main [data-bord=bas]").inner_text(); print("      la phrase secrète :", bas.replace("\n", " / ")); suite.click()
        return bas
    def chez_lui(p, plan=True):
        if plan: p.plan()
        if plan or plan is None: p.rencontre()
        p.g.get_by_text(re.compile(r"Chapitre \d · Leçon")).first.wait_for(timeout=60000)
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
    if (b.scrollWidth > b.clientWidth + 2 && !b.className.includes('lien') && getComputedStyle(b).display !== 'inline') r.push(`texte coupé : ${b.textContent.slice(0, 30)}`) }
  const bulles = [...e.querySelectorAll('[aria-live] > div')].map(x => x.getBoundingClientRect()), rive = e.querySelector('section')?.getBoundingClientRect()
  if (bulles.length && bulles.at(-1).bottom > rive.bottom) r.push('une bulle passe sous la rive')
  return [e.dataset.serre ?? '0', r] }"""
TAILLES = ["360x640", "375x667", "390x664", "390x844", "430x932", "768x1024", "844x390", "667x375", "1024x768", "1366x768", "1920x1080"]

with sync_playwright() as pw:
    nav = getattr(pw, a.moteur).launch(**({"channel": "chromium", "args": ["--use-gl=angle"]} if a.moteur == "chromium" else {})); s = Serveur()
    attendu = [{"name": "Camille", "learning": a.langue, "animal": "Bis cuit", "look": a.look}]
    if a.partie == "tout":
        p = Parcours(nav, s); p.ouvre(); p.choisit(a.look); p.reveille(); p.jusqua(None); p.secret(); p.photo("secret-reponse", 1100); p.plan(a.sait if a.sait == "non" else int(a.sait)); p.film("arrivee", 9) if a.film else None; bas = p.rencontre(a.entier); r = p.chez_lui(False)
        if bas: dit(("Après ta leçon" in bas) == (a.sait in ("non", "0", "1", "2")), "la phrase secrète suit la leçon de départ")
        depart = sql(f"select depart from public.profiles where user_id = '{s.comptes[p.email][0]}'")[0]["depart"]; dit((depart is None) == (a.sait in ("non", "0")), f"la leçon de départ : {depart}")
        dit(r == attendu, f"le compte : {r}"); dit(p.garde() == {}, "l'appareil a tout oublié"); dit("soleil2026" not in p.g.evaluate("JSON.stringify(localStorage)"), "mot de passe gardé nulle part")
        p.photo("accueil", 5000); dit(not p.g.locator("video").count(), "les films sont rendus"); p.ferme("tout")
    if a.partie == "recharge":
        p = Parcours(nav, s); p.ouvre(); p.choisit(a.look); p.g.reload(); p.reveille()
        for q in p.SUITE: p.question(q); p.g.reload(); p.question(q); dit(True, f"rechargée à « {q} » : même question"); p.repond(q)
        p.question("secret"); p.g.reload(); p.question("secret"); p.secret(); dit(p.chez_lui() == attendu, "le compte est rempli"); p.ferme("recharge")
        # pendant qu'il répond : la réponse est déjà gardée
        p = Parcours(nav, s); p.saute("langue"); p.bouton("Lingala").click(); p.g.wait_for_timeout(700); p.g.reload(); p.question("nom"); dit(True, "rechargée pendant sa réponse : la question d'après"); p.ferme("recharge")
    if a.partie == "rechargefin":
        # Quitté pendant le test : on reprend au plan, avec ce que le test savait ; rechargé au plan : le même plan
        p = Parcours(nav, s); g = p.g; p.saute("secret"); p.secret(); g.get_by_text("Tu me montres ce que tu sais").wait_for(timeout=40000)
        g.reload(); g.get_by_text("Tu me montres ce que tu sais").wait_for(); dit(True, "rechargée quand il propose le test : il le propose encore"); p.ferme("rechargefin")
        p = Parcours(nav, s); g = p.g; p.saute("secret"); p.secret(); p.bouton("Je te montre").click(timeout=40000)
        class Assez(Exception): pass
        def trois(nom):
            if nom == "phrase-4": raise Assez
        try: p.phrases(9, trois)
        except Assez: pass
        lit = lambda: g.locator("main [class*=_plan_]").inner_text()
        g.reload(); p.bouton("C'est parti !").wait_for(); g.wait_for_timeout(1200); vu = lit(); p.photo("plan-repris"); dit(True, "rechargée pendant le test : le plan « " + vu.replace("\n", " / ") + " »")
        g.reload(); p.bouton("C'est parti !").wait_for(); g.wait_for_timeout(1200); dit(lit() == vu, "rechargée au plan : le même")
        p.bouton("C'est parti !").click(); dit(p.chez_lui(None) == attendu, "le compte est rempli")
        dit(sql(f"select depart from public.profiles where user_id = '{s.comptes[p.email][0]}'")[0]["depart"] is not None, "la leçon de départ suit ce que le test savait"); p.ferme("rechargefin")
    if a.partie == "vol":
        # Ce qui se passe quand on répond, image par image
        p = Parcours(nav, s); p.saute("pourquoi"); g = p.g
        p.bouton("Pour voyager").click(); g.wait_for_timeout(2600); p.ferme("vol")
    if a.partie == "arrivee":
        # Du plan à chez lui, en vidéo (--captures) : pas d'éclair de papier entre les deux
        p = Parcours(nav, s); p.saute("secret"); p.secret(); p.plan(); p.g.locator("main [class*=_trois_] button").first.wait_for(timeout=60000); p.g.wait_for_timeout(600); p.ferme("arrivee")
    if a.partie == "reveilretour":
        # Réveillé, puis Retour pour en prendre un autre : lui dort encore, et se réveille. Et Retour pendant qu'il ouvre les yeux
        p = Parcours(nav, s); g = p.g; bulle = g.get_by_text("bonjour, toi"); p.ouvre(); p.choisit(a.look); g.locator("button[aria-label^='Touche-l']").click(); bulle.wait_for(); p.bouton("Faire connaissance").wait_for()
        p.bouton("Retour").click(); g.get_by_text("Qui vas-tu réveiller").wait_for(); g.wait_for_timeout(700); p.photo("retour-apres-reveil", 0); dit(not bulle.count(), "Retour après le réveil : plus de bulle sur le choix")
        p.choisit("chat-blanc"); g.wait_for_timeout(700); dit(g.locator("button[aria-label^='Touche-l']").count() == 1, "l'autre dort encore : on peut le réveiller"); p.photo("autre-dort", 0)
        if g.locator("button[aria-label^='Touche-l']").count(): p.reveille(); p.question("langue"); dit(True, "et il pose ses questions")
        p.ferme("reveilretour")
        p = Parcours(nav, s); g = p.g; p.ouvre(); p.choisit(a.look); g.locator("button[aria-label^='Touche-l']").click(); g.wait_for_timeout(900); p.bouton("Retour").click(); g.get_by_text("Qui vas-tu réveiller").wait_for(); g.wait_for_timeout(5500)
        dit(not g.get_by_text("bonjour, toi").count(), "Retour pendant qu'il ouvre les yeux : rien n'arrive après"); p.ferme("reveilretour")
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
        p.bouton("Une autre adresse").click(); p.question("email"); p.repond("email"); p.question("secret"); p.secret("ancien2026"); r = p.chez_lui(False); dit(not p.bouton("Passer").count(), "un ancien compte : pas de rencontre")
        dit(r == [{"name": "Ana", "learning": "lingala", "animal": "Momo", "look": "chat-gris"}], f"son ancien compte n'a pas bougé : {r}"); p.ferme("connu")
        p = Parcours(nav, s, email=email); p.saute("secret"); p.secret("pasLeBon1"); p.bouton("Me connecter").click(); p.g.get_by_text("Pas encore de compte").wait_for(); dit(p.garde() == {}, "« Me connecter » : ses réponses sont oubliées"); p.ferme("connu")
    if a.partie == "coupe":
        for quand in a.quand.split(","):
            for quoi in a.quoi.split(","):
                for recharge in (False, True):
                    p = Parcours(nav, s); g = p.g; p.saute("secret")
                    s.coupe = (quoi, quand); p.secret(); g.get_by_text("plus de réseau").wait_for(timeout=40000)
                    if quoi == "choose_pet" and not recharge and quand == "avant": p.photo("coupe")
                    if recharge: g.reload()
                    if recharge and quoi == "signup": p.question("secret"); p.secret()
                    elif not recharge: p.bouton("Réessayer").click()
                    dit(p.chez_lui() == attendu, f"coupé {quand} {quoi}, {'page rechargée' if recharge else 'Réessayer'} : le compte est entier"); p.ferme(quoi)
    if a.partie == "lent":
        p = Parcours(nav, s); g = p.g
        # noté dans la page, à l'instant où elle s'ouvre : ici, attendre le réseau ferait attendre le contrôle aussi
        p.c.add_init_script("""new MutationObserver(() => { const i = document.querySelector("main [aria-hidden='false'] > img[data-la]"); if (!i || window.__vu) return; window.__vu = 1; requestAnimationFrame(() => requestAnimationFrame(() => { window.__la = i.complete && i.naturalWidth > 0 })) }).observe(document, { childList: true, subtree: true })""")
        def tarde(route): time.sleep(.7); route.continue_()
        g.route(re.compile(r"film/renard-roux-dort\.webp"), tarde); p.ouvre(); g.wait_for_timeout(200)
        dit(g.evaluate("window.__la"), "l'animal est là dès que la page s'ouvre"); p.photo("lent", 0); p.ferme("lent")
        p = Parcours(nav, s); p.g.route(re.compile(r"film/"), lambda r: r.abort()); p.ouvre(); dit(True, f"aucune image : la page s'ouvre quand même"); p.c.close()
        # Son film n'arrive jamais : on le touche, il se réveille quand même, en image
        p = Parcours(nav, s); g = p.g; g.route(re.compile(r"film/.*\.mp4"), lambda r: None); p.ouvre(); p.choisit(a.look); g.locator("button[aria-label^='Touche-l']").click(); t = time.time()
        g.get_by_text("bonjour, toi").wait_for(); t = time.time() - t; dit(t < 3, f"film qui n'arrive pas : il se réveille en {t:.1f} s"); g.wait_for_timeout(900)
        dit(g.evaluate("[...document.querySelectorAll(\"main [aria-hidden='false'] [class*=film][data-la] > img\")].some(i => /debout/.test(i.currentSrc))"), "et on le voit réveillé"); p.photo("lent-reveille", 0)
        p.bouton("Faire connaissance").click(); p.question("langue"); dit(True, "la suite marche sans film"); p.ferme("lent, réveil")
    if a.partie == "es":
        p = Parcours(nav, s, "360x640"); g = p.g; p.c.add_init_script("localStorage.setItem('ui_lang', 'es')"); p.question = lambda q: g.wait_for_timeout(700)
        for q in ["choix", "reveil", *p.SUITE, "secret"]:
            p.saute(q); r = {}
            for x in ("360x640", "390x664", "844x390"):
                w, h = map(int, x.split("x")); g.set_viewport_size({"width": w, "height": h + 1}); g.wait_for_timeout(380); g.set_viewport_size({"width": w, "height": h}); g.wait_for_timeout(120)
                r[x] = g.evaluate(MESURE); p.photo(f"es-{q}-{x}", 0)
            dit(not any(m for _, m in r.values()), f"espagnol, {q} : {({x: m for x, m in r.items() if m[1]}) or ''}")
        p.ferme("espagnol")
    if a.partie in ("tailles", "suite"):
        # Un seul parcours : à chaque question, la fenêtre prend toutes les tailles (src/lib/ajuste.ts repart alors de zéro)
        tailles = {"petits": TAILLES[:5], "couches": TAILLES[6:8], "tablettes": [TAILLES[5], TAILLES[8]], "ordi": TAILLES[9:], "390x844": TAILLES}.get(a.taille) or a.taille.split(","); vus = {x: {} for x in tailles}
        p = Parcours(nav, s, tailles[-1]); g = p.g
        def mesure(q):
            for x in tailles:
                w, h = map(int, x.split("x")); g.set_viewport_size({"width": w, "height": h + 1}); g.wait_for_timeout(380)  # le papier a fini de changer de hauteur
                g.set_viewport_size({"width": w, "height": h}); g.wait_for_timeout(120); vus[x][q] = g.evaluate(MESURE); p.photo(f"{x}-{q}", 0)
        if a.partie == "suite":  # après le mot de passe : le petit test, chaque phrase, le plan
            p.saute("secret"); p.secret(); g.get_by_text("Tu me montres ce que tu sais").wait_for(timeout=40000); g.wait_for_timeout(900); mesure("test")
            p.bouton("Je te montre").click(); p.phrases(9, mesure); g.wait_for_timeout(1500); mesure("plan")
            for x, v in vus.items(): dit(not any(r for _, r in v.values()), f"{x} : serré {'/'.join(n for n, _ in v.values())} {({q: r for q, (_, r) in v.items() if r}) or ''}")
            p.ferme("suite"); nav.close(); print("défauts :", defauts); sys.exit(1 if defauts else 0)
        p.ouvre(); g.wait_for_timeout(1000); mesure("choix"); p.bouton("C'est elle" if p.bouton("C'est elle").count() else "C'est lui").click()
        g.locator("button[aria-label^='Touche-l']").wait_for(); mesure("dort"); p.reveille()
        for q in [*p.SUITE, "secret"]:
            p.question(q); mesure(q)
            if q != "secret": p.repond(q)
        for x, v in vus.items(): dit(not any(r for _, r in v.values()), f"{x} : serré {'/'.join(n for n, _ in v.values())} {({q: r for q, (_, r) in v.items() if r}) or ''}")
        p.ferme("tailles")
    nav.close()
print("défauts :", defauts); sys.exit(1 if defauts else 0)
