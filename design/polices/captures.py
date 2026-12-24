# Les mêmes écrans de la vraie app avec chaque duo de polices (duos.json) → images/<écran>-<duo>.webp
#   npx vite --config design/polices/essai.config.mjs, puis : python design/polices/captures.py [--duos logo,net] [--ecrans accueil,nouveau]
import argparse, base64, io, json, pathlib, re, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
ICI = pathlib.Path(__file__).resolve().parent; RACINE = ICI.parent.parent; APP = "http://127.0.0.1:5297"
DUOS = json.loads((ICI / "duos.json").read_text(encoding="utf-8"))
ECRANS = ["accueil", "explication", "nouveau", "choix", "etiquettes", "boutique"]
ap = argparse.ArgumentParser(); ap.add_argument("--duos"); ap.add_argument("--pret", action="store_true", help="partie déjà réglée par un premier passage : permet deux passages en même temps"); ap.add_argument("--ecrans", default=",".join(ECRANS)); a = ap.parse_args()
duos = [d for d in DUOS if not a.duos or d["id"] in a.duos.split(",")]; ecrans = a.ecrans.split(",")

def css(d):
    if "t" not in d: return ""
    def face(nom, fichier, graisse, taille=""):
        t = ""
        for s, plage in (("latin", "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212"), ("latin-ext", "U+0100-0130,U+0132-0151,U+0154-02BA")):
            f = ICI / "fichiers" / f"{fichier}-{s}.woff2"
            if f.exists(): t += f"@font-face{{font-family:'{nom}';font-weight:{graisse};{taille}unicode-range:{plage};src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2')}}"
        return t
    n = d["id"]
    return face(f"T {n}", d["t"], "100 900", f"size-adjust:{d['r']}%;") + face(f"X {n}", d["x"] + "-var", "100 1000" if d["x"] == "nunito-sans" else "400 900" if d["x"] == "gabarito" else "100 900") \
        + f":root{{--font-display:'T {n}',serif!important;--font-body:'X {n}',sans-serif!important}}"

DEROULE = """import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
let g = 7; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647; // mêmes phrases à chaque passage
const c = COURSES.espagnol, ls = C.visibleLessons(c), l = ls[3], s = C.buildSession(c, l, new Set(ls.slice(0, 3).map(x => x.id)));
const de = f => s.find(f), file = [de(x => x.kind === 'new' && x.item.t.length > 14) ?? de(x => x.kind === 'new'), de(x => x.kind === 'qcm'), de(x => x.kind === 'tiles' && !x.native) ?? de(x => x.kind === 'tiles')];
console.log(JSON.stringify({ id: l.id, runs: file.map(x => C.createRun([{ ...x, id: 1000 }, ...file.filter(y => y !== x).map((y, i) => ({ ...y, id: 1001 + i }))])) }));"""
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", DEROULE], cwd=RACINE, capture_output=True, text=True, encoding="utf-8", check=True).stdout)

def encoche(route):
    r = route.fetch(max_retries=3); t = r.text()
    for cote, v in (("top", 50), ("bottom", 34), ("left", 0), ("right", 0)): t = t.replace(f"env(safe-area-inset-{cote})", f"{v}px")
    route.fulfill(response=r, body=t)

with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="fr-FR", has_touch=True, reduced_motion="reduce")
    c.add_init_script("""localStorage.triche_heure='jour';sessionStorage.name_later=1;localStorage.notify='0';localStorage.voice_muted=1;localStorage.speech_off_until=Date.now()+9e6;
      document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#triche{display:none!important}';document.head.append(s)})""")
    def triche(nom, v=None): r = c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}); assert r.ok, r.text()
    if not a.pret:
        triche("recommencer"); triche("lecons", 3); triche("pieces", 240); triche("age", 400)
        for nom, v in (("ventre", 70), ("amour", 78)): triche("jauge", {"nom": nom, "valeur": v})
    pg = c.new_page(); pg.route(re.compile(r"\.css"), encoche)
    pg.on("pageerror", lambda e: print("ERREUR", str(e)[:200]))
    def ouvre(run=None):
        pg.goto(f"{APP}/Capy/", wait_until="commit")
        pg.evaluate("q => { delete localStorage.quiz_espagnol_lesson; if (q) localStorage.quiz_espagnol_lesson = JSON.stringify({ ...q, at: Date.now() }) }", run and {"id": D["id"], "run": run})
        pg.goto(f"{APP}/Capy/"); pg.locator("main [class*=_socle_]").wait_for(timeout=90000)
        pg.wait_for_function("document.querySelector('canvas') && window.__scene?.animal()", timeout=90000); pg.wait_for_timeout(2500)
    def lecon(): pg.locator("main [class*=_socle_] button, button[class*=_lesson_]").first.click(); pg.wait_for_timeout(1500)
    def prends(e):
        for d in duos:
            m = pg.evaluate("""async t => { let s = document.getElementById('essai'); if (!s) { s = document.createElement('style'); s.id = 'essai' } s.textContent = t; document.head.append(s);
              await Promise.all([...document.fonts].map(f => f.load().catch(() => 0))); const m = document.querySelector('main'); m.style.height = (m.clientHeight - 1) + 'px'; await new Promise(r => setTimeout(r, 150)); m.style.height = ''; await new Promise(r => setTimeout(r, 450));
              const mal = [...document.querySelectorAll('main button, main h1, main h2, main p')].filter(b => b.clientWidth && b.scrollWidth > b.clientWidth + 2 && getComputedStyle(b).display !== 'inline').map(b => b.textContent.trim().slice(0, 30));
              return { serre: m.dataset.serre ?? 0, defile: 'defile' in m.dataset, mal } }""", css(d))
            Image.open(io.BytesIO(pg.screenshot())).convert("RGB").resize((780, 1688)).save(ICI / "images" / f"{e}-{d['id']}.webp", quality=84, method=6)
            print(e, d["id"], m)
    for e in ecrans:
        if e == "accueil": ouvre()
        elif e == "explication": ouvre(); lecon()
        elif e == "boutique": ouvre(); pg.get_by_role("button", name=re.compile("boutique|pièces", re.I)).first.click(); pg.wait_for_timeout(2500)
        else: ouvre(D["runs"][("nouveau", "choix", "etiquettes").index(e)]); lecon()
        prends(e)
    b.close()
