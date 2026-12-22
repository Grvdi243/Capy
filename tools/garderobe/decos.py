"""Les 50 décos, d'après design/garde-robe/planche-*.jpg. Unité : 1 = la plus grande dimension, à peu près."""
from atelier import *
D = {}
def deco(look, nom, **k):
    def f(fn): D[f"{look}-{nom}"] = (fn, k); return fn
    return f
MIEL, MIEL2, SARCELLE, TOMATE, MOUTARDE, LAITON = "b86f38", "a35f2f", "2f7d80", "d2432f", "e0a031", "d9a441"
BRUN, BRUN2, BLANC, ROUGE, CORAIL, TURQ = "a5672f", "7e4a24", "f0e6d2", "cf3b2e", "f07f63", "4fb3b0"

def bouquet(at, r, n, c="fbf7ec", coeur="f0b93a", h=.22, feuilles=("5f9a45", "7ab053"), petale=12, s=.09):
    x, y, z = at
    for k in range(n):
        a = k * 2.4; q = r * math.sqrt((k + .5) / n); e = h * (1.05 - .55 * q / r) * (.85 + .3 * RND.random()); p = (x + q * 1.25 * cos(a), y + q * 1.25 * sin(a), z + e)
        tube([(x + q * .6 * cos(a), y + q * .6 * sin(a), z - .02), p], .007, uni("5f8f3f"), n=5, k=1)
        cc = c[k % len(c)] if isinstance(c, (list, tuple)) else c; fleur(p, s, uni(cc), uni(coeur), petale, (-38 - 30 * sin(a) * q / r, 0, 26 * cos(a)), ep=.12, large=1.25)
    for k in range(int(n * 1.5)): a = k * 2.4 + 1; q = r * (.5 + .6 * RND.random()); feuille((x + q * .6 * cos(a), y + q * .6 * sin(a), z + .01), h * 1.05, h * .34, uni(feuilles[k % 2]), (0, -48 + 34 * q / r, degs(a)), .3)
def herbes(at, n=7, h=.09, r=.03, c=("6f9f45", "5a8a3a")):
    for k in range(n): a = k * 2.4; tube([(at[0] + r * .4 * cos(a), at[1] + r * .4 * sin(a), at[2]), (at[0] + r * cos(a), at[1] + r * sin(a), at[2] + h * .6), (at[0] + r * 2 * cos(a), at[1] + r * 2 * sin(a), at[2] + h)], [.009, .008, .001], uni(c[k % 2]), n=5, k=2)
def poteau(at, h, r, m=None, fond=None):
    """Poteau de bois brut, bout scié plus clair."""
    m = m or bois(BRUN); x, y, z = at; tour([(r * 1.04, 0), (r, h * .3), (r * .97, h * .97), (r * .86, h)], m, 14, at=at, onde=lambda a, t: 1 + .05 * sin(a * 3 + z * 9)); tour([(r * .84, 0), (r * .8, .006), (0, .007)], bois("d9a868"), 14, at=(x, y, z + h - .003))
def rondin(a, b, r, m=None):
    barre(a, b, r, m or bois(BRUN), 16); A, B = V(a), V(b); d = (B - A).normalized(); q = [degs(x) for x in d.to_track_quat("Z", "Y").to_euler()]
    for p, s in ((A - d * .002, 1), (B + d * .002, 1)):
        with pose(p, q): tour([(r * .78, 0), (r * .78, .001), (0, .0015)], bois("d9a868"), 16); anneau(r * .45, r * .03, bois("b98048"), n=18, nn=5)
def coussin(at, dim, m, rot=(0, 0, 0), k=.35):
    """Coussin rebondi : une boîte gonflée."""
    w, d, h = (x / 2 for x in dim); e = lambda v: abs(v) ** k * (1 if v > 0 else -1)
    def f(u, v): a, b = tau * u, pi * v; return (w * e(cos(a)) * abs(sin(b)) ** k, d * e(sin(a)) * abs(sin(b)) ** k, -h * e(cos(b)) * (1 if True else 0) * (.55 + .45 * (1 - max(abs(cos(a) * sin(b)), abs(sin(a) * sin(b))) ** 6)))
    with pose(at, rot): drap(f, 40, 22, m, ep=0, fu=True, lisse=80)

# ================================================================ SALON
@deco("chat-blanc", "fauteuil")
def _():
    v, c = matiere("velours", SARCELLE), matiere("velours", "3a8d8f")
    coussin((0, .02, .3), (.74, .66, .2), v, k=.45); coussin((0, -.03, .43), (.62, .6, .16), c, k=.5); n = 9
    for k in range(n):
        a = radians(-24 + 228 * k / (n - 1)); h = .28 + .34 * sin(max(0, min(pi, a))) ** .8; x, y = .4 * cos(a), .02 + .34 * sin(a)
        with pose((x, y, .26), (0, 0, degs(a))): tube([(-.02, 0, -.04), (.02, 0, h * .5), (.09, 0, h + .06)], [.1, .135, .14, .07], v, n=18, k=5, plat=.5, normale=(1, 0, 0))
    for x, y in ((-.27, -.24), (.27, -.24), (-.24, .26), (.24, .26)): barre((x * 1.2, y * 1.2, 0), (x, y, .24), .022, bois(MIEL), r2=.036); barre((x * 1.2, y * 1.2, 0), (x * 1.16, y * 1.16, .05), .025, metal(LAITON))

@deco("chat-blanc", "coiffeuse")
def _():
    b, b2 = bois(MIEL), bois(MIEL2)
    boite((0, 0, .5), (.78, .42, .045), b, .015); boite((0, 0, .42), (.7, .36, .13), b, .01); boite((0, -.185, .42), (.38, .02, .1), laque(TOMATE, rough=.4), .008); boule((0, -.21, .42), .02, metal(LAITON))
    for s in (-1, 1):
        for y in (-.14, .14): tour([(.018, 0), (.026, .03), (.022, .08), (.034, .2), (.026, .26), (.034, .3), (.034, .38)], b, 16, at=(s * .31, y, 0), doux=2)
        tube([(s * .3, .1, .52), (s * .33, .1, .62), (s * .27, .1, .74), (s * .3, .1, .86), (s * .25, .1, .9)], [.035, .026, .024, .028, .018], b, n=10); boule((s * .27, .1, .8), .028, metal(LAITON))
    with pose((0, .08, .83), (8, 0, 0)): anneau(.215, .03, b, rot=(90, 0, 0), s=1, n=40); boule((0, 0, 0), (.21, .012, .21), metal("dfe8ec", rough=.05), n=28)
    boite((.2, .06, .55), (.2, .12, .055), b2, .01)
    for k, c in enumerate(("d2432f", "e9b9a8", "e0a031")): barre((.14 + .05 * k, .05, .57), (.14 + .05 * k, .05, .64), .014, metal(LAITON)); barre((.14 + .05 * k, .05, .63), (.14 + .05 * k, .05, .67), .011, laque(c))
    with pose((-.18, -.04, .53), (0, 0, 20)): boite((0, 0, 0), (.17, .018, .012), bois("cf9a5c"), .004); [boite((-.07 + k * .02, -.016, 0), (.007, .03, .008), bois("cf9a5c"), .002) for k in range(8)]

def abat_jour(m, frange, z=0, r1=.24, r2=.14, h=.24):
    f = lambda u, v: ((r1 + (r2 - r1) * v ** .75) * (1 + .012 * abs(sin(u * 8 * pi))) * cos(tau * u), (r1 + (r2 - r1) * v ** .75) * (1 + .012 * abs(sin(u * 8 * pi))) * sin(tau * u), z + h * v)
    drap(f, 48, 10, m, ep=.008, fu=True); anneau(r1, .012, frange, at=(0, 0, z), n=48, nn=7); anneau(r2, .01, frange, at=(0, 0, z + h), n=36, nn=7)
@deco("chat-blanc", "lampadaire")
def _():
    b, o, t = bois(MIEL), metal(LAITON), matiere("laine", TOMATE)
    tour([(0, 0), (.17, 0), (.18, .02), (.17, .045), (.08, .06), (.05, .09)], b, 32); tour([(.03, .08), (.045, .12), (.025, .16)], o, 20, doux=2); tour([(.026, .15), (.042, .3), (.028, .42), (.022, .62)], b, 20, doux=3); tour([(.022, .6), (.04, .63), (.022, .67), (.014, .8)], o, 20, doux=2)
    boule((0, 0, .8), .05, lueur("ffe9b8", 1.5)); abat_jour(matiere("toile", MOUTARDE, rep=(22, 6)), t, .7)
    for k in range(24): a = tau * k / 24; gland((.24 * cos(a), .24 * sin(a), .69), .012, .035, t, brins=4)
    tour([(.012, .93), (.03, .95), (.012, .97), (0, .99)], o, 14, doux=1); tube([(.1, -.04, .72), (.1, -.04, .56)], .003, o, n=5, k=1); boule((.1, -.04, .55), .012, o)

@deco("chat-blanc", "cactus")
def _():
    v = "3b8a70"; m = corde(v, rep=(1, 1)); tour([(0, 0), (.24, 0), (.26, .02), (.26, .05), (.24, .07), (0, .07)], bois(MIEL), 36)
    def bobine(pts, r, tours):
        C = courbe(pts, 10); tube(C, r * .97, uni(ton(v, .7)), n=16, k=0); n = tours * 14; L = [0]
        for a, b in zip(C, C[1:]): L.append(L[-1] + (b - a).length)
        P = []
        for i in range(n + 1):
            q = i / n * L[-1]; j = min(len(C) - 2, max(k for k in range(len(L)) if L[k] <= q)); f = (q - L[j]) / (L[j + 1] - L[j]); T = (C[min(j + 2, len(C) - 1)] - C[max(0, j - 1)]).normalized(); e = V((0, 1, 0)); w = T.cross(e).normalized(); a = i * tau / 14
            bout = min(1, (min(q, L[-1] - q) + .015) / (r * .8)) ** .5; P.append(C[j].lerp(C[j + 1], f) + (w * cos(a) + e * sin(a)) * r * (.35 + .65 * bout if q > L[-1] / 2 else 1))
        tube(P, L[-1] / tours * .54, m, n=6, k=0, uv=(1, tours * 9))
    bobine([(0, 0, .06), (0, 0, .5), (0, 0, .86)], .11, 24); bobine([(.08, 0, .42), (.2, 0, .43), (.255, 0, .5), (.26, 0, .7)], .07, 14); bobine([(-.08, 0, .32), (-.2, 0, .33), (-.255, 0, .4), (-.26, 0, .58)], .07, 14)
    for k in range(9): boule((.045 * cos(k * .7), .045 * sin(k * .7), .9), (.03, .018, .055), matiere("velours", TOMATE), (0, 38, degs(k * .7)), n=10)
    boule((0, 0, .9), .025, matiere("laine", "f2b84a"), n=10)

@deco("chat-blanc", "baldaquin")
def _():
    b, v, s = bois(MIEL), matiere("toile", MOUTARDE, rep=(8, 12)), matiere("velours", SARCELLE); W, L, H = .4, .29, .8
    boite((0, 0, .16), (2 * W, 2 * L, .1), b, .02); coussin((0, 0, .25), (2 * W - .06, 2 * L - .05, .13), matiere("velours", "f1e6d3"), k=.3); coussin((.24, .02, .34), (.2, .36, .1), matiere("velours", "fbf4e8"), k=.4)
    for x in (-W, W):
        for y in (-L, L): tour([(.022, 0), (.034, .02), (.026, .06), (.036, .16), (.026, .3), (.03, .5), (.024, .7), (.03, H)], b, 16, at=(x, y, 0), doux=2); boule((x, y, H + .035), .036, b)
        P = [(-L, .1), (L, .1), (L, .3)] + [(L * cos(pi * k / 10), .3 + .09 * sin(pi * k / 10) * (1 if x > 0 else .35)) for k in range(1, 10)] + [(-L, .3)]
        with pose((x, 0, 0), (0, 0, 90)): plaque(P, .03, b, r=.008)
        boite((x, 0, H - .01), (.035, 2 * L, .05), b, .01)
    for y in (-L, L):
        A = [(-W, H - .03)] + [(W * (-1 + 2 * k / 14), H + .085 * sin(pi * k / 14)) for k in range(15)] + [(W, H - .03)] + [(W * (1 - 2 * k / 14), H - .03 + .075 * sin(pi * k / 14)) for k in range(1, 14)]
        plaque(A[::-1] if False else A[::-1], .035, b, at=(0, y, 0), r=.006)
    drap(lambda u, v_: (-W + 2 * W * u, -L + 2 * L * v_, H + .02 + .085 * sin(pi * u)), 15, 4, b, ep=.012)
    for x in (-1, 1):
        for y in (-1, 1):
            f = lambda u, t, x=x, y=y: (x * (W - .02 - (u * .22) * (1 - .82 * math.exp(-((t - .5) / .16) ** 2))), y * (L + .005) + .012 * sin(u * 5 * tau), H - .02 - .56 * t)
            drap(f, 34, 16, v, ep=.006); boite((x * (W - .035), y * (L + .004), .5 * (2 * H - .6)), (.07, .045, .035), s, .012)

