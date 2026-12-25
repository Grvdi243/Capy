# Une vraie lettre entre deux téléphones simulés, avec la vraie app et la vraie base (PGlite), sans toucher à la base en ligne.
#   1. npx vite --config tools/vite-apercu.config.mjs --port 5262   2. node tools/faux_supabase.mjs [port]   3. python tools/lettres_local.py --out <dossier>
# Glady écrit depuis Espionner, Christina la voit arriver, la touche, la lit, la retrouve dans sa boîte.
import argparse, base64, json, pathlib, re, sys, time, urllib.error, urllib.request
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="."); ap.add_argument("--taille", default="390x844"); ap.add_argument("--moteur", default="chromium", choices=["chromium", "webkit"])
ap.add_argument("--app", default="http://127.0.0.1:5262/Capy/"); ap.add_argument("--base", default="http://127.0.0.1:5299"); ap.add_argument("--envois", type=int, default=1); ap.add_argument("--film", action="store_true"); ap.add_argument("--panne", action="store_true", help="la première réponse à l'envoi se perd en route")
a = ap.parse_args(); out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
A, B = "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"
TEXTE = "Coucou mon cœur, j’ai pensé à toi toute la journée. On se fait un petit-déjeuner ensemble demain matin ? Je t’embrasse très fort"

def appelle(chemin, uid="", corps=b""):
    r = urllib.request.Request(a.base + chemin, data=corps or b"", headers={"x-uid": uid}, method="POST")
    try:
        with urllib.request.urlopen(r, timeout=10) as x: return 200, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
sql = lambda q: json.loads(appelle("/sql", corps=q.encode())[1])

class Canal:  # le canal privé du couple : présence et messages
    def __init__(s): s.ws, s.presence = {}, {}
    def envoie(s, ws, *m): ws.send(json.dumps(m))
    def branche(s, uid):
        def ouvre(ws):
            s.ws[uid] = ws
            def recu(m):
                if isinstance(m, bytes):
                    j, r, t, e, k = m[1], m[2], m[3], m[4], m[5]; o = 7 + j + r; topic = m[o:o + t].decode(); o += t; ev = m[o:o + e].decode(); o += e + k
                    for u, w in list(s.ws.items()):
                        if u != uid: s.envoie(w, None, None, topic, "broadcast", {"type": "broadcast", "event": ev, "payload": json.loads(m[o:])})
                    return
                join, ref, topic, ev, p = json.loads(m)
                s.envoie(ws, join, ref, topic, "phx_reply", {"status": "ok", "response": {"postgres_changes": []} if ev == "phx_join" else {}})
                if ev == "presence" and p.get("event") == "track":
                    s.presence[uid] = {**p["payload"], "phx_ref": uid[:4]}
                    for w in s.ws.values(): s.envoie(w, None, None, topic, "presence_state", {u: {"metas": [x]} for u, x in s.presence.items()})
            ws.on_message(recu)
        return ouvre

