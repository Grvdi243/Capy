"""Tous les emails de Capy ont le même haut (la prairie, le logo, la bulle) et le même habillage.
  python tools/emails.py               refait les images du haut et les modèles à coller dans Supabase (supabase/emails/)
  python tools/emails.py --scenes      rephotographie d'abord la prairie (serveur : npx vite --config design/accueil/essai.config.mjs)
  python tools/emails.py --apercu <dossier>    captures de chaque email, au téléphone et sur ordinateur
Changer un texte : EMAILS ci-dessous. L'email envoyé à tous (nouvelle-version) garde son propre texte : tools/envoyer_email.py."""
import argparse, base64, html, pathlib, re, subprocess
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; COMMUN = R / "design/emails/commun"
APP = "https://grvdi243.github.io/Capy/"
# t : l'instant du film de la connexion (design/film-connexion.html) qui donne la pose du renard
EMAILS = {
    "mot-de-passe": dict(t=16.8, fichier="reset-password", ou="Reset password", quoi="Email « Mot de passe oublié ».",
        # Le lien va DIRECTEMENT sur l'app : elle valide le jeton (verifyRecovery, src/lib/supabase.ts), puis demande le nouveau mot
        # de passe. {{ .RedirectTo }} doit figurer dans Authentication → URL Configuration → Redirect URLs
        lien="{{ .RedirectTo }}?reset={{ .TokenHash }}", sujet="Capy · Ton nouveau mot de passe",
        apercu="Touche le bouton pour choisir un nouveau mot de passe.", bulle="Pas de panique ! Ça arrive souvent.",
        titre="Un nouveau mot de passe", texte="Touche le bouton, choisis-en un autre, et c'est reparti.", bouton="Nouveau mot de passe",
        notes=["Le lien marche une seule fois, pendant une heure.", "Tu n'as rien demandé ? Ignore cet email, ton mot de passe ne change pas."]),
    "bienvenue": dict(t=1.2, fichier="confirm-signup", ou="Confirm sign up", quoi="Email de bienvenue : pas encore envoyé, la confirmation d'adresse est désactivée dans Supabase.",
        lien="{{ .ConfirmationURL }}", sujet="Capy · Bienvenue !",
        apercu="Touche le bouton pour confirmer ton adresse.", bulle="Te voilà ! Je t'attendais.",
        titre="Plus qu'une chose", texte="Touche le bouton pour confirmer ton adresse, et on commence.", bouton="Confirmer mon adresse",
        notes=["Tu n'as pas créé de compte Capy ? Ignore cet email."]),
    "change": dict(t=13.8, fichier="password-changed", ou="Password changed", quoi="Email « Ton mot de passe a changé » (notification de sécurité, à activer dans Supabase).",
        lien=APP, sujet="Capy · Ton mot de passe a changé",
        apercu="C'était toi ? Alors tout va bien.", bulle="Toc toc ! Juste un petit mot.",
        titre="Ton mot de passe a changé", texte="C'était toi ? Parfait, tu n'as rien à faire.", bouton="Ouvrir Capy",
        notes=["Ce n'était pas toi ? Dans Capy, touche « Mot de passe oublié ? » et choisis-en vite un autre."]),
}
# L'email à tous : son haut se fait ici, le reste vit dans son dossier (images jointes, pas en ligne)
NOUVELLE = dict(t=10.1, bulle="Capy a changé de tête ! Viens voir.")
SORTIES = {**{n: R / f"public/email/{n}.png" for n in EMAILS}, "nouvelle-version": R / "design/emails/nouvelle-version/images/heros.png"}
TOUS = {**EMAILS, "nouvelle-version": NOUVELLE}
insecable = lambda t: re.sub(r" ([?!:;»])", "\u00a0\\1", t).replace("« ", "«\u00a0")
propre = lambda t: html.escape(insecable(t), quote=True).replace("\u00a0", "&nbsp;").replace("&#x27;", "'")

