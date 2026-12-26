# L'accueil « La pièce entière » dans la vraie app (partie de test) : ses neuf situations, à toutes les tailles.
#   npx vite --config design/accueil/essai.config.mjs [--port 5291], puis : python tools/accueil_check.py [--ecran se] [--texte 130] [--theme rose]
#     [--moteur chromium|webkit] [--situations normal,farce] [--captures <dossier>]
# Contrôle : rien ne défile ni ne sort de l'écran, aucun bouton n'en recouvre un autre, tout fait 44 px, l'animal est dans la
# partie que l'écran laisse voir, un seul bandeau.
import argparse, pathlib, re, sys
from playwright.sync_api import sync_playwright
import silence  # noqa: F401 (jamais de bruit pendant un contrôle)
from vue_posee import vue_posee

sys.stdout.reconfigure(encoding="utf-8")
ECRANS = {  # largeur, hauteur, encoche, barre du bas
    "grand": (390, 844, 50, 34), "petit": (375, 667, 20, 0), "safari": (390, 664, 0, 0), "android": (360, 640, 0, 0),
    "couche": (844, 390, 0, 21), "se-couche": (667, 375, 0, 0), "tablette": (768, 1024, 24, 20), "ordi": (1366, 768, 0, 0),
}
SITUATIONS = ["normal", "faim", "defi", "fait", "lettre", "fievre", "farce", "urgence", "seul"]
ap = argparse.ArgumentParser()
ap.add_argument("--ecran", choices=list(ECRANS), default="grand")
ap.add_argument("--texte", default="100")
ap.add_argument("--theme", default="carnet")
ap.add_argument("--moteur", choices=["chromium", "webkit"], default="chromium")
ap.add_argument("--situations", default=",".join(SITUATIONS))
ap.add_argument("--farce", type=int, default=2)
ap.add_argument("--attente", type=int, default=2500)
ap.add_argument("--vivant", action="store_true", help="avec les mouvements")
ap.add_argument("--captures")
ap.add_argument("--port", default="5290")
a = ap.parse_args()
W, H, HAUT, BAS = ECRANS[a.ecran]
APP = f"http://127.0.0.1:{a.port}"

MESURE = """() => { const main = document.querySelector('main'), R = e => e.getBoundingClientRect(), nom = b => (b.ariaLabel || b.textContent).trim().slice(0, 28);
  const btns = [...main.querySelectorAll('button')].filter(b => R(b).height), mal = [];
  for (const b of btns) { const r = R(b);
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) mal.push('hors écran : ' + nom(b));
    if (r.height < 43.5 || r.width < 43.5) mal.push(`petit ${Math.round(r.width)}x${Math.round(r.height)} : ` + nom(b));
    if (!b.querySelector('[class*=_badge_], [class*=_nombre_]') && b.scrollWidth > b.clientWidth + 2) mal.push('texte qui déborde : ' + nom(b));
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!b.contains(e) && !b.disabled) mal.push('recouvert : ' + nom(b));
    for (const c of btns) if (c !== b && !b.contains(c) && !c.contains(b)) { const q = R(c); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) mal.push(nom(b) + ' touche ' + nom(c)); } }
  if ('defile' in main.dataset) mal.push('défile');
  const n = main.querySelectorAll('[class*=_bandeau_]').length; if (n > 1) mal.push(n + ' bandeaux');
  const cam = window.__scene?.camera, m = cam?.userData.marges, S = R(main.querySelector('[class*=_scene_]')); let pos = null;
  const pet = window.__scene?.animal();
  if (pet && m) { const v = pet.position.clone(); cam.updateMatrixWorld(); v.project(cam); pos = [Math.round((v.x + 1) / 2 * S.width), Math.round((1 - v.y) / 2 * S.height)];
    if (!/panique/.test(main.textContent) && (pos[1] > S.height - m.bas + 4 || pos[1] < m.haut)) mal.push(`l'animal est sous l'écran : pattes à ${pos[1]}, libre de ${m.haut} à ${Math.round(S.height - m.bas)}`); }
  if (/rideau/.test(main.textContent) && cam.position.y > 8.3) mal.push(`la caméra est dans la charpente : ${cam.position.y.toFixed(1)}`);
  return { mal, serre: main.dataset.serre ?? '', marges: m && `${m.haut}/${m.bas}/${m.cotes}`, pos, titre: main.querySelector('[class*=_bandeau_]')?.textContent ?? '' } }"""

