# Partie jetable de design/accueil/essai.config.mjs. Ne jamais viser une partie en cours.
import argparse
import re
from pathlib import Path

from playwright.sync_api import sync_playwright
import silence  # noqa: F401

ap = argparse.ArgumentParser()
ap.add_argument("--port", type=int, required=True)
ap.add_argument("--calme", action="store_true")
ap.add_argument("--captures", type=Path)
ap.add_argument("--petit", action="store_true")
a = ap.parse_args()
url = f"http://127.0.0.1:{a.port}"

with sync_playwright() as p:
    b = p.chromium.launch(channel="chromium", args=["--enable-unsafe-swiftshader", "--mute-audio"])
    c = b.new_context(locale="fr-FR", viewport=dict(width=320, height=664) if a.petit else dict(width=390, height=844),
                      reduced_motion="reduce" if a.calme else "no-preference")
    c.add_init_script("""
      localStorage.notify = '0'; sessionStorage.name_later = 1; localStorage.triche_heure = 'jour';
      document.addEventListener('DOMContentLoaded', () => {
        const s = document.createElement('style'); s.textContent = '#triche { display:none!important }'; document.head.append(s)
      });
      // Garder une trace même si une image très lente dépasse la durée du geste.
      window.effets = [];
      const anime = Element.prototype.animate;
      Element.prototype.animate = function(frames, opts) {
        if (Array.isArray(frames) && opts && (frames[0].clipPath || this.closest('[class*="_foodCard_"],[class*="_heart_"]')))
          effets.push(opts.duration);
        return anime.apply(this, arguments);
      };
    """)
    pg = c.new_page()
    erreurs = []
    pg.on("pageerror", lambda e: erreurs.append(str(e)))
    pg.set_default_timeout(12000)

    def triche(nom, valeur=None):
        r = c.request.post(f"{url}/__triche/agir/{nom}", data={"valeur": valeur})
        assert r.ok, r.text()

    def photo(nom):
        if a.captures:
            pg.screenshot(path=a.captures / f"{nom}.png")

    def controle(nom, duree):
        pg.wait_for_timeout(160)
        photo(nom)
        pg.wait_for_timeout(800)
        vus = pg.evaluate("effets.splice(0)")
        assert (duree in vus) == (not a.calme), (nom, vus)
        assert not erreurs, erreurs
        assert pg.locator("#root main").count() == 1
        print("OK", nom, vus, flush=True)

    triche("recommencer")
    triche("lecons", 3)
    triche("jauge", {"nom": "amour", "valeur": 60})
    pg.goto(url + "/Capy/")
    tuile = pg.locator("button[class*=_lesson_]")
    tuile.wait_for(timeout=60000)
    pg.wait_for_function("window.__scene?.animal()", timeout=60000)
    pg.wait_for_timeout(2200)
    amour = pg.get_by_role("meter", name="Amour")
    avant = int(amour.get_attribute("aria-valuenow"))
    for _ in range(4):
        x, y = pg.evaluate("""() => {
          const v = __scene.animal().position.clone(), r = document.querySelector('main canvas').getBoundingClientRect()
          v.y += .8; v.project(__scene.camera)
          return [r.left + (v.x + 1) * r.width / 2, r.top + (1 - v.y) * r.height / 2]
        }""")
        pg.mouse.move(x, y)
        pg.mouse.down()
        for i in range(16):
            pg.mouse.move(x + (14 if i % 2 else -14), y)
            pg.wait_for_timeout(60)
            if int(amour.get_attribute("aria-valuenow")) > avant:
                break
        pg.mouse.up()
        if int(amour.get_attribute("aria-valuenow")) > avant:
            break
    assert int(amour.get_attribute("aria-valuenow")) > avant
    controle("caresse", 920)
    pg.locator("[class*=_coinsBtn_]").click()
    achat = pg.get_by_role("button", name=re.compile("^Acheter Sardines"))
    achat.wait_for()
    plat = pg.locator("[class*=_foodCard_]").filter(has=achat)
    reserve = plat.inner_text()
    achat.click()
    if not a.calme:
        pg.wait_for_function("() => effets.includes(770)")
    controle("boutique", 770)
    assert reserve != plat.inner_text()
    pg.reload()
    tuile.wait_for()
    pg.wait_for_timeout(900)
    texte = tuile.locator("[class*=_lessonTitle_]").inner_text()
    tuile.click()
    pg.locator("#root main h1").wait_for()
    controle("lecon", 720)
    assert pg.locator("#root main h1").inner_text() == texte
    pg.get_by_role("button", name="Quitter").click()
    tuile.wait_for()
    triche("lecons", 6)
    triche("notes")
    pg.reload()
    pg.get_by_role("button", name=re.compile("^Carnet")).click(timeout=30000)
    pg.locator("button[class*=_ligne_]").nth(3).click()
    pg.wait_for_timeout(650)
    grammaire = pg.get_by_role("tab", name="Grammaire")
    phrases = pg.get_by_role("tab", name="Phrases")
    grammaire.click()
    controle("carnet", 520)
    assert pg.locator("[class*=_grammaire_] p").first.inner_text() == "No entiendo"
    phrases.click()
    grammaire.click()
    phrases.click()
    pg.wait_for_timeout(650)
    assert pg.locator("[role=tabpanel] ul").is_visible() and not pg.locator("main [inert]").count()
    assert not erreurs, erreurs
    print("OK retour rapide")
    b.close()
