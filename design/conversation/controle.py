"""Joue la maquette en entier avec un animal : python controle.py <dossier> chat-gris|renard-roux|alpaga-noir|lemur-roux|caneton chromium|webkit 390x664 Espagnol juste|fautes|debut|calme|fort|maison
(bash paquet.sh avant ; environ une minute). Deux moitiés, à lancer ensemble : juste, fautes, debut et calme vont du choix à l'entrée dans la maison ; maison (phrase secrète pas encore comprise) et fort (déjà connue) font le tour de la maison. Une capture par moment : les regarder."""
import functools, http.server, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
I = Path(__file__).parent; sys.path.insert(0, str(I.parents[1] / 'tools')); import silence
dossier, quoi, moteur, taille, langue, jeu = Path(sys.argv[1]), *sys.argv[2:7]; dossier.mkdir(parents=True, exist_ok=True); l, h = map(int, taille.split('x'))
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
import os; os.environ.setdefault('PYTHONIOENCODING', 'utf8'); sys.stdout.reconfigure(encoding='utf8')
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=str(I / 'paquet'))); threading.Thread(target=s.serve_forever, daemon=True).start()
soucis = []
with sync_playwright() as p:
    nav = getattr(p, moteur).launch(args=['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] if moteur == 'chromium' else [])
    g = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=l < 600, reduced_motion='reduce' if jeu == 'calme' else 'no-preference').new_page(); g.set_default_timeout(12000)
    g.on('pageerror', lambda e: soucis.append(f'erreur {e}')); g.on('console', lambda m: m.type == 'error' and '404' not in m.text and soucis.append(m.text)); n = [0]
    def vu(nom):
        g.screenshot(path=str(dossier / f'{quoi}-{moteur[0]}-{h}-{jeu}-{n[0]:02}-{nom}.png')); n[0] += 1
        r = g.evaluate("""() => { const E = document.querySelector('#ecran').getBoundingClientRect(), o = []
          for (const x of document.querySelectorAll('.etape:not([data-part]) *, .parole, .bulle, .chez-ui *, .visite *, .fiche *, .guide')) { if (x.closest('svg') || !x.offsetWidth) continue; const r = x.getBoundingClientRect(); if (r.right > E.right + 1 || r.left < E.left - 1 || r.bottom > E.bottom + 1 || r.top < E.top - 1) o.push('dehors ' + x.className + ' ' + x.textContent.slice(0, 24)); if (x.scrollWidth > x.clientWidth + 2 && x.tagName === 'BUTTON' && !x.closest('.chez-ui')) o.push('coupé ' + x.textContent.slice(0, 24)) }
          const p = document.querySelector('.etape:not([data-part])')?.getBoundingClientRect(); if (p) for (const x of document.querySelectorAll('.parole, .bulle')) if (x.getBoundingClientRect().bottom > p.top + 6) o.push('sous le panneau : ' + x.textContent.slice(0, 30))
          const b = null, m = document.querySelector('.rond')?.getBoundingClientRect(); if (b && m && getComputedStyle(document.querySelector('.rond')).opacity > 0 && b.getBoundingClientRect().bottom > m.top + 14 && b.getBoundingClientRect().right > m.left) o.push('bulle sur le renard : ' + Math.round(b.getBoundingClientRect().bottom - m.top)); const G = document.querySelector('.guide:not([hidden])')?.getBoundingClientRect(), B = document.querySelector('.chez > .parole:not([hidden])')?.getBoundingClientRect(), J = document.querySelector('.jauges')?.getBoundingClientRect(); if (G && B && G.bottom > B.top - 2) o.push('la consigne touche sa bulle : ' + Math.round(G.bottom - B.top)); if (G && J && G.top < J.bottom) o.push('la consigne touche les jauges'); return [...new Set(o)] }""")
        for x in r: soucis.append(f'{nom} : {x}')
        if nom != 'arrivee' and not g.locator('video[data-la]').count(): soucis.append(f'{nom} : le renard ne bouge pas, son film ne se lit pas')
    touche = lambda t: g.locator('.etape:not([data-part])').get_by_role('button', name=t).first.tap()
    def attend(t): g.wait_for_function("t => [...document.querySelectorAll('.etape:not([data-part]) button')].some(b => b.textContent.includes(t))", arg=t); g.wait_for_timeout(650)
    g.goto(f'http://127.0.0.1:{s.server_port}/' + ('#maison' if (chez := jeu in ('fort', 'maison')) else ''))
    if not chez:
        LOOKS = ['chat-gris', 'renard-roux', 'alpaga-noir', 'lemur-roux', 'caneton']; g.wait_for_selector('.visages'); g.wait_for_timeout(1200); vu('arrivee')
        if quoi != 'renard-roux': g.locator('.visage').nth(LOOKS.index(quoi)).tap(); g.wait_for_function("k => document.querySelectorAll('.visage')[k].ariaChecked === 'true' && Math.abs(document.querySelector('.maisons').scrollLeft - k * innerWidth) < 2", arg=LOOKS.index(quoi)); g.wait_for_selector('video[data-la]'); g.wait_for_timeout(500); vu('choisi')
        g.get_by_role('button', name="C'est lui").tap(); g.wait_for_selector('.dormeur'); g.wait_for_timeout(500); vu('dort'); g.locator('.dormeur').tap(); g.wait_for_selector('.aube .parole'); g.get_by_role('button', name='Faire connaissance').wait_for(); g.wait_for_timeout(600); vu('reveil'); g.get_by_role('button', name='Faire connaissance').tap()
        attend(langue); g.wait_for_timeout(600); vu('accueil'); touche(langue); g.wait_for_timeout(1000); vu('langue')
        g.wait_for_selector('#nom'); g.wait_for_timeout(500); vu('nom'); g.fill('#nom', 'Biscuit'); touche('Je le baptise'); g.wait_for_timeout(700); vu('baptise')
        g.wait_for_selector('#prenom'); g.wait_for_timeout(500); g.fill('#prenom', 'Maximilienne' if h < 700 else 'Camille'); touche("C'est moi"); g.wait_for_timeout(300)
        attend('Pour mes proches'); vu('pourquoi'); touche('Travail'); attend('Trouver un travail'); g.wait_for_timeout(300); vu('rebond'); touche('Trouver un travail'); g.wait_for_timeout(900); vu('reaction')
        attend('18 à 29'); vu('age'); touche('18 à 29'); attend('Pas un mot'); vu('niveau'); touche('Pas un mot' if jeu == 'debut' else 'Quelques mots')
        attend('Écris-moi'); vu('email'); touche('Écris-moi'); g.wait_for_timeout(900); vu('email-dit'); attend('notre secret'); vu('secret-demande'); touche('notre secret'); g.wait_for_timeout(900); vu('secret-dit')
        if jeu != 'debut':
            attend('Je te montre'); vu('propose'); touche('Je te montre'); L = g.evaluate("k => maquette.LANGUES[k].echelle", langue.lower()); fait = 0
            while True:
                g.wait_for_function("() => { const e = document.querySelector('.etape:not([data-part])'); return e && (e.querySelector('.plan') || (e.querySelector('.sais-pas') && !e.querySelector('[data-fini],[data-etat]'))) }"); g.wait_for_timeout(700)
                if g.locator('.etape:not([data-part]) .plan').count(): break
                x = g.evaluate("""L => { const e = document.querySelector('.etape:not([data-part])'), n = t => t.replace(/\\u00a0/g, ' '), t = n(e.textContent), c = [...e.querySelectorAll('.choix button')].map(b => n(b.textContent)); return L.findIndex(x => c.length ? x.choix && x.choix.every(y => c.includes(y)) && t.includes(x.sorte === 'c' ? x.t : x.tr) : x.mots && t.includes(x.tr)) }""", L); e = L[x]; fait < 5 and vu(f'test{x}')
                ok = jeu != 'fautes' or fait < 3
                if e['sorte'] == 'b':
                    for m in e['mots'] if ok else e['mots'][::-1]: g.evaluate("m => [...document.querySelectorAll('.etape:not([data-part]) .reserve .tuile')].find(b => b.textContent === m).click()", m); g.wait_for_timeout(120)
                    touche("C'est ma")
                else: g.evaluate("t => [...document.querySelectorAll('.etape:not([data-part]) .choix button')].find(b => b.textContent.replace(/\\u00a0/g, ' ') === t).click()", e['bon'] if ok else next(c for c in e['choix'] if c != e['bon']))
                g.wait_for_timeout(420); fait < 5 and vu(f'reponse{x}'); fait += 1
            print('exercices :', fait)
        else: g.wait_for_selector('.plan')
        g.wait_for_timeout(1500); vu('plan'); print(g.locator('.plan').inner_text().replace('\n', ' | ')); touche("C'est parti")
    else: g.evaluate("([k, n, l]) => { maquette.chez(k, n, l) }", [langue.lower(), {'lingala': 20}.get(langue.lower(), 24) if jeu == 'fort' else 2, quoi])
    g.wait_for_selector('.visite .btn'); chez and g.wait_for_selector('video[data-la]'); g.wait_for_timeout(1300); vu('maison')
    if not chez: nav.close(); print('SOUCIS' if soucis else 'Rien à signaler', *dict.fromkeys(soucis), sep='\n'); sys.exit()
    g.get_by_role('button', name='Je te suis').tap()
    for a in ('nourrir', 'moi', 'pieces', 'inviter', 'lecon'): g.wait_for_selector(f'.a-{a}[data-ici]'); g.wait_for_timeout(900); vu(f'visite-{a}'); g.locator(f'.a-{a}').tap(); g.wait_for_timeout(2300 if a == 'nourrir' else 3200 if a == 'moi' else 700); vu(f'fait-{a}')
    g.wait_for_selector('[data-arret=secret] .visite .btn'); g.wait_for_timeout(500); vu('phrase'); g.locator('.visite .btn').tap()
    g.wait_for_selector('.fiche'); g.wait_for_timeout(500); vu('fin'); nav.close()
print('SOUCIS' if soucis else 'Rien à signaler', *dict.fromkeys(soucis), sep='\n')
