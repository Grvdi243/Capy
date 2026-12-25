# Les raccourcis de la démo, sans bruit : « Voir la pause », « Voir la fin », « Refaire mes erreurs », « Passer » jusqu'au bout, mouvements réduits : python controle-raccourcis.py [chromium|webkit]   (bash paquet.sh avant)
import functools, http.server, os, sys, threading
ici = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(ici, '..', '..', 'tools')); sys.stdout.reconfigure(encoding='utf-8')
import silence
from playwright.sync_api import sync_playwright
class Muet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muet, directory=os.path.join(ici, 'paquet'))); threading.Thread(target=s.serve_forever, daemon=True).start(); soucis = []
def passe(pg, stop):
    for _ in range(70):
        if pg.evaluate('demo.phase') in stop: return
        if pg.evaluate("demo.phase === 'lecon'"): pg.evaluate("document.querySelector('#passe').click()")
        pg.wait_for_timeout(260)
    soucis.append(f'jamais arrivé à {stop}')
with sync_playwright() as p:
    nav = getattr(p, (sys.argv[1:2] or ['chromium'])[0]).launch()
    for doux in (False, True):
        pg = nav.new_context(viewport={'width': 390, 'height': 664}, has_touch=True, is_mobile=True, reduced_motion='reduce' if doux else 'no-preference').new_page(); pg.set_default_timeout(15000); pg.on('pageerror', lambda e: soucis.append(f'erreur {e}'))
        pg.goto(f'http://127.0.0.1:{s.server_port}/'); pg.wait_for_selector('.plan'); pg.wait_for_timeout(500)
        if not doux:
            pg.click('text=Voir la pause'); pg.wait_for_selector('.fin'); print('pause :', pg.inner_text('.fin').replace('\n', ' | ')); pg.wait_for_timeout(700); pg.click('.rond'); pg.wait_for_selector('.plan'); pg.wait_for_timeout(500)
            pg.click('text=Voir la fin'); pg.wait_for_selector('.fin'); print('fin :', pg.inner_text('.fin').replace('\n', ' | ')); pg.wait_for_timeout(700); pg.click('.fin .lien'); passe(pg, ['fin']); pg.wait_for_selector('.fin'); print('erreurs refaites :', pg.inner_text('.fin h2')); pg.wait_for_timeout(700); pg.click('.fin .grand'); pg.wait_for_selector('.plan'); pg.wait_for_timeout(500)
        pg.click('.plan'); passe(pg, ['pause']); pg.wait_for_selector('.fin .grand'); pg.wait_for_timeout(500); pg.click('.fin .grand'); pg.wait_for_timeout(300); passe(pg, ['fin']); pg.wait_for_selector('.fin'); print('mouvements réduits' if doux else 'tout passé', ':', pg.inner_text('.fin h2'))
    nav.close()
print('SOUCIS' if soucis else 'rien à signaler', *dict.fromkeys(soucis), sep='\n  ')
