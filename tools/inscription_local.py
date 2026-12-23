# Une vraie inscription dans la vraie app, sur la base locale (PGlite) : rien ne touche la base en ligne.
#   1. npx vite --config tools/vite-apercu.config.mjs   2. node tools/faux_supabase.mjs   3. python tools/inscription_local.py [--langue anglais] [--out dossier]
# Prénom, langue, email, compagnon, nom, accueil, première leçon ; une capture par étape.
import argparse, base64, json, pathlib, re, sys, time, urllib.error, urllib.request, uuid
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--langue", default="anglais", choices=["lingala", "espagnol", "anglais"]); ap.add_argument("--out", default="."); ap.add_argument("--taille", default="390x844")
a = ap.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
MOI, BASE = str(uuid.uuid4()), "http://127.0.0.1:5299"
BOUTON = {"lingala": "Le lingala", "espagnol": "L'espagnol", "anglais": "L'anglais"}[a.langue]

def appelle(chemin, corps=b""):
    r = urllib.request.Request(BASE + chemin, data=corps, headers={"x-uid": MOI}, method="POST")
    try:
        with urllib.request.urlopen(r, timeout=10) as x: return 200, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
sql = lambda q: json.loads(appelle("/sql", q.encode())[1])
b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
fin = int(time.time()) + 36000
USER = {"id": MOI, "aud": "authenticated", "email": "x@example.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
SESSION = {"access_token": f'{b({"alg": "HS256", "typ": "JWT"})}.{b({"sub": MOI, "exp": fin, "role": "authenticated"})}.x', "refresh_token": "x", "token_type": "bearer", "expires_in": 36000, "expires_at": fin, "user": USER}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
sql(f"insert into auth.users values ('{MOI}')")

def http(route, q):
    if q.method == "OPTIONS": return route.fulfill(status=204, headers=CORS)
    m = re.search(r"/rest/v1/rpc/(\w+)", q.url)
    code, corps = appelle("/rpc/" + m[1], (q.post_data or "").encode()) if m else (200, json.dumps(SESSION if re.search("signup|token", q.url) else USER).encode())
    route.fulfill(status=code, headers={**CORS, "content-type": "application/json"}, body=corps)

with sync_playwright() as p:
    nav = p.chromium.launch(channel="chromium", args=["--use-gl=angle"]); err = []
    c = nav.new_context(viewport=dict(zip(("width", "height"), map(int, a.taille.split("x")))), locale="fr-FR", has_touch=True); c.set_default_timeout(20000)
    g = c.new_page(); g.route(re.compile(r"supabase\.co/(rest|auth|functions|storage)/"), lambda r: http(r, r.request)); g.route_web_socket(re.compile(r"supabase\.co/realtime"), lambda ws: None)
    g.on("pageerror", lambda e: err.append(str(e)[:300])); g.on("console", lambda m: m.type == "error" and "404" not in m.text and err.append(m.text[:200]))
    photo = lambda nom: g.screenshot(path=str(out / f"{nom}.png"))
    try:
        g.goto("http://127.0.0.1:5173/Capy/", wait_until="commit", timeout=60000)
        g.get_by_text("Inscription").click(timeout=60000)
        g.locator("input[autocomplete=given-name]").fill("Sam"); g.locator("button[type=submit]").click()
        g.get_by_role("radio", name=BOUTON).wait_for(); g.wait_for_timeout(600); photo("1-langue")
        g.get_by_role("radio", name=BOUTON).click()
        g.locator("input[type=email]").fill("x@example.com"); g.locator("input[type=password]").fill("motdepasse"); g.locator("button[type=submit]").click()
        g.wait_for_timeout(4000); photo("2-compagnon")
        print("langue en base :", sql(f"select learning from public.profiles where user_id = '{MOI}'"))
        appelle("/rpc/choose_pet", json.dumps({"p_species": "chat", "p_look": "chat-gris"}).encode()); appelle("/rpc/name_pet", b'{"p_name": "Plume"}') # la vitrine a son propre aperçu
        g.reload(wait_until="commit"); g.get_by_text("Leçon du jour").wait_for(timeout=40000); g.wait_for_timeout(2500); photo("3-accueil")
        g.get_by_text("Saluer").first.click(); g.wait_for_timeout(1500); photo("4-lecon")
        g.get_by_role("button", name=re.compile("Commencer|C'est parti|Pratiquer", re.I)).first.click(); g.wait_for_timeout(1800); photo("5-exercice")
    finally:
        photo("fin"); print("erreurs :", err or "aucune"); nav.close()
sys.exit(1 if err else 0)
