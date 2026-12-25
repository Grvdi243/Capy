"""Joue la rencontre en entier, une capture par moment : python controle.py <dossier> chromium|webkit 390x844 Espagnol|Lingala|Anglais juste|fautes|calme
(bash paquet.sh avant ; environ 50 s, une taille par commande). Vérifie que rien ne sort de l'écran et que ni bulle ni bouton ne couvre sa tête."""
import functools, http.server, os, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parents[2] / 'tools')); import silence
dossier, moteur, taille, langue, jeu = Path(sys.argv[1]), *sys.argv[2:6]; dossier.mkdir(parents=True, exist_ok=True); l, h = map(int, taille.split('x')); k = langue.lower()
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
soucis = []; t0 = time.time()
with sync_playwright() as p:
    nav = getattr(p, moteur).launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] if moteur == 'chromium' else [])
    g = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, reduced_motion='reduce' if jeu == 'calme' else 'no-preference').new_page(); g.set_default_timeout(16000)
    g.on('pageerror', lambda e: soucis.append(f'erreur {e}')); g.on('console', lambda m: m.type == 'error' and soucis.append(m.text)); n = [0]
    def vu(nom, attente=450):
        g.wait_for_timeout(attente); g.screenshot(path=str(dossier / f'{moteur}-{taille}-{langue}-{jeu}-{n[0]:02}-{nom}.png')); n[0] += 1
        r = g.evaluate("""() => { const E = document.querySelector('#ecran').getBoundingClientRect(), T = demo.renard.tete(), o = { quoi: demo.renard.quoi }
          for (const x of document.querySelectorAll('.bas:not([inert]) *, .bulle, .verrou *, .fin *, .nom, .moi')) { if (x.closest('svg') || !x.offsetWidth || x.closest('.bas,.moi')?.getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.animationName === undefined)) continue; const r = x.getBoundingClientRect(); if (r.right > E.right + 1 || r.left < E.left - 1 || r.bottom > E.bottom + 1 || r.top < E.top - 1) o.dehors = x.className + ' ' + x.textContent.slice(0, 24) }
          const b = document.querySelector('.bulle'), z = document.querySelector('.bas:not(.haut)'); if (b && b.getBoundingClientRect().bottom - E.top > T.y + 14) o.surtete = Math.round(b.getBoundingClientRect().bottom - E.top - T.y)
          if (z && !document.querySelector('.verrou,.fin')) { o.bas = Math.round(z.getBoundingClientRect().top - E.top); o.museau = Math.round(T.y + .20 * T.e); if (o.bas < o.museau) o.surmuseau = o.bas } return o }""")
        print(f'{time.time() - t0:5.1f} s', nom, r); [soucis.append(f'{nom} : {c} {r[c]}') for c in ('dehors', 'surtete', 'surmuseau') if c in r]
    def touche(t, exact=False): g.get_by_role('button', name=t, exact=exact).last.tap()
    g.goto(f'http://127.0.0.1:{s.server_port}/', wait_until='commit'); g.wait_for_selector('#ecran[data-dort]'); vu('dort', 700)
    g.touchscreen.tap(l * .55, h * .45); vu('reveil', 1500); vu('assis', 1300); g.wait_for_selector('.trois'); vu('langues', 700)
    touche(langue); g.wait_for_selector('.bulle'); vu('salut', 500); g.wait_for_selector('.trois'); vu('sens', 600)
    if jeu == 'fautes': touche('Au revoir'); vu('salut-faux', 700); touche("J'ai froid"); vu('salut-faux2', 700)
    touche({'espagnol': 'Salut', 'lingala': 'Bonjour', 'anglais': 'Salut'}[k], True); vu('compris', 500); g.wait_for_selector('.parole'); vu('reponds', 500); g.locator('.parole').tap(); vu('moi', 800); vu('joie', 900)
    g.wait_for_selector('.objets'); vu('faim', 700)
    if jeu == 'fautes': touche('ballon'); vu('faux', 900); g.wait_for_timeout(2600); touche('coussin'); vu('faux2', 900); g.wait_for_timeout(2300)
    touche('fruits'); vu('envol', 430); vu('mange', 1700); g.get_by_role('button', name='Continuer').wait_for(); vu('sansTrad', 600); touche('Continuer'); g.wait_for_selector('.main'); vu('caresse', 500)
    for i in range(16): # un doigt qui va et vient sur lui
        g.evaluate("([x, y, t]) => { const e = document.querySelector('#ecran'), r = e.getBoundingClientRect(); for (const q of t ? ['pointermove'] : ['pointerdown', 'pointermove']) e.dispatchEvent(new PointerEvent(q, { clientX: r.left + x, clientY: r.top + y, bubbles: true })) }", [l * (.4 if i % 2 else .6), h * .42, i]); g.wait_for_timeout(110)
        if i == 9: vu('calin', 50)
    g.wait_for_selector('.bulle'); g.wait_for_selector('.bas .btn'); vu('bien', 500)
    if jeu == 'fautes': g.locator('.bulle').tap(); vu('bienSens', 600); touche('Continuer')
    else: touche("J'ai compris")
    g.wait_for_selector('#nom'); vu('quelnom', 1900)
    if jeu == 'fautes': g.locator('button.phrase').tap(); vu('quelnomSens', 600)
    g.fill('#nom', 'Barbe-Rousse 1er' if jeu == 'fautes' else 'Filou'); vu('nomEcrit', 200); g.locator('.ok').tap(); vu('monnom', 2300); g.wait_for_selector('#prenom'); vu('tonnom', 1900); g.fill('#prenom', 'Marie-Christine' if jeu == 'fautes' else 'Glady'); vu('prenomEcrit', 200); g.keyboard.press('Enter') if jeu == 'juste' else g.locator('.ok').tap(); vu('enchante', 2400)
    g.wait_for_selector('.bas .btn'); vu('secret2', 600); touche('Et demain')
    g.wait_for_selector('.notif'); vu('notif', 600); g.wait_for_selector('.deux'); vu('notif2', 500)
    if jeu == 'fautes': touche('Il a sommeil'); vu('notifFaux', 300)
    touche('Il veut' if k == 'anglais' else 'Il a faim'); vu('hier', 1200); touche('Voir la suite'); vu('fin', 700); touche('Revivre'); g.wait_for_selector('#ecran[data-dort]'); vu('encore', 600); print(g.evaluate('demo.etat()')); nav.close()
print('SOUCIS' if soucis else 'Rien à signaler', *soucis, sep='\n')