def encoche(route):
    r = route.fetch(max_retries=3); t = r.text()
    for cote, v in (("top", HAUT), ("bottom", BAS), ("left", 0), ("right", 0)): t = t.replace(f"env(safe-area-inset-{cote})", f"{v}px")
    route.fulfill(response=r, body=t)

defauts = 0
with sync_playwright() as p:
    b = p.webkit.launch() if a.moteur == "webkit" else p.chromium.launch(channel="chromium", args=["--use-gl=angle", "--enable-unsafe-swiftshader"])
    c = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2 if W < 700 else 1, locale="fr-FR", has_touch=True, reduced_motion="no-preference" if a.vivant else "reduce")
    c.add_init_script("""localStorage.triche_heure = 'jour'; sessionStorage.name_later = 1; localStorage.notify = '0'; localStorage.theme = '%s';
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important } html { font-size: %s%% }'; document.head.append(s) })""" % (a.theme, a.texte))
    pg = c.new_page(); pg.route(re.compile(r"\.css"), encoche)
    erreurs = []; pg.on("pageerror", lambda e: erreurs.append(str(e)))
    def triche(nom, v=None):
        r = c.request.post(f"{APP}/__triche/agir/{nom}", data={"valeur": v}); assert r.ok, r.text()
    for s in a.situations.split(","):
        triche("recommencer"); triche("lecons", 4 if s == "fait" else 3); triche("pieces", 240); triche("age", 400)
        for nom, v in (("ventre", 18 if s == "faim" else 70), ("amour", 78)): triche("jauge", {"nom": nom, "valeur": v})
        if s in ("fievre", "farce", "urgence", "seul", "defi", "lettre"): triche(s, a.farce if s == "farce" else None)
        pg.goto(f"{APP}/Capy/")
        faite = "Object.values((await import('/Capy/js/lessons.js')).COURSES.espagnol.lessons).filter(l => l.verified)[3].id"
        cle = "lecon_du_jour_00000001-1111-1111-1111-111111111111"
        pg.evaluate("async () => { %s }" % (f"localStorage['{cle}'] = JSON.stringify({{ id: {faite}, at: Date.now() }})" if s == "fait" else f"delete localStorage['{cle}']"))
        if s == "fait": pg.goto(f"{APP}/Capy/")
        pg.locator("main [class*=_socle_]").wait_for(timeout=60000)
        if s == "defi": triche("defi"); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        pg.wait_for_function("document.querySelector('canvas') && window.__scene?.animal()", timeout=60000); vue_posee(pg); pg.wait_for_timeout(a.attente // 2)
        f = pg.get_by_role("dialog")
        if f.count(): print("      fiche ouverte :", f.first.inner_text()[:60].replace("\n", " ")); pg.keyboard.press("Escape"); pg.wait_for_timeout(500)
        m = pg.evaluate(MESURE); defauts += bool(m["mal"])
        print("DEFAUT" if m["mal"] else "ok    ", f"{s:8} serré {m['serre'] or 0}  marges {m['marges']}  pattes {m['pos']}  {m['titre'][:60]}", *(["\n        " + x for x in m["mal"]]))
        if a.captures: pg.screenshot(path=str(pathlib.Path(a.captures) / f"{a.ecran}-{s}{'' if a.texte == '100' else '-' + a.texte}{'' if a.moteur == 'chromium' else '-webkit'}{'' if a.theme == 'carnet' else '-' + a.theme}.png"))
    triche("recommencer")
    b.close()
for e in set(erreurs): print("ERREUR de la page :", e[:300])
sys.exit(f"{defauts} défaut(s), {a.ecran}" if defauts or erreurs else 0)
