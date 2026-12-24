# Une vraie partie de duel entre deux téléphones simulés, avec la vraie app et la vraie base (PGlite), sans toucher à la base en ligne.
#   1. npx vite --config tools/vite-apercu.config.mjs     2. node tools/faux_supabase.mjs     3. python tools/duel_local.py [--jeu bombe|corde] [--out dossier]
#   --en-ligne : les deux comptes de test de Claude (.env) jouent sur la vraie base et le vrai canal ; seule l'app est locale.
# Sinon, les appels à Supabase sont détournés vers la base locale, le canal en direct (Phoenix) est imité ici.
import argparse, base64, json, pathlib, random, re, time, urllib.error, urllib.request
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--jeu", default="bombe", choices=["bombe", "corde"]); ap.add_argument("--out", default="."); ap.add_argument("--duree", type=int, default=75); ap.add_argument("--vies", type=int, default=2); ap.add_argument("--taille", default="390x844")
ap.add_argument("--duree-corde", type=int, default=16); ap.add_argument("--court", action="store_true", help="Glady abandonne au premier tour : on va droit à la fin"); ap.add_argument("--en-ligne", action="store_true", help="comptes de test A et B sur la VRAIE base (mises de test comprises)"); a = ap.parse_args(); out = pathlib.Path(a.out)
BASE = "http://127.0.0.1:5299"
A, B = "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"

def appelle(chemin, uid="", corps=b""):
    r = urllib.request.Request(BASE + chemin, data=corps or b"", headers={"x-uid": uid}, method="POST")
    try:
        with urllib.request.urlopen(r, timeout=10) as x: return 200, x.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
sql = lambda q: [] if a.en_ligne else json.loads(appelle("/sql", corps=q.encode())[1])
ENV = {k.strip(): v.strip() for k, v in (l.split("=", 1) for l in (pathlib.Path(__file__).resolve().parent.parent / ".env").read_text(encoding="utf-8").splitlines() if "=" in l and not l.lstrip().startswith("#"))} if a.en_ligne else {}

class Canal:  # le canal privé du couple : présence et messages
    def __init__(s): s.ws, s.presence, s.messages = {}, {}, []
    def envoie(s, ws, *m): ws.send(json.dumps(m))
    def etat(s): return {u: {"metas": [m]} for u, m in s.presence.items()}
    def branche(s, uid):
        def ouvre(ws):
            s.ws[uid] = ws
            def recu(m):
                if isinstance(m, bytes):  # message d'un joueur (kind 3) : longueurs, puis textes, puis le contenu en JSON
                    j, r, t, e, k = m[1], m[2], m[3], m[4], m[5]; o = 7 + j + r; topic = m[o:o + t].decode(); o += t; ev = m[o:o + e].decode(); o += e + k
                    s.messages.append(ev)
                    for u, w in list(s.ws.items()):
                        if u != uid: s.envoie(w, None, None, topic, "broadcast", {"type": "broadcast", "event": ev, "payload": json.loads(m[o:])})
                    return
                join, ref, topic, ev, p = json.loads(m)
                s.envoie(ws, join, ref, topic, "phx_reply", {"status": "ok", "response": {"postgres_changes": []} if ev == "phx_join" else {}})
                if ev == "phx_join": s.envoie(ws, join, None, topic, "presence_state", s.etat())
                if ev == "presence" and p.get("event") == "track":
                    s.presence[uid] = {**p["payload"], "phx_ref": uid[:4]}
                    for w in s.ws.values(): s.envoie(w, None, None, topic, "presence_state", s.etat())
            ws.on_message(recu)
        return ouvre

