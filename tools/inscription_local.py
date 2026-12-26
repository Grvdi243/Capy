# Une vraie inscription dans la vraie app, sur la base locale (PGlite) : rien ne touche la base en ligne.
#   1. npx vite --config tools/vite-apercu.config.mjs   2. node tools/faux_supabase.mjs [port]   3. python tools/inscription_local.py [--langue anglais] [--animal chat-blanc] [--url http://127.0.0.1:5173] [--base port] [--out dossier]
# Prénom, langue, email, compagnon adopté dans la vitrine, la fête, l'arrivée chez lui, le début de la rencontre, « Passer », accueil,
# première leçon ; une capture par étape, et le passage de la fête à la rencontre image par image (suite-*.png).
import argparse, base64, json, pathlib, re, sys, time, urllib.error, urllib.request, uuid
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
sys.stdout.reconfigure(encoding="utf-8")

ap = argparse.ArgumentParser()
ap.add_argument("--langue", default="anglais", choices=["lingala", "espagnol", "anglais"]); ap.add_argument("--out", default="."); ap.add_argument("--animal", default="chat-blanc"); ap.add_argument("--url", default="http://127.0.0.1:5173"); ap.add_argument("--base", default="5299"); ap.add_argument("--taille", default="390x844")
a = ap.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
MOI, BASE = str(uuid.uuid4()), f"http://127.0.0.1:{a.base}"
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
        g.goto(f"{a.url}/Capy/", wait_until="commit", timeout=60000)
        g.get_by_text("Inscription").click(timeout=60000)
        g.locator("input[autocomplete=given-name]").fill("Sam"); g.locator("button[type=submit]").click()
        g.get_by_role("radio", name=BOUTON).wait_for(); g.wait_for_timeout(600); photo("1-langue")
        g.get_by_role("radio", name=BOUTON).click()
        g.locator("input[type=email]").fill("x@example.com"); g.locator("input[type=password]").fill("motdepasse"); g.locator("button[type=submit]").click()
        g.wait_for_timeout(4000); photo("2-compagnon")
        print("langue en base :", sql(f"select learning from public.profiles where user_id = '{MOI}'"))
        # La vitrine, à l'écran : son espèce, sa version, « Adopter »
        espece, version = {"chat": (0, "chat-blanc"), "renard": (1, "renard-vanille"), "alpaga": (2, "alpaga-beige"), "lemur": (3, "lemur-cendre"), "cygne": (4, "cygne"), "caneton": (4, "cygne")}[a.animal.split("-")[0]]
        groupes = g.get_by_role("radiogroup"); groupes.nth(0).get_by_role("radio").nth(espece).click(); g.wait_for_timeout(900)
        groupes.nth(1).get_by_role("radio").nth(int(a.animal != version)).click(); g.wait_for_timeout(1500); photo("2-vitrine")
        g.locator("button", has_text="Adopter").click(); debut = time.time(); n = 0
        while time.time() - debut < 30 and not g.locator("[class*=_ensuite_][data-la]").count():
            photo(f"suite-{n:02}-{time.time() - debut:04.1f}s"); n += 1; g.wait_for_timeout(250)
        print(f"de l'adoption à « il dort » : {time.time() - debut:.1f} s, adopté :", sql(f"select look, name from public.pets where owner_id = '{MOI}'")); g.wait_for_timeout(500); photo("3-dort")
        if g.locator("main input").count(): err.append("un champ du nom à la vitrine")
        W, H = map(int, a.taille.split("x")); g.mouse.click(W / 2, H * .45); g.locator("[class*=_trois_] button").first.wait_for(); g.wait_for_timeout(600); photo("3-salut")
        g.get_by_role("button", name="Passer", exact=True).click(); g.get_by_text("Leçon 1").first.wait_for(); g.wait_for_timeout(2500); photo("3-accueil")
        g.get_by_text("Saluer").first.click(); g.wait_for_timeout(1500); photo("4-lecon")
        g.get_by_role("button", name=re.compile("Commencer|C'est parti|Pratiquer", re.I)).first.click(); g.wait_for_timeout(1800); photo("5-exercice")
    finally:
        photo("fin"); print("erreurs :", err or "aucune"); nav.close()
sys.exit(1 if err else 0)