def session(uid):
    b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
    fin = int(time.time()) + 36000
    return {"access_token": f'{b({"alg": "HS256", "typ": "JWT"})}.{b({"sub": uid, "exp": fin, "role": "authenticated"})}.x', "refresh_token": "x", "token_type": "bearer", "expires_in": 36000, "expires_at": fin,
            "user": {"id": uid, "aud": "authenticated", "email": "x@example.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}}

ratés = []
def verifie(vrai, quoi): print("  ok  " if vrai else "ÉCHEC ", quoi); vrai or ratés.append(quoi)
sql("delete from public.notes"); sql("update public.pets set hunger = 90, hunger_at = now(), love = 90, love_at = now()"); perdue = [a.panne]
with sync_playwright() as p:
    nav = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    canal, pages, err, W = Canal(), {}, [], dict(zip(("width", "height"), map(int, a.taille.split("x"))))
    CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
    for uid, nom in ((A, "Glady"), (B, "Christina")):
        c = nav.new_context(viewport=W, locale="fr-FR", has_touch=True, **({"record_video_dir": str(out / nom), "record_video_size": W} if a.film else {}))
        c.add_init_script(f"localStorage.setItem('sb-mevnzobjecijiajkbjny-auth-token', {json.dumps(json.dumps(session(uid)))}); localStorage.setItem('ui_lang', 'fr'); localStorage.setItem('notify', '0')")
        c.set_default_timeout(20000); g = c.new_page()
        def http(route, q, u):
            if q.method == "OPTIONS": route.fulfill(status=204, headers=CORS); return
            m = re.search(r"/rest/v1/rpc/(\w+)", q.url)
            code, corps = appelle("/rpc/" + m[1], u, (q.post_data or "").encode()) if m else (200, json.dumps(session(u)["user"]).encode())
            if m and m[1] == "send_letter" and perdue[0]: perdue[0] = False; route.abort(); return  # enregistrée, mais l'app ne le sait pas
            route.fulfill(status=code, headers={**CORS, "content-type": "application/json"}, body=corps)
        g.route(re.compile(r"supabase\.co/(rest|auth|functions|storage)/"), (lambda u, f: lambda route: f(route, route.request, u))(uid, http)); g.route_web_socket(re.compile(r"supabase\.co/realtime"), canal.branche(uid))
        g.on("crash", (lambda n: lambda: err.append(f"{n} : PAGE PLANTÉE"))(nom)); g.on("pageerror", (lambda n: lambda e: err.append(f"{n} : {str(e)[:300]}"))(nom)); g.on("console", (lambda n: lambda m: m.type == "error" and "404" not in m.text and "ERR_FAILED" not in m.text and "Failed to fetch" not in m.text and err.append(f"{n} : {m.text[:200]}"))(nom))
        t0 = time.time(); g.goto(a.app, timeout=30000); pages[uid] = g
    ga, gb = pages[A], pages[B]; photo = lambda g, n: g.screenshot(path=out / f"{n}.png")
    try:
        gb.wait_for_function("window.__scene?.animal()"); ga.get_by_role("button", name=re.compile("Espionner")).click(); ga.wait_for_timeout(2500)
        for n in range(a.envois):
            if n: sql("update public.notes set created_at = created_at - interval '1 minute'")
            ga.get_by_role("button", name=re.compile("Lettre")).click(); ga.wait_for_timeout(700)
            zone = ga.get_by_role("textbox"); zone.fill(TEXTE if n == 0 else f"Lettre {n + 1}"); ga.wait_for_timeout(2600); n == 0 and photo(ga, "1-ecrire")
            t = time.time(); ga.get_by_role("button", name="Envoyer").click()
            if a.panne and n == 0:
                ga.wait_for_timeout(1500); verifie(zone.input_value() == TEXTE, "réponse perdue : la feuille et le texte restent"); ga.get_by_role("button", name="Envoyer").click()
            if n == 0 and not a.film:
                for i, ms in enumerate((900, 900, 900, 1100, 1300)): ga.wait_for_timeout(ms); photo(ga, f"2-vol{i}")
            ga.get_by_text("Ta lettre est arrivée").wait_for(timeout=40000); print(f"envoi {n + 1} : {time.time() - t:.1f} s ; scènes 3D vivantes chez Glady :", ga.locator("canvas").count())
            n == 0 and photo(ga, "3-arrivee"); ga.wait_for_timeout(600)
        verifie(len(sql("select id from public.notes")) == a.envois, f"{a.envois} lettre(s) en base, aucun doublon")
        gb.get_by_role("button", name=re.compile("boîte à lettres")).wait_for(); gb.wait_for_timeout(1500 if a.envois == 1 else 4000); photo(gb, "4-chez-christina")
        # toucher l'avion : on le cherche à l'écran par sa réaction (la fiche de lecture)
        r = gb.evaluate("(() => { const r = __scene.renderer.domElement.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()")
        ici = gb.evaluate("""() => { const { scene, camera } = __scene, V = camera.position.constructor, r = __scene.renderer.domElement.getBoundingClientRect(), l = [];
          scene.children.forEach(o => { if (o.isGroup && o.visible && o.children.length === 2 && o.children[0].material?.emissiveMap) { const v = new V().copy(o.position).project(camera); l.push([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]) } }); return l }""")
        verifie(len(ici) == a.envois, f"avions par terre chez Christina : {len(ici)}")
        gb.touchscreen.tap(*ici[0]); gb.get_by_role("button", name="Refermer").wait_for(); gb.wait_for_timeout(500); photo(gb, "5-lue")
        verifie(gb.get_by_role("dialog").count() == 1, "la lettre est ouverte"); gb.wait_for_timeout(500)
        verifie(len(sql("select id from public.notes where opened_at is not null")) == 1, "marquée ouverte en base")
        gb.get_by_role("button", name="Refermer").click(); gb.wait_for_timeout(900); verifie(gb.get_by_role("dialog").count() == 0, "refermée"); photo(gb, "6-refermee")
        gb.get_by_role("button", name=re.compile("boîte à lettres")).click(); gb.wait_for_timeout(900); photo(gb, "7-boite")
        verifie(gb.locator("ul button").count() == a.envois, "toutes les lettres dans la boîte")
        gb.locator("ul button").last.click(); gb.get_by_role("button", name="Refermer").wait_for(); gb.wait_for_timeout(400); photo(gb, "8-relue"); gb.get_by_role("button", name="Refermer").click(); gb.wait_for_timeout(700)
        verifie(gb.locator("ul button").count() == a.envois, "de retour dans la boîte")
        photo(ga, "9-glady-apres"); print("canvas : Glady", ga.locator("canvas").count(), "Christina", gb.locator("canvas").count())
    except Exception as e:
        ratés.append(str(e)[:400])
        for g, n in ((ga, "bloque-a"), (gb, "bloque-b")):
            try: photo(g, n)
            except Exception: pass
    print("erreurs :", err or "aucune"); print("RÉSULTAT :", "tout est bon" if not ratés and not err else ratés)
    for g in pages.values(): g.context.close()
    nav.close()
sys.exit(bool(ratés or err))