@deco("chat-gris", "fauteuil-club")
def _():
    c, c2 = matiere("cuir", "b0672f", e=.6), matiere("cuir", "9c5827", e=.6)
    coussin((0, .02, .2), (.86, .74, .24), c, k=.3); coussin((0, -.06, .35), (.54, .62, .17), c, k=.35); coussin((0, .27, .55), (.66, .22, .62), c, (-8, 0, 0), k=.42)
    for s in (-1, 1):
        coussin((s * .36, -.02, .33), (.2, .74, .4), c, k=.32); barre((s * .37, -.38, .52), (s * .37, .3, .52), .115, c, 24); tour([(.108, 0), (.09, .012), (0, .016)], c2, 24, at=(s * .37, -.382, .52), rot=(90, 0, 0))
        for k in range(12): a = tau * k / 12; boule((s * .37 + .1 * cos(a), -.392, .52 + .1 * sin(a)), .009, metal(LAITON), n=8)
        for y in (-.27, .27): barre((s * .33, y, 0), (s * .33, y, .1), .032, bois("7a4524"), r2=.045)
    with pose((.02, .1, .56), (-14, 8, 0)): coussin((0, 0, 0), (.34, .12, .32), matiere("velours", SARCELLE), k=.4); boule((0, -.052, 0), .02, matiere("velours", TOMATE))
@deco("chat-gris", "gramophone")
def _():
    b, o = bois("9c5a2c"), metal(LAITON)
    boite((0, 0, .05), (.56, .5, .06), b, .02); boite((0, 0, .17), (.48, .42, .2), b, .012); boite((0, 0, .285), (.54, .48, .04), b, .015)
    for x in (-1, 1): boite((x * .115, -.215, .17), (.19, .012, .14), bois("b5713c"), .006)
    boule((0, -.225, .17), (.045, .012, .028), o); tour([(0, 0), (.19, 0), (.19, .012), (.06, .014), (0, .014)], laque("26232a", rough=.3), 40, at=(-.02, -.02, .305)); tour([(0, 0), (.055, 0), (.055, .002), (0, .002)], laque(TOMATE), 24, at=(-.02, -.02, .32))
    for q in (.09, .13, .165): anneau(q, .0025, laque("45404c"), at=(-.02, -.02, .319), n=40, nn=4)
    tube([(.18, .16, .3), (.18, .17, .46), (.1, .13, .56), (.0, .1, .55)], [.028, .024, .02, .03], o, n=12); tube([(.0, .1, .55), (.02, 0, .45), (.05, -.02, .35)], .014, o, n=8); tube([(.27, .05, .2), (.36, .05, .2), (.36, .05, .12), (.42, .05, .12)], .012, o, n=7, k=3); boule((.44, .05, .12), (.035, .018, .018), bois(MIEL2))
    with pose((.02, .11, .54), (62, 0, -24)):
        pr = [(.03, 0), (.05, .1), (.09, .2), (.17, .3), (.3, .36), (.33, .355)]; tour(pr, laque("e0aa45", rough=.3), 40, doux=3, onde=lambda a, t: 1 + .055 * t * t * abs(cos(a * 4)), dedans=True); tour([(r + .006, z - .004) for r, z in pr], metal("c48f36"), 40, doux=3, onde=lambda a, t: 1 + .055 * t * t * abs(cos(a * 4)), lisse=70) if False else tour([(.036, 0), (.056, .098), (.096, .196), (.176, .294), (.306, .352), (.335, .352)], metal("c48f36"), 40, doux=3, onde=lambda a, t: 1 + .055 * t * t * abs(cos(a * 4)), dedans=False)
@deco("chat-gris", "horloge")
def _():
    b, b2, t = bois(MIEL), bois(MIEL2), laque(SARCELLE, rough=.45)
    boite((0, 0, .04), (.38, .26, .08), b2, .015); boite((0, 0, .14), (.33, .22, .14), b, .01); boite((0, 0, .44), (.26, .18, .5), b, .01); boite((0, -.09, .43), (.2, .012, .42), t, .006); boite((0, -.098, .45), (.11, .01, .3), laque("173d40", rough=.15), .03); boite((0, 0, .7), (.34, .22, .035), b2, .012); boite((0, 0, .83), (.3, .2, .24), b, .01)
    A = [(-.18, 0)] + [(.18 * -cos(pi * k / 16), .085 * sin(pi * k / 16)) for k in range(1, 16)] + [(.18, 0)]; plaque(A[::-1], .24, b2, at=(0, 0, .945), r=.012); boite((0, 0, .945), (.37, .24, .03), b2, .01)
    with pose((0, -.102, .84), (90, 0, 0)): tour([(.112, 0), (.118, .008), (.1, .014)], metal(LAITON), 40, bouchons=False); tour([(.1, 0), (.1, .009), (0, .01)], laque("f6ecd6"), 40); [boite((.082 * cos(tau * k / 12), .082 * sin(tau * k / 12), .011), (.018, .006, .004), uni("3a2a20"), .001, (0, 0, 30 * k)) for k in range(12)]; [boite((.5 * l * cos(a), .5 * l * sin(a), .014), (l, .009, .004), uni("3a2a20"), .002, (0, 0, degs(a))) for l, a in ((.055, 2.3), (.078, .6))]; boule((0, 0, .015), .01, metal(LAITON))
    barre((0, -.107, .58), (0, -.107, .38), .005, metal(LAITON), 6); boule((0, -.108, .36), (.034, .008, .034), metal(LAITON)); [barre((s * .035, -.106, .58), (s * .035, -.106, .46 - .04 * s), .009, metal(LAITON), 8) for s in (-1, 1)]; boule((.075, -.1, .44), .009, metal(LAITON))
    for s in (-1, 1): boite((s * .15, -.09, .035), (.07, .07, .07), b2, .015)
@deco("chat-gris", "globe")
def _():
    b, o = bois(MIEL), metal(LAITON)
    tour([(0, 0), (.22, 0), (.23, .02), (.2, .045), (.1, .06), (.05, .1), (.07, .14), (.035, .18), (.05, .23), (.02, .25)], b, 32, doux=2)
    with pose((0, 0, .58), (0, 23, 0)): boule((0, 0, 0), .3, motif("globe", (2, 1), relief=.2, rough=.4), n=40); [boule((0, 0, s * .31), .022, o) for s in (-1, 1)]; tube([(.335 * sin(a), 0, .335 * cos(a)) for a in (pi * k / 24 for k in range(25))], .016, o, n=8, k=1, plat=.55, normale=(0, 1, 0))
    tube([(.0, 0, .24), (.02, 0, .25), (.02, 0, .255)], .03, o, n=8)
@deco("chat-gris", "tonneau")
def _():
    b, c = bois(MIEL), corde("d3b582", rep=(1, 1)); a0 = radians(-90)
    for z in (0, .82): tour([(0, z), (.4, z), (.42, z + .025), (.42, z + .065), (.4, z + .09), (0, z + .09)], b, 48)
    n = 21; trou = lambda a, z: ((((a - a0 + pi) % tau) - pi) * .4 / .2) ** 2 + ((z - .43) / .22) ** 2 < 1
    tour([(.355, .09), (.355, .82)], uni("9a7450"), 48, dedans=True)
    for k in range(n):
        z = .107 + k * .0345; ang = [tau * i / 72 for i in range(73)]; segs, cur = [], []
        for a in [a0 + pi + x for x in ang]:
            if trou(a, z):
                if len(cur) > 1: segs.append(cur)
                cur = []
            else: cur.append((.38 * cos(a), .38 * sin(a), z))
        if len(cur) > 1: segs.append(cur)
        for sg in segs: tube(sg, .0195, c, n=6, k=0, uv=(1, len(sg)), bouts=True)
    tube([(.395 * cos(a0 + .5 * cos(t)), .395 * sin(a0 + .5 * cos(t)), .43 + .22 * sin(t)) for t in (tau * k / 28 for k in range(28))], .024, c, n=8, k=2, ferme=True, uv=(1, 40)); coussin((0, 0, .24), (.68, .68, .2), matiere("velours", MOUTARDE), k=.8)
    for k in range(12): anneau(.03 + .031 * k, .0165, c, at=(0, 0, .915), n=44, nn=6, uv=(1, 6 + 6 * k))

# ================================================================ PRAIRIE
@deco("renard-vanille", "balancoire")
def _():
    bl, b, c = bois(BLANC), bois(BRUN), corde("cda872", rep=(1, 1))
    for s in (-1, 1):
        for y in (-1, 1): barre((s * .5, y * .24, 0), (s * .41, y * .035, .86), .032, bl, 10)
        barre((s * .475, -.17, .24), (s * .475, .17, .24), .024, bl, 10); tube([(s * .2, -.02, .84), (s * .22, -.02, .5), (s * .24, -.1, .27)], .011, c, n=6, uv=(1, 30)); tube([(s * .2, .03, .84), (s * .23, .1, .5), (s * .24, .12, .42)], .011, c, n=6, uv=(1, 24))
    tube([(-.52, 0, .83), (-.25, 0, .93), (0, 0, .96), (.25, 0, .93), (.52, 0, .83)], .042, b, n=12)
    for k in range(4): boite((0, -.1 + k * .062, .25), (.52, .055, .024), b, .008)
    for k in range(7): x = -.21 + k * .07; boite((x, .13, .37 + .02 * cos(x * 6)), (.036, .018, .22), bl, .007)
    boite((0, .13, .49), (.5, .026, .04), bl, .01); [(boite((s * .25, -.01, .37), (.03, .26, .028), bl, .008), boite((s * .25, -.11, .31), (.026, .026, .11), bl, .006)) for s in (-1, 1)]
    for s in (-1, 1):
        V_ = [(s * (.5 - .09 * t) + .045 * cos(t * 22), -.24 + .205 * t + .045 * sin(t * 22) - .02, .03 + .86 * t) for t in (k / 24 for k in range(25))]; tube(V_, .009, uni("5a8a3a"), n=5, k=2)
        for k, p in enumerate(V_[1::2]): feuille(p, .1, .055, uni(["5f9a45", "7ab053"][k % 2]), (0, -20, k * 80), .2); (fleur((p[0], p[1] - .03, p[2]), .05, uni([ROUGE, "fbf7ec", CORAIL][k % 3]), uni("f0b93a"), 5) if k % 2 == 0 else None)
    for k in range(9): x = -.4 + k * .1; z = .97 - .55 * x * x; feuille((x, -.03, z), .1, .055, uni(["5f9a45", "7ab053"][k % 2]), (0, -30, k * 70), .2); (fleur((x, -.06, z), .055, uni([ROUGE, "fbf7ec", CORAIL][k % 3]), uni("f0b93a"), 5) if k % 2 else None)
