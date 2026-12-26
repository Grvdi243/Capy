# Ce que les contrôles de sa bulle ont en commun (parole_check.py, rencontre_check.py) : les écrans, la page d'essai, et la bulle suivie à chaque image.
import re

ECRANS = {  # largeur, hauteur, encoche, barre du bas
    "se": (375, 667, 20, 0), "safari": (390, 664, 0, 0), "grand": (393, 852, 59, 34), "max": (430, 932, 59, 34), "android": (360, 640, 0, 0),
    "couche": (844, 390, 0, 21), "tablette": (768, 1024, 24, 20), "ordi": (1366, 768, 0, 0),
}
# Suit la bulle à chaque image : tout ce qui ne va pas, une fois chacun
SUIVRE = """() => { window.__mal = {}; window.__vues = 0; window.__sous = 0; const R = e => e.getBoundingClientRect(), touche = (a, b, m = 0) => a.left < b.right - m && b.left < a.right - m && a.top < b.bottom - m && b.top < a.bottom - m;
  // Elle glisse vers sa place : un chevauchement de moins de 0,3 s ne compte pas
  const depuis = {}; let ici = new Set(); const mal = (k, v, tout = false) => { ici.add(k); depuis[k] ??= performance.now(); if (!tout && performance.now() - depuis[k] < 300) return; const b = document.querySelector('.parole'), o = window.__mal[k] ??= { n: 0, v, dit: b?.textContent, cote: b?.dataset.cote, act: window.__scene?.voir().act }; o.n++ };
  const pas = () => { requestAnimationFrame(pas); for (const k in depuis) if (!ici.has(k)) delete depuis[k]; ici = new Set(); const b = document.querySelector('.parole[data-la]'); if (!b || b.getAnimations().some(x => x.transitionProperty === 'scale' || x.transitionProperty === 'opacity')) return;
    window.__vues++; const r = R(b), p = b.querySelector('[data-phrase]'), px = parseFloat(getComputedStyle(p).fontSize), racine = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16, S = R(b.offsetParent);
    window.__px = px / racine;
    if (r.left < S.left + 4 || r.right > Math.min(innerWidth, S.right) - 4 || r.top < 0 || r.bottom > innerHeight) mal('hors de l’écran', [r.left, r.top, r.right, r.bottom].map(Math.round), true);
    if (px / racine < 19.9) mal('texte trop petit', px); if (r.height < 44) mal('trop basse', r.height);
    if (innerHeight > innerWidth && innerWidth < 700 && r.width < innerWidth * .395) mal('trop étroite', r.width);
    if (p.offsetHeight > parseFloat(getComputedStyle(p).lineHeight) * 2.3) mal('plus de deux lignes', p.offsetHeight);
    if (!b.querySelector('[data-nom]')?.getAnimations().length) for (const e of b.querySelectorAll('span')) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).position !== 'absolute') mal('texte coupé', e.textContent);
    for (const e of document.querySelectorAll('main [data-bord=cotes] button, main [data-bord=haut], main [data-bord=bas]')) { const q = R(e); if (q.width && touche(r, q, 1)) mal('sur ' + (e.ariaLabel ?? e.dataset.bord ?? e.textContent).slice(0, 24), [Math.round(r.top), Math.round(q.top), Math.round(q.bottom)]) }
    const t = window.__tete?.(); if (t) { const c = { left: S.left + t.x - t.r, right: S.left + t.x + t.r, top: S.top + t.haut, bottom: S.top + t.y + t.r * .4 }; if (touche(r, c, 5)) mal('sur sa tête', { bulle: [r.left, r.top, r.right, r.bottom].map(Math.round), tete: [c.left, c.top, c.right, c.bottom].map(Math.round) }) } };
  pas() }"""

BULLE = "(() => { const b = document.querySelector('.parole[data-la]'); return b && b.querySelector('[data-phrase]').textContent })()"
def ouvre(b, ecran, a, defauts):
    W, H, HAUT, BAS = ECRANS[ecran]
    c = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2 if W < 700 else 1, locale="fr-FR", has_touch=True, reduced_motion="reduce" if a.calme else "no-preference", color_scheme="dark" if a.sombre else "light")
    c.add_init_script("""if (!sessionStorage.__pret) { localStorage.clear(); sessionStorage.__pret = 1 } localStorage.triche_heure = '%s'; sessionStorage.name_later = 1; localStorage.notify = '0'; localStorage.usage_demande = '1';
      document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#triche { display: none !important } html { font-size: %s%% }'; document.head.append(s) })""" % ("nuit" if a.nuit else "jour", a.texte))
    pg = c.new_page()
    def encoche(route):
        r = route.fetch(max_retries=3); t = r.text()
        for cote, v in (("top", HAUT), ("bottom", BAS), ("left", 0), ("right", 0)): t = t.replace(f"env(safe-area-inset-{cote})", f"{v}px")
        route.fulfill(response=r, body=t)
    pg.route(re.compile(r"\.css"), encoche)
    pg.on("pageerror", lambda e: defauts.append(f"erreur de la page : {str(e)[:200]}"))
    return c, pg
