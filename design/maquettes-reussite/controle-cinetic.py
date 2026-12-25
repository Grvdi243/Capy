# Joue la démo cinetic.html en vrai : python controle-cinetic.py [--depuis 0] [--jusqua 19] [--ecran 390x664] [--moteur webkit] [--doux] [--photos dossier]
# La 1re question notée est ratée une fois, la 3e deux fois. Erreurs, débordements et, sous Chromium, silence entre la voix et la question suivante (au moins 0,8 s).
import argparse, re, sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("--depuis", type=int, default=0); ap.add_argument("--jusqua", type=int, default=19); ap.add_argument("--ecran", default="390x664"); ap.add_argument("--moteur", default="chromium"); ap.add_argument("--doux", action="store_true"); ap.add_argument("--photos"); ap.add_argument("--url", default="http://127.0.0.1:5313/Capy/design/maquettes-reussite/cinetic.html"); a = ap.parse_args()
W, H = map(int, a.ecran.split("x")); defauts = []
ECOUTE = """window.__noms = new Map(); window.__voix = []; for (const C of [window.AudioContext, window.webkitAudioContext]) { if (!C) continue; const d = C.prototype.decodeAudioData; C.prototype.decodeAudioData = function (b, ok, non) { const n = __noms.get(b); return d.call(this, b, x => { if (n) x.__nom = n; ok?.(x) }, non) } }
if (window.AudioBufferSourceNode) { const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...q) { if (/^l-/.test(this.buffer?.__nom ?? '')) __voix.push(performance.now() + this.buffer.duration * 1000); return s.apply(this, q) } }"""
nu = lambda t: re.sub("[¿?¡!.,]", "", t).split()
with sync_playwright() as p:
    b = getattr(p, a.moteur).launch(**({"args": ["--autoplay-policy=no-user-gesture-required"]} if a.moteur == "chromium" else {}))
    pg = b.new_context(viewport={"width": W, "height": H}, has_touch=True, reduced_motion="reduce" if a.doux else "no-preference").new_page(); pg.set_default_timeout(9000); pg.add_init_script(ECOUTE)
    pg.on("pageerror", lambda e: defauts.append(f"erreur : {e}")); pg.on("console", lambda m: m.type == "error" and defauts.append(f"console : {m.text[:200]}"))
    pg.goto(a.url); pg.locator(".zone .grand").wait_for(); E = pg.evaluate("demo.ETAPES"); pg.evaluate("n => demo.depuis(n)", a.depuis); notees = 0; fins = []; chant = False; mesures = 0
    choix = lambda t: pg.locator(".zone .choix:not(.sort) > button", has_text=re.compile("^" + re.escape(t).replace(r"\ ", r"\s") + "$")).click()
    for i in range(a.depuis, a.jusqua):
        e = E[i]; cible = nu(e["prompt"] if "prompt" in e else e["item"]["t"] if "item" in e else "Associe les paires")
        t = pg.wait_for_function("""([mots, type]) => { const z = document.querySelector('.zone'), c = z.querySelector(':scope > .carte:not(.sort), :scope > .titre:not(.sort)'); if (!c || c.dataset.type !== type || c.dataset.vu) return 0; const x = c.textContent.replace(/[¿?¡!.,]/g, ''); if (!mots.every(m => x.includes(m))) return 0; c.dataset.vu = 1; return performance.now() }""", arg=[cible, e["kind"]], polling="raf").json_value()
        if fins and a.moteur == "chromium" and not a.doux:
            s = (t - fins[-1]) / 1000; mesures += 1; print(f"{i:2d} {e['kind']:5s} silence {s:.2f} s"); s < .78 and defauts.append(f"question {i} : {s:.2f} s après la voix")
        pg.wait_for_timeout(300 if a.doux else 950)
        d = pg.evaluate("""() => { const e = document.getElementById('ecran').getBoundingClientRect(); return [...document.querySelectorAll('.zone > :not(.sort), .zone > :not(.sort) button')].filter(x => { const r = x.getBoundingClientRect(); return r.height && (r.bottom > e.bottom + 1 || r.top < e.height * .40 || r.left < e.left - 1 || r.right > e.right + 1 || x.scrollWidth > x.clientWidth + 1) }).map(x => (x.className || x.tagName) + ' ' + x.textContent.slice(0, 30)) }""")
        if d: defauts.append(f"{i} {e['kind']} : dépasse {d[:3]}")
        chant = chant or pg.evaluate("[...document.querySelectorAll('.dit')].some(m => +m.style.getPropertyValue('--k') > 0)")
        if a.photos: pg.screenshot(path=f"{a.photos}/{a.moteur[0]}{H}-{i:02d}.png")
        if e["kind"] == "new": pg.locator(".zone .choix:not(.sort) .grand").click(); fins = []; continue
        notees += 1; faute = 1 if notees == 1 else 2 if notees == 3 else 0
        if e["kind"] in ("qcm", "drill"):
            for c in [c for c in e["choices"] if c != e["answer"]][:faute]: choix(c); pg.wait_for_timeout(200)
            if faute < 2: choix(e["answer"])
        elif e["kind"] == "tiles":
            ok = pg.locator(".zone .choix:not(.sort) .grand")
            if faute: pg.locator(".reserve .mot").first.click(); [(ok.click(), pg.wait_for_timeout(200)) for _ in range(faute)]
            if faute < 2:
                if faute: pg.locator(".ligne .mot").first.click(); pg.wait_for_timeout(450)
                for m in nu(e["item"]["t"]): pg.locator(".reserve .mot", has_text=re.compile(f"^{m}$", re.I)).first.click(); pg.wait_for_timeout(120)
                ok.click()
        else:
            for q in e["pairs"]:
                for g in (1, 0): pg.locator(f'.paires:not(.sort) [data-g="{g}"][data-id="{q["id"]}"]').click(); pg.wait_for_timeout(60)
        if faute == 2 and e["kind"] != "pairs": pg.locator(".correction").wait_for(); pg.wait_for_timeout(900); a.photos and pg.screenshot(path=f"{a.photos}/{a.moteur[0]}{H}-{i:02d}c.png"); pg.locator(".zone .choix:not(.sort) .grand").click(); fins = []; continue
        pg.wait_for_function("performance.now() > Math.max(0, ...__voix)", polling="raf"); fins = [pg.evaluate("Math.max(0, ...__voix)")] if pg.evaluate("__voix.length") else []
    if a.jusqua == len(E): pg.locator(".fin").wait_for(timeout=20000); pg.wait_for_timeout(1300); print("fin :", pg.locator(".fin h2").inner_text(), "|", pg.locator(".rang em").last.inner_text()); a.photos and pg.screenshot(path=f"{a.photos}/{a.moteur[0]}{H}-fin.png")
    if a.moteur == "chromium" and not a.doux and not chant: defauts.append("aucun mot ne s'est allumé")
    if a.moteur == "chromium" and not a.doux and not mesures: defauts.append("aucun silence mesuré : le contrôle du rythme n'a rien vérifié")
    b.close()
print("\n".join("DEFAUT " + d for d in dict.fromkeys(defauts)) or "aucun défaut"); sys.exit(bool(defauts))