@deco("renard-vanille", "brouette")
def _():
    b, r = bois(BRUN), laque(ROUGE, rough=.45)
    with pose(rot=(0, 0, 24)):
        f = lambda u, v: (lambda a, k: ((.3 * k) * abs(cos(a)) ** .5 * (1 if cos(a) > 0 else -1) - .06 * v, (.2 * k) * abs(sin(a)) ** .5 * (1 if sin(a) > 0 else -1), .26 + .22 * v))(tau * u, .72 + .28 * v); drap(f, 40, 8, r, ep=.018, fu=True); boite((0, 0, .265), (.44, .28, .02), r, .01); boule((-.05, 0, .42), (.25, .165, .04), uni("5d3c22"))
        for s in (-1, 1): barre((-.44, s * .06, .15), (.5, s * .2, .33), .021, b); barre((.4, s * .185, .31), (.52, s * .204, .335), .027, b); barre((.17, s * .15, .26), (.2, s * .17, 0), .02, b)
        with pose((-.43, 0, .14), (90, 0, 0)): tour([(.1, -.025), (.135, -.028), (.14, 0), (.135, .028), (.1, .025)], b, 32); anneau(.105, .014, r, n=30, nn=6); [barre((-.1 * cos(a), -.1 * sin(a), 0), (.1 * cos(a), .1 * sin(a), 0), .012, b, 7) for a in (0, pi / 3, 2 * pi / 3)]; boule((0, 0, 0), (.03, .03, .05), r)
        barre((-.43, -.075, .14), (-.43, .075, .14), .012, metal("8f8a82")); bouquet((-.05, 0, .44), .2, 17, ["fbf7ec", "fbf7ec", "f4c945"], h=.2, s=.075, petale=10)
@deco("renard-vanille", "lit-souche")
def _():
    e = lambda a, t: 1 + .04 * sin(a * 9 + 1) + .025 * sin(a * 17) + .16 * (1 - t) ** 4 * (.5 + .5 * sin(a * 6))
    haut = lambda a: .4 - .15 * max(0, cos(a + pi / 2)) ** 3 + .02 * sin(a * 7); b, cl = matiere("bois", BRUN2, e=.9, relief=2), bois("d0a06a")
    f = lambda u, v: (lambda a, R: (R * cos(a), R * .84 * sin(a), haut(a) * v))(tau * u, .48 * e(tau * u, v)); drap(f, 72, 9, b, ep=0, fu=True); drap(lambda u, v: (lambda a, R: (R * cos(a), R * .84 * sin(a), haut(a) + .012 * sin(pi * v)))(tau * u, (.48 * e(tau * u, 1)) * (1 - .17 * v)), 72, 4, cl, ep=0, fu=True); drap(lambda u, v: (lambda a, R: (R * cos(a), R * .84 * sin(a), haut(a) - (haut(a) - .1) * v))(tau * u, .48 * e(tau * u, 1) * .83), 72, 5, cl, ep=0, fu=True, lisse=80)
    PIECES[-1].data.flip_normals(); boule((0, 0, .17), (.4, .335, .085), matiere("velours", "f1e6d3"), n=30, onde=lambda a, t: 1 + .035 * abs(cos(a * 4)) * sin(pi * t)); boule((0, 0, .255), (.02, .02, .008), uni("d8c8ac"))
    for k in range(7): a = k * .9 + .4; R = .5 * e(a, .7); boule((R * cos(a), R * .84 * sin(a), haut(a) * (.35 + .5 * RND.random())), (.09, .05, .07), matiere("laine", "7da043"), (0, 0, degs(a) + 90), n=12)
    for a, s in ((-2.3, .07), (-.75, .075), (-2.0, .055), (-.45, .05)): x, y = .6 * cos(a), .5 * sin(a); herbes((x, y, 0), 7, .12); tube([(x, y, 0), (x, y - .02, .15)], .006, uni("5f8f3f"), n=5, k=1); fleur((x, y - .03, .16), s, uni("fbf7ec"), uni("f0b93a"), 9, (-25, 0, 0), ep=.12, large=1.2)
@deco("renard-vanille", "carillon")
def _():
    b, c = bois(BRUN), corde("d9bd88", rep=(1, 1)); poteau((-.14, 0, 0), .98, .045); barre((-.2, 0, .88), (.3, 0, .88), .032, b); barre((-.12, 0, .7), (.06, 0, .86), .024, b); tour([(.12, 0), (.1, .02), (.05, .045)], matiere("laine", "8a6a44"), 20, at=(-.14, 0, 0)); [herbes((-.14 + .08 * cos(a), .08 * sin(a), .01), 6, .1) for a in (3.4, 4.4, 5.6, .4)]
    with pose((.22, 0, .8)):
        tube([(0, 0, .06), (0, 0, 0)], .006, c, n=5, k=1); anneau(.085, .012, b, at=(0, 0, -.03), n=28); [tube([(0, 0, 0), (.085 * cos(a), .085 * sin(a), -.03)], .004, c, n=4, k=1) for a in (0, 2.1, 4.2)]
        for k in range(6):
            a = tau * k / 6; x, y, L = .085 * cos(a), .085 * sin(a), .26 + .07 * (k % 3); tube([(x, y, -.03), (x, y, -.03 - L)], .004, c, n=4, k=1)
            for j in range(3 + k % 2): z = -.09 - j * .075; ([boule((x, y, z), (.028, .012, .026), laque(["f3dfc9", "efb9a2", "fbf4e8"][(k + j) % 3], rough=.4), (0, 20 * j, 40 * k), n=10), barre((x - .02, y, z), (x + .02, y, z), .012, bois("cf9a5c"), 8)][0:1] if (j + k) % 3 else barre((x, y, z - .025), (x, y, z + .025), .011, bois("cf9a5c"), 8))
            with pose((x, y, -.05 - L), (0, 0, 60 * k)): [boule((.012 * j, 0, -.012), (.013, .012, .032), laque("f3dfc9", rough=.4), (0, 14 * j, 0), n=8) for j in (-2, -1, 0, 1, 2)]
@deco("renard-vanille", "ruche")
def _():
    p, bl = corde("deaf57", rep=(1, 1)), bois(BLANC); n = 11
    with pose((0, 0, .4)):
        tour([(.27, 0), (.285, .1), (.27, .22), (.2, .36), (.09, .45), (0, .47)], uni("b98836"), 40, doux=2)
        for k in range(n): t = k / (n - 1); z = .03 + .44 * t; r = .285 * math.sqrt(max(.03, 1 - ((z - .08) / .42) ** 2)) if z > .08 else .28; anneau(r, .03, p, at=(0, 0, z), n=48, nn=8, uv=(1, 60))
        tube([(-.05, 0, .47), (-.04, 0, .53), (.04, 0, .53), (.05, 0, .47)], .014, p, n=7, uv=(1, 10)); boule((0, -.29, .13), (.075, .035, .09), uni("2e1e12")); tube([(.08 * cos(a), -.305, .13 + .095 * sin(a)) for a in (tau * k / 16 for k in range(16))], .016, p, n=7, k=2, ferme=True, uv=(1, 24))
    tour([(0, .34), (.33, .34), (.35, .355), (.35, .385), (.33, .4), (0, .4)], bois(BRUN), 40)
    for a in (45, 135, 225, 315): c, s = cos(radians(a)), sin(radians(a)); barre((c * .33, s * .33, 0), (c * .23, s * .23, .35), .032, bl, 10)
    for a in (0, 90): c, s = cos(radians(a)), sin(radians(a)); [barre((-.2 * c + s * q, -.2 * s + c * q, .16), (.2 * c + s * q, .2 * s + c * q, .16), .02, bl, 8) for q in (-.2, .2)]

@deco("renard-roux", "tente")
def _():
    t, r, b = matiere("toile", "f3e6cb", rep=(20, 20)), matiere("toile", ROUGE, rep=(16, 4)), bois(BRUN2); W, L, H = .42, .46, .62
    with pose(rot=(0, 0, 16)):
        for s in (-1, 1):
            drap(lambda u, v, s=s: (s * W * (1 - v) - s * .03 * sin(pi * v), -L + 2 * L * u, .01 + H * v - .03 * sin(pi * u) * v), 12, 8, t, ep=.012); boite((s * W, 0, .025), (.03, 2 * L, .05), r, .012); [drap(lambda u, v, s=s, y=y: (s * (W + .006) * (1 - v), y + .03 * (u - .5), .012 + H * v + .004), 2, 6, r, ep=.018) for y in (-L, L)]
            for y in (-L, L): barre((s * (W + .02), y, 0), (-s * .05, y, H + .075), .014, b, 8); tube([(s * W, y, .06), (s * (W + .14), y * 1.12, .02)], .005, corde("d9bd88"), n=5, k=1); barre((s * (W + .15), y * 1.13, 0), (s * (W + .13), y * 1.11, .06), .012, b, 7)
            drap(lambda u, v, s=s: (s * (W * (1 - v) * (.98 - .5 * u * sin(pi * min(1, v * .9 + .1)) ** .6)), -L - .008 - .035 * sin(u * 3 * pi) * (1 - v), .012 + (H - .04) * v), 14, 10, t, ep=.01); boite((s * W * .66, -L - .015, .21), (.09, .05, .03), r, .012, (0, s * 34, 0))
        barre((0, -L - .02, H + .02), (0, L + .02, H + .02), .014, b, 8); plaque([(-W, .01), (W, .01), (0, H)], .01, t, at=(0, L - .01, 0), r=.002); boite((0, 0, .012), (2 * W, 2 * L, .02), matiere("toile", "b5523b", rep=(12, 12)), .008); coussin((.05, .1, .07), (.42, .5, .1), matiere("velours", ROUGE), k=.4)
@deco("renard-roux", "feu")
def _():
    for k in range(12): a = tau * k / 12; r = .085 + .02 * ((k * 7) % 5) / 5; boule((.4 * cos(a), .4 * sin(a), .05), (r * 1.1, r * .95, r * .8), matiere("pierre", ["8f8f96", "a5a09c", "7c7f88"][k % 3]), (0, 0, degs(a)), n=14, onde=lambda b, t, k=k: 1 + .06 * sin(b * 3 + k))
    tour([(0, .015), (.34, .012), (.36, 0)], uni("4a3a32"), 30)
    for k in range(6): a = tau * k / 6 + .3; rondin((.3 * cos(a), .3 * sin(a), .05), (.05 * cos(a + .5), .05 * sin(a + .5), .24), .043, bois(BRUN2))
    fl = lambda at, h, r, c, e, p=0: tour([(r * .5, 0), (r, h * .2), (r * .85, h * .42), (r * .4, h * .72), (r * .12, h * .92), (0, h)], lueur(c, e), 14, at=at, doux=3, onde=lambda a, t: 1 + .22 * sin(a * 3 + p + t * 5) * t, lisse=80)
    for k in range(6): a = tau * k / 6; fl((.12 * cos(a), .12 * sin(a), .1), .36 + .1 * (k % 3), .1, ["f0572a", "f5792c"][k % 2], .75, k)
    for k in range(4): a = tau * k / 4 + .5; fl((.07 * cos(a), .07 * sin(a) - .02, .12), .42 - .05 * (k % 2), .085, "fba02f", .9, k * 2)
    fl((0, -.03, .12), .66, .13, "f5792c", .8); fl((.0, -.09, .12), .36, .085, "ffd257", 1.1, 1); [fl(p, .06, .018, "f5792c", .8) for p in ((.1, 0, .78), (-.12, -.03, .66))]
