# Les contrôles ne font jamais de bruit (Glady, 25/12/2026 : il travaille à côté). Playwright lance Chromium muet, mais pas WebKit,
# qui a un lecteur de voix ; ici, pour les deux, la page joue tout normalement (voix, bruitages, musique, durées), mais rien n'arrive au haut-parleur.
#   À écrire dans tout outil qui ouvre l'app : import silence
from playwright.sync_api import Browser

MUET = """(() => {
  const P = window.HTMLMediaElement?.prototype, joue = P?.play;
  if (joue) P.play = function () { this.muted = true; return joue.apply(this, arguments) };
  const A = window.AudioNode?.prototype, relie = A?.connect, sourds = new WeakMap();
  if (relie) A.connect = function (vers, ...reste) {
    if (!(vers instanceof AudioDestinationNode)) return relie.call(this, vers, ...reste);
    let g = sourds.get(vers);
    if (!g) { g = vers.context.createGain(); g.gain.value = 0; relie.call(g, vers); sourds.set(vers, g) }
    relie.call(this, g); return vers;
  };
})()"""


def _muet(nom):
    ouvre = getattr(Browser, nom)
    def f(self, *a, **k):
        r = ouvre(self, *a, **k); r.add_init_script(MUET); return r
    setattr(Browser, nom, f)


_muet("new_context"); _muet("new_page")