def scenes(nav, port):
    pg = nav.new_page(viewport={"width": 600, "height": 720})
    def ouvre(route):  # la pièce, sinon enfermée dans le module de la page
        r = route.fetch(); route.fulfill(response=r, body=r.text().replace("window.DUREE = DUREE", "window.PIECE = piece; window.DUREE = DUREE"))
    pg.route(lambda u: "film-connexion" in u, ouvre)
    pg.goto(f"http://127.0.0.1:{port}/Capy/design/film-connexion.html?tournage"); pg.wait_for_function("document.title === 'Prêt'", timeout=60000)
    # Sans papillons (Glady, 24/12/2026 : rien de trop féminin)
    assert pg.evaluate("() => { let n = 0; PIECE.traverse(o => { if (o.userData.flutter) { n++; o.children.forEach(a => { a.material = a.material.clone(); a.material.visible = false }) } }); return n }") == 2
    for nom, e in TOUS.items():
        d = pg.evaluate("t => { for (let k = 0; k < 30; k++) image(t - .3 + k * .01); return image(t) }", e["t"])
        (COMMUN / f"scenes/{nom}.jpg").write_bytes(base64.b64decode(d.split(",")[1]))

def images(nav):
    logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="455 441 1141 449"><path fill="currentColor" fill-rule="evenodd" d="%s"/></svg>' % re.search(r'\sd="([^"]+)"', (R / "design/logo/capy-logo.svg").read_text(encoding="utf-8"))[1]
    pg = nav.new_page(viewport={"width": 560, "height": 590}, device_scale_factor=2); pg.goto((COMMUN / "heros.html").as_uri())
    for nom, e in TOUS.items():
        pg.evaluate("""async ([logo, scene, bulle]) => { document.querySelector('#logo').innerHTML = logo; document.querySelector('#bulle span').innerHTML = bulle;
          const i = new Image(); i.src = scene; await i.decode(); document.querySelector('#scene').style.backgroundImage = `url("${i.src}")`; await document.fonts.load("25px Gabarito"); await document.fonts.ready }""",
            [logo, (COMMUN / f"scenes/{nom}.jpg").as_uri(), propre(e["bulle"]).replace("! ", "!<br>")])
        pg.wait_for_timeout(200); f = SORTIES[nom]; brut = pg.locator("figure").screenshot(omit_background=True)
        # 256 couleurs : quatre fois plus léger, sans différence visible ; la transparence reste (messageries en mode sombre)
        subprocess.run(["node", "--input-type=module", "-e", "import sharp from 'sharp'; const m = []; for await (const c of process.stdin) m.push(c); await sharp(Buffer.concat(m)).png({ palette: true, quality: 92, effort: 10, dither: 1 }).toFile(process.argv[1])", str(f)], input=brut, cwd=R, check=True)
        print("image", f.relative_to(R).as_posix(), f.stat().st_size // 1024, "Ko")

def modeles():
    g = (COMMUN / "gabarit.html").read_text(encoding="utf-8")
    for nom, e in EMAILS.items():
        t = g
        for cle, v in {"QUOI": e["quoi"], "OU": e["ou"], "SUJET": e["sujet"], "APERCU": propre(e["apercu"]), "IMAGE": nom, "BULLE": propre(e["bulle"]), "TITRE": propre(e["titre"]),
                       "TEXTE": propre(e["texte"]), "BOUTON": propre(e["bouton"]), "NOTES": "<br><br>".join(map(propre, e["notes"])), "LIEN": e["lien"]}.items(): t = t.replace("{{%s}}" % cle, v)
        assert not re.search(r"\{\{[A-Z]+\}\}", t)
        (R / f"supabase/emails/{e['fichier']}.html").write_text(t, encoding="utf-8", newline="\n"); print("modèle", e["fichier"])

def apercus(nav, dossier):
    dossier.mkdir(parents=True, exist_ok=True)
    pages = {**{n: R / f"supabase/emails/{e['fichier']}.html" for n, e in EMAILS.items()}, "nouvelle-version": R / "design/emails/nouvelle-version/email.html"}
    for largeur in (390, 900):
        pg = nav.new_page(viewport={"width": largeur, "height": 844}, device_scale_factor=2 if largeur < 600 else 1)
        pg.route(APP + "email/*", lambda r: r.fulfill(path=R / "public/email" / r.request.url.split("/")[-1], headers={"access-control-allow-origin": "*"}))
        for nom, f in pages.items(): pg.goto(f.as_uri()); pg.wait_for_load_state("networkidle"); pg.screenshot(path=dossier / f"{nom}-{largeur}.png", full_page=True)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--scenes", action="store_true"); ap.add_argument("--port", default="5290"); ap.add_argument("--apercu"); a = ap.parse_args()
    with sync_playwright() as p:
        nav = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--allow-file-access-from-files"])
        if a.scenes: scenes(nav, a.port)
        images(nav); modeles()
        if a.apercu: apercus(nav, pathlib.Path(a.apercu))
        nav.close()