@deco("renard-roux", "puits", tris=18000)
def _():
    b, bl, r = bois(BRUN), bois(BLANC), laque("d2422f", rough=.55); c = corde("d9bd88", rep=(1, 1))
    tour([(.27, 0), (.27, .38)], uni("6d6a6c"), 36); tour([(.22, .4), (.22, .1)], uni("3a3a40"), 36, dedans=True); tour([(0, .18), (.22, .18)], laque("4f9fb0", rough=.08), 30, dedans=True); PIECES[-1].data.flip_normals() if PIECES[-1].data.polygons[0].normal.z < 0 else None
    for i in range(5):
        n = 13
        for k in range(n): a = tau * (k + .5 * (i % 2)) / n + .02 * RND.random(); boite((.28 * cos(a), .28 * sin(a), .045 + i * .08), (.075, .125, .068), matiere("pierre", ["9a9a9f", "85868d", "aba7a4", "919399"][(k * 3 + i) % 4]), .022, (0, 0, degs(a)))
    for k in range(12): a = tau * k / 12; boite((.265 * cos(a), .265 * sin(a), .43), (.13, .135, .05), matiere("pierre", ["a9a7a7", "95969c"][k % 2]), .018, (0, 0, degs(a)))
    for s in (-1, 1): barre((s * .27, 0, .4), (s * .27, 0, .8), .028, b); barre((s * .27, 0, .58), (s * .2, 0, .64), .018, b) if False else None
    barre((-.36, 0, .62), (.33, 0, .62), .02, b); barre((-.12, 0, .62), (.12, 0, .62), .045, c, 14); tube([(-.36, 0, .62), (-.36, 0, .54), (-.43, 0, .54)], .012, b, n=7, k=2); tube([(.02, -.045, .62), (.02, -.05, .53)], .008, c, n=5, k=1)
    with pose((.02, -.05, .42)): tour([(.05, 0), (.066, .1), (.055, .1), (.045, .02)], b, 20); [anneau(q, .005, metal("8f8a82"), at=(0, 0, z), n=22, nn=5) for q, z in ((.054, .02), (.064, .08))]; tube([(-.062, 0, .09), (0, 0, .15), (.062, 0, .09)], .005, metal("8f8a82"), n=5)
    for s in (-1, 1):
        with pose((0, 0, 1.0), (s * -38, 0, 0)):
            boite((0, s * .2, -.012), (.74, .4, .02), b, .006)
            for i in range(5):
                for k in range(8): boite((-.33 + .094 * k + .047 * (i % 2) - .02, s * (.355 - i * .075), .012 + .006 * i), (.09, .1, .022), laque(["d2422f", "c23a2a", "dd5540"][(k + i) % 3], rough=.55), .01, (s * -5, 0, 0), seg=3)
            for x in (-1, 1): boite((x * .385, s * .2, .004), (.035, .42, .06), bl, .01)
    barre((-.4, 0, 1.01), (.4, 0, 1.01), .03, r); [barre((s * .27, y, .72), (s * .27, 0, .95), .02, b) for s in (-1, 1) for y in (-.16, .16)]
@deco("renard-roux", "panneau")
def _():
    poteau((0, .03, 0), .98, .045); tour([(.13, 0), (.12, .02), (.05, .05)], bois(BRUN2), 18)
    for z, s, m, a in ((.82, 1, bois(BRUN), 3), (.6, -1, bois("e6dcc6"), -2), (.38, 1, bois(BRUN), -3), ):
        P = [(-.27, -.07), (.2, -.075), (.33, 0), (.2, .075), (-.27, .07), (-.25, 0)]; P = P if s > 0 else [(-x, y) for x, y in P][::-1]
        with pose((s * .02, -.03, z), (0, a, 0)): plaque(P, .04, m, r=.01); [boule((x, -.022, 0), (.013, .008, .013), metal("8f8a82"), n=8) for x in (-.05, .05)]
@deco("renard-roux", "banc")
def _():
    L, R = .5, .15; n = 13; c = [(R * 1.1 * cos(pi + pi * k / n), R * sin(pi + pi * k / n)) for k in range(n + 1)]
    with pose((0, 0, .32), (0, 0, 90)): plaque(c, 2 * L, matiere("bois", BRUN2, e=.8, relief=1.6), r=.012)
    boite((0, 0, .325), (2 * L - .012, 2 * R * 1.06, .022), bois("c98f52"), .01)
    for s in (-1, 1): rondin((s * .32, -.21, .085), (s * .32, .21, .085), .095, bois(BRUN2)); boite((s * .32, 0, .17), (.13, .2, .05), bois(BRUN2), .01)

@deco("alpaga-beige", "tissages")
def _():
    for s in (-1, 1): poteau((s * .48, s * .05, 0), .8, .045); anneau(.05, .013, corde("d9bd88", rep=(1, 14)), at=(s * .48, s * .05, .66), n=20, nn=6); anneau(.05, .013, corde("d9bd88", rep=(1, 14)), at=(s * .48, s * .05, .69), n=20, nn=6)
    f = lambda x: V((x, x * .1, .67 - .075 * (1 - (x / .46) ** 2))); tube([f(-.46 + .092 * k) for k in range(11)], .009, corde("d9bd88", rep=(1, 1)), n=6, uv=(1, 40))
    for x, w, h, mo in ((-.27, .2, .25, "andin-doux"), (.02, .3, .36, "andin-raies"), (.31, .17, .22, "andin-doux")):
        for s in (-1, 1): drap(lambda u, v, s=s: tuple(f(x + w * (u - .5)) + V((0, s * (.012 + .012 * v) + .01 * sin(u * 9) * v, .008 - h * v * (1 if s < 0 else .8)))), 12, 10, motif(mo, (1, 1), autre=("h-toile", (6, 8)), relief=1.5), ep=.008)
        for k in range(12): p = f(x + w * (k / 11 - .5)); tube([p + V((0, -.024 + .01 * sin(k * .8), .008 - h)), p + V((0, -.026, -.03 - h))], .005, matiere("laine", ["f2b632", "c9285f", "f4e8d0"][k % 3]), n=4, k=1)
        for u in (-.4, .4): p = f(x + w * u); boite(p + V((0, 0, .015)), (.018, .04, .055), bois("d9ab72"), .004)
@deco("alpaga-beige", "nappe", vue=(.4, -1, .75))
def _():
    with pose(rot=(0, 0, 12)):
        drap(lambda u, v: (-.5 + u, -.36 + .72 * v, .012 + .004 * sin(u * 11) * sin(v * 7)), 26, 20, motif("andin-doux", (1, 1), autre=("h-toile", (10, 10)), relief=2), ep=.012)
        for s in (-1, 1):
            for k in range(26): y = -.35 + .7 * k / 25; tube([(s * .5, y, .012), (s * .56, y + .008 * sin(k * 2), .007)], .007, matiere("laine", ["c8402f", "e7a92f", "f4e3c0"][k % 3]), n=5, k=1)
        o = matiere("osier", "c08a4c", rep=(12, 3))
        with pose((.1, .1, .015)):
            tour([(.14, 0), (.17, .04), (.185, .15), (.18, .17)], o, 36, s=(1.25, .9, 1), uv=(1, 1)); [anneau(q, .015, corde("a9713a", rep=(1, 40)), at=(0, 0, z), s=(1.25, .9, 1), n=40, nn=7) for q, z in ((.183, .17), (.15, .012))]; tube([(-.22, 0, .15), (-.18, 0, .32), (0, 0, .4), (.18, 0, .32), (.22, 0, .15)], .014, corde("a9713a", rep=(1, 1)), n=8, uv=(1, 40))
            with pose((0, 0, .175), (0, 0, 0)): tour([(.18, 0), (.17, .025), (0, .045)], o, 36, s=(1.25, .9, 1)); drap(lambda u, v: (-.17 + .15 * u, -.05 - .15 * v, .05 - .02 * u - .13 * v * v), 8, 8, motif("andin-doux", (1, 1)), ep=.008)
@deco("alpaga-beige", "jarre")
def _():
    t = "c4633a"; pr = [(.13, 0), (.2, .06), (.25, .22), (.23, .38), (.14, .5), (.125, .55), (.17, .6), (.16, .6), (.11, .54)]; tour(pr, matiere("uni", t), 40, doux=3); C = courbe([(r, z, 0) for r, z in pr], 5); R = lambda z: float(np.interp(z, [p.y for p in C[:31]], [p.x for p in C[:31]])) + .003
    for z, w, c in ((.12, .012, "f1e2c6"), (.42, .012, "f1e2c6"), (.47, .02, "8f3f26"), (.08, .012, "8f3f26")): anneau(R(z), w * .5, uni(c), at=(0, 0, z), n=40, nn=6)
    for k in range(9): a = tau * k / 9; fleur((R(.27) * cos(a), R(.27) * sin(a), .27), .055, uni("f7efdc"), uni("e9b43d"), 8, (0, 0, degs(a) + 90), ep=.08, large=1.2); [boule((R(z) * cos(a + .35), R(z) * sin(a + .35), z), .011, uni("f1e2c6"), n=7) for z in (.2, .34)]
    bouquet((0, 0, .56), .13, 13, "fbf7ec", h=.36, s=.095, petale=12)
@deco("alpaga-beige", "lanterne")
def _():
    b = bois(BRUN); boite((-.16, 0, .48), (.09, .09, .96), b, .015); boite((.05, 0, .86), (.56, .075, .075), b, .014); boite((-.03, 0, .74), (.045, .05, .26), b, .008, (0, 45, 0)); tube([(.24, 0, .9), (.24, -.05, .86), (.24, 0, .82), (.24, .05, .86), (.24, 0, .9)], .013, corde("d9bd88", rep=(1, 10)), n=6)
    t = matiere("uni", "c4633a")
    with pose((.24, 0, .4)):
        anneau(.04, .01, metal("6f5a44"), at=(0, 0, .37), rot=(90, 0, 0), n=20, nn=6); tour([(.03, .33), (.06, .31), (.15, .24), (.14, .225)], t, 30, doux=2); boule((0, 0, .12), (.1, .1, .11), lueur("ffc873", 1.6), n=16); tour([(.0, -.02), (.09, -.02), (.12, 0), (.1, .02)], t, 30, doux=1); n = 12
        for k in range(n): a = tau * k / n; tube([(.105 * cos(a), .105 * sin(a), .0), (.15 * cos(a), .15 * sin(a), .11), (.13 * cos(a), .13 * sin(a), .235)], .014, t, n=7, k=4)
        for z, q in ((.05, .138), (.115, .152), (.18, .146)): anneau(q, .012, t, at=(0, 0, z), n=36, nn=6)
        for k in range(n): a = tau * (k + .5) / n; [boule((q * cos(a), q * sin(a), z), (.016, .016, .02), t, n=8) for z, q in ((.082, .148), (.148, .152))]
@deco("alpaga-beige", "mangeoire")
def _():
    b, b2 = bois(BRUN), bois(BRUN2)
    for i in range(3):
        z, k = .28 + i * .115, 1 + i * .09
        for s in (-1, 1): boite((0, s * (.17 + i * .03), z), (.76 * k, .03, .107), b, .01, (s * -14, 0, 0)); boite((s * (.37 + i * .028), 0, z), (.03, .33 + i * .06, .107), b, .01, (0, s * 14, 0))
    boite((0, 0, .23), (.72, .32, .03), b2, .008)
    for x in (-1, 1):
        for y in (-1, 1): barre((x * .3, y * .17, 0), (x * .455, y * .25, .62), .036, b2, 10) if False else barre((x * .36, y * .16, 0), (x * .455, y * .245, .6), .036, b2, 10)
    boule((0, 0, .5), (.38, .2, .09), matiere("laine", "d9b65a"));
    for k in range(120): a = k * 2.4; r = math.sqrt((k + .5) / 120); x, y, d = .38 * r * cos(a), .2 * r * sin(a), RND.random() * tau; tube([(x, y, .53 + .04 * (1 - r)), (x + .09 * cos(d), y + .07 * sin(d), .56 + .07 * RND.random())], .0045, uni(["e6c86a", "d0a94c", "f0d98a"][k % 3]), n=4, k=1)
    for x, c, s in ((0, ROUGE, .075), (-.2, "fbf7ec", .058), (.2, "fbf7ec", .058)):
        with pose((x, -.225, .39), (14, 0, 0)): fleur((0, -.012, 0), s, uni(c), uni("f0b93a"), 6, ep=.14, large=1.15); [feuille((sg * s * .6, -.012, -.01), .09, .04, uni("5f9a45"), (90, 0, 0 if sg > 0 else 180), .1) for sg in (-1, 1)]

