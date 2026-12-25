# Joue la démo du chemin : python controle.py <dossier> [chromium|webkit] [largeur] [hauteur] [light|dark]   (bash paquet.sh avant ; ~20 s)
import functools, http.server, os, sys, threading
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools')); import silence  # noqa: E401,F401
from playwright.sync_api import sync_playwright
a = sys.argv[1:] + [None] * 5; dossier, moteur, l, h, theme = a[0], a[1] or 'chromium', int(a[2] or 390), int(a[3] or 664), a[4] or 'light'
os.makedirs(dossier, exist_ok=True); soucis = []
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'paquet')))
threading.Thread(target=s.serve_forever, daemon=True).start()
DEHORS = """()=>{const e=document.querySelector('#ecran').getBoundingClientRect(),r=[];for(const x of document.querySelectorAll('.reglages>*,.tete>*,.chapitre .txt,.entete>*,.fiche:not([hidden]) *')){const b=x.getBoundingClientRect(),g=x.closest('.reglages')?{left:0,right:innerWidth}:e;if(b.width&&getComputedStyle(x).visibility!=='hidden'&&(b.left<g.left-1||b.right>g.right+1))r.push(x.className+' '+x.textContent.slice(0,30)+' '+Math.round(b.left)+'-'+Math.round(b.right))}
 for(const b of document.querySelectorAll('.lecon')){if(getComputedStyle(b).visibility==='hidden')continue;const t=b.children[1].getBoundingClientRect(),m=b.children[0].getBoundingClientRect(),q=b.getBoundingClientRect();if(t.height>q.height+2)r.push('trop haut '+b.textContent);if(t.left<m.right-2&&t.right>m.left+2)r.push('sur la fleur '+b.textContent)}for(const x of document.querySelectorAll('.entete h2')){if(x.getBoundingClientRect().height>46)r.push('titre trop haut '+x.textContent)}return r}"""
with sync_playwright() as p:
    nav = getattr(p, moteur).launch(); c = nav.new_context(viewport={'width': l, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=l < 600, color_scheme=theme); pg = c.new_page()
    pg.on('pageerror', lambda e: soucis.append(f'erreur {e}')); pg.on('console', lambda m: m.type == 'error' and soucis.append(m.text))
    pg.goto(f'http://127.0.0.1:{s.server_port}/'); pg.wait_for_selector('.renard'); libre = lambda: pg.wait_for_function('!__chemin.etat().occupe', timeout=9000)
    vu = lambda nom: (soucis.extend(f'{nom} : {x}' for x in pg.evaluate(DEHORS)), pg.screenshot(path=f'{dossier}/{moteur}-{l}x{h}-{theme}-{nom}.png'))
    for v in ('carnet', 'page'):
        pg.click(f'#v-{v}'); libre(); pg.wait_for_timeout(250); vu(f'{v}-milieu')
        for quoi, sel in (('en-cours', '.encours'), ('faite', '.faite >> nth=-1'), ('a-venir', '.avenir >> nth=0')):
            pg.locator(sel).evaluate('b=>b.click()'); pg.wait_for_timeout(420); vu(f'{v}-fiche-{quoi}'); pg.keyboard.press('Escape'); pg.wait_for_timeout(260)
        for nom, val in (('chapitre', '10'), ('fin', '24')):
            pg.select_option('#moment', val); libre(); pg.wait_for_timeout(200); vu(f'{v}-{nom}-avant'); pg.click('.encours'); pg.wait_for_timeout(350); pg.click('#oui'); pg.wait_for_timeout(120); nom == 'chapitre' and vu(f'{v}-choix'); pg.click('.fins [data-note="13"]'); pg.wait_for_timeout(1500); vu(f'{v}-{nom}-fleur')
            nom == 'chapitre' and (pg.wait_for_selector('.libere'), pg.wait_for_timeout(120), vu(f'{v}-verrou-ouvre')); pg.wait_for_timeout(1700); nom == 'chapitre' and vu(f'{v}-{nom}-saut'); libre(); pg.wait_for_timeout(200); vu(f'{v}-{nom}-apres')
        pg.select_option('#moment', '14'); libre(); pg.click('.encours'); pg.wait_for_timeout(300); pg.click('#oui'); pg.click('.fins [data-note="8"]'); pg.wait_for_timeout(1700); vu(f'{v}-ratee'); libre()
        pg.click('.encours'); pg.wait_for_timeout(400); vu(f'{v}-ratee-fiche'); pg.click('.fiche [data-note]'); pg.wait_for_timeout(500); libre(); vu(f'{v}-rattrapee')
        pg.select_option('#moment', 'mois'); pg.wait_for_selector('.perdu', state='attached'); pg.wait_for_timeout(480); vu(f'{v}-mois-tombe'); libre(); pg.wait_for_timeout(300); vu(f'{v}-mois')
        pg.select_option('#moment', '1'); libre(); vu(f'{v}-debut'); pg.evaluate("document.querySelector('#defile').scrollTop=document.querySelector('#v-page').getAttribute('aria-pressed')==='true'?0:9999"); pg.wait_for_timeout(200); vu(f'{v}-loin'); pg.select_option('#moment', '14'); libre()
    nav.close()
print('\n'.join(dict.fromkeys(soucis)) or 'rien à signaler', f'({moteur} {l}x{h} {theme})')
