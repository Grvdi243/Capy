# Contrôle des maquettes : rien ne dépasse, aucun bouton coupé ni trop petit, dans chaque situation et chaque taille ; puis planches.
import pathlib, sys
from playwright.sync_api import sync_playwright
ici = pathlib.Path(__file__).resolve().parent; sortie = pathlib.Path(sys.argv[1])
JS = """()=>{const r=[];for(const t of document.querySelectorAll('.place .tel')){const T=t.getBoundingClientRect();
for(const e of t.querySelectorAll('button,.jauges,.bulle,.defi,strong,h3,.onglets')){if(e.closest('.sentier'))continue;const b=e.getBoundingClientRect();
if(b.left<T.left-1||b.right>T.right+1||b.bottom>T.bottom+1||b.top<T.top)r.push(t.dataset.v+' dépasse '+e.className+' '+e.textContent.slice(0,20)+' '+Math.round(b.bottom-T.bottom));
if(e.tagName=='BUTTON'&&(b.height<43||b.width<43))r.push(t.dataset.v+' petit '+e.className+' '+Math.round(b.width)+'x'+Math.round(b.height));
if(!e.matches('.objet,.carre')&&e.scrollWidth>e.clientWidth+1&&e.clientWidth)r.push(t.dataset.v+' texte coupé '+e.className+' '+e.textContent.slice(0,24))}
const s=t.querySelector('.scene:not(.voisin)');if(s&&s.getBoundingClientRect().height<200)r.push(t.dataset.v+' scène basse '+Math.round(s.getBoundingClientRect().height));
t.scrollIntoView({block:'center'});for(const e of t.querySelectorAll('button,.bulle')){const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;if(e.closest('.sentier')||y<70||y>innerHeight)continue;const d=document.elementFromPoint(x,y);if(d&&!e.contains(d)&&d!==e)r.push(t.dataset.v+' caché '+e.className+' par '+d.className+d.tagName)}
const bt=[...t.querySelectorAll('button,.bulle,.jauges')];for(const a of bt)for(const c of bt){if(a===c||a.contains(c)||c.contains(a)||a.compareDocumentPosition(c)&2)continue;const p=a.getBoundingClientRect(),q=c.getBoundingClientRect();
if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>2&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>2)r.push(t.dataset.v+' se touchent : '+a.className+' / '+c.className)}}
return r}"""
with sync_playwright() as p:
    nav = getattr(p, sys.argv[2] if len(sys.argv) > 2 else "chromium").launch(); pg = nav.new_page(viewport={"width": 1280, "height": 1100})
    pg.on("pageerror", lambda e: print("ERREUR", e)); pg.on("requestfailed", lambda r: print("manque", r.url))
    pg.add_init_script("document.addEventListener('DOMContentLoaded',()=>{document.querySelector('.barre').style.position='static'})"); pg.goto((ici / "index.html").as_uri()); pg.wait_for_timeout(500)
    for t in ("grand", "petit"):
        pg.select_option("#c-taille", t)
        for s in ("normal", "faim", "defi", "fait", "seul"):
            pg.select_option("#c-situ", s); pg.wait_for_timeout(80)
            for o in ("maison", "apprendre", "ensemble", "boutique"):
                pg.evaluate("o=>document.querySelector(`.place [data-ong=${o}]`).click()", o)
                for x in pg.evaluate(JS):
                    if o == "maison" or x.startswith("onglets"): print(t, s, o, x)
            pg.evaluate("document.querySelector('.place [data-ong=maison]').click()")
            pg.evaluate("document.body.style.cssText='width:2100px';document.querySelector('#fiches').style.cssText='display:flex;gap:26px;padding:20px';document.querySelectorAll('.fiche').forEach(f=>f.style.cssText='display:block;padding:0');document.querySelectorAll('.texte').forEach(f=>f.style.display='none')")
            pg.set_viewport_size({"width": 2140, "height": 1100}); pg.locator("#fiches").screenshot(path=str(sortie / f"{t}-{s}.png"))
    nav.close()
