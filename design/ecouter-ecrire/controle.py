# Joue la démo en entier : python controle.py <dossier des captures> [chromium|webkit] [largeur] [hauteur] [Langue, sinon les trois] [ecoute|trou|dictee : 3 questions seulement] [rien|tout : fautes faites]   (bash paquet.sh avant ; une langue par commande, deux à la fois au plus : moins d'une minute)
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright
dossier, moteur, l, h = sys.argv[1], (sys.argv[2:3] or ['chromium'])[0], int((sys.argv[3:4] or [390])[0]), int((sys.argv[4:5] or [664])[0])
os.makedirs(dossier, exist_ok=True)
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'paquet')))
threading.Thread(target=s.serve_forever, daemon=True).start()
soucis = []
with sync_playwright() as p:
    nav = getattr(p, moteur).launch(args=['--autoplay-policy=no-user-gesture-required'] if moteur == 'chromium' else [])
    pg = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
    pg.on('pageerror', lambda e: soucis.append(f'erreur {e}')); pg.on('console', lambda m: m.type == 'error' and soucis.append(m.text))
    pg.goto(f'http://127.0.0.1:{s.server_port}/'); pg.wait_for_selector('.trois'); pg.wait_for_timeout(700)
    vu = lambda n: pg.screenshot(path=f'{dossier}/{moteur}-{h}-{n}.png')
    def tient(ou):  # rien ne sort de l'écran ni ne passe sous la barre du haut
        r = pg.evaluate("()=>{const z=document.querySelector('.zone'),e=document.querySelector('#ecran').getBoundingClientRect(),b=[...z.children].map(x=>x.getBoundingClientRect());return{haut:Math.min(...b.map(x=>x.top))-e.top,bas:e.bottom-Math.max(...b.map(x=>x.bottom)),deborde:Math.max(0,...[...z.querySelectorAll('.carte,.grand-hp')].map(x=>x.scrollHeight-x.clientHeight),...[...z.querySelectorAll('.carte>*')].map(x=>x.parentNode.getBoundingClientRect().top-x.getBoundingClientRect().top)),coeur:b[0].top-document.querySelector('.renard canvas').getBoundingClientRect().bottom,large:Math.max(0,...[...z.querySelectorAll('*')].map(x=>x.getBoundingClientRect().right-e.right))}}")
        if r['haut'] < 52 or r['bas'] < 0 or r['large'] > 0 or r['deborde'] > 1 or (r['coeur'] < -14 and not pg.evaluate("'haut' in document.querySelector('#ecran').dataset")): soucis.append(f'{ou} : {r}')
    tient('accueil'); vu('00-accueil')
    sorte, faute = (sys.argv[6:7] or [''])[0], (sys.argv[7:8] or [''])[0]
    for langue in sys.argv[5:6] or ['Espagnol', 'Lingala', 'Anglais']:
        pg.click(f'text="{langue}"'); pg.click({'ecoute': '.trois button:nth-child(1)', 'trou': '.trois button:nth-child(2)', 'dictee': '.trois button:nth-child(3)'}.get(sorte, 'text=Tout essayer')); cle = langue.lower(); etapes = pg.evaluate(f"demo.LANGUES['{cle}'].etapes"); etapes = [e for e in etapes if not sorte or e['sorte'] == sorte]
        for n, e in enumerate(etapes):
            pg.wait_for_function("t=>{const c=document.querySelector('.carte');return c&&!c.dataset.vu&&c.querySelector('.consigne')&&!c.matches('.correction')}", arg=0, timeout=20000)
            pg.evaluate("document.querySelector('.carte').dataset.vu=1"); pg.wait_for_timeout(650); tient(f'{langue} {n}'); nom = f'{cle}-{n}-{e["sorte"]}'; vu(nom)
            rate = n in (1, 4) if not faute else faute == 'tout'  # deux fois faux : on voit la correction
            if e['sorte'] == 'dictee':
                bas = pg.evaluate("document.querySelector('.saisie .grand').getBoundingClientRect().bottom"); print(langue, n, 'Vérifier finit à', round(bas), 'px ; place pour le clavier', round(h - bas))
                import unicodedata
                sans = ''.join(c for c in unicodedata.normalize('NFD', e['t'].lower()) if not unicodedata.combining(c))
                if not rate and not faute and langue == 'Lingala': sans = sans.replace(' ', '')  # mots collés : un demi-point
                for texte in (['bla ' + sans.split()[-1].strip('?¿! '), 'bla'] if rate else [sans]):
                    pg.fill('#reponse', texte); pg.press('#reponse', 'Enter'); pg.wait_for_timeout(600); tient(f'{langue} {n} répondu'); vu(nom + ('-faux' if rate else '-juste'))
            elif rate:
                bon = e.get('mot') or e['tr']
                for b in range(2):
                    pg.evaluate("b=>[...document.querySelectorAll('.choix button')].find(x=>!x.disabled&&x.textContent.replace(/\\u00a0/g,' ')!==b).click()", bon); pg.wait_for_timeout(700); tient(f'{langue} {n} faux'); vu(nom + f'-faux{b}')
            else:
                pg.evaluate("b=>[...document.querySelectorAll('.choix button')].find(x=>x.textContent.replace(/\\u00a0/g,' ')===b).click()", e.get('mot') or e['tr']); pg.wait_for_timeout(650); tient(f'{langue} {n} juste'); vu(nom + '-juste')
            if rate: pg.wait_for_selector('.correction', timeout=8000); pg.wait_for_timeout(600); tient(f'{langue} {n} correction'); vu(nom + '-correction'); pg.click('text=Continuer')
        pg.wait_for_selector('.fin', timeout=20000); pg.wait_for_timeout(800); tient('fin'); vu(f'{cle}-fin'); print(langue, pg.inner_text('.fin h2'), pg.evaluate("document.querySelector('#ecran').dataset.humeur"), '|', pg.inner_text('.bulle')); pg.click('text=Essayer autre chose'); pg.wait_for_selector('.trois'); pg.wait_for_timeout(500)
    nav.close()
print('SOUCIS' if soucis else 'Rien à signaler', *soucis, sep='\n')