def session(uid):
    b = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
    fin = int(time.time()) + 36000
    return {"access_token": f'{b({"alg": "HS256", "typ": "JWT"})}.{b({"sub": uid, "exp": fin, "role": "authenticated"})}.x', "refresh_token": "x", "token_type": "bearer", "expires_in": 36000, "expires_at": fin,
            "user": {"id": uid, "aud": "authenticated", "email": "x@example.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}}

STAT = """() => { const s = window.__bomb?.stats(); return s?.shown ? { tour: s.shown.bomb.turn, moi: s.shown.bomb.mine, vies: [s.shown.my_score, s.shown.their_score], st: s.shown.status, res: s.shown.result, rep: s.turn?.answer, qui: s.turn?.who, fait: s.turn?.answered } : null }"""
with sync_playwright() as p:
    nav = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--autoplay-policy=no-user-gesture-required"]); canal, pages, err = Canal(), {}, []
    sql("update public.duels set status = 'expired' where status in ('pending', 'live')") # reste d'un essai interrompu
    CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}
    for uid, nom in ((A, "Glady"), (B, "Christina")):
        c = nav.new_context(viewport=dict(zip(("width", "height"), map(int, a.taille.split("x")))), locale="fr-FR", has_touch=True)
        if not a.en_ligne: c.add_init_script(f"localStorage.setItem('sb-mevnzobjecijiajkbjny-auth-token', {json.dumps(json.dumps(session(uid)))}); localStorage.setItem('ui_lang', 'fr'); localStorage.setItem('notify', '0')")
        c.set_default_timeout(9000); g = c.new_page()
        def http(route, q, u):
            if q.method == "OPTIONS": route.fulfill(status=204, headers=CORS); return
            m = re.search(r"/rest/v1/rpc/(\w+)", q.url)
            code, corps = appelle("/rpc/" + m[1], u, (q.post_data or "").encode()) if m else (200, json.dumps(session(u)["user"]).encode())
            route.fulfill(status=code, headers={**CORS, "content-type": "application/json"}, body=corps)
        if not a.en_ligne: g.route(re.compile(r"supabase\.co/(rest|auth|functions|storage)/"), (lambda u, f: lambda route: f(route, route.request, u))(uid, http)); g.route_web_socket(re.compile(r"supabase\.co/realtime"), canal.branche(uid))
        ecoute = (lambda n: (lambda e: err.append(f"{n} : {str(e)[:300]}"), lambda m: m.type == "error" and "404" not in m.text and err.append(f"{n} : {m.text[:200]}")))(nom); g.on("pageerror", ecoute[0]); g.on("console", ecoute[1])
        g.goto("http://127.0.0.1:5173/Capy/", timeout=30000); pages[uid] = g
        if a.en_ligne:
            g.locator('input[type="email"]').fill(ENV["CAPY_TEST_A_EMAIL" if uid == A else "CAPY_TEST_B_EMAIL"], timeout=25000); g.locator('input[type="password"]').fill(ENV["CAPY_TEST_PASSWORD"]); g.locator('button[type="submit"]').click()
            g.get_by_role("button", name=re.compile("Duels")).wait_for(timeout=25000); g.wait_for_timeout(1500)
            for _ in range(4):  # les fiches qui s'ouvrent d'elles-mêmes
                if not g.locator('[class*="_backdrop_"]').count(): break
                g.locator('[class*="_backdrop_"]').first.click(position={"x": 20, "y": 20}); g.wait_for_timeout(600)
    def defie(g, jeu, photo=None):  # l'affiche, puis la fiche : mise de 10, défier
        g.get_by_role("button", name=re.compile(jeu)).click(); g.get_by_role("radio", name="10").click(); g.wait_for_timeout(500)
        if photo: g.screenshot(path=photo)
        g.get_by_role("button", name=re.compile("^Défier")).click()
    PIECES = lambda: [int(re.sub(r"\D", "", g.locator('[class*="_coins_"]').first.inner_text()) or 0) for g in pages.values()]
    ga, gb = pages[A], pages[B]
    try:
        for g in (ga, gb): g.get_by_role("button", name=re.compile("Duels")).click(timeout=20000)
    except Exception:
        ga.screenshot(path=out / "bloque-a.png"); gb.screenshot(path=out / "bloque-b.png"); print("erreurs", err); raise
    ga.wait_for_timeout(1200); ga.screenshot(path=out / "duels.png")
    ga.wait_for_timeout(1500); avant = PIECES()
    # Tir à la corde : 60 s en vrai, ramenées à --duree-corde dans la base locale
    if a.jeu == "corde" and not a.en_ligne:
        sql(f"""create or replace function public._essai_court() returns trigger language plpgsql as $$ begin if new.status = 'live' and old.status = 'pending' then new.ends_at := new.starts_at + interval '{a.duree_corde} seconds'; end if; return new; end $$""")
        sql("drop trigger if exists essai_court on public.duels"); sql("create trigger essai_court before update on public.duels for each row execute function public._essai_court()")
    defie(ga, "La Bombe" if a.jeu == "bombe" else "Tir à la corde", out / "fiche.png")
    gb.get_by_role("button", name="Accepter").wait_for(timeout=9000); gb.screenshot(path=out / "invitation.png"); gb.get_by_role("button", name="Accepter").click()
    if a.jeu == "corde":  # Glady joue juste, Christina plus lentement ; puis verdict, moquerie, revanche
        ETAT = "() => window.__rope?.stats()"; deb, vus, coups = time.time(), set(), {A: 0, B: 0}
        while time.time() - deb < 45:
            e = {u: g.evaluate(ETAT) for u, g in pages.items()}
            if all(e.values()):
                if all(x["result"] and (x["scene"] or {}).get("final") and x["scene"]["final"] > 4 for x in e.values()): break
                if "jeu" not in vus and e[A]["score"]["me"] >= 2: vus.add("jeu"); ga.screenshot(path=out / "corde-glady.png"); gb.screenshot(path=out / "corde-christina.png")
                for u, g in pages.items():
                    if e[u]["solution"] and time.time() > coups[u]:
                        coups[u] = time.time() + (.15 if u == A else .6)
                        g.evaluate("""mots => { const pose = [...document.querySelectorAll('[class*=_line_] button')].length, reste = mots.split(' ')[pose];
                            const b = reste ? [...document.querySelectorAll('[class*=_pool_] button:enabled')].find(b => b.textContent === reste) : [...document.querySelectorAll('[class*=_check_] button')].find(b => !b.disabled); b?.click() }""", e[u]["solution"])
            ga.wait_for_timeout(60)
        e = {u: g.evaluate(ETAT) for u, g in pages.items()}; ga.screenshot(path=out / "corde-fin-glady.png"); gb.screenshot(path=out / "corde-fin-christina.png")
        print("scores", [(x["score"], x["result"], x["scene"]) for x in e.values()]); print("base", sql("select status, stake, challenger_score, opponent_score, winner_id, reward_item from public.duels order by created_at desc")[:1])
        if [x["result"] for x in e.values()] not in (["win", "lose"], ["lose", "win"], ["draw", "draw"]): err.append("les deux écrans ne sont pas d'accord")
        if e[A]["score"] != {"me": e[B]["score"]["them"], "them": e[B]["score"]["me"]}: err.append("scores différents")
        if e[A]["result"] == "win":
            ga.wait_for_timeout(2800); n = gb.evaluate(ETAT)["taunts"]; ga.get_by_role("button", name="Nargue").click(); ga.wait_for_timeout(700); print("moquerie vue par le perdant :", n, "→", gb.evaluate(ETAT)["taunts"])
        gb.get_by_role("button", name="Revanche").click(); ga.get_by_role("button", name="Accepter").wait_for(timeout=9000); ga.wait_for_timeout(500); ga.screenshot(path=out / "revanche.png"); ga.get_by_role("button", name="Accepter").click()
        for g in pages.values(): g.locator("[class*=_players_]").wait_for(timeout=9000)
        ga.wait_for_timeout(1500)
        for g in pages.values(): g.locator("[class*=_quit_]").click(); g.get_by_role("button", name="Oui, quitter").click(); g.get_by_role("button", name=re.compile("La Bombe")).wait_for(timeout=9000)
        ga.wait_for_timeout(800)
        print("revanche lancée, puis quittée ; pièces (Glady, Christina)", avant, "→", PIECES()); print("messages", canal.messages.count("point"), "points"); print("erreurs", list(dict.fromkeys(err))[:8]); nav.close(); raise SystemExit
    if a.vies < 3: ga.wait_for_timeout(500); sql(f"update public.duels set challenger_score = {a.vies}, opponent_score = {a.vies} where status = 'live'")
    fin, vus, ecarts, suivi, decale = time.time() + a.duree, {}, 0, [], None
    while time.time() < fin:
        e = {u: g.evaluate(STAT) for u, g in pages.items()}
        if all(e.values()):
            x, y = e[A], e[B]
            if x["tour"] == y["tour"] and (x["moi"] == y["moi"] or x["vies"] != y["vies"][::-1]) and x["st"] == "live": err.append(f"désaccord {x} {y}")
            if x["tour"] != y["tour"]: decale = decale or time.time()
            elif decale: ecarts = max(ecarts, time.time() - decale); decale = None
            if not suivi or suivi[-1][0] != x["tour"]: suivi.append((x["tour"], "Glady" if x["moi"] else "Christina", x["vies"]))
            if x["st"] == y["st"] == "done" and all(g.locator("[class*=_end_]").count() for g in pages.values()): break
        if a.court and suivi and not vus: vus["court"] = 1; ga.wait_for_timeout(6500); ga.locator("[class*=_quit_]").click(); ga.get_by_role("button", name="Oui, abandonner").click()
        if a.court: ga.wait_for_timeout(60); continue
        for u, g in pages.items():  # chacun touche une réponse après 1,2 s, juste 3 fois sur 4
            s = e[u]
            if s and s["qui"] == "me" and not s["fait"] and vus.setdefault((u, s["tour"]), time.time()) + 1.2 < time.time():
                if s["tour"] == 2 and "vu" not in vus: vus["vu"] = 1; ga.screenshot(path=out / "glady.png"); gb.screenshot(path=out / "christina.png")
                g.evaluate("([r, ok]) => { const b = [...document.querySelectorAll('[class*=_choices_] button:enabled')]; (b.find(x => (x.textContent === r) === ok) ?? b[0])?.click() }", [s["rep"], random.random() < .62])
        ga.wait_for_timeout(60)
    print("tours", suivi); print("résultat", {n: e[u] and (e[u]["st"], e[u]["res"], e[u]["vies"]) for u, n in ((A, "Glady"), (B, "Christina"))}, "plus grand décalage entre les deux écrans", round(ecarts, 2), "s")
    if not a.en_ligne: print("base", sql("select status, stake, winner_id, reward_item, (select passes from public.duel_bombs b where b.duel_id = d.id) as passes from public.duels d order by created_at desc")[0])
    if e[A] and e[A]["st"] == "done":
        gagne, perd = (ga, gb) if e[A]["res"] == "win" else (gb, ga)
        ga.wait_for_timeout(600); gagne.screenshot(path=out / "gagnant.png"); perd.screenshot(path=out / "perdant.png")
        n = len(canal.messages); ga.wait_for_timeout(3000); vu = perd.evaluate("__bomb.stats().heard"); gagne.get_by_role("button", name="Nargue").click(); ga.wait_for_timeout(900); print("moqueries reçues par le perdant :", vu, "→", perd.evaluate("__bomb.stats().heard"))
        perd.get_by_role("button", name="Revanche").click(); gagne.get_by_role("button", name="Accepter").wait_for(timeout=9000); gagne.screenshot(path=out / "revanche.png"); print("revanche : invitation reçue par le gagnant")
        gagne.get_by_role("button", name="Accepter").click(); ga.wait_for_timeout(3000); print("revanche lancée :", [bool(g.evaluate(STAT)) and g.evaluate(STAT)["st"] for g in pages.values()])
        gagne.locator("[class*=_quit_]").click(); gagne.get_by_role("button", name="Oui, abandonner").click(); perd.locator("[class*=_end_]").wait_for(timeout=9000); print("abandon vu par l'autre :", perd.inner_text("[class*=_end_]").split("\n")[0])
        for g in pages.values(): g.get_by_role("button", name="Retour").click()
        ga.wait_for_timeout(2500); print("pièces (Glady, Christina)", avant, "→", PIECES())
    from collections import Counter; print("messages", dict(Counter(canal.messages))); print("erreurs", list(dict.fromkeys(err))[:8]); nav.close()
