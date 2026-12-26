# Avant de juger l'accueil : l'arrivée est finie (ni logo ni nuages, la scène n'est plus figée) et la vue ne bouge plus.
# Un délai fixe ne suffit pas : ordinateur chargé, il tombait sur l'écran de chargement ou sur une vue pas encore cadrée (fausses alertes du 26/12/2026).
def vue_posee(pg, ms=20000, vue=6000):
    pg.wait_for_function("!document.querySelector('.splash, .nuages')", timeout=ms)
    pg.evaluate("""async max => { const la = () => { const { x, y, z } = window.__scene.camera.position; return [x, y, z] }, fin = performance.now() + max; let avant = la(), calme = 0;
      while (performance.now() < fin && calme < 3) { await new Promise(r => setTimeout(r, 200)); const ici = la(); calme = ici.every((v, i) => Math.abs(v - avant[i]) < .03) ? calme + 1 : 0; avant = ici } }""", vue) # il se promène : la vue le suit, on n'attend pas plus
