# Mesure l'enchaînement de la leçon : python rythme.py <id> [--moteur webkit] [--attente 1500] [--url …]
# Écoute ce que le navigateur joue vraiment. Défaut si une voix est coupée, ou si la question suivante arrive avant la fin de la voix + 0,6 s.
# --attente : temps de réflexion avant de répondre, en ms (100 = quelqu'un qui va très vite)
import argparse, sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
ap = argparse.ArgumentParser(); ap.add_argument("id"); ap.add_argument("--moteur", default="chromium"); ap.add_argument("--attente", type=int, default=1500); ap.add_argument("--muet", action="store_true")
ap.add_argument("--url", default="http://127.0.0.1:5313/Capy/design/maquettes-reussite/index.html"); a = ap.parse_args()
BON = {"Je suis à la maison", "enfermo", "Où es-tu ?", "Soy", "Muy bien, ¿y tú?"}; nu = lambda t: t.replace("\u00a0", " ").strip()
ECOUTE = """(() => { const J = window.__j = [], noms = window.__noms = new WeakMap(), A = Response.prototype.arrayBuffer, B = window.AudioContext || window.webkitAudioContext, D = B?.prototype.decodeAudioData, S = B && AudioBufferSourceNode.prototype, go = S?.start, stop = S?.stop, t = () => performance.now()
  if (B) { Response.prototype.arrayBuffer = async function () { const b = await A.call(this); noms.set(b, this.url.split('/').pop().replace(/\\..*/, '')); return b }
  B.prototype.decodeAudioData = function (b, ok, non) { const n = noms.get(b); return D.call(this, b, x => { noms.set(x, n); ok(x) }, non) }
  S.start = function (...a) { const n = this.buffer && noms.get(this.buffer); if (n && /^[vml]-/.test(n)) { this.__v = { nom: n, t: t(), fin: t() + this.buffer.duration * 1000 }; J.push(this.__v) } return go.apply(this, a) }
  S.stop = function (...a) { if (this.__v && !a.length && t() < this.__v.fin - 60) { this.__v.coupe = Math.round(this.__v.fin - t()); this.__v.fin = t() } return stop.apply(this, a) } } else window.__sourd = 1
  addEventListener('click', e => { const b = e.target.closest('.zone button'); b && J.push({ clic: b.textContent, t: t() }) }, true)
  new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => n.classList?.contains('carte') && J.push({ carte: n.dataset.type, t: t() })))).observe(document, { childList: true, subtree: true })
  new MutationObserver(() => { const e = document.getElementById('ecran'); if (e?.dataset.phase === 'fete' && !J.fete) { J.fete = 1; J.push({ carte: 'la fête', t: t() }) } }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-phase'] }) })()"""
with sync_playwright() as p:
    b = getattr(p, a.moteur).launch(**({"args": ["--autoplay-policy=no-user-gesture-required"]} if a.moteur == "chromium" else {}))
    pg = b.new_context(viewport={"width": 390, "height": 664}, has_touch=True).new_page(); erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_default_timeout(9000); pg.add_init_script(ECOUTE); pg.goto(a.url); pg.wait_for_function("!!window.ouvre"); pg.evaluate("i => { ouvre(i, 'lecon') }", a.id)
    for i in range(6):
        try: pg.wait_for_function("n => window.__j.filter(x => x.carte).length > n", arg=i, timeout=9000)
        except Exception: print("bloqué à l'exercice", i + 1, pg.evaluate("[...window.__j]"), erreurs); sys.exit(2)
        pg.locator(".zone .choix button:enabled, .reserve .mot").first.wait_for(timeout=5000)
        if a.muet and not i: pg.locator("#son").click()
        pg.wait_for_timeout(a.attente)
        if pg.locator(".reserve").count():
            for m in ["La", "comida", "está", "rica"]: pg.locator(f".reserve .mot >> text=/^{m}$/").click(); pg.wait_for_timeout(min(a.attente, 700))
            pg.locator(".zone .grand").click(); continue
        c = pg.locator(".zone .choix button"); x = [nu(v) for v in c.all_inner_texts()]
        if "Soy" in x: c.nth(x.index("Estoy")).click(); pg.wait_for_timeout(500)
        c.nth(next(k for k, v in enumerate(x) if v in BON)).click()
    pg.wait_for_function("window.__j.fete", timeout=9000); J = pg.evaluate("[...window.__j]"); sourd = pg.evaluate("!!window.__sourd"); b.close()
defauts = ["erreur : " + e for e in erreurs]; cartes = [k for k, x in enumerate(J) if "carte" in x]; voix = 0
for d, f in zip(cartes, cartes[1:]):
    bout = J[d:f]; v = [x for x in bout if "nom" in x]; voix += len(v); clic = [x for x in bout if "clic" in x][-1]; arrive = J[f]["t"]
    fin = max([x["fin"] for x in v], default=0); repos = (arrive - max(fin, clic["t"])) / 1000
    print(f"{J[d]['carte']:9} dernière réponse → suite {(arrive - clic['t']) / 1000:4.1f} s | {'silence avant la suite ' + format((arrive - fin) / 1000, '5.2f') + ' s' if v else 'pas de voix'} | {', '.join(x['nom'] + (' COUPÉE de ' + str(x['coupe']) + ' ms' if x.get('coupe') else '') for x in v)}")
    if v and not a.muet and arrive - fin < 600: defauts.append(f"{J[d]['carte']} : la suite arrive {(arrive - fin) / 1000:.2f} s après la fin de la voix")
    # répondre pendant que la question parle la coupe : c'est la personne qui le décide. Toute autre coupure est un défaut
    for x in v:
        if x.get("coupe") and not any("clic" in y and abs(y["t"] - x["fin"]) < 300 for y in bout): defauts.append(f"{x['nom']} coupée")
if sourd: print('ce navigateur ne sait pas jouer de son : on vérifie seulement que la leçon avance')
elif not voix: defauts.append("aucune voix entendue : la mesure ne vaut rien")
print("\n".join("DEFAUT " + d for d in defauts) or "aucun défaut"); sys.exit(bool(defauts))
