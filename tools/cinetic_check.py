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
      // Relever la position au montage, avant la première image du glissement.
      window.entrees = [];
      new MutationObserver(changements => {
        for (const c of changements) for (const e of c.addedNodes) {
          if (e.nodeName === 'MAIN') entrees.push(new DOMMatrixReadOnly(getComputedStyle(e).transform).m41);
        }
      }).observe(document, {childList:true, subtree:true});
      window.caresse = [];
      window.fetes = [];
      document.addEventListener('animationstart', e => {
        if (e.target.matches('[class*="_barre_"]') && !e.pseudoElement) {
          const jauge = e.target.closest('[role=meter]');
          if (!jauge) return;
          const nom = jauge.getAttribute('aria-label');
          fetes.push(nom);
          if (window.poses && nom === 'Amour') {
            for (const a of jauge.getAnimations({subtree:true})) {
              if (a instanceof CSSAnimation) { a.pause(); a.currentTime = 235; }
            }
          }
        }
      });
      const requete = window.fetch;
      window.fetch = async function(url, ...args) {
        const r = await requete.call(this, url, ...args);
        if (url === '/__triche/rpc/pet' && r.ok) {
          // Petit écran : l'accord arrive après le cœur.
          if (innerWidth === 320) await new Promise(resolve => setTimeout(resolve, 600));
          caresse.push('accord');
        }
        return r;
      };
      const anime = Element.prototype.animate;
      Element.prototype.animate = function(frames, opts) {
        if (this.closest('[role=meter]') && frames[0]?.boxShadow) caresse.push('halo');
        if (Array.isArray(frames) && opts && (frames[0].clipPath || this.closest('[class*="_foodCard_"],[class*="_heart_"]')))
          effets.push(opts.duration);
        const animation = anime.apply(this, arguments);
        if (window.poses && this.closest('[class*="_heart_"]')) {
          animation.pause();
          animation.currentTime = 385;
        }
        return animation;
      };
    """)
    if a.captures and not a.calme:
        # Figer les poses clés pour la capture, même si le rendu 3D prend plusieurs images.
        c.add_init_script("window.poses = true")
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

    def passage(nom, sens):
        x, largeur = pg.evaluate("[entrees.at(-1), innerWidth]")
        assert x is not None and (x == 0 if a.calme else x * sens >= largeur / 4), (nom, x)
        pg.wait_for_timeout(500)
        assert pg.locator("#root main").count() == 1
        assert pg.locator("#root main").evaluate("""el => getComputedStyle(el).transform === 'none'
          && Math.abs(el.getBoundingClientRect().left) < 1""")
        print("OK", nom, x, flush=True)

    def controle(nom, duree):
        pg.wait_for_timeout(160)
        photo(nom)
        if a.captures and nom == "caresse":
            pg.evaluate("""document.querySelector('[class*="_heart_"]').getAnimations({subtree:true})
              .forEach(a => a.cancel())""")
        pg.wait_for_timeout(800)
        vus = pg.evaluate("effets.splice(0)")
        assert (duree in vus) == (not a.calme), (nom, vus)
        if nom == "caresse":
            assert vus == ([] if a.calme else [450] + [1050] * 4), vus
        assert not erreurs, erreurs
        assert pg.locator("#root main").count() == 1
        print("OK", nom, vus, flush=True)

    triche("recommencer")
    triche("lecons", 3)
    triche("jauge", {"nom": "amour", "valeur": 85})
    triche("jauge", {"nom": "ventre", "valeur": 82})
    triche("jauge", {"nom": "sante", "valeur": 100})
    if a.petit:
        # Le dernier achat remplace le prix par « Réserve pleine ».
        for _ in range(9):
            r = c.request.post(url + "/__triche/rpc/buy_item", data={"p_item": "chat-sardines"})
            assert r.ok, r.text()
    pg.goto(url + "/Capy/")
    tuile = pg.locator("button[class*=_lesson_]")
    tuile.wait_for(timeout=60000)
    pg.wait_for_function("window.__scene?.animal()", timeout=60000)
    pg.wait_for_timeout(2200)
    assert pg.evaluate("fetes") == []  # Santé déjà pleine à l'ouverture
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
    controle("caresse", 1050)
    ordre = pg.evaluate("caresse")
    assert ordre == (["accord"] if a.calme else ["accord", "halo"]), ordre
    assert int(amour.get_attribute("aria-valuenow")) == 100
    if not a.calme:
        pg.wait_for_function("fetes.includes('Amour')")
        if a.captures:
            photo("satisfaction")
            amour.evaluate("""el => el.getAnimations({subtree:true}).filter(a => a instanceof CSSAnimation)
              .forEach(a => a.play())""")

    def actualise(jauge, valeur):
        triche("jauge", {"nom": jauge, "valeur": valeur})
        pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")

    actualise("sante", 89)
    pg.wait_for_function("""document.querySelector('[aria-label="Santé"]').getAttribute('aria-valuenow') === '89'""")
    actualise("sante", 100)
    pg.wait_for_function("""document.querySelector('[aria-label="Santé"]').getAttribute('aria-valuenow') === '100'""")
    if not a.calme:
        pg.wait_for_function("fetes.includes('Santé')")
    actualise("ventre", 100)
    pg.wait_for_function("""document.querySelector('[aria-label="Ventre"]').getAttribute('aria-valuenow') === '100'""")
    if not a.calme:
        pg.wait_for_function("fetes.includes('Ventre')")
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_timeout(1100)
    fetes = pg.evaluate("fetes")
    assert fetes == ([] if a.calme else ["Amour", "Santé", "Ventre"]), fetes
    print("OK jauges", fetes, flush=True)
    pg.locator("[class*=_coinsBtn_]").click()
    achat = pg.get_by_role("button", name=re.compile("^Acheter Sardines"))
    achat.wait_for()
    passage("accueil vers boutique", 1)
    # La ligne reste, le bouton d'achat disparaît quand la réserve est pleine.
    sardines = pg.locator("[class*=_foodCard_]").filter(has_text="Sardines")
    reserve = sardines.inner_text()
    achat.click()
    if not a.calme:
        pg.wait_for_function("() => effets.includes(770)")
    controle("boutique", 770)
    assert reserve != sardines.inner_text()
    if a.petit:
        assert "Réserve pleine" in sardines.inner_text()
        marge = sardines.evaluate("""el => el.lastElementChild.getBoundingClientRect().left
          - el.querySelector('[class*=_gain_]').getBoundingClientRect().right""")
        assert marge > 0, marge
        print("OK réserve pleine", marge, "px")
    pg.get_by_role("button", name="Retour", exact=True).click()
    tuile.wait_for()
    passage("boutique vers accueil", -1)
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
    ligne = pg.locator("button[class*=_ligne_]").nth(3)
    ligne.wait_for()
    passage("accueil vers carnet", 1)
    ligne.click()
    pg.wait_for_timeout(650)
    passage("carnet vers fiche", 1)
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
    if a.petit and not a.calme:
        # Faire défiler pendant que la page précédente est encore visible sous la fiche.
        positions = grammaire.evaluate("""async bouton => {
          const cadre = document.querySelector('[role=tabpanel]');
          cadre.style.maxHeight = '245px';
          bouton.click();
          await Promise.resolve();
          const liste = cadre.querySelector('[inert] ul'), fiche = cadre.querySelector('[class*=_grammaire_]');
          cadre.focus();
          cadre.dispatchEvent(new KeyboardEvent('keydown', {key:'PageDown', bubbles:true, cancelable:true}));
          return [liste?.scrollTop, fiche?.scrollTop, fiche?.scrollHeight, fiche?.clientHeight];
        }""")
        assert positions[0] == 0 and positions[1] > 0, positions
        print("OK défilement", positions)
    b.close()
