# Supprimer son compte, dans la vraie app, sur la base locale (PGlite) : rien ne touche la base en ligne.
#   1. npx vite --config tools/vite-apercu.config.mjs --port 5311 --host 127.0.0.1   2. node tools/faux_supabase.mjs 5312
#   3. python tools/supprimer_local.py [--taille 390x844] [--moteur webkit] [--out dossier]      (relancer 2 avant chaque essai)
# Mauvais mot de passe, puis le bon ; l'appareil est nettoyé, l'autre joueur garde tout, un second appareil revient à la connexion.
import argparse, base64, json, pathlib, re, time, urllib.error, urllib.request
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)

ap = argparse.ArgumentParser()
ap.add_argument("--app", default="5311"); ap.add_argument("--base", default="5312"); ap.add_argument("--out", default=".")
ap.add_argument("--taille", default="390x844"); ap.add_argument("--moteur", default="chromium", choices=["chromium", "webkit"])
a = ap.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
BASE, APP = f"http://127.0.0.1:{a.base}", f"http://127.0.0.1:{a.app}/Capy/"

def appelle(chemin, corps=b"", uid=""):
    r = urllib.request.Request(BASE + chemin, data=corps, headers={"x-uid": uid}, method="POST")
    try:
        with urllib.request.urlopen(r, timeout=10) as x: return 200, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
sql = lambda q: json.loads(appelle("/sql", q.encode())[1])
MOI, AUTRE = [sql(f"select user_id from public.profiles where name = '{n}'")[0]["user_id"] for n in ("Glady", "Christina")]
b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
fin = int(time.time()) + 36000
USER = {"id": MOI, "aud": "authenticated", "email": "moi@example.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
SESSION = {"access_token": f'{b({"alg": "HS256", "typ": "JWT"})}.{b({"sub": MOI, "exp": fin, "role": "authenticated"})}.x', "refresh_token": "x", "token_type": "bearer", "expires_in": 36000, "expires_at": fin, "user": USER}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*"}

en_route = [] # la suppression, retenue le temps d'essayer d'annuler
def http(route, q, retiens=True): # ce que répond Supabase Auth ; le reste va à la base locale
    if q.method == "OPTIONS": return route.fulfill(status=204, headers=CORS)
    dit = lambda code, corps: route.fulfill(status=code, headers={**CORS, "content-type": "application/json"}, body=corps if isinstance(corps, bytes) else json.dumps(corps))
    if retiens and q.url.endswith("/delete_account"): return en_route.append(route)
    if m := re.search(r"/rest/v1/rpc/(\w+)", q.url): return dit(*appelle("/rpc/" + m[1], (q.post_data or "").encode(), MOI))
    if "/token" in q.url:
        return dit(200, SESSION) if q.post_data_json.get("password") == "le-bon" else dit(400, {"code": 400, "error_code": "invalid_credentials", "msg": "Invalid login credentials"})
    if "/user" in q.url and not sql(f"select 1 as oui from auth.users where id = '{MOI}'"): return dit(403, {"code": 403, "error_code": "user_not_found", "msg": "User from sub claim in JWT does not exist"})
    dit(200, USER)

with sync_playwright() as p:
    nav = p.chromium.launch(channel="chromium", args=["--use-gl=angle"]) if a.moteur == "chromium" else p.webkit.launch()
    err = []
    def appareil(nom):
        c = nav.new_context(viewport=dict(zip(("width", "height"), map(int, a.taille.split("x")))), locale="fr-FR", has_touch=True); c.set_default_timeout(15000)
        g = c.new_page()
        g.route(re.compile(r"supabase\.co/(rest|auth|functions|storage)/"), lambda r: http(r, r.request)); g.route_web_socket(re.compile(r"supabase\.co/realtime"), lambda ws: None)
        g.on("pageerror", lambda e: err.append(f"{nom} : {str(e)[:300]}"))
        # window.name survit au rechargement et au nettoyage : la session n'est posée qu'une fois
        g.add_init_script(f"if (!window.name) {{ window.name = 'deja'; localStorage.setItem('sb-mevnzobjecijiajkbjny-auth-token', {json.dumps(json.dumps(SESSION))}); localStorage.setItem('practice_espagnol', '{{}}'); localStorage.setItem('autre-app', '1'); localStorage.setItem('theme', 'rose'); }}")
        g.goto(APP, wait_until="commit", timeout=15000)
        try: g.get_by_role("button", name="Menu").first.wait_for(timeout=15000)
        except Exception: g.screenshot(path=str(out / "bloque.png")); print("bloqué :", g.inner_text("body")[:300], err); raise
        return g
    un, deux = appareil("mon iPhone"), appareil("mon ordinateur")
    photo = lambda g, nom: g.screenshot(path=str(out / f"{nom}.png"))
    try:
        un.wait_for_timeout(2500)
        for _ in range(3): # les fiches ouvertes d'elles-mêmes
            if un.get_by_role("dialog").count(): un.keyboard.press("Escape"); un.wait_for_timeout(500)
        un.get_by_role("button", name="Menu").click(); un.wait_for_timeout(1200); photo(un, "1-menu")
        un.get_by_role("button", name="Supprimer mon compte").click(); un.wait_for_timeout(900); photo(un, "2-fiche")
        un.locator("input[type=password]").fill("pas-le-bon"); un.get_by_role("button", name="Supprimer pour toujours").click()
        un.get_by_text("pas le bon mot de passe").wait_for(); un.wait_for_timeout(300); photo(un, "3-mauvais")
        assert sql(f"select 1 as oui from auth.users where id = '{MOI}'"), "effacé avec un mauvais mot de passe"
        un.locator("input[type=password]").fill("le-bon"); un.locator("[role=dialog] button[type=submit]").click()
        while not en_route: un.wait_for_timeout(50)
        un.keyboard.press("Escape"); un.mouse.click(195, 20); un.wait_for_timeout(700) # trop tard pour annuler : la fiche reste
        assert un.get_by_role("dialog").count() == 1 and un.get_by_role("button", name="Annuler").is_disabled(), "la fiche se ferme pendant l'effacement"
        http(en_route[0], en_route[0].request, retiens=False)
        un.get_by_text("Ton compte est supprimé").wait_for(); un.wait_for_timeout(700); photo(un, "4-adieu")
        assert not sql(f"select 1 as oui from auth.users where id = '{MOI}'"), "compte encore là"
        garde = un.evaluate("Object.keys(localStorage)"); print("gardé sur l'appareil :", garde)
        assert not [k for k in garde if "auth-token" in k or k.startswith("practice")], "appareil pas nettoyé"
        assert {"autre-app", "theme"} <= set(garde), "effacé de trop"
        etat = json.loads(appelle("/rpc/get_state", b"", AUTRE)[1])
        assert etat["my_pet"] and not etat["partner"], "l'autre joueur"
        deux.reload(wait_until="commit"); deux.locator("input[type=email]").wait_for(timeout=20000); print("second appareil : connexion")
        deux.wait_for_timeout(1500); photo(deux, "5-second")
        print("tout est bon")
    finally:
        photo(un, "fin"); print("erreurs :", err or "aucune"); nav.close()
