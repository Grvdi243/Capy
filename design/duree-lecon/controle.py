# Joue la démo en entier, sans bruit : python controle.py <dossier des captures> moities|courte|longue [chromium|webkit] [390x664] [juste|fautes|sourd] [0-14 : de telle carte à telle carte]   (bash paquet.sh avant ; un morceau par commande, deux ou trois à la fois)
import functools, http.server, os, sys, threading, time, unicodedata
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools')); sys.stdout.reconfigure(encoding='utf-8')
import silence
from playwright.sync_api import sync_playwright
dossier, plan = sys.argv[1:3]; moteur = (sys.argv[3:4] or ['chromium'])[0]; l, h = map(int, (sys.argv[4:5] or ['390x664'])[0].split('x')); mode = (sys.argv[5:6] or ['juste'])[0]; os.makedirs(dossier, exist_ok=True); de, a = map(int, (sys.argv[6:7] or ['0-99'])[0].split('-'))
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'paquet'))); threading.Thread(target=s.serve_forever, daemon=True).start()
soucis, depart = [], time.time()
with sync_playwright() as p:
    nav = getattr(p, moteur).launch(args=['--autoplay-policy=no-user-gesture-required'] if moteur == 'chromium' else []); pg = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page(); pg.set_default_timeout(15000)
    pg.on('pageerror', lambda e: soucis.append(f'erreur {e}')); pg.on('console', lambda m: m.type == 'error' and soucis.append(m.text))
    pg.goto(f'http://127.0.0.1:{s.server_port}/'); pg.wait_for_selector('.plan'); pg.wait_for_timeout(1200); vu = lambda n: pg.screenshot(path=f'{dossier}/{plan}-{moteur[0]}{h}-{n}.png')
    def tient(ou):
        d = pg.evaluate("""()=>{const e=document.querySelector('#ecran').getBoundingClientRect(),z=document.querySelector('.zone'),haut=['haut','nu'].some(k=>k in document.querySelector('#ecran').dataset),phase=document.querySelector('#ecran').dataset.phase,q=[...z.querySelectorAll(':scope>:not(.sort),:scope>:not(.sort) *:not(.encre,.encre *)')].map(x=>[x,x.getBoundingClientRect()]).filter(([,r])=>r.height),c=document.querySelector('.renard').getBoundingClientRect(),m=Math.min(...q.map(([,r])=>r.top));
          return [...q.filter(([x,r])=>r.bottom>e.bottom+1||r.top<e.top+54||r.right>e.right+1||r.left<e.left-1).map(([x])=>'sort : '+(x.className||x.tagName)+' '+x.textContent.slice(0,24)),...q.filter(([x])=>x.scrollWidth>x.clientWidth+2&&x.clientWidth&&!x.matches('.dit,.phrase')).map(([x])=>'coupé : '+x.textContent.slice(0,24)),...(!haut&&m<c.bottom-10?['couvre l’animal de '+Math.round(c.bottom-m)]:[])]}""")
        if d: soucis.append(f'{ou} : {d[:3]}')
    tient('choix'); plan == 'moities' and vu('00-choix'); pg.evaluate('([p,d])=>d?demo.joue(p,d):document.querySelectorAll(".plan")[["moities","courte","longue"].indexOf(p)].click()', [plan, de]); n, sourd = de, False
    nu = lambda t: ''.join(c for c in t if c not in '¿?¡!.,').split()
    choisit = lambda t: pg.evaluate("t=>[...document.querySelectorAll('.choix:not(.sort) > button')].find(b=>b.textContent.replace(/\\u00a0/g,' ')===t).click()", t)
    while True:
        pg.wait_for_function("()=>{const z=document.querySelector('.zone>:not(.sort)');return ['pause','fin'].includes(demo.phase)?document.querySelector('.fin .grand'):demo.phase==='lecon'&&z&&!z.dataset.vu&&(z.matches('.carte:not(.correction),.titre'))}", timeout=25000); phase = pg.evaluate('demo.phase'); n += 1
        if pg.evaluate('demo.i') >= a: break
        if phase == 'fin': pg.wait_for_timeout(1000); tient('fin'); vu('fin'); print(plan, moteur, pg.inner_text('.fin').replace('\n', ' | ')); break
        if phase == 'pause': pg.wait_for_timeout(900); tient('pause'); vu('pause'); pg.click('text=Finir plus tard'); pg.wait_for_timeout(1100); tient('accueil'); vu('plus-tard'); pg.click('.fin .grand'); continue
        pg.evaluate("document.querySelector('.zone>:not(.sort)').dataset.vu=1"); e = pg.evaluate('demo.courante'); k = e['kind']; pg.wait_for_timeout(820); tient(f'{n} {k}'); vu(f'{n:02d}-{k}'); rate = mode == 'fautes' and n % 4 == 0
        if mode == 'sourd' and not sourd and k == 'ecoute': pg.click('.pas'); sourd = True; continue
        if k in ('new', 'scene', 'say'):
            if k == 'scene':
                for i in range(pg.locator('.replique').count()): pg.locator('.replique').nth(i).click()
                pg.wait_for_timeout(300); tient('scène ouverte'); vu(f'{n:02d}-scene-ouverte')
            pg.click('.choix:not(.sort) > .grand')
        elif k in ('ecoute', 'trou', 'qcm', 'drill'):
            bon = e['item']['tr'] if k == 'ecoute' else e['mot'] if k == 'trou' else e['answer']
            if rate:
                for _ in range(2): pg.evaluate("t=>[...document.querySelectorAll('.choix:not(.sort) > button')].find(b=>!b.disabled&&b.textContent.replace(/\\u00a0/g,' ')!==t).click()", bon); pg.wait_for_timeout(350)
            else: choisit(bon); pg.wait_for_timeout(120); k == 'ecoute' and vu(f'{n:02d}-{k}-juste')
        elif k == 'tiles':
            for m in nu(e['item']['t']): pg.evaluate("m=>[...document.querySelectorAll('.reserve .mot')].find(b=>b.textContent===m)?.click()", m); pg.wait_for_timeout(90)
            pg.click('.choix:not(.sort) > .grand')
        elif k == 'dictee':
            sans = ''.join(c for c in unicodedata.normalize('NFD', ' '.join(nu(e['item']['t'].lower()))) if not unicodedata.combining(c))
            for t in (['bla', 'bla bla'] if rate else [sans]): pg.fill('#reponse', t); pg.press('#reponse', 'Enter'); pg.wait_for_timeout(500); tient('écrit'); vu(f'{n:02d}-dictee-ecrit')
        else:
            for q in e['pairs']:
                for g in (1, 0): pg.evaluate("([g,i])=>document.querySelector(`.paires:not(.sort) [data-g=\"${g}\"][data-id=\"${i}\"]`).click()", [g, q['id']])
        if rate and k in ('ecoute', 'trou', 'qcm', 'drill', 'dictee'): pg.wait_for_selector('.correction'); pg.wait_for_timeout(800); tient('correction'); vu(f'{n:02d}-correction'); pg.click('.choix:not(.sort) > .grand')
    nav.close()
print(plan, moteur, mode, f'{time.time() - depart:.0f} s', 'SOUCIS' if soucis else 'rien à signaler', *dict.fromkeys(soucis), sep='\n  ')