@deco("alpaga-noir", "longue-vue")
def _():
    o, b = metal(LAITON), bois(BRUN)
    for k in range(3): a = tau * k / 3 - pi / 2; c, s = cos(a), sin(a); barre((.3 * c, .3 * s, 0), (.04 * c, .04 * s, .56), .018, b, r2=.026); barre((.3 * c, .3 * s, 0), (.27 * c, .27 * s, .06), .022, o); tube([(.13 * c, .13 * s, .36), (0, 0, .3)], .007, o, n=5, k=1)
    tour([(.05, .54), (.065, .57), (.045, .6), (.025, .68)], o, 20, doux=2); boule((0, 0, .3), .022, o)
    with pose((0, 0, .72), (0, 64, 205)):
        tour([(.045, -.36), (.055, -.35), (.055, -.28), (.045, -.27), (.045, -.12)], o, 28); tour([(.058, -.13), (.062, -.12), (.062, .14), (.058, .15)], b, 28); tour([(.066, .13), (.072, .15), (.072, .36), (.085, .37), (.085, .43), (.072, .435)], o, 28); boule((0, 0, .425), (.072, .072, .012), laque("4a7fa8", rough=.05)); [anneau(.064, .01, o, at=(0, 0, z), n=28, nn=6) for z in (-.13, .14)]
        barre((-.1, 0, -.2), (-.1, 0, .06), .018, o); [barre((-.05, 0, z), (-.1, 0, z), .008, o, 6) for z in (-.12, 0)]; tour([(.018, .05), (.027, .06), (.027, .1)], o, 16, at=(-.1, 0, 0))
@deco("alpaga-noir", "guitare")
def _():
    f = bois("d9a35c", e=.6); R = [(0, -.02), (.13, 0), (.2, .09), (.19, .2), (.13, .29), (.13, .34), (.155, .42), (.13, .5), (.06, .54), (0, .545)]; G = [(p.x, p.z) for p in courbe([(x, 0, z) for x, z in R + [(-x, z) for x, z in R[-2:0:-1]]], 3, True)]
    tour([(.17, 0), (.175, .03), (.16, .36), (.145, .38)], matiere("bois", BRUN2, e=.9, relief=2), 24, at=(.22, .16, 0), onde=lambda a, t: 1 + .04 * sin(a * 7)); tour([(.142, .381), (.14, .386), (0, .388)], bois("cf9a5c"), 24, at=(.22, .16, 0)); rondin((.36, .1, .2), (.44, .05, .27), .035, bois(BRUN2)); [barre((.22 + .16 * cos(a), .16 + .16 * sin(a), .05), (.22 + .25 * cos(a), .16 + .25 * sin(a), .0), .03, bois(BRUN2), r2=.015) for a in (-.6, 1.2, 3.0, 4.4)]
    with pose((-.12, -.08, .02), (-16, 13, 0)):
        plaque(G, .11, bois("9a5a2c"), r=.012); plaque([(x * .965, .262 + (z - .262) * .97) for x, z in G], .118, f, r=.006)
        with pose((0, -.062, .3), (90, 0, 0)): tour([(0, 0), (.05, 0), (.05, .002)], uni("2a1a12"), 28); anneau(.054, .006, uni(ROUGE), n=32, nn=6); anneau(.066, .004, uni("5a3118"), n=32, nn=6)
        boite((0, -.065, .13), (.13, .014, .028), bois("6b3b1e"), .005); boite((0, -.05, .7), (.05, .032, .4), bois("8a4f28"), .006); boite((0, -.069, .64), (.046, .008, .54), bois("4c2a18"), .002); [boite((0, -.0745, .44 + .47 * (1 - .92 ** k) / (1 - .92 ** 11)), (.046, .003, .004), metal("cfc9bb"), .001) for k in range(12)]; boite((0, -.04, .96), (.07, .026, .15), bois("8a4f28"), .012, (8, 0, 0))
        for k in range(6): x = -.018 + .0072 * k; barre((x, -.08, .13), (x, -.079, .91), .0012, metal("e6e2d6"), 4, arrondi=False)
        for s in (-1, 1): [(barre((s * .03, -.04, .92 + k * .036), (s * .055, -.04, .92 + k * .036), .004, metal("cfc9bb"), 6), boule((s * .06, -.04, .92 + k * .036), (.009, .006, .011), laque("f1e8d6"), n=8)) for k in range(3)]
@deco("alpaga-noir", "lit-etoile")
def _():
    p = matiere("laine", "ddb75c");
    with pose(rot=(0, 0, 10)):
        for i, z in enumerate((.1, .28)):
            for s in (-1, 1): coussin((s * .245, 0, z), (.49, .56, .19), p, k=.16); [boite((s * .245 + dx, 0, z), (.012, .575, .196), corde("b98a50", rep=(8, 1)), .004) for dx in (-.12, .12)]
        for k in range(260): f = k % 3; u, v = RND.random() - .5, RND.random(); a, b = (V((u * .96, -.28, v * .37)), V((RND.random() - .5, -.6, RND.random() - .4))) if f else (V((.49 * (1 if u > 0 else -1), u * .54, v * .37)), V((.9 if u > 0 else -.9, RND.random() - .5, RND.random() - .4))); tube([a, a + b * .055], .0045, uni(["e9ca72", "cfa649", "f2dd94"][k % 3]), n=4, k=1)
        W = lambda u, v, e=0: (lambda y: (-.4 + .56 * u, max(-.29 - e, min(.29 + e, y)), (.395 + e + .015 * sin(u * 7) * sin(v * 9)) - max(0, abs(y) - .27) * 1.0))(-.42 + .84 * v)
        drap(lambda u, v: W(u, v), 20, 28, motif("etoiles", (2, 3), relief=.8), ep=.022); drap(lambda u, v: (lambda p: (.15 + .1 * u, p[1], p[2] + .012))(W(u, v)), 6, 28, matiere("velours", "f1e6d3"), ep=.024); coussin((.35, 0, .45), (.22, .42, .12), matiere("velours", "f8f0e0"), k=.4)
@deco("alpaga-noir", "lampions")
def _():
    for s in (-1, 1): poteau((s * .48, -s * .06, 0), .88, .038); anneau(.042, .012, corde("d9bd88", rep=(1, 14)), at=(s * .48, -s * .06, .78), n=20, nn=6)
    f = lambda x: V((x, -x * .125, .78 - .13 * (1 - (x / .46) ** 2))); tube([f(-.46 + .092 * k) for k in range(11)], .008, corde("d9bd88", rep=(1, 1)), n=6, uv=(1, 40))
    for k, c in enumerate(("e4573f", "f6ead0", "f0c04a", "8fbf55", "e4573f")):
        p = f(-.32 + .16 * k); tube([p, p - V((0, 0, .04))], .004, uni("5a4030"), n=4, k=1)
        with pose(p - V((0, 0, .105))): boule((0, 0, 0), (.062, .062, .06), lueur(c, .55), n=24, onde=lambda a, t: 1 + .03 * cos(t * 16 * pi)); [tour([(.026, -.008), (.028, .008), (0, .01)], uni("4a3226"), 14, at=(0, 0, z)) for z in (-.058, .056)]; gland((0, 0, -.062), .012, .05, matiere("laine", c), brins=5)
@deco("alpaga-noir", "banc-lune")
def _():
    b, bl, w = bois(BRUN), bois(BLANC), .46
    for k in range(4): boite((0, -.17 + k * .1, .34), (2 * w, .09, .03), b, .01)
    for s in (-1, 1):
        boite((s * w, -.19, .26), (.055, .055, .52), b, .012); boite((s * w, .18, .37), (.055, .055, .74), b, .012); boite((s * w, 0, .16), (.04, .34, .045), b, .008); tube([(s * w, .18, .54), (s * w, .02, .55), (s * w, -.17, .53), (s * w, -.24, .5)], .03, b, n=10); boule((s * w, .18, .76), .036, b); fleur((s * w, -.222, .42), .035, uni("fbf7ec"), uni("f0b93a"), 7, ep=.12)
    boite((0, -.185, .3), (2 * w, .03, .05), b, .008); A = [(-.4, 0)] + [(-.4 + .1 * k, -.03 - .03 * (k % 2)) for k in range(1, 8)] + [(.4, 0)]; plaque(A, .02, bl, at=(0, -.2, .29), r=.005); boite((0, .18, .72), (2 * w, .035, .05), b, .01); boite((0, .18, .45), (2 * w, .03, .04), b, .008)
    for k in range(9): boite((-.38 + .095 * k, .18, .585), (.055, .018, .24), bl, .006)
    with pose((.0, .165, .74), (0, -35, 0)): plaque([(-x, z) for x, z in lune(.2, dec=.55)][::-1], .05, bois("dca75f"), r=.014, seg=3)

@deco("lemur-cendre", "nid")
def _():
    b, o, r = bois(BRUN2), matiere("osier", "b5763b", rep=(16, 9)), matiere("velours", ROUGE)
    anneau(.3, .03, b, at=(0, 0, .03), n=44); barre((0, .3, .03), (0, -.3, .03), .024, b); tube([(0, .3, .03), (0, .37, .4), (0, .33, .78), (0, .16, .96), (0, .0, .97)], .03, b, n=12); tube([(0, 0, .97), (0, 0, .87)], .008, metal("8f8a82"), n=6, k=1); anneau(.02, .006, metal("8f8a82"), at=(0, 0, .87), rot=(90, 0, 0), n=16, nn=5)
    with pose((0, 0, .52)):
        R = (.29, .27, .34); trou = lambda x, z: (x / .2) ** 2 + ((z + .0) / .235) ** 2
        def f(u, v):    # coquille ouverte devant : v = 0 au bord du trou, 1 au fond
            a = tau * u; b0 = .82; t = b0 + (pi - b0) * v; return (R[0] * sin(t) * cos(a), -R[1] * cos(t), R[2] * sin(t) * sin(a))
        drap(f, 56, 16, o, ep=.022, fu=True, uv=(1, 1)); q = .82; tube([(R[0] * sin(q) * cos(a) * 1.02, -R[1] * cos(q), R[2] * sin(q) * sin(a) * 1.02) for a in (tau * k / 24 for k in range(24))], .02, corde("a0652f", rep=(1, 1)), n=8, k=2, ferme=True, uv=(1, 50)); boule((0, 0, .335), (.05, .05, .02), b)
        coussin((0, -.0, -.2), (.4, .4, .13), r, k=.6); coussin((-.02, .13, .0), (.36, .1, .3), r, (-12, 0, 0), k=.5)
@deco("lemur-cendre", "arbre")
def _():
    b, cl, c = matiere("bois", "8a5a30", e=.9, relief=1.6), bois("cf9a5c"), corde("d9bd88", rep=(1, 1))
    tour([(0, 0), (.3, 0), (.32, .02), (.3, .045), (0, .05)], bois("a5703c"), 36, s=(1.2, .9, 1), onde=lambda a, t: 1 + .04 * sin(a * 5)); tube([(-.05, 0, .02), (-.08, 0, .2), (-.02, 0, .42), (-.1, 0, .62), (-.04, 0, .8)], [.13, .085, .075, .07, .055], b, n=14); [tube([(-.05, 0, .08), (-.05 + .13 * cos(a), .1 * sin(a), .03), (-.05 + .2 * cos(a), .15 * sin(a), .02)], [.05, .035, .01], b, n=8) for a in (0, 1.2, 2.4, 3.6, 4.8)]
    tube([(-.04, 0, .42), (.12, 0, .52), (.24, 0, .58)], [.05, .04, .035], b, n=10); tube([(-.08, 0, .56), (-.2, 0, .66), (-.3, 0, .72), (-.33, 0, .82)], [.045, .035, .025, .01], b, n=9); tube([(-.05, 0, .3), (-.2, 0, .38), (-.26, 0, .42)], [.045, .035, .03], b, n=9); tube([(-.05, 0, .76), (.06, 0, .9), (.1, 0, .99)], [.04, .025, .008], b, n=8)
    for x, y, z, w, d in ((-.27, -.02, .44, .16, .14), (.24, 0, .6, .15, .14), (-.03, .0, .83, .17, .14), (.24, 0, .24, .15, .14)): tour([(0, 0), (1, 0), (1.05, .012), (1, .035), (0, .037)], cl, 28, at=(x, y, z), s=(w, d, 1), onde=lambda a, t: 1 + .035 * sin(a * 4 + 1)); anneau(1.03, .02, b, at=(x, y, z + .016), s=(w, d, .6), n=30, nn=6)
    barre((.24, .02, .05), (.24, .02, .24), .035, c, 14); [tube([(x, -.1, .59), (x, -.12, .26)], .008, c, n=6, k=1, uv=(1, 16)) for x in (.17, .3)]; [barre((.16, -.103 - .004 * k, .53 - .07 * k), (.31, -.103 - .004 * k, .53 - .07 * k), .01, cl, 8) for k in range(4)]; tube([(-.29, 0, .7), (-.29, -.01, .56), (-.29, 0, .52)], .009, c, n=6); boule((-.29, 0, .51), .02, c)
    [boule((x, y, z), s, matiere("laine", "7da043"), n=10) for x, y, z, s in ((-.12, -.07, .1, (.05, .03, .05)), (.02, -.08, .38, (.04, .025, .05)), (.24, -.12, .06, (.06, .03, .02)))]; herbes((.12, -.24, .04), 6, .08); herbes((-.3, -.12, .04), 6, .08)
