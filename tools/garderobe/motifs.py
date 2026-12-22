"""Tissus et trames de la garde-robe (PIL) -> design/garde-robe/motifs/*.png. Tous se raccordent sur les quatre bords.
h-* : trames en gris (creux noirs, reliefs blancs). Les autres : imprimés en couleur. Usage : python tools/garderobe/motifs.py"""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = Path(__file__).resolve().parents[2] / "design/garde-robe/motifs"
N, K = 512, 2          # taille finale, suréchantillonnage

def hexa(c): return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
def garde(nom, a): D.mkdir(parents=True, exist_ok=True); (a if isinstance(a, Image.Image) else Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255))).save(D / f"{nom}.png")

class Toile:
    """Dessin répété : chaque forme est posée neuf fois pour passer d'un bord à l'autre."""
    def __init__(s, fond, n=N): s.n = n * K; s.im = Image.new("RGB", (s.n, s.n), hexa(fond)); s.d = ImageDraw.Draw(s.im)
    def poly(s, pts, c):
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1): s.d.polygon([((x + dx) * s.n, (y + dy) * s.n) for x, y in pts], fill=hexa(c))
    def rond(s, x, y, r, c, ry=None, a=0): ry = ry or r; s.poly([(x + r * cos(t) * cos(a) - ry * sin(t) * sin(a), y + r * cos(t) * sin(a) + ry * sin(t) * cos(a)) for t in (tau * k / 40 for k in range(40))], c)
    def trait(s, pts, e, c):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** .5 or 1; nx, ny = -(y1 - y0) / L * e / 2, (x1 - x0) / L * e / 2
            s.poly([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], c); s.rond(x1, y1, e / 2, c); s.rond(x0, y0, e / 2, c)
    def fleur(s, x, y, r, c, coeur, n=5, a=0):
        for k in range(n): t = a + tau * k / n; s.rond(x + r * .58 * cos(t), y + r * .58 * sin(t), r * .46, c, r * .32, t)
        s.rond(x, y, r * .26, coeur)
    def fin(s, nom): garde(nom, s.im.resize((s.n // K, s.n // K), Image.LANCZOS))

# ---- trames
Y, X = np.mgrid[0:256, 0:256] / 256
def tricot():      # mailles en V, 4 par 4
    u, v = (X * 4) % 1, (Y * 4) % 1; g = np.zeros_like(X)
    for cx, s in ((.27, 1), (.73, -1)):
        for dv in (-1, 0, 1):
            dx, dy = u - cx, v - .5 - dv; a, b = dx * cos(.5 * s) + dy * sin(.5 * s), -dx * sin(.5 * s) + dy * cos(.5 * s)
            g = np.maximum(g, 1 - np.sqrt((a / .27) ** 2 + (b / .68) ** 2))
    return np.clip(g * 1.5, 0, 1) ** .7
garde("h-tricot", tricot())
a, b = np.abs(np.sin(X * 16 * pi)), np.abs(np.sin(Y * 16 * pi)); damier = (np.floor(X * 16) + np.floor(Y * 16)) % 2
garde("h-toile", np.where(damier > 0, a, b) ** .6)
p = (X * 6 + np.abs((Y * 6) % 1 - .5) * 1.1) % 1; garde("h-paille", (np.sin(p * pi) ** .5) * (.55 + .45 * np.sin(((Y * 6) % 1) * pi) ** .4))
garde("h-corde", np.sin(((X * 3 + Y * 3) % 1) * pi) ** .6)
w = (np.floor(Y * 8) % 2) * .5; garde("h-osier", (np.sin(((X * 4 + w) % 1) * pi) ** .5) * (np.sin(((Y * 8) % 1) * pi) ** .5))
garde("h-cote", np.sin(((X * 8) % 1) * pi) ** .7)

# ---- imprimés
R = Random(3)
t = Toile("f5cfcb")
for i, (x, y) in enumerate([(.15, .2), (.62, .12), (.4, .5), (.86, .46), (.14, .78), (.64, .82)]):
    for s in (-1, 1): t.trait([(x, y), (x + s * .03, y + .05), (x + s * .045, y + .1)], .008, "6d7a3c"); t.rond(x + s * .048, y + .135, .042, "b3202c"); t.rond(x + s * .048 - .012, y + .122, .01, "ef8a86")
    t.rond(x + .035, y - .01, .034, "7f9145", .014, .3)
t.fin("cerises")
t = Toile("fbf4e4"); pal = ["a99ad0", "e8b84c", "c9bbe2", "f0a9a0"]
for i in range(16):
    x, y = (i % 4 + .5 * (i // 4 % 2) + .2) / 4, (i // 4 + .5) / 4; t.trait([(x, y), (x + .02, y + .075)], .007, "8aa278"); t.rond(x + .035, y + .05, .024, "9db489", .01, .5); t.fleur(x, y, .05, pal[(i * 3 + i // 4) % 4], "f7dd7a", 5, i)
t.fin("fleurs")
def raies(nom, cs, vertical=False):
    tot = sum(l for _, l in cs); im = np.zeros((256, 256, 3)); q = 0
    for c, l in cs: im[int(256 * q / tot):int(256 * (q + l) / tot)] = np.array(hexa(c)) / 255; q += l
    garde(nom, im.transpose(1, 0, 2) if vertical else im)
raies("marin", [("22335f", 1), ("f5efe2", 1)]); raies("marin-fin", [("f5efe2", 5), ("27386a", 4)])
raies("cabine", [("4fb3b0", 1), ("f7efdc", 1)], True); raies("store", [("d8432f", 1), ("fbf3e4", 1)], True)
raies("andin-raies", [("c9285f", 5), ("f2b632", 2), ("1f8f93", 3), ("f4e8d0", 1), ("e0632d", 4), ("7a2c6d", 2), ("f2b632", 1), ("1f8f93", 2)])
raies("andin-doux", [("c8402f", 5), ("f4e3c0", 2), ("e7a92f", 3), ("4c8a57", 2), ("f4e3c0", 1), ("d9672f", 4), ("e7a92f", 1)])
raies("jambieres", [("c9285f", 3), ("1f8f93", 2), ("f2a62c", 2), ("c9285f", 2), ("e0632d", 2)])
def tartan(nom, base, lignes):
    n = 256; f = lambda: np.ones((n, 3)) * np.array(hexa(base)) / 255
    p = f()
    for a, l, c in lignes: p[int(a * n):int((a + l) * n)] = np.array(hexa(c)) / 255
    garde(nom, (p[None] + p[:, None]) / 2 * .97)
tartan("ecossais", "2f5a40", [(.0, .3, "a8452f"), (.12, .06, "f0e2c4"), (.55, .12, "e8d3ab"), (.8, .05, "a8452f")])
def chevrons():
    u = np.abs(((X * 4) % 1) - .5) * 2; g = ((Y * 16 + u * 3) % 1) < .5; a, b = np.array(hexa("7a5c42")) / 255, np.array(hexa("a98a68")) / 255
    return np.where(g[..., None], a, b)
garde("tweed", chevrons())
t = Toile("c0512f"); 
for x, y, a in [(.25, .25, .6), (.75, .75, 3.6), (.75, .2, 2.2), (.22, .74, 5)]:
    for r, c in ((1, "f3e2cc"), (.78, "c0512f"), (.55, "f0c79a"), (.3, "8c3320")):
        pts = []
        for k in range(40):
            q = tau * k / 40; l = .13 * r; px, py = l * cos(q) * (1 - .0), l * .62 * sin(q) * (1 + .5 * cos(q)); py += .06 * r * (px / .13) ** 2
            pts.append((x + px * cos(a) - py * sin(a), y + px * sin(a) + py * cos(a)))
        t.poly(pts, c)
    for k in range(9): q = tau * k / 9; t.rond(x + .175 * cos(q), y + .15 * sin(q), .009, "f3e2cc")
for k in range(24): t.rond(R.random(), R.random(), .008, "f3e2cc")
t.fin("bandana")
def andin(nom, fond, cs):
    t = Toile(fond); h = 0
    bandes = [(.06, 0), (.2, 1), (.05, 2), (.14, 3), (.05, 0), (.2, 4), (.06, 2), (.24, 5)]
    for l, k in bandes:
        c1, c2, c3 = cs[k % len(cs)], cs[(k + 2) % len(cs)], cs[(k + 3) % len(cs)]
        t.poly([(0, h), (1, h), (1, h + l), (0, h + l)], c1); m = h + l / 2
        if l > .1:
            for i in range(4):
                x = (i + .5) / 4; e = l * .42
                if k == 3: t.trait([(i / 4, h + l * .8), (i / 4 + .125, h + l * .2), (i / 4 + .25, h + l * .8)], .022, c2)
                else:
                    for q, c in ((1, c2), (.62, c3), (.28, c1)): t.poly([(x - .11 * q, m), (x, m - e * q), (x + .11 * q, m), (x, m + e * q)], c)
        h += l
    t.fin(nom)
andin("andin", "c9285f", ["c9285f", "f2b632", "1f8f93", "e0632d", "7a2c6d", "f4e8d0"]); andin("andin-chaud", "c8402f", ["c8402f", "f2b632", "2f7f86", "e0632d", "8c2f3f", "f4e8d0"])
t = Toile("1f2a55")
for k, (x, y) in enumerate([(.16, .2), (.6, .12), (.4, .5), (.86, .42), (.12, .72), (.64, .8), (.9, .9), (.36, .9)]):
    r = .055 if k % 2 else .035; n = 8 if k % 3 else 5; t.poly([(x + (r if i % 2 == 0 else r * .36) * sin(pi * i / n), y - (r if i % 2 == 0 else r * .36) * cos(pi * i / n)) for i in range(2 * n)], "e9bd58")
for k in range(26): t.rond(R.random(), R.random(), .006, "f4dd9a")
t.fin("etoiles")
def wax(nom, fond, a, b, c, d):
    t = Toile(fond)
    for i, (x, y) in enumerate([(.25, .25), (.75, .75)]):
        for q, col in ((.235, d), (.215, a), (.15, d), (.135, b), (.07, d), (.055, c)): t.rond(x, y, q, col)
        for k in range(16): z = tau * k / 16; t.rond(x + .182 * cos(z), y + .182 * sin(z), .02, c, .011, z)
        for k in range(8): z = tau * k / 8; t.rond(x + .1 * cos(z), y + .1 * sin(z), .02, d, .012, z)
    for x, y in ((.75, .25), (.25, .75)):
        for k in range(4): z = tau * k / 4 + pi / 4; t.rond(x + .1 * cos(z), y + .1 * sin(z), .12, c, .055, z); t.rond(x + .1 * cos(z), y + .1 * sin(z), .085, a, .03, z); t.trait([(x, y), (x + .19 * cos(z), y + .19 * sin(z))], .008, d)
        t.rond(x, y, .035, b)
    t.fin(nom)
wax("wax-rose", "e2761f", "c2246b", "e9b22c", "2f8a5b", "4a1838"); wax("wax-bleu", "1f3f96", "d9632b", "f0c98a", "2f62c4", "141c3a"); wax("wax-vert", "157a55", "e2761f", "c2246b", "f0b93a", "0d3f30")
t = Toile("1c2c5c")                                   # dés, broderies et petites choses
for x in (.25, .75):
    for y in (.25, .75): t.trait([(x - .12, y), (x, y - .12), (x + .12, y), (x, y + .12), (x - .12, y)], .02, "e0b04a"); t.rond(x, y, .03, "e0b04a")
t.fin("broderie")
t = Toile("dfe6f2"); 
for k in range(46): t.rond(R.random(), R.random(), .06, ["cdb9e6", "bcd2ee", "eef0f7", "d7c8ee"][k % 4], .05, k)
t.fin("nacre")
t = Toile("4fa6c4"); 
for pts in ([(.08, .2), (.2, .12), (.3, .2), (.26, .32), (.2, .42), (.22, .58), (.18, .74), (.13, .6), (.12, .42)], [(.42, .14), (.55, .1), (.74, .13), (.84, .24), (.72, .4), (.62, .36), (.6, .5), (.55, .68), (.49, .52), (.42, .4), (.46, .28)], [(.78, .6), (.9, .58), (.92, .7), (.8, .72)]):
    t.poly(pts, "e9c46a"); c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)); t.poly([(c[0] + (x - c[0]) * .6, c[1] + (y - c[1]) * .6) for x, y in pts], "d9693f" if pts[0][0] > .3 else "8fae52")
t.fin("globe")
t = Toile("aab6cb")
for x, y, r in ((.2, .3, .09), (.55, .18, .06), (.75, .5, .11), (.38, .66, .075), (.85, .85, .05), (.12, .8, .045), (.55, .85, .06), (.5, .42, .035)): t.rond(x, y, r, "8593ae"); t.rond(x + .008, y + .008, r * .82, "6c7b9a")
t.fin("lune")
t = Toile("a97f52")
for k in range(5): t.trait([(k / 5 + .1, 0), (k / 5 + .1, 1)], .012, "7e5733")
t.fin("lattes")
t = Toile("cfd8ea")                                   # tulle
t.fin("tulle")
q = Y[..., None] + .16 * np.sin(X * tau)[..., None]; c = [np.array(hexa(k)) / 255 for k in ("f4b63a", "ef8a35", "dc4a63")]   # mangue : du jaune (bas) au rose
garde("mangue", np.where(q > .5, c[1] + (c[0] - c[1]) * np.clip((q - .5) / .3, 0, 1), c[2] + (c[1] - c[2]) * np.clip((q - .12) / .38, 0, 1)))
c = [np.array(hexa(k)) / 255 for k in ("fbeeda", "f7c3a6", "f07f63")]                                              # petale : creme au pied, corail au bord
v = Y[..., None]; garde("petale", np.where(v > .22, c[1] + (c[0] - c[1]) * np.clip((v - .22) / .3, 0, 1), c[2] + (c[1] - c[2]) * np.clip(v / .22, 0, 1)))
print(len(list(D.glob("*.png"))), "motifs")
