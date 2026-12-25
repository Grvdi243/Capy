"""Joue la démo en entier, une capture par moment : python controle.py <dossier> chromium|webkit 390x664 Lingala|Espagnol|Anglais juste|fautes|passe
(bash paquet.sh avant ; environ 30 s, une taille par commande). Vérifie que rien ne sort de l'écran et qu'aucune bulle ne cache la tête du renard."""
import functools, http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parents[2] / 'tools')); import silence
dossier, moteur, taille, langue, jeu = Path(sys.argv[1]), *sys.argv[2:6]; dossier.mkdir(parents=True, exist_ok=True); l, h = map(int, taille.split('x'))
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):  # Safari lit les films par morceaux
        f, r = Path(self.translate_path(self.path)), self.headers.get('Range')
        if not r or not f.is_file(): return super().do_GET()
        o = f.read_bytes(); a, _, b = r.split('=')[1].partition('-'); a = int(a); b = min(int(b or len(o) - 1), len(o) - 1); self.send_response(206)
        for k, v in {'Content-Type': self.guess_type(str(f)), 'Accept-Ranges': 'bytes', 'Content-Range': f'bytes {a}-{b}/{len(o)}', 'Content-Length': b - a + 1}.items(): self.send_header(k, str(v))
        self.end_headers()
        try: self.wfile.write(o[a:b + 1])
        except OSError: pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=str(Path(__file__).parent / 'paquet'))); threading.Thread(target=s.serve_forever, daemon=True).start()
soucis = []
with sync_playwright() as p:
    nav = getattr(p, moteur).launch(args=['--autoplay-policy=no-user-gesture-required', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] if moteur == 'chromium' else [])
    g = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion='reduce' if jeu == 'calme' else 'no-preference').new_page(); g.set_default_timeout(9000)
    g.on('pageerror', lambda e: soucis.append(f'erreur {e}')); g.on('console', lambda m: m.type == 'error' and soucis.append(m.text)); n = [0]
    def vu(nom):
        g.wait_for_function("() => { const e = document.querySelector('.etape:not([data-part])'); return Math.abs(e.offsetHeight - document.querySelector('.panneau').offsetHeight) < 1 }") if nom not in ('envol', 'ouvre', 'fete') else None
        g.screenshot(path=str(dossier / f'{moteur}-{taille}-{langue}-{jeu}-{n[0]:02}-{nom}.png')); n[0] += 1
        r = g.evaluate("""() => { const E = document.querySelector('#ecran').getBoundingClientRect(), S = document.querySelector('.scene').getBoundingClientRect(), T = demo.renard.tete(), o = {}
          for (const x of document.querySelectorAll('.etape:not([data-part]) *, .bulle, .fiche *, .bilan *, .passer')) { if (x.closest('svg') || !x.offsetWidth) continue; const r = x.getBoundingClientRect(); if (r.right > E.right + 1 || r.left < E.left - 1 || r.bottom > E.bottom + 1 || r.top < E.top - 1) o.dehors = x.className + ' ' + x.textContent.slice(0, 20) }
          if (!document.querySelector('.photo')) { const e = document.querySelector('.etape:not([data-part])').getBoundingClientRect(); if (e.top < S.bottom - 3) o.panneau = [e.top, S.bottom]
            const b = [...document.querySelectorAll('.bulle')].map(x => x.getBoundingClientRect().bottom - S.top); if (b.length) o.bulleBas = Math.round(Math.max(...b)); o.tete = Math.round(T.y); o.scene = Math.round(S.height) } o.film = demo.essai().filter(x => x.la).map(x => x.t + (x.joue ? '' : ' arrêté')).join(); return o }""")
        print(nom, r); [soucis.append(f'{nom} : {k} {r[k]}') for k in ('dehors', 'panneau') if k in r and nom not in ('envol', 'ouvre', 'fete')]
    touche = lambda t: g.get_by_role('button', name=t, exact=False).first.tap()
    g.goto(f'http://127.0.0.1:{s.server_port}/', wait_until='commit'); g.wait_for_selector('.langues'); g.wait_for_timeout(1500); vu('ouverture')
    touche(langue); g.wait_for_timeout(430); vu('envol'); g.wait_for_timeout(420); vu('ouvre'); g.wait_for_selector('.choix'); g.wait_for_timeout(1800); vu('comprendre')
    k = langue.lower(); L = g.evaluate(f"demo.LANGUES['{k}']"); fr = lambda t: t.replace(' ?', '\u00a0?').replace(' !', '\u00a0!')
    if jeu == 'passe': touche('Passer')
    else:
        if jeu == 'fautes':
            for x in L['autres']: touche(fr(x)); g.wait_for_timeout(700); vu('faux')
        touche(fr(L['q']['tr'])); g.wait_for_timeout(1000); vu('compris'); g.wait_for_selector('.reserve'); g.wait_for_timeout(500); vu('repondre'); mots = L['r']['mots']
        if jeu == 'fautes':
            for m in [mots[0], *mots[:0:-1]]: g.evaluate("m => [...document.querySelectorAll('.reserve .tuile')].find(x => x.firstChild.textContent === m).click()", m); g.wait_for_timeout(260)
            g.wait_for_timeout(1100); vu('mauvais-ordre'); mots = mots[1:]
        for i, m in enumerate(mots):
            g.evaluate("m => [...document.querySelectorAll('.reserve .tuile')].find(x => x.firstChild.textContent === m).click()", m); g.wait_for_timeout(300)
            if i == 1: vu('construit')
        g.wait_for_selector('.bulle.moi'); g.wait_for_timeout(900); vu('ma-bulle'); g.wait_for_selector('.sais'); vu('fete'); g.wait_for_timeout(900); vu('sais'); touche('Continuer')
    g.wait_for_selector('#prenom'); g.wait_for_timeout(700); vu('prenom'); g.fill('#prenom', 'Camille'); touche('Suivant'); g.wait_for_timeout(800); vu('compte'); touche('parti' if jeu == 'passe' else 'on garde')
    for nom in ('choix', 'nom', 'accueil'): g.wait_for_selector(f'.photo img[src*="{nom}"]'); g.wait_for_timeout(600); vu(nom); g.locator('.photo').last.click()
    g.wait_for_selector('.fiche'); g.wait_for_timeout(900); vu('notifications'); touche('Plus tard'); g.wait_for_timeout(500); vu('bilan'); touche('Recommencer'); g.wait_for_selector('.langues'); g.wait_for_timeout(700); vu('encore'); nav.close()
print('SOUCIS' if soucis else 'Rien à signaler', *soucis, sep='\n')