@deco("lemur-cendre", "etal", tris=18000)
def _():
    b, cl = bois(BRUN), bois("c98d4f"); W, d = .42, .24
    boite((0, 0, .17), (2 * W, 2 * d, .3), b, .01); [boite((-W + .06 + k * .12, -d - .006, .17), (.105, .02, .3), bois([BRUN, "9a5f2b"][k % 2]), .006) for k in range(8)]; boite((0, 0, .335), (2 * W + .06, 2 * d + .06, .035), cl, .01)
    for x in (-W, W): boite((x, d - .02, .5), (.045, .045, 1.0), b, .01); boite((x, -d + .02, .43), (.04, .04, .86), b, .01) if False else boite((x, -d + .03, .6), (.036, .036, .55), b, .01)
    f = lambda u, v: (-W - .05 + (2 * W + .1) * u, d + .04 - (2 * d + .22) * v, 1.0 - .24 * v - .02 * sin(pi * v)); drap(f, 30, 8, motif("store", (5, 1), autre=("h-toile", (40, 14))), ep=.012)
    for k in range(10):
        x0 = -W - .05 + (2 * W + .1) * k / 10; w = (2 * W + .1) / 10; P = [(0, 0), (0, -.05)] + [(w * (.5 - .5 * cos(pi * j / 8)), -.05 - .035 * sin(pi * j / 8)) for j in range(1, 8)] + [(w, -.05), (w, 0)]; plaque(P, .012, matiere("toile", ["d8432f", "fbf3e4"][k % 2], rep=(6, 6)), at=(x0, d + .04 - 2 * d - .22, .765), r=.003)
    m = motif("mangue", relief=.4)
    for i, x in enumerate((-.27, 0, .27)):
        with pose((x, -.07, .37), (14, 0, 0)):
            boite((0, 0, .01), (.24, .28, .012), cl, .003); [(boite((0, s * .14, .04), (.25, .014, .07), cl, .004), boite((s * .12, 0, .04), (.014, .28, .07), cl, .004)) for s in (-1, 1)]
            for k in range(11): boule((-.075 + .075 * (k % 3) + .02 * (k > 8), -.09 + .06 * ((k // 3) % 4) + .015, .06 + .035 * (k > 5) * 1), (.042, .036, .034), m, (20 * k, 70, 40 * k), n=12)
    with pose((.0, .13, .37)): boite((0, 0, .04), (.26, .16, .08), cl, .008); [boule((-.08 + .054 * (k % 4), -.03 + .06 * (k // 4), .1), (.036, .032, .03), m, (0, 60, 50 * k), n=12) for k in range(8)]
    with pose((-.36, -.42, 0), (10, 0, -14)): boite((0, 0, .12), (.18, .022, .24), cl, .006); boite((0, -.012, .13), (.145, .008, .19), uni("3a4440"), .002); boite((0, .07, .11), (.18, .02, .23), cl, .006, (-32, 0, 0))
@deco("lemur-cendre", "hibiscus")
def _():
    b = bois(BLANC); W, d = .4, .2
    for k in range(9): boite((-W + .045 + k * .089, -d, .2), (.082, .024, .3), b, .006)
    for k in range(9): boite((-W + .045 + k * .089, d, .2), (.082, .024, .3), b, .006)
    for s in (-1, 1): [boite((s * W, -d + .05 + k * .1, .2), (.024, .092, .3), b, .006) for k in range(4)]; [(boite((s * W, t * d, .2), (.06, .06, .4), b, .01), boule((s * W, t * d, .43), .036, b)) for t in (-1, 1)]
    for z in (.07, .34): [boite((0, s * (d + .014), z), (2 * W, .018, .045), b, .006) for s in (-1, 1)]
    boite((0, 0, .32), (2 * W - .04, 2 * d - .04, .02), uni("5d3c22"), .004)
    for k in range(64): a = k * 2.4; r = math.sqrt((k + .5) / 64); feuille((.34 * r * cos(a), .14 * r * sin(a), .33), .24, .12, uni(["3f7f3a", "5a9a42", "4c8c3c"][k % 3]), (0, -70 + 48 * r, degs(a) + 20 * sin(k)), .35)
    for x, y, z, s, a in ((-.26, -.16, .56, .115, -18), (-.06, -.19, .5, .125, 5), (.15, -.17, .57, .12, 12), (.31, -.12, .5, .105, 28), (.04, -.06, .69, .11, 0), (-.18, -.03, .68, .1, -14), (.22, .02, .68, .1, 20)):
        with pose((x, y, z), (-24, 0, a)):
            for k in range(5):
                with pose(rot=(0, 72 * k, 0)): drap(lambda u, v: ((u - .5) * s * 1.25 * sin(pi * min(1, .12 + .8 * v)) ** .8, -s * .28 * v * v + .02 * sin(u * 9) * v, s * v), 7, 6, uni(["f07fa6", "f59ab8"][k % 2]), ep=.006)
            boule((0, -.012, 0), (s * .2, .012, s * .2), uni("c4285f")); tube([(0, 0, 0), (0, -s * .5, s * .12), (0, -s * .8, s * .3)], .007, uni("f6d36a"), n=6); [boule((.012 * cos(j), -s * (.6 + .035 * j), s * (.17 + .02 * j) + .012 * sin(j)), .007, uni("f0b93a"), n=6) for j in range(6)]
@deco("lemur-cendre", "cabane", tris=18000)
def _():
    b, bl, r = bois(BRUN), bois(BLANC), bois("96582b"); W, d = .27, .22
    tour([(.17, 0), (.1, .1), (.085, .25), (.13, .4)], matiere("bois", BRUN2, e=.9, relief=2), 24, doux=3, onde=lambda a, t: 1 + .1 * sin(a * 5) * (1 - t)); boite((0, 0, .41), (.68, .56, .035), b, .01); [boule((.12 * cos(a), .1 * sin(a) - .02, .04), (.05, .03, .03), matiere("laine", "7da043"), n=8) for a in (3.6, 5.6)]; herbes((.2, -.1, 0), 7, .1); herbes((-.2, -.05, 0), 6, .08)
    with pose((0, .03, .425)):
        for i in range(5): z = .03 + i * .058; [boite((0, s * d, z), (2 * W, .022, .054), bois([BRUN, "b0733a"][i % 2]), .006) for s in (1,)]; [boite((s * W, 0, z), (.022, 2 * d, .054), bois([BRUN, "b0733a"][i % 2]), .006) for s in (-1, 1)]
        porte = [(-W, 0), (-.1, 0), (-.1, .13)] + [(-.1 * cos(pi * k / 10), .13 + .1 * sin(pi * k / 10)) for k in range(1, 10)] + [(.1, .13), (.1, 0), (W, 0), (W, .3), (0, .53), (-W, .3)]; plaque(porte, .024, b, at=(0, -d, 0), r=.003); plaque([(-W, .3), (W, .3), (0, .53)], .02, b, at=(0, d, 0), r=.003); boite((0, 0, .005), (2 * W, 2 * d, .01), uni("4a2f1c"), .002); boite((0, d - .02, .14), (2 * W - .02, .008, .28), uni("4a2f1c"), .002)
        tube([(-.115, -d - .015, 0), (-.115, -d - .015, .13)] + [(-.115 * cos(pi * k / 8), -d - .015, .13 + .115 * sin(pi * k / 8)) for k in range(1, 8)] + [(.115, -d - .015, .13), (.115, -d - .015, 0)], .017, bl, n=8, k=2); [boite((s * W, t * d, .15), (.042, .042, .3), bl, .008) for s in (-1, 1) for t in (-1, 1)]
        with pose((W + .012, -.02, .17), (0, 90, 0)): anneau(.07, .015, bl, n=28); boule((0, 0, 0), (.065, .065, .01), laque("9fd0e0")); [barre((-.065 * c, -.065 * s, .008), (.065 * c, .065 * s, .008), .008, bl, 6) for c, s in ((1, 0), (0, 1))]
        for s in (-1, 1):
            with pose((0, 0, .55), (0, s * 40.5, 0)):
                for i in range(5): boite((s * (.045 + i * .09), 0, .012 + .004 * (4 - i)), (.1, 2 * d + .16, .022), bois(["96582b", "a86836", "8a4f26"][i % 3]), .007, (0, s * 3, 0))
                for t in (-1, 1): boite((s * .22, t * (d + .085), 0), (.47, .03, .05), bl, .01)
        for s in (-1, 1): barre((0, -d - .02, .46), (s * .1, -d - .02, .33), .013, bl, 8)
        boite((0, -d - .02, .33), (.3, .02, .028), bl, .006)
    with pose((-.02, -.27, .42), (0, 0, 0)): [barre((s * .075, -.16, -.42), (s * .065, 0, .03), .016, b, 9) for s in (-1, 1)]; [barre((-.1, -.16 + .16 * t, -.42 + .45 * t), (.1, -.16 + .16 * t, -.42 + .45 * t), .014, b, 8) for t in (.15, .35, .55, .75, .93)]

@deco("lemur-roux", "trampoline")
def _():
    b, r = bois(BRUN), matiere("cuir", ROUGE, e=.7); n = 8
    tour([(.42, .17), (.5, .17), (.51, .19), (.5, .235), (.42, .235), (.42, .17)], b, 8, lisse=20); PIECES[-1].data.transform(Matrix.Rotation(radians(22.5), 4, "Z")); tour([(.3, .235), (.34, .262), (.4, .262), (.435, .235)], r, 48, doux=2); boule((0, 0, .222), (.305, .305, .012), matiere("cuir", "d9503f"), n=36)
    for k in range(24): a = tau * k / 24; barre((.27 * cos(a), .27 * sin(a), .235), (.315 * cos(a), .315 * sin(a), .243), .006, metal("d6d3cb"), 6)
    for k in range(n): a = tau * k / n + pi / 8; boite((.44 * cos(a), .44 * sin(a), .1), (.06, .06, .2), b, .012, (0, 0, degs(a)))
    for a in (-2.2, -.9, .6): fleur((.47 * cos(a), .47 * sin(a), .243), .04, uni("fbf7ec"), uni("f0b93a"), 7, (-85, 0, 0), ep=.15); feuille((.47 * cos(a + .1), .47 * sin(a + .1), .24), .07, .035, uni("5f9a45"), (0, -8, degs(a) + 60), .1)
@deco("lemur-roux", "balancoire-pneu")
def _():
    b, c = bois(BRUN), corde("d9bd88", rep=(1, 1))
    for s in (-1, 1): [rondin((s * .48, y * .28, 0), (s * .36, y * .02, .92), .043, b) for y in (-1, 1)]; barre((s * .445, -.2, .24), (s * .445, .2, .24), .033, b)
    rondin((-.47, 0, .9), (.47, 0, .9), .046, b)
    with pose((0, 0, .27), (0, 0, 0)):
        pn = uni("33323a", rough=.6); tour([(.12, -.05), (.16, -.075), (.21, -.07), (.235, -.03), (.235, .03), (.21, .07), (.16, .075), (.12, .05), (.13, 0), (.12, -.05)], pn, 48, doux=1); [boite((.237 * cos(tau * k / 28), .237 * sin(tau * k / 28), z), (.014, .032, .045), pn, .004, (22 * (1 if z > 0 else -1), 0, 360 * k / 28)) for k in range(28) for z in (-.028, .028)]
        for a in (90, 210, 330): x, y = .17 * cos(radians(a)), .17 * sin(radians(a)); tube([(x, y, .07), (x * .95, y * .8, .3), (x * .9, y * .1, .6)], .011, c, n=6, uv=(1, 30)); anneau(.075, .012, c, at=(x, y, 0), rot=(90, 0, a), n=20, nn=6, uv=(1, 20))
    for s in (-1, 1):
        for k in range(6): p = (s * (.375 + .012 * k), -.045 - .03 * k, .9 - .09 * k); feuille(p, .09, .05, uni(["5f9a45", "7ab053"][k % 2]), (0, -20, 70 * k), .2); (fleur((p[0], p[1] - .02, p[2]), .035, uni("fbf7ec"), uni("f0b93a"), 6) if k % 3 == 0 else None)
        tube([(s * (.375 + .012 * k), -.04 - .03 * k, .9 - .09 * k) for k in range(6)], .008, uni("5a8a3a"), n=5)
@deco("lemur-roux", "panier")
def _():
    b, bl, o = bois(BRUN), bois(BLANC), corde("b98048", rep=(1, 1))
    rondin((-.24, 0, .045), (.24, 0, .045), .042, b); rondin((0, -.24, .055), (0, .24, .055), .042, b); poteau((0, 0, .04), .78, .036); [barre((s * .15, 0, .06), (0, 0, .24), .018, b, 8) for s in (-1, 1)]
    P = [(-.21, .0), (.21, .0), (.22, .2)] + [(.22 * cos(pi * k / 12), .2 + .13 * sin(pi * k / 12)) for k in range(1, 12)] + [(-.22, .2)]; plaque(P, .03, bl, at=(0, -.05, .62), r=.01); C = [(x * .9, .16 + (z - .16) * .88) for x, z in P]
    tube([(x, -.067, .62 + z) for x, z in C], .009, uni(ROUGE), n=6, k=0, ferme=True); tube([(-.07, -.067, .66), (-.07, -.067, .8), (.07, -.067, .8), (.07, -.067, .66)], .008, uni(ROUGE), n=6, k=0, ferme=True)
    with pose((0, -.18, .66)):
        anneau(.105, .013, o, n=32, nn=7, uv=(1, 30)); boite((0, .1, 0), (.05, .05, .04), b, .008); n = 12; q = lambda k, i: ((.103 - .008 * i) * cos(tau * (k + .5 * (i % 2)) / n), (.103 - .008 * i) * sin(tau * (k + .5 * (i % 2)) / n), -.036 * i)
        for i in range(4): [tube([q(k, i), q(k + (0 if i % 2 == 0 else 1) - (1 if s < 0 and i % 2 == 0 else 0) - (1 if s < 0 and i % 2 else 0) , i + 1)], .0055, o, n=5, k=1) for k in range(n) for s in (-1, 1)]
        anneau(.071, .006, o, at=(0, 0, -.144), n=24, nn=5)
@deco("lemur-roux", "bascule")
def _():
    b, bl, r = bois(BRUN), laque(BLANC, rough=.5), laque(ROUGE, rough=.45)
    with pose(rot=(0, 0, -12)):
        rondin((-.17, 0, .045), (.17, 0, .045), .05, b); [barre((s * .09, .0, .07), (s * .02, 0, .22), .035, b) for s in (-1, 1)]
        for y in (-.085, .085): plaque([(-.09, .03), (.09, .03), (.055, .24), (0, .285), (-.055, .24)], .035, b, at=(0, y, 0), r=.012); boule((0, y * 1.25, .235), (.022, .014, .022), metal("d6d3cb"))
        barre((0, -.1, .235), (0, .1, .235), .02, metal("8f8a82"))
        with pose((0, 0, .27), (0, 15, 0)):
            boite((0, 0, 0), (1.0, .13, .04), r, .015)
            for s in (-1, 1): coussin((s * .43, 0, .045), (.16, .17, .06), bl, k=.5); plaque([(p.x, p.z) for p in courbe([(-.07, 0, 0), (.07, 0, 0), (.075, 0, .08), (0, 0, .11), (-.075, 0, .08)], 3, True)], .022, bl, at=(s * .505, 0, .05), rot=(0, 0, 90), r=.008); tube([(s * .3, -.05, .02), (s * .3, -.05, .1), (s * .3, .05, .1), (s * .3, .05, .02)], .011, r, n=8, k=3); [barre((s * .3, t * .05, .105), (s * .3, t * .09, .105), .014, bl, 10) for t in (-1, 1)]
        fleur((.14, -.1, .1), .04, uni("fbf7ec"), uni("f0b93a"), 7, ep=.12); tube([(.14, -.09, 0), (.14, -.09, .1)], .005, uni("5f8f3f"), n=5, k=1); herbes((.16, -.08, 0), 6, .08)
@deco("lemur-roux", "rondins")
def _():
    b = bois(BRUN); rondin((-.42, .06, .33), (.24, -.02, .33), .062, b); [poteau((x, y, 0), .29, .062) for x, y in ((-.33, .05), (.15, -.01))]
    for x, y, h in ((-.36, -.2, .12), (-.12, -.24, .16), (.12, -.24, .11), (.36, -.14, .19), (.42, .1, .14), (.3, .24, .22)): poteau((x, y, 0), h, .088); anneau(.045, .004, bois("b98048"), at=(x, y, h + .006), n=22, nn=5); herbes((x + .09, y - .05, 0), 4, .06, .02)

# ================================================================ LAGUNE
def coquille(m, h=.5, cotes=11, ouvre=0, ep=.03):
    """Valve de coquille : charnière à l'origine, s'étend vers +z, creux vers -y."""
    def f(u, v):
        a = (u - .5) * radians(168); r = v ** .8 * (1 + .05 * abs(cos((u - .5) * cotes * pi)) * v); c = .028 * cos((u - .5) * 2 * cotes * pi) * v
        return (h * 1.12 * r * sin(a), h * (.32 * sin(pi * min(1, v * .62 + .1)) - .1) + c, h * r * (cos(a) * .92 + .1))
    drap(f, cotes * 6 + 1, 14, m, ep=ep, lisse=70)
@deco("cygne", "lit-coquillage")
def _():
    m, c = laque("f3e3cf", rough=.35), matiere("velours", CORAIL)
    with pose((0, .2, .1), (-16, 0, 0)): coquille(m, .62)
    with pose((0, .3, .0), (0, 0, 0)):
        def f(u, v): a = tau * u; r = (.3 + .2 * v) * (1 + .035 * cos(a * 14) * v); return (r * 1.12 * cos(a), -.28 + r * .9 * sin(a), .02 + .24 * v ** 1.6 + .02 * cos(a * 14) * v)
        drap(f, 112, 9, m, ep=.026, fu=True, lisse=70); tour([(0, .02), (.31, .02), (.3, .0)], m, 36, at=(0, -.28, 0), s=(1.12, .9, 1))
    boule((0, .02, .19), (.44, .35, .1), c, n=36, onde=lambda a, t: 1 + .05 * abs(cos(a * 4)) * sin(pi * t)); [tube([(.05 * cos(a), .02 + .04 * sin(a), .288), (.24 * cos(a), .02 + .2 * sin(a), .268), (.4 * cos(a), .02 + .31 * sin(a), .215)], .007, uni("cf5f47"), n=5) for a in (pi / 8 + pi * k / 4 for k in range(8))]; boule((0, .02, .288), (.025, .025, .01), uni("cf5f47")); [barre((s * .06, .27, .06), (s * .1, .27, .14), .03, m) for s in (-1, 1)]
@deco("cygne", "fontaine", tris=16000)
def _():
    P = lambda k: matiere("pierre", ["8f9399", "a1a4a8", "7f848c"][k % 3], e=.5)
    for k in range(13): a = tau * k / 13; r = .13 + .03 * ((k * 5) % 4) / 4; boule((.4 * cos(a), .34 * sin(a) - .04, .06), (r, r * .85, r * .62), P(k), (0, 0, degs(a)), n=16, onde=lambda b, t, k=k: 1 + .05 * sin(b * 2 + k))
    e = laque("63c6c8", rough=.06); tour([(0, .115), (.3, .115), (.36, .1)], e, 40, s=(1, .85, 1), at=(0, -.05, 0)); [anneau(q, .005, laque("b9ecec"), at=(-.02, -.12, .117), n=30, nn=5) for q in (.05, .1, .16)]
    for x, y, z, r, q in ((0, .12, .16, .27, .5), (.03, .15, .3, .22, .42), (-.02, .16, .43, .19, .4), (.02, .17, .55, .14, .42)): boule((x, y, z), (r * 1.15, r * .9, r * q), P(int(z * 10)), n=20, onde=lambda b, t, z=z: 1 + .04 * sin(b * 3 + z * 9))
    boule((.0, .09, .605), (.075, .07, .012), e); drap(lambda u, v: (-.0 + (u - .5) * (.07 + .05 * v) + .008 * sin(v * 9), .06 - .17 * v ** .55 - .01 * cos((u - .5) * 6), .61 - .49 * v ** 1.35), 7, 18, laque("a5e2e4", rough=.08), ep=.018); [boule((-.0 + .05 * cos(k * 1.4), -.13 + .035 * sin(k * 1.4), .122), (.022, .02, .012), laque("e8fafa", rough=.2), n=8) for k in range(7)]
    for x, y, z, s in ((-.34, -.2, .16, .1), (.36, -.16, .17, .105), (.17, .02, .52, .08), (-.24, .06, .36, .075)):
        [feuille((x, y + .02, z - .03), .15, .06, uni(["3f8a4a", "5fa84f"][k % 2]), (0, -28, 72 * k), .3) for k in range(5)]; fleur((x, y - .02, z + .02), s, uni("f4794f"), uni("fbd25a"), 5, (-35, 0, 40 * x), ep=.14, large=1.1)
@deco("cygne", "nenuphar")
def _():
    b = bois(BRUN); tour([(0, 0), (.2, 0), (.21, .02), (.18, .05), (.07, .08), (.05, .12), (.07, .24), (.11, .3), (0, .31)], b, 28, doux=2); boule((0, 0, .43), (.085, .085, .1), lueur("ffd9a0", 1.5), n=16)
    for i, (n, r, h, inc) in enumerate(((8, .24, .3, 58), (8, .2, .34, 36), (6, .14, .34, 17))):
        for k in range(n):
            a = 360 * (k + .5 * (i % 2)) / n
            with pose((0, 0, .31), (0, 0, a)):
                with pose((.035, 0, 0), (0, inc, 0)): drap(lambda u, v: (-.055 * sin(pi * v) * (1 if True else 0) + .1 * (u - .5) ** 2, (u - .5) * r * 1.05 * sin(pi * min(1, .1 + .9 * v)) ** .75, h * v), 7, 9, motif("petale", relief=.2, rough=.5), ep=.008)
    barre((.2, -.03, .18), (.2, -.03, .1), .008, corde("d9bd88")); boule((.2, -.03, .09), .016, b); tube([(.09, 0, .27), (.17, -.02, .25), (.2, -.03, .18)], .006, corde("d9bd88"), n=5)
@deco("cygne", "paravent")
def _():
    bb, w, h = bois("cfa45c", e=.5), .32, .82; o = matiere("osier", "d8b06a", rep=(5, 13))
    pts = [(-.48, .09), (-.17, -.1), (.17, .09), (.48, -.1)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d = V((x1 - x0, y1 - y0, 0)); a = degs(math.atan2(d.y, d.x)); L = d.length
        with pose((x0, y0, 0), (0, 0, a)):
            for x in (.03, L - .03):
                barre((x, 0, 0), (x, 0, h + .05), .02, bb, 12); [anneau(.021, .005, bois("b0813c"), at=(x, 0, z), n=16, nn=5) for z in (.18, .42, .66)]
            for z in (.07, h - .02): barre((.01, -.012, z), (L - .01, -.012, z), .016, bb, 10)
            drap(lambda u, v: (.045 + (L - .09) * u, .003 * sin(u * 40), .085 + (h - .12) * v), 14, 16, o, ep=.014); [anneau(.026, .008, corde([TURQ, CORAIL][k % 2], rep=(1, 10)), at=(x, 0, z), n=16, nn=5) for k, (x, z) in enumerate(((.03, .07), (L - .03, h - .02)))]
@deco("cygne", "pont")
def _():
    b, b2, c = bois("9a6a42"), bois("7d5333"), corde("d9bd88", rep=(1, 1)); f = lambda x: .04 + .17 * (1 - (x / .5) ** 2)
    for k in range(11): x = -.46 + .092 * k; boite((x, 0, f(x) + .02), (.084, .42, .032), bois(["9a6a42", "ad7b4e", "8c5d38"][k % 3]), .008, (0, degs(math.atan(2 * .17 * x / .25)), 0))
    for y in (-.18, .18):
        tube([(-.5 + .1 * k, y, f(-.5 + .1 * k) - .02) for k in range(11)], .024, b2, n=8, k=2)
        for x in (-.42, 0, .42): poteau((x, y * 1.14, f(x) - .06), .32, .032, b2); anneau(.036, .011, c, at=(x, y * 1.14, f(x) + .2), n=18, nn=6, uv=(1, 14))
        for s in (-1, 1): tube([(0, y * 1.14, f(0) + .2), (s * .21, y * 1.14, .25), (s * .42, y * 1.14, f(.42) + .2)], .013, c, n=7, uv=(1, 40))
@deco("caneton", "phare")
def _():
    r, bl = bois("d9442f", e=.7), bois("f4ecda", e=.7); R = lambda z: .185 - .085 * z / .62
    tour([(.23, 0), (.235, .03), (.21, .06), (.19, .075)], matiere("pierre", "a9a399"), 36)
    for k in range(5): a, z = .07 + k * .112, .07 + (k + 1) * .112; tour([(R(a - .07), a), (R(z - .07), z)], [r, bl][k % 2], 36, uv=(1, 1))
    tour([(.1, .63), (.155, .645), (.155, .67), (0, .672)], bois("d9442f"), 32); n = 12
    for k in range(n): a = tau * k / n; barre((.148 * cos(a), .148 * sin(a), .67), (.148 * cos(a), .148 * sin(a), .735), .005, uni("f4ecda"), 6)
    [anneau(.148, .007, uni("f4ecda"), at=(0, 0, z), n=36, nn=6) for z in (.705, .738)]; boule((0, 0, .74), (.045, .045, .05), lueur("ffe48a", 2)); tour([(.082, .672), (.082, .82)], verre("cfe9f0", .35), 24); [barre((.083 * cos(tau * k / 8), .083 * sin(tau * k / 8), .67), (.083 * cos(tau * k / 8), .083 * sin(tau * k / 8), .82), .006, uni("4a5560"), 6) for k in range(8)]
    tour([(.105, .815), (.11, .83), (.08, .885), (.03, .93), (0, .935)], laque("d9442f", rough=.4), 32, doux=2); boule((0, 0, .95), .02, laque("d9442f")); barre((0, 0, .95), (0, 0, 1.0), .006, metal("8f8a82"))
    with pose((0, -.192, .06)): plaque([(-.05, 0), (.05, 0), (.05, .1)] + [(.05 * cos(pi * k / 8), .1 + .05 * sin(pi * k / 8)) for k in range(1, 8)] + [(-.05, .1)], .03, bois(BRUN), r=.006); boule((.03, -.018, .07), .008, metal(LAITON))
    [boule((q * sin(a), -q * cos(a), z), (.024, .012, .034), laque("3a4a58", rough=.2)) for q, a, z in ((.137, .3, .42), (.118, -.5, .55))]
@deco("caneton", "cabine", tris=16000)
def _():
    b, m = bois(BRUN2), motif("cabine", (4, 1), autre=("h-cote", (3, 1)), relief=1.2); W, d, h = .27, .24, .44
    [boite((0, -.27 + k * .078, .1), (.72, .07, .026), bois([BRUN, "96602f"][k % 2]), .006) for k in range(8)]; [barre((x, y, 0), (x, y, .1), .03, b) for x in (-.3, .3) for y in (-.24, .24)]
    with pose((0, .02, .113)):
        P = [(-W, 0), (W, 0), (W, h), (0, h + .2), (-W, h)]
        for s in (-1, 1): plaque(P if True else P, .02, m, at=(0, s * d, 0), r=.002)
        for s in (-1, 1):
            with pose((s * W, 0, 0), (0, 0, 90)): plaque([(-d, 0), (d, 0), (d, h), (-d, h)], .02, m, r=.002)
        [boite((s * W, t * d, h / 2), (.036, .036, h), bois(BLANC), .006) for s in (-1, 1) for t in (-1, 1)]
        boite((0, -d - .014, .17), (.18, .018, .34), bois(BRUN), .006); [boite((s * .1, -d - .014, .18), (.022, .026, .37), bois(BLANC), .005) for s in (-1, 1)]; boite((0, -d - .014, .36), (.22, .026, .022), bois(BLANC), .005); boule((.06, -d - .03, .17), .011, metal(LAITON))
        with pose((0, -d - .025, .255), (90, 0, 0)): anneau(.036, .009, bois(BLANC), n=22, nn=6); boule((0, 0, 0), (.033, .033, .006), laque("9fd0e0"))
        for s in (-1, 1):
            with pose((0, 0, h + .215), (0, s * 36.5, 0)): [boite((s * (.045 + i * .083), 0, .008 + .004 * (4 - i)), (.095, 2 * d + .14, .02), bois([CORAIL, "e8705a", "f3917a"][i % 3], e=.7), .006, (0, s * 3, 0)) for i in range(5)]
    [boite((0, -.33 - .07 * k, .075 - .045 * k), (.24, .075, .02), bois(BRUN), .005) for k in range(2)]
@deco("caneton", "barque")
def _():
    b, t = bois(BRUN, e=.7), laque(TURQ, rough=.5); n = 26
    def coque(k, z0, z1, m, e=.016, uv=(1, 1)):
        def f(u, v):
            x = -1 + 2 * u; w = (1 - abs(x) ** 2.6) ** .75; z = z0 + (z1 - z0) * v; q = (z / .26) ** .5; rel = .1 * abs(x) ** 3
            return (.5 * x * (.86 + .14 * q), k * .2 * w * q, .015 + z + rel)
        drap(f, n, 6, m, ep=e, uv=uv)
    with pose((0, 0, .02), (6, 0, 16)):
        for s in (-1, 1): [coque(s, i * .052, (i + 1) * .052 + .004, bois([BRUN, "b5763b"][i % 2], e=.7)) for i in range(4)]; coque(s, .208, .262, t, .02); tube([(.5 * (-1 + 2 * k / 20), s * .203 * (1 - abs(-1 + 2 * k / 20) ** 2.6) ** .75, .28 + .1 * abs(-1 + 2 * k / 20) ** 3) for k in range(21)], .014, b, n=8, k=1)
        tube([(-.52, 0, .39), (-.46, 0, .2), (-.3, 0, .03), (0, 0, .015), (.3, 0, .03), (.46, 0, .2), (.52, 0, .39)], .018, b, n=8); boite((0, 0, .07), (.62, .2, .015), bois("96602f"), .005); [boite((x, 0, .2), (.1, w, .02), b, .007) for x, w in ((-.24, .32), (.04, .36), (.3, .28))]
        for s, a in ((-1, 6), (1, -9)):
            with pose((0, s * .1, .235), (0, -4, a)): barre((-.34, 0, 0), (.24, 0, .03), .012, bois("cf9a5c")); boule((-.4, 0, -.005), (.1, .036, .009), bois("cf9a5c"))
        L = [(-.4 + .1 * k, -.02 - .2 * (1 - abs((-.4 + .1 * k) / .5) ** 2.6) ** .75, .21 - .04 * (k % 2) + .1 * abs((-.4 + .1 * k) / .5) ** 3) for k in range(9)]; tube(L, .009, corde("d9bd88", rep=(1, 1)), n=6, uv=(1, 60))
@deco("caneton", "coffre")
def _():
    b, m, o = bois(BRUN2), metal("5f5a5c", rough=.45), metal("f0b93a", rough=.3); W, d, h = .4, .26, .3
    for i in range(3): z = .055 + i * .1; [boite((0, s * d, z), (2 * W, .035, .094), b, .008) for s in (-1, 1)]; [boite((s * W, 0, z), (.035, 2 * d, .094), b, .008) for s in (-1, 1)]
    boite((0, 0, .02), (2 * W, 2 * d, .03), b, .006); boule((0, 0, .27), (W - .02, d - .02, .09), metal("d9992e", rough=.4), n=24)
    for k in range(70): a = k * 2.4; r = math.sqrt((k + .5) / 70); tour([(0, 0), (.034, 0), (.036, .004), (.034, .009), (.026, .008), (0, .008)], o, 14, at=((W - .06) * r * cos(a), (d - .06) * r * sin(a), .3 + .07 * (1 - r * r)), rot=(40 * sin(k * 1.7), 40 * cos(k * 2.3), 0))
    for x in (-.32, 0, .32): boite((x, -d - .012, .15), (.05, .02, .31), m, .005); [boule((x, -d - .024, z), .009, m, n=8) for z in (.05, .15, .25)]
    for s in (-1, 1): [boite((s * W, t * d, .15), (.06, .06, .31), m, .008) for t in (-1, 1)]; anneau(.045, .01, m, at=(s * (W + .03), 0, .18), rot=(90, 0, 90), n=20, nn=6)
    boite((0, -d - .026, .24), (.1, .02, .1), metal(LAITON), .008); boule((0, -d - .04, .24), (.012, .006, .016), uni("2a1f18"))
    with pose((0, d, .31), (-74, 0, 0)):
        with pose((0, -d, 0)):
            n = 9; A = lambda k: (d * cos(pi * k / n), .02 + .19 * sin(pi * k / n))
            for k in range(n): (y0, z0), (y1, z1) = A(k), A(k + 1); boite((0, (y0 + y1) / 2, (z0 + z1) / 2), (2 * W, math.hypot(y1 - y0, z1 - z0) * 1.04, .032), b, .007, (degs(math.atan2(z1 - z0, y1 - y0)), 0, 0))
            for s in (-1, 1): plaque([(-d, 0)] + [(-p[0], p[1]) for p in (A(k) for k in range(n + 1))] + [(d, 0)], .03, b, at=(s * W, 0, 0), rot=(0, 0, 90), r=.004)
            for x in (-.32, 0, .32, -W, W): tube([(x, 1.06 * A(k)[0], 1.07 * A(k)[1]) for k in range(n + 1)], .02, m, n=8, k=2, plat=.5, normale=(0, 0, 1)) if False else [boite((x, 1.03 * (A(k)[0] + A(k + 1)[0]) / 2, 1.05 * (A(k)[1] + A(k + 1)[1]) / 2 + .004), (.05, .105, .034), m, .004, (degs(math.atan2(A(k + 1)[1] - A(k)[1], A(k + 1)[0] - A(k)[0])), 0, 0)) for k in range(n)]
@deco("caneton", "ancre")
def _():
    m = metal("5a5e66", rough=.5); c = corde("d3b27a", rep=(1, 1))
    for k in range(3): tube([((.3 + .02 * k) * cos(a) * 1.1, (.26 + .02 * k) * sin(a) + .02, .03 + .045 * k * (.5 + .5 * sin(a + k))) for a in (tau * j / 16 for j in range(16))], .027, c, n=8, k=2, ferme=True, uv=(1, 60))
    with pose((.0, .02, .1), (-10, 14, 0)):
        barre((0, 0, 0), (0, 0, .68), .036, m, 14, r2=.03); anneau(.075, .021, m, at=(0, 0, .77), rot=(90, 0, 0), n=28); barre((-.19, 0, .58), (.19, 0, .58), .026, m); [boule((s * .2, 0, .58), .04, m) for s in (-1, 1)]
        tube([(-.34, 0, .27), (-.27, 0, .09), (-.12, 0, -.005), (0, 0, -.02), (.12, 0, -.005), (.27, 0, .09), (.34, 0, .27)], [.018, .036, .044, .046, .044, .036, .018], m, n=12)
        for s in (-1, 1): plaque([(s * p[0], p[1]) for p in ((.24, .2), (.33, .16), (.44, .22), (.345, .37))][::s], .05, m, r=.012)
        tube([(.0, -.02, .74), (.08, -.05, .62), (.0, -.055, .5), (-.075, .0, .42), (.0, .05, .34), (.07, 0, .26), (0, -.06, .16), (-.12, -.14, .0), (-.25, -.2, -.07)], .021, c, n=8, uv=(1, 50))
