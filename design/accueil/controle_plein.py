# Le mode plein écran sur de vraies tailles (Safari avec ses barres, puis sans) : rien ne dépasse, tous les boutons sont atteignables.
import pathlib, sys
from playwright.sync_api import sync_playwright
ici = pathlib.Path(__file__).resolve().parent; sortie = pathlib.Path(sys.argv[1]); PAGE = sys.argv[2] if len(sys.argv) > 2 else "index.html"
JS = """()=>{const r=[],T=document.querySelector('#plein .tel').getBoundingClientRect();if(T.width>innerWidth+1||T.bottom>innerHeight-50)r.push('cadre '+T.width+' '+T.bottom);
for(const e of document.querySelectorAll('#plein .tel button,#plein .bulle')){if(e.closest('.sentier'))continue;const b=e.getBoundingClientRect(),d=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
if(b.bottom>T.bottom+1||b.right>T.right+1||b.left<T.left-1||!d||!(e===d||e.contains(d)))r.push(e.className+' '+e.textContent.slice(0,20))}return r}"""
with sync_playwright() as p:
    b = p.webkit.launch()
    for w, h in ((393, 659), (393, 852), (375, 553), (430, 740)):
        pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=True, is_mobile=True); pg.on("pageerror", lambda e: print("ERREUR", e))
        pg.goto((ici / PAGE).as_uri()); (PAGE == "index.html") or pg.locator("[data-plein=piece]").tap()
        SITU = pg.evaluate("[...document.querySelectorAll('#p-situ option')].map(o=>o.value)")
        for i in range(1 if PAGE == "index.html" else 5):
            for s in SITU:
                pg.select_option("#p-situ", s)
                for x in pg.evaluate(JS): print(w, h, i, s, x)
                if PAGE == "index.html": pg.screenshot(path=str(sortie / f"piece-{h}-{s}.png"))
            pg.select_option("#p-situ", "normal"); pg.screenshot(path=str(sortie / f"plein-{h}-{i}.png")); pg.locator("[data-va='1']").tap()
        pg.locator("[data-ferme]").tap(); assert pg.locator("#plein").is_hidden(); pg.close()
    b.close(); print("fini")
