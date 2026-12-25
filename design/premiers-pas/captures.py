"""Les vrais écrans qui ne changent pas, en trois hauteurs : python design/premiers-pas/captures.py choix|accueil (deux commandes, en même temps)
Serveurs : vite-apercu sur 5331, npm run triche -- --port 5332. Sortie : img/<écran>-<hauteur>.webp"""
import io, re, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
R = Path(__file__).parents[2]; sys.path.insert(0, str(R / 'tools')); import silence
S = Path(__file__).parent / 'img'; S.mkdir(exist_ok=True); H = [664, 740, 844]
def photo(pg, nom, h): Image.open(io.BytesIO(pg.screenshot())).convert('RGB').save(S / f'{nom}-{h}.webp', quality=82)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chromium', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    def page(h):
        c = b.new_context(viewport={'width': 390, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='fr-FR')
        c.add_init_script("localStorage.setItem('triche_heure','jour');sessionStorage.setItem('name_later','1');localStorage.setItem('notify_later',String(Date.now()));addEventListener('DOMContentLoaded',()=>{const e=document.createElement('style');e.textContent='#triche,[id*=triche]{display:none!important}';document.head.append(e)})")
        g = c.new_page(); g.set_default_timeout(25000); g.on('pageerror', lambda e: print('ERREUR', e)); return g
    for h in H if sys.argv[1] == 'choix' else []:
        g = page(h); g.goto('http://127.0.0.1:5331/Capy/design/apercu-choix.html'); a = g.get_by_role('button', name=re.compile('adopte', re.I)); a.wait_for(); g.wait_for_timeout(4300); photo(g, 'choix', h)
        a.click(); g.get_by_role('textbox').fill('Filou'); g.wait_for_timeout(1500); g.evaluate('document.activeElement.blur()'); g.wait_for_timeout(200); photo(g, 'nom', h); g.context.close()
    agir = lambda g, n, v=None: g.evaluate("([n, v]) => fetch('/__triche/agir/' + n, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ valeur: v }) }).then(x => x.status)", [n, v])
    if sys.argv[1] == 'accueil':
        g = page(844); g.goto('http://127.0.0.1:5332/Capy/'); print([agir(g, *x) for x in [('seul',), ('animal', 'renard-roux'), ('lecons', 0), ('age', 0)]])
        for langue in ('lingala', 'espagnol', 'anglais'):
            agir(g, 'langue', langue); g.reload(); g.get_by_role('button', name=re.compile('^Menu$')).wait_for(); g.wait_for_timeout(3500)
            for h in H: g.set_viewport_size({'width': 390, 'height': h}); g.wait_for_timeout(900); photo(g, f'accueil-{langue}', h)
    b.close()
