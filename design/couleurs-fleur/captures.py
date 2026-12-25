# Les images de design/couleurs-fleur/index.html, prises dans la vraie leçon (serveur d'essai, sa partie de test repart de zéro) :
#   python design/couleurs-fleur/captures.py 5347 plein & python design/couleurs-fleur/captures.py 5347 discret   (en même temps)
import io, json, pathlib, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ici = pathlib.Path(__file__).resolve().parent; (ici / "images").mkdir(exist_ok=True); APP = f"http://127.0.0.1:{sys.argv[1]}"; ECRAN = sys.argv[2]
# Une leçon de 15 questions, les dix premières déjà faites (deux ratées) ; la onzième est un choix
D = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import * as C from './js/course.js'; import { COURSES } from './js/lessons.js';
const course = COURSES.espagnol, ls = C.visibleLessons(course), l = ls[3], qs = [];
for (let i = 0; i < 30 && qs.length < 15; i++) for (const s of C.buildSession(course, l, new Set(ls.slice(0, 3).map(x => x.id)))) if (s.kind === 'qcm' && !s.reverse && qs.length < 15) qs.push(s);
const run = C.createRun(qs.map((s, id) => ({ ...s, id }))); run.pos = 10; for (let i = 0; i < 10; i++) run.first[i] = i !== 3 && i !== 7;
console.log(JSON.stringify({ id: l.id, run }));"""], cwd=ici.parent.parent, capture_output=True, text=True, encoding="utf-8", check=True).stdout)
bonne = D["run"]["queue"][10]["answer"]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--use-gl=angle"])
    r = b.new_context().request
    r.post(f"{APP}/__triche/agir/lecons", data={"valeur": 3})
    for id in ("menthe", "ciel", "peche", "soleil", "orange"):
        c = b.new_context(viewport={"width": 390, "height": 664}, device_scale_factor=2, locale="fr-FR", has_touch=True)
        c.add_init_script("if (!localStorage.pret) { localStorage.pret = 1; localStorage.voice_muted = 1; localStorage.music = 'off'; localStorage.notify_later = Date.now(); sessionStorage.name_later = 1; localStorage.quiz_espagnol_lesson = JSON.stringify({ id: %s, at: Date.now(), run: %s }) } document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important }'; document.head.append(s) })" % (json.dumps(D["id"]), json.dumps(D["run"])))
        pg = c.new_page(); pg.set_default_timeout(30000); pg.goto(f"{APP}/Capy/?couleur={id}&ecran={ECRAN}", wait_until="commit")
        pg.locator("button[class*=_lesson_]").first.click(); pg.locator("[class*=_animaux_][data-pret]").wait_for(state="attached"); pg.wait_for_timeout(900)
        def photo(v): Image.open(io.BytesIO(pg.screenshot())).convert("RGB").resize((520, 885)).save(ici / "images" / f"{id}-{v}.webp", quality=84)
        pg.get_by_role("button", name=bonne, exact=True).first.click(); pg.wait_for_timeout(230); photo(ECRAN)
        if ECRAN == "plein": pg.wait_for_timeout(900); photo("juste")
        c.close(); print(id, ECRAN, flush=True)
    b.close()
