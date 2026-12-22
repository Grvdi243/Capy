"""Les 50 jouets (environ 1 unité), d'après design/garde-robe/planche-*.jpg."""
from atelier import *
J = {}
def jouet(look, nom, **k):
    def f(fn): J[f"{look}-{nom}"] = (fn, k); return fn
    return f
OR, ENCRE = "d9a441", "2b2730"

# ---------------------------------------------------------------- Angora blanc
@jouet("chat-blanc", "pelote")
def _():
    c, r, e = "c8283c", .5, .052
    m = [corde(c, rep=(1, 1)), corde(ton(c, .86), rep=(1, 1))]; boule((0, 0, r), r * .9, uni(ton(c, .65)))
    for g in range(5):
        with pose((0, 0, r), (g * 61, g * 47, g * 73)):
            for k in range(-3, 4):
                z = k * e * 1.75; q = math.sqrt((r * .95) ** 2 - z * z); anneau(q, e, m[(g + k) % 2], at=(0, 0, z), n=36, nn=7, uv=(1, 30))
    tube([(r * .5, -r * .5, r * .3), (r * .95, -r * .75, .07), (r * 1.5, -r * .8, .055), (r * 1.7, -r * 1.2, .055), (r * 1.25, -r * 1.55, .055)], e, m[0], n=8, uv=(1, 22))

@jouet("chat-blanc", "souris-velours")
def _():
    v, r = matiere("velours", "efe2cf"), matiere("velours", "eda3a0")
    boule((0, .08, .27), (.27, .42, .26), v); boule((0, -.3, .24), (.17, .27, .17), v)
    for s in (-1, 1):
        boule((s * .16, -.2, .45), (.13, .045, .14), v, (12, 0, s * 12)); boule((s * .16, -.232, .45), (.095, .03, .1), r, (12, 0, s * 12))
        boule((s * .12, -.44, .31), .032, laque(ENCRE)); boule((s * .13, -.18, .05), (.07, .12, .05), r); boule((s * .15, .3, .05), (.08, .14, .05), r)
        for k in (-1, 0, 1): tube([(s * .06, -.53, .22), (s * .3, -.56, .22 + k * .05)], .004, uni("fff8ee"), n=4, k=1)
    boule((0, -.57, .25), .035, laque("e07f86"))
    tube([(0, .46, .2), (.1, .7, .06), (.36, .66, .04), (.5, .4, .04), (.62, .12, .04)], [.05, .05, .06], matiere("velours", "e88f96"), n=8, plat=.35, normale=(0, 0, 1))

def plume(at, L, l, m, rot=(0, 0, 0), tige="e8c9b8"):
    with pose(at, rot):
        for s in (-1, 1):
            drap(lambda u, v, s=s: (s * u * l * sin(pi * min(1, .08 + .92 * v)) ** .6 * (1 + .07 * sin(v * 60)), .18 * L * v * v - .1 * l * u, L * v), 4, 22, m, ep=.006)
        tube([(0, 0, -.05 * L), (0, .05 * L, .5 * L), (0, .17 * L, L)], [.011, .008, .003], uni(tige), n=5, k=3)

@jouet("chat-blanc", "plumeau", ombre=.2)
def _():
    o = metal(OR)
    with pose((0, 0, .1), (0, 58, 0)):
        barre((0, 0, -.62), (0, 0, .12), .034, o); tour([(.03, 0), (.06, .02), (.06, .12), (.045, .15)], o, at=(0, 0, .08)); boule((0, 0, -.63), .042, o); anneau(.045, .01, o, at=(0, -.06, .06), rot=(90, 0, 0))
        for k in range(22): plume((0, 0, .2), .5 + .18 * RND.random(), .11, uni(["f3b4bf", "ee93a4", "f9d3d8", "d4506b"][k % 4]), (0, 10 + 34 * k / 22, degs(k * 2.4)))

@jouet("chat-blanc", "ruban")
def _():
    with pose((-.55, 0, .05), (0, 32, 0)):
        barre((0, 0, 0), (0, 0, .42), .05, bois("d6a26a"), r2=.035); barre((0, 0, .4), (0, 0, 1.05), .026, bois("d6a26a")); tour([(.04, 0), (.05, .03), (.04, .07)], metal(OR), at=(0, 0, .4)); boule((0, 0, 1.06), .035, metal(OR))
    pts = [(.02, 0, .93), (.2, -.1, .72), (.42, -.05, .42)] + [(.3 + (.46 - .028 * k) * cos(k * .72 + .1), (.46 - .028 * k) * sin(k * .72 + .1) * .9, .32 - .018 * k) for k in range(13)]
    tube(pts, .085, uni("d8364f", rough=.35), n=10, k=6, plat=.12, normale=(0, 0, 1)); tube([(x, y, z + .014) for x, y, z in pts], .08, uni("f3a9b4", rough=.35), n=10, k=6, plat=.05, normale=(0, 0, 1))

@jouet("chat-blanc", "boite-musique")
def _():
    iv, rg, o = laque("f1e4c8"), laque("b92f42"), metal(OR)
    tour([(.4, .06), (.42, .1), (.42, .36), (.4, .4)], iv, 40); tour([(.45, .03), (.46, .06), (.46, .1), (.43, .12)], rg, 40); tour([(.44, .35), (.455, .37), (.455, .4), (.36, .41)], o, 40); boule((0, 0, .4), (.35, .35, .015), matiere("velours", "b92f42"))
    for a in (45, 135, 225, 315): boule((.33 * cos(radians(a)), .33 * sin(radians(a)), .03), .045, o)
    for k in range(10):
        a = tau * k / 10
        with pose((.425 * cos(a), .425 * sin(a), .23), (0, 0, degs(a) + 90)):
            for x in (-.05, .05): anneau(.045, .009, o, at=(x, 0, 0), rot=(90, 0, 0), n=18, nn=6)
    with pose((0, .43, .42), (-108, 0, 0)):
        with pose((0, -.43, 0)): tour([(0, .13), (.2, .12), (.36, .08), (.43, .02), (.44, 0), (.4, 0), (.33, .06), (0, .1)], iv, 40); anneau(.435, .018, o, n=40); anneau(.3, .01, o, at=(0, 0, .1), n=36)
    tour([(.13, .41), (.13, .46), (.1, .47)], o, 28); c = laque("f7e9d8")
    with pose((0, 0, .47)):
        boule((0, 0, .14), (.07, .06, .1), c); boule((0, -.01, .28), (.095, .08, .08), c)
        for s in (-1, 1):
            barre((s * .06, 0, .33), (s * .075, 0, .385), .03, c, r2=.006); tube([(s * .05, 0, .18), (s * .13, -.02, .2), (s * .17, -.02, .28)], [.026, .02, .022], c, n=8); boule((s * .035, -.085, .285), .009, uni(ENCRE))
        tube([(-.02, 0, .08), (-.02, 0, 0)], .028, c, n=8); tube([(.03, 0, .08), (.12, -.02, .06), (.16, -.02, .12)], [.03, .024], c, n=8); tour([(.05, .1), (.15, .06), (.16, .055), (.05, .13)], uni("f0a3b0"), 24, onde=lambda a, t: 1 + .1 * sin(a * 8) * (1 - t)); boule((0, -.09, .265), .01, uni("d4506b"))

# ---------------------------------------------------------------- Chat gris
@jouet("chat-gris", "souris-mecanique")
def _():
    bl, ag = metal("4a6f96", rough=.35), metal("c3c7cc")
    boule((0, .05, .3), (.27, .5, .27), bl); boule((0, -.36, .27), (.17, .26, .17), ag); boite((0, .05, .1), (.36, .7, .07), ag, .03)
    for s in (-1, 1):
        boule((s * .17, -.25, .47), (.12, .03, .13), ag, (0, 0, s * 15)); boule((s * .11, -.5, .33), .03, laque(ENCRE))
        for y in (-.2, .3):
            with pose((s * .2, y, .1), (0, 90, 0)): tour([(.1, -.035), (.11, -.02), (.11, .02), (.1, .035)], ag, 24); boule((0, 0, s * .035), (.05, .05, .02), metal(OR))
        with pose((s * .245, .08, .31), (0, 90, 0)): anneau(.13, .02, metal("e3a63a")); anneau(.075, .02, metal("b8652f"))
        for k in (-1, 0, 1): tube([(s * .06, -.6, .26), (s * .3, -.66, .27 + k * .05)], .005, ag, n=4, k=1)
        anneau(.07, .02, ag, at=(.6, .12, .36 + s * .075), rot=(90, 0, 0), n=20, nn=7)
    tube([(0, -.35, .5), (0, .05, .575), (0, .45, .47)], .022, metal("e3a63a"), n=6); boule((0, -.62, .27), .035, laque(ENCRE))
    tube([(0, .53, .3), (.05, .75, .36), (0, .95, .52), (.1, 1.08, .6)], [.022, .012], ag, n=7); barre((.25, .12, .36), (.52, .12, .36), .022, ag)

@jouet("chat-gris", "avion")
def _():
    j = uni("e8b23e", rough=.8)
    def aile(s, a, b, m, dz=0): drap(lambda u, v: (s * (.03 + (a + (b - a) * u) * (.02 + v)), -.75 + 1.5 * v, .33 + .06 * (a + (b - a) * u) * v + dz), 3, 3, m, ep=.012)
    for s in (-1, 1):
        aile(s, 0, .72, j); aile(s, .34, .46, uni("2f4f7c"), .008); aile(s, .5, .56, uni("a5583a"), .008)
        drap(lambda u, v, s=s: (s * .03 * (1 - u), -.75 + 1.5 * v, .33 - .3 * u * (.05 + .95 * v)), 3, 3, uni("d39b2c"), ep=.01)

@jouet("chat-gris", "de")
def _():
    boite((0, 0, .42), (.84, .84, .84), matiere("velours", "a5633a"), .13, seg=5); p = matiere("velours", "27375f"); d, q = .2, .385
    X, Yy, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    def pts(l, n, e, f):
        for a, b in l: boule(V(n) * .425 + V(e) * a + V(f) * b + V((0, 0, .42)), tuple(.02 if abs(x) > .5 else .075 for x in n), p, n=14)
    pts([(-d, -d), (-d, d), (0, 0), (d, -d), (d, d)], (0, -1, 0), X, Z); pts([(-d, d), (0, 0), (d, -d)], X, Yy, Z); pts([(a, b) for a in (-d, d) for b in (-d, 0, d)], Z, X, Yy); pts([(0, 0)], (-1, 0, 0), Yy, Z); pts([(-d, -d), (d, d)], Yy, X, Z)
    c = corde("e8c98a", rep=(1, 1))
    for s in (-1, 1):
        for t in (-1, 1):
            for a, b in (((s * q, t * q, .1), (s * q, t * q, .74)), ((s * q, -.32, .42 + t * q), (s * q, .32, .42 + t * q)), ((-.32, s * q, .42 + t * q), (.32, s * q, .42 + t * q))): barre(a, b, .02, c, 7)

def noeud_boule(cs, r=.45, e=.06):
    boule((0, 0, r + e * .6), r * .84, uni(ton(cs[0], .5)))
    for g, rot in enumerate([(0, 0, 0), (90, 0, 0), (0, 90, 0), (45, 35, 0), (-45, 35, 90), (50, -40, 40)]):
        with pose((0, 0, r + e * .6), rot):
            for k in (-2, -1, 0, 1, 2):
                z = k * e * 1.85; q = math.sqrt(r * r - z * z); w = lambda j: q * (1 + .05 * sin(3 * tau * j / 18 + g))
                tube([(w(j) * cos(tau * j / 18), w(j) * sin(tau * j / 18), z) for j in range(18)], e, corde(cs[(g + k) % len(cs)], rep=(1, 1)), n=7, k=2, ferme=True, uv=(1, 30))
@jouet("chat-gris", "balle-corde")
def _(): noeud_boule(["cdb185", "38557f", "cdb185", "a9622f", "d9a33a"])

@jouet("chat-gris", "oiseau")
def _():
    b, r, j = matiere("velours", "2f5480"), matiere("velours", "a5592f"), matiere("velours", "e2a838"); ar = metal("b9bdc2")
    tour([(.24, 0), (.26, .02), (.26, .06), (.22, .08)], bois("8a4f2c"))
    tube([(.05 + .03 * cos(k * 1.5) + .16 * sin(min(1, k / 60) * pi), .03 * sin(k * 1.5), .07 + k * .0165) for k in range(66)] + [(-.12, 0, 1.2)], .011, ar, n=6, k=1); tube([(-.12, 0, 1.2), (-.13, 0, 1.0)], .008, corde("e8d6b0"), n=5, k=1)
    with pose((-.13, 0, .72), s=1.25):
        boule((0, 0, 0), (.27, .17, .2), b, (0, 14, 0)); boule((-.04, 0, -.05), (.2, .165, .15), j); boule((-.21, 0, .15), (.13, .125, .125), b); boule((-.24, 0, .11), (.09, .115, .07), j)
        barre((-.32, 0, .14), (-.42, 0, .12), .035, uni("3a2a22"), r2=.004)
        for s in (-1, 1): boule((-.26, s * .115, .17), .02, laque(ENCRE)); boule((.05, s * .16, .03), (.17, .035, .1), r, (0, 22, 0)); boule((.12, s * .175, 0), (.12, .03, .06), matiere("velours", "7f4021"), (0, 26, 0))
        for k in (-1, 0, 1): boule((.35, k * .035, -.09 + abs(k) * .01), (.17, .035, .025), b, (0, 20, k * 8))

# ---------------------------------------------------------------- Renard vanille
@jouet("renard-vanille", "pomme-pin")
def _():
    M = [matiere("laine", c) for c in ("b6a3d6", "e6b548", "9fb38c", "f1e6cf", "cdbde6")]
    with pose((0, 0, .36), (0, 68, 20)):
        boule((0, 0, 0), (.27, .27, .42), matiere("laine", "8fa37c"))
        for i in range(9):
            t = i / 8; z = -.42 + .84 * t; r = .33 * sin(pi * (.12 + .8 * (1 - t))) ** .7 + .03; n = max(4, round(13 * r / .36))
            for k in range(n):
                a = tau * (k + .5 * (i % 2)) / n
                with pose((r * .8 * cos(a), r * .8 * sin(a), z), (0, 0, degs(a))): boule((.04, 0, .03), (.045, .092, .11), M[(i * 2 + k * 3) % 5], (0, 36, 0), n=10)
        tube([(0, 0, -.45), (.08, 0, -.6), (0, 0, -.68), (-.08, 0, -.6), (0, 0, -.45)], .022, corde("dcc08c"), n=6)

@jouet("renard-vanille", "cerceau")
def _():
    with pose((0, 0, .12), (4, 0, 0)):
        anneau(.45, .055, bois("d9ab72"), n=48, nn=12, uv=(1, 6))
        for k in range(9):
            a = tau * k / 9; x, y = .45 * cos(a), .45 * sin(a)
            for s in (-1, 1): feuille((x, y, .05), .24, .13, matiere("laine", ["8da77d", "a8bb8c"][s > 0]), (0, -20, degs(a) + s * 65), .1)
            if k % 3: fleur((x, y, .08), .13, matiere("laine", ["b9a5dc", "f0e2b6", "e8b84c"][k % 3]), matiere("laine", ["e9b43d", "b9a5dc"][k % 3 == 2]), 5, (-78, 0, k * 40))

@jouet("renard-vanille", "papillon")
def _():
    with pose((-.42, 0, .06), (0, 40, 0)):
        barre((0, 0, -.05), (0, 0, .3), .05, bois("d6a26a"), r2=.035); tube([(0, 0, .28), (.02, 0, .7), (-.04, 0, 1.08)], .018, uni("86a070"), n=7)
        with pose((-.05, -.02, 1.08), (0, -30, 0)):
            tour([(0, -.2), (.03, -.17), (.035, 0), (.045, .1), (.03, .18), (0, .2)], matiere("laine", "8a6a4c"), 10)
            for s in (-1, 1):
                for c, m1, m2 in (([(.02, .02), (.16, .08), (.4, .2), (.46, .38), (.36, .48), (.16, .34), (.03, .12)], "b6a0d8", "f2d78a"), ([(.03, -.08), (.14, -.28), (.28, -.3), (.33, -.12), (.2, 0), (.02, 0)], "e6b548", "f6ecd2")):
                    C = [(s * p.x, p.z) for p in courbe([(x, 0, z) for x, z in c], 4, True)][::s]; g = (sum(p[0] for p in C) / len(C), sum(p[1] for p in C) / len(C))
                    with pose(rot=(0, 0, s * 14)): plaque(C, .03, matiere("laine", m1), r=.01); plaque([(g[0] + (x - g[0]) * .62, g[1] + (z - g[1]) * .62) for x, z in C], .05, matiere("laine", m2), r=.01); boule((g[0], -.03, g[1]), (.05, .02, .05), matiere("laine", "8da77d"))
                tube([(s * .01, 0, .19), (s * .07, -.02, .32), (s * .13, -.02, .37)], .007, uni("5d4a38"), n=5); boule((s * .13, -.02, .37), .016, uni("5d4a38"))

@jouet("renard-vanille", "marguerite")
def _():
    boule((0, 0, .46), .38, matiere("laine", "e6b548"))
    for i, (n, inc, c) in enumerate([(16, 90, "e6b548"), (16, 66, "f6eedb"), (14, 42, "e6b548"), (12, 24, "f8f2e2"), (14, 118, "f6eedb"), (12, 144, "e6b548")]):
        for k in range(n):
            a = tau * (k + .5 * (i % 2)) / n; b = radians(inc); d = V((sin(b) * cos(a), -cos(b), sin(b) * sin(a)))
            q = d.to_track_quat("Z", "X"); t = V((cos(b) * cos(a), sin(b), cos(b) * sin(a))).normalized(); w = d.cross(t)
            PILE.append(PILE[-1] @ Matrix(((w.x, t.x, d.x, d.x * .42), (w.y, t.y, d.y, d.y * .42), (w.z, t.z, d.z, d.z * .42 + .46), (0, 0, 0, 1))))
            boule((0, 0, 0), (.075, .135, .03), matiere("laine", c), n=8); PILE.pop()
    boule((0, -.41, .46), (.12, .07, .12), matiere("laine", "b6a0d8"), n=14)

@jouet("renard-vanille", "quilles")
def _():
    for x, y, h, c in ((-.3, .06, .82, "b7a0d6"), (.02, -.16, .74, "e9b43d"), (.34, .1, .86, "9db68c")):
        with pose((x, y, 0), s=h):
            tour([(.13, 0), (.155, .03), (.15, .16), (.09, .5), (.085, .66)], bois("dcae78"), 20, doux=3); tour([(.06, .62), (.2, .6), (.235, .64), (.2, .8), (.1, .93), (0, .97)], laque(c, rough=.4), 24, doux=3)
            for k in range(8):
                a = k * 2.4 + 2; t = [.9, .83, .76][k % 3]; q = {.9: .13, .83: .19, .76: .218}[t]; boule((q * cos(a), q * sin(a), t), (.034, .034, .034), uni("fbf4e2"), n=10)

# ---------------------------------------------------------------- Renard roux
@jouet("renard-roux", "boomerang")
def _():
    L = courbe([(-.75, 0, -.28), (-.42, 0, .02), (0, 0, .28), (.42, 0, .02), (.75, 0, -.28)], 10); n = len(L) - 1
    def bras(e, m, a=0, b=1):
        i0, i1 = round(a * n), round(b * n)
        def pt(u, v):
            i = min(i1, i0 + round(v * (i1 - i0))); T = (L[min(n, i + 1)] - L[max(0, i - 1)]).normalized(); q = tau * u; bout = min(1, .35 + .22 * min(i, n - i)) ** .5
            return L[i] + V((-T.z, 0, T.x)) * .15 * bout * (1 + (e - .05) * 3) * cos(q) + V((0, e * sin(q), 0))
        drap(pt, 20, i1 - i0 + 1, m, ep=0, fu=True)
    with pose((0, 0, .3), (-50, 0, -14)):
        bras(.05, bois("d9ab72"))
        for p in (L[0], L[-1]): boule(p, (.09, .05, .085), bois("d9ab72"), n=14)
        for a, b, c in ((.1, .15, "2f6a48"), (.15, .175, "f0e2c4"), (.175, .25, "b04a2c"), (.85, .9, "2f6a48"), (.825, .85, "f0e2c4"), (.75, .825, "b04a2c")): bras(.056, uni(c), a, b)

@jouet("renard-roux", "corde")
def _():
    M = [corde(c, rep=(1, 1)) for c in ("b4552f", "e9d8b4", "3b6a4a")]
    with pose((0, 0, .15), (0, 0, 28)):
        for k in range(3): tube([(-.62 + 1.24 * t / 40, .075 * cos(t * .55 + tau * k / 3), .075 * sin(t * .55 + tau * k / 3)) for t in range(41)], .075, M[k], n=8, k=1, uv=(1, 18))
        for x in (-.42, .42):
            for k in range(3): tube([(x + .11 * sin(2 * a + k * .6), .15 * cos(a + tau * k / 3), .15 * sin(a + tau * k / 3)) for a in (tau * j / 12 for j in range(12))], .085, M[k], n=8, k=2, ferme=True, uv=(1, 10))
        for s in (-1, 1):
            for k in range(30):
                a = k * 2.4; r = .1 * math.sqrt(k / 30); tube([(s * .56, r * cos(a), r * sin(a)), (s * .78, r * 1.7 * cos(a), r * 1.7 * sin(a)), (s * (.92 + .05 * RND.random()), r * 2.3 * cos(a), r * 2.3 * sin(a) - .02)], .021, M[k % 3], n=5, k=2, uv=(1, 5))

@jouet("renard-roux", "gland")
def _():
    with pose((0, 0, .44), (0, 34, 20)):
        tour([(0, -.42), (.06, -.38), (.22, -.24), (.32, 0), (.33, .16), (.28, .24)], matiere("toile", "a8542e", rep=(9, 5)), 28, doux=3)
        tour([(.3, .1), (.37, .12), (.39, .2), (.33, .34), (.18, .43), (0, .46)], matiere("tricot", "4b6b3b", rep=(5, 2)), 28, doux=3, onde=lambda a, t: 1 + .025 * sin(a * 9)); tube([(0, 0, .44), (.03, 0, .54), (.1, 0, .6)], [.05, .045], matiere("laine", "5d4a30"), n=8)
        for a in (.4, 2.5, 4.6): tube([(.335 * cos(a) * k, .335 * sin(a) * k, z) for k, z in ((.35, -.36), (.75, -.2), (.98, 0), (1.0, .1))], .008, uni("efcf9c"), n=5)

@jouet("renard-roux", "cerf-volant")
def _():
    v, c, r = "3b6e4e", "f0e3c6", "b8502e"; h, b, l = .5, -.72, .45; f = corde("e9d8b4")
    with pose((0, 0, .8), (-14, 0, 12)):
        for p, col in (([(0, 0), (l, 0), (0, h)], v), ([(0, 0), (0, h), (-l, 0)], r), ([(0, 0), (-l, 0), (0, b)], c), ([(0, 0), (0, b), (l, 0)], "d8743f")): plaque(p, .012, matiere("toile", col, rep=(8, 8)), r=.002)
        barre((0, -.02, b), (0, -.02, h), .014, bois("cf9a5c")); barre((-l, -.03, 0), (l, -.03, 0), .014, bois("cf9a5c")); boule((0, -.03, 0), .03, f)
        L = [(0, 0, b), (.14, -.05, b - .06), (.42, -.1, b - .04), (.62, -.12, b + .04), (.86, -.14, b - .05)]; tube(L, .009, f, n=5)
        for k, p in enumerate(courbe(L, 6)[5::6]): noeud(p, .17, matiere("toile", [r, v, c, r][k % 4], rep=(3, 3)), (0, 30 * k, 0), pans=0)

@jouet("renard-roux", "disque")
def _():
    v = "2f6f4c"
    with pose((0, 0, .16), (16, 0, 0)):
        tour([(.46, -.09), (.5, -.08), (.53, -.03), (.52, .02), (.47, .055), (.4, .06), (.38, .05), (.36, .06), (.31, .065), (.29, .055), (.27, .066), (.2, .07), (0, .07)], laque(v, rough=.42), 48, lisse=70); tour([(0, .055), (.42, .045), (.48, 0), (.46, -.09)], laque(ton(v, .8), rough=.5), 48)
        anneau(.235, .009, uni("d98a4e"), at=(0, 0, .068), n=40, nn=6); fleur((0, 0, .075), .13, uni("d98a4e"), uni(v), 3, (-90, 0, 0), ep=.06)

# ---------------------------------------------------------------- Alpaga beige
LAINES = ["d3246a", "1f97a0", "f2b632", "e8622f", "7d3b8f"]
@jouet("alpaga-beige", "pompon", tris=9000, ombre=.4)
def _(): pompon((0, 0, .5), .5, [matiere("laine", c) for c in LAINES], 380, .095)
@jouet("alpaga-beige", "balle-tissee")
def _(): boule((0, 0, .48), .48, motif("andin", (2, 1), autre=("h-tricot", (10, 7)), relief=2), n=36)
@jouet("alpaga-beige", "toupie")
def _():
    with pose((0, 0, .06), (0, 20, 0)):
        tour([(0, 0), (.03, .03), (.2, .28), (.42, .52)], bois("d9a868"), 36, doux=3)
        L = courbe([(0, 0, 0), (.03, .03, 0), (.2, .28, 0), (.42, .52, 0)], 6); R = lambda z: float(np.interp(z, [p.y for p in L], [p.x for p in L])) + .008
        for a, b, c in ((.2, .3, "c9285f"), (.3, .36, "f2b632"), (.36, .5, "1f97a0")): tour([(R(a + (b - a) * k / 4), a + (b - a) * k / 4) for k in range(5)], laque(c), 36)
        tour([(.42, .515), (.47, .55), (.48, .6), (.44, .66)], laque("e8622f"), 36, doux=2); tour([(.44, .655), (.3, .72), (.12, .76), (0, .77)], laque("c9285f"), 36, doux=2)
        for q, z, c in ((.36, .7, "f2b632"), (.26, .735, "1f97a0"), (.17, .755, "f4e8d0")): anneau(q, .018, laque(c), at=(0, 0, z), n=36, nn=7)
        for k in range(14): a = tau * k / 14; boule((.485 * cos(a), .485 * sin(a), .6), (.026, .026, .035), laque("f4e8d0"), n=8)
        tour([(.05, .74), (.045, .9), (.075, .98), (.07, 1.04), (0, 1.07)], bois("d9a868"), 18, doux=3)
@jouet("alpaga-beige", "poupee")
def _():
    m, b = matiere("tricot", "c8552c", rep=(1, 1)), matiere("tricot", "f0dfc2", rep=(3, 2))
    boule((0, .1, .46), (.21, .34, .21), m, uv=(7, 4)); boule((0, .1, .47), (.222, .2, .222), motif("andin", (2, 1), autre=("h-tricot", (9, 6)), relief=2)); tube([(0, -.14, .5), (0, -.24, .72), (0, -.27, .95)], [.17, .125, .12], m, n=16, uv=(5, 4)); boule((0, -.29, 1.02), (.14, .17, .14), m, uv=(5, 3)); boule((0, -.43, .99), (.085, .1, .075), b)
    for s in (-1, 1):
        tube([(s * .08, -.22, 1.12), (s * .1, -.21, 1.23), (s * .09, -.22, 1.3)], [.045, .04, .015], m, n=8); boule((s * .1, -.4, 1.06), .024, laque(ENCRE))
        for y in (-.08, .3): tube([(s * .11, y, .4), (s * .115, y, .06)], [.085, .075], m, n=12, uv=(3, 3)); tour([(.08, 0), (.085, .02), (.08, .08)], b, 12, at=(s * .115, y, 0))
        for k in range(5): gland((s * .215, -.02 + .06 * k, .4), .02, .06, matiere("laine", LAINES[k]), brins=5)
        tube([(s * .125, -.32, 1.0), (s * .1, -.42, 1.08)], .012, uni("1f97a0"), n=5, k=1)
    boule((0, .45, .54), .085, matiere("laine", "c8552c")); boule((0, -.52, 1.0), (.03, .02, .02), uni("4a3026"))
@jouet("alpaga-beige", "grelots")
def _():
    with pose((0, 0, .62)):
        anneau(.36, .06, bois("d9ab72"), rot=(80, 0, 0), n=48, nn=12, uv=(1, 6))
        for k, a in enumerate((-150, -110, -70, -30)):
            with pose((.36 * cos(radians(a)), 0, .36 * sin(radians(a))), (0, -(a + 90), 0)):
                for d in (-.03, 0, .03): anneau(.068, .02, matiere("laine", LAINES[k]), at=(d, 0, 0), rot=(0, 90, 0), n=18, nn=6)
                boule((0, 0, -.1), .034, laque(LAINES[k])); grelot((0, 0, -.2), .085)

# ---------------------------------------------------------------- Alpaga noir
@jouet("alpaga-noir", "lune")
def _():
    boule((0, 0, .46), .46, motif("lune", (2, 1), relief=.4), n=36)
    for k in range(11):
        z = (k * .37) % 1.7 - .85; q = math.sqrt(1 - z * z); d = V((q * cos(k * 2.4), q * sin(k * 2.4), z)); r = .06 + .035 * (k % 3)
        anneau(r, .02, uni("dfe4ee"), at=V((0, 0, .46)) + d * math.sqrt(.46 ** 2 - r * r) * .995, rot=[degs(a) for a in d.to_track_quat("Z", "Y").to_euler()], n=24, nn=7)
@jouet("alpaga-noir", "etoile")
def _():
    f = uni("4a3320")
    with pose((0, 0, .46), (-12, 0, 0)):
        C = courbe([(x, 0, z) for x, z in etoile(.52, .56)], 5, True); plaque([(p.x, p.z) for p in C], 0, matiere("toile", "e8b53e", rep=(14, 6)), bombe=.17)
        for k in range(len(C)):
            p, q = C[k] * .82, C[(k + 1) % len(C)] * .82; q = p.lerp(q, .55); barre((p.x, -.095, p.z), (q.x, -.095, q.z), .008, uni("8a5a1c"), 5, arrondi=False)
        for s in (-1, 1): tube([(s * .08, -.17, .02), (s * .125, -.165, .06), (s * .17, -.16, .02)], .013, f, n=6)
        tube([(-.08, -.17, -.06), (0, -.175, -.11), (.08, -.17, -.06)], .013, f, n=6)
@jouet("alpaga-noir", "maracas")
def _():
    K = [(max(0, p.x), p.y) for p in courbe([(.07, .05, 0), (.17, .14, 0), (.215, .3, 0), (.19, .46, 0), (.1, .57, 0), (0, .6, 0)], 4)]
    for s in (-1, 1):
        with pose((s * .2, s * .1, .22), (0, 62, 40 + s * 24)):
            tour([(0, -.62), (.05, -.6), (.055, -.5), (.035, -.2), (.045, .02), (.07, .06)], bois("cf9a5c"), 18, doux=2)
            for a, b, c in ((0, 6, "27386a"), (6, 9, "d9a441"), (9, 13, "c3c9d8"), (13, 16, "6d2f56"), (16, 20, "27386a")): tour(K[a:b + 1], laque(c), 28, lisse=80)
            for k in range(8): a = tau * k / 8; boule((.212 * cos(a), .212 * sin(a), .3), .03, laque("e9bd58"), n=8)
@jouet("alpaga-noir", "tambourin")
def _():
    cy = [(0, .012), (.03, .014), (.09, 0), (.092, .004), (.03, .02), (0, .018)]
    with pose((0, 0, .42), (62, 0, 0)):
        tour([(.45, -.1), (.5, -.1), (.5, .1), (.45, .1), (.45, -.1)], laque("6d2f56"), 48)
        for z in (-.1, .1): anneau(.485, .02, metal(OR), at=(0, 0, z), n=48, nn=6)
        for k in range(5):
            a = tau * k / 5 + .3; b = a + tau / 10; boule((.502 * cos(b), .502 * sin(b), 0), (.03, .03, .05), laque("e9bd58"), n=8)
            with pose((.48 * cos(a), .48 * sin(a), 0), (0, 0, degs(a))):
                boite((0, 0, 0), (.09, .27, .09), uni("2a1a28"), .01); barre((.02, 0, -.06), (.02, 0, .06), .01, metal("b9bdc2"))
                for z, rx in ((.018, 0), (-.018, 180)): tour(cy, metal("d8c08a"), 20, at=(.02, 0, z), rot=(rx, 0, 0))
@jouet("alpaga-noir", "fusee")
def _():
    tour([(.13, .1), (.2, .2), (.235, .4), (.23, .62)], laque("c9ced8"), 28, doux=3); tour([(.231, .6), (.235, .63), (.215, .82), (.185, .96)], bois("d9ab72"), 28, doux=2); tour([(.19, .95), (.14, 1.1), (.06, 1.24), (0, 1.29)], laque("27386a"), 28, doux=3); boule((0, 0, 1.3), .03, metal(OR))
    for z, r in ((.95, .19), (.61, .236)): anneau(r, .016, metal(OR), at=(0, 0, z), n=32, nn=7)
    with pose((0, -.215, .74), (90, 0, 0)): anneau(.08, .02, metal(OR)); boule((0, 0, 0), (.075, .075, .025), laque("4a7fb8"))
    tour([(.09, .02), (.13, .04), (.11, .12)], metal("8f96a3"), 20); A = [(p.x, p.z) for p in courbe([(.17, 0, .22), (.21, 0, .46), (.3, 0, .16), (.36, 0, .02), (.42, 0, 0), (.36, 0, .1)], 3, True)]
    A = [(p.x, p.z) for p in courbe([(.17, 0, .2), (.3, 0, .08), (.4, 0, 0), (.42, 0, .1), (.33, 0, .32), (.21, 0, .47)], 3, True)]
    for k in range(4):
        with pose(rot=(0, 0, 45 + 90 * k)): plaque(A, .05, laque("7d2f4c"), r=.015)

# ---------------------------------------------------------------- Lémur cendré
@jouet("lemur-cendre", "balle-corde")
def _():
    noeud_boule(["cda268", "b98a50"], .36, .052); c = corde("cda268", rep=(1, 1))
    for a in (0, 120, 240): boule((.4 * cos(radians(a)), .4 * sin(radians(a)), .4), .055, laque("e8822f"))
    tube([(0, 0, .75), (.06, 0, .9), (.1, 0, 1.12), (0, 0, 1.24), (-.1, 0, 1.12), (-.06, 0, .9), (0, 0, .75)], .035, c, n=8, uv=(1, 22)); anneau(.06, .035, c, at=(0, 0, .84), n=18, nn=7, uv=(1, 8))
@jouet("lemur-cendre", "mangue")
def _():
    with pose((0, 0, .36), (0, -28, 0)):
        def f(u, v): a, b = tau * u, pi * v; x, y, z = sin(b) * cos(a), sin(b) * sin(a), -cos(b); return (.32 * x + .07 * z * z - .05, .3 * y, .46 * z + .06 * x)
        drap(f, 28, 18, motif("mangue", relief=.6), ep=0, fu=True)
        tube([(0, 0, .42), (.02, 0, .52)], .03, matiere("laine", "7a5530"), n=8); feuille((.02, 0, .5), .42, .2, matiere("laine", "2f7a4c"), (0, 8, -20), .25)
@jouet("lemur-cendre", "hochet")
def _():
    barre((0, 0, 0), (0, 0, .5), .045, bois("cf9a5c")); boule((0, 0, .02), .06, bois("cf9a5c")); n = matiere("bois", "6d4529", e=1.4, relief=2)
    with pose((0, 0, .78)):
        for s in (-1, 1): tour([(.3, s * .035), (.29, s * .12), (.2, s * .24), (.07, s * .3), (0, s * .305)][::s], n, 28, doux=3)
        tour([(.25, -.04), (.25, .04)], uni("3a2416"), 24)
        for k in range(10):
            a = tau * k / 10
            for s in (-1, 1): boule((.268 * cos(a), .268 * sin(a), s * .165), .028, uni("2c1a10"), n=8)
        for k in range(9): a = tau * k / 9; boule((.26 * cos(a), .26 * sin(a), 0), .034, laque("d9a868"), n=8)
        for s in (-1, 1): tube([(s * .27, 0, .22), (s * .37, 0, 0), (s * .27, 0, -.25), (s * .06, 0, -.33)], .025, corde(["c2246b", "1f8a5b"][s > 0], rep=(1, 1)), n=7, uv=(1, 14)); gland((s * .1, -.05, -.32), .04, .14, matiere("laine", ["e8822f", "c2246b"][s > 0]))
@jouet("lemur-cendre", "toupie")
def _():
    with pose((0, 0, .02), (0, 14, 0)):
        tour([(0, 0), (.03, .03), (.05, .1)], metal(OR), 18)
        for a, b, c in (((.05, .1), (.28, .2), "1f8a5b"), ((.28, .2), (.45, .32), "e8822f"), ((.45, .32), (.46, .42), "c2246b"), ((.46, .42), (.33, .52), "d13a7c"), ((.33, .52), (.22, .57), "f2c14a"), ((.22, .57), (.09, .61), "1f8a5b")): tour([a, ((a[0] + b[0]) / 2 + .015, (a[1] + b[1]) / 2 + (.01 if a[1] > .4 else -.012)), b], laque(c), 40, doux=2)
        for q, z in ((.28, .2), (.45, .32), (.46, .42), (.33, .52), (.22, .57)): anneau(q, .011, metal(OR), at=(0, 0, z), n=40, nn=6)
        tour([(.09, .6), (.06, .63), (.045, .72), (.06, .84), (.08, .88), (.05, .94), (0, .95)], metal(OR), 20, doux=2)
@jouet("lemur-cendre", "cameleon")
def _():
    v, r, o = matiere("velours", "2f8f63"), matiere("velours", "d13a6f"), matiere("velours", "ea8330"); Q = [.1, .17, .2, .15, .095, .075, .06, .05, .04, .03]
    C = [(-.42, 0, .42), (-.2, 0, .4), (.1, 0, .44), (.36, 0, .38), (.6, 0, .4), (.76, 0, .56), (.72, 0, .74), (.56, 0, .74), (.54, 0, .62), (.64, 0, .6)]
    with pose(rot=(0, 0, 14)):
        tube(C, Q, v, n=16); boule((-.5, 0, .45), (.2, .14, .15), r); barre((-.5, 0, .5), (-.32, 0, .72), .1, r, r2=.03); boule((-.66, 0, .41), (.1, .1, .08), r)
        L = courbe(C, 6); R = np.interp(np.linspace(0, 1, len(L)), np.linspace(0, 1, 10), Q)
        for k, i in enumerate(range(5, 45, 5)): anneau(R[i], .03 * R[i] / .15 + .006, [o, r][k % 2], at=L[i], rot=[degs(a) for a in (L[i + 1] - L[i - 1]).to_track_quat("Z", "Y").to_euler()], n=20, nn=6)
        for k in range(9): x = -.3 + k * .085; barre((x, 0, .56 + .06 * sin(k * .4)), (x + .02, 0, .67 + .05 * sin(k * .4)), .035, o, 8, r2=.004)
        for s in (-1, 1):
            boule((-.52, s * .125, .5), .068, o); boule((-.54, s * .18, .5), .026, laque(ENCRE)); tube([(-.62, s * .1, .36), (-.5, s * .135, .35), (-.42, s * .12, .39)], .008, uni("7d1f45"), n=5)
            for x in (-.16, .28): tube([(x, s * .13, .34), (x - .03, s * .25, .22), (x + .02, s * .25, .05)], [.06, .05, .045], v, n=10); boule((x - .03, s * .26, .03), (.085, .05, .035), o)

# ---------------------------------------------------------------- Lémur roux
@jouet("lemur-roux", "trottinette")
def _():
    r, b, c = laque("c8382b"), bois("cf9a5c", e=.5), laque("f0e3c6")
    def roue(x, R, l=.09):
        with pose((x, 0, R), (90, 0, 0)):
            tour([(R * .72, -l / 2), (R * .95, -l / 2), (R, -l / 4), (R, l / 4), (R * .95, l / 2), (R * .72, l / 2)], b, 30, doux=1)
            for s in (-1, 1): boule((0, 0, s * l * .3), (R * .74, R * .74, l * .18), c); boule((0, 0, s * l * .5), R * .22, r)
    with pose(rot=(0, 0, 20)):
        roue(-.55, .17); roue(.45, .19)
        plaque([(p.x, p.z) for p in courbe([(-.5, 0, .2), (.1, 0, .19), (.18, 0, .2), (.3, 0, .36), (.62, 0, .36), (.66, 0, .42), (.6, 0, .54), (.22, 0, .54), (.06, 0, .34), (-.38, 0, .3)], 3, True)], .22, r, r=.04, seg=3); boite((-.14, 0, .29), (.42, .23, .035), b, .015); boule((.42, 0, .57), (.24, .13, .055), matiere("cuir", "8a4f2c"))
        with pose((-.55, 0, .17), (0, 14, 0)):
            plaque([(-.09, .16), (.09, .16), (.1, .5), (.05, .72), (-.05, .72), (-.1, .5)], .12, r, r=.03, seg=3); barre((0, 0, .68), (0, 0, .9), .035, b); barre((0, -.27, .9), (0, .27, .9), .035, b)
            for s in (-1, 1): boite((0, s * .075, .12), (.09, .03, .34), r, .012); barre((0, s * .16, .9), (0, s * .29, .9), .043, c)
@jouet("lemur-roux", "ballon")
def _():
    C = V((0, 0, .46)); boule(C, .46, matiere("cuir", "9b5230"), n=36)
    d = [V((cos(t) + .32 * cos(3 * t), sin(t) - .32 * sin(3 * t), .95 * sin(2 * t))).normalized() for t in (tau * k / 60 for k in range(60))]
    tube([C + p * .462 for p in d], .012, uni("5b2c18"), n=6, k=1, ferme=True)
    for k in range(60): p, q = d[k], d[(k + 1) % 60]; w = p.cross(q - p).normalized() * .08; tube([C + (p - w).normalized() * .466, C + p * .479, C + (p + w).normalized() * .466], .0085, uni("ead4a8"), n=5, k=1)
@jouet("lemur-roux", "djembe")
def _():
    n = 12; f = corde("d9bd88", rep=(1, 1))
    tour([(.24, 0), (.26, .03), (.2, .2), (.16, .38), (.24, .56), (.36, .74), (.38, .98)], bois("8a4526", e=.8), 32, doux=4); tour([(.38, .97), (.375, 1.0), (.3, 1.012), (0, 1.015)], uni("f0e2c4"), 32)
    for z, r in ((.93, .4), (.8, .392), (.4, .185)): anneau(r, .022, f, at=(0, 0, z), n=40, nn=7, uv=(1, 40))
    for k in range(n):
        for s in (-1, 1): a, b = tau * k / n, tau * (k + s * .5) / n; tube([(.4 * cos(a), .4 * sin(a), .92), (.36 * cos((a + b) / 2), .36 * sin((a + b) / 2), .68), (.195 * cos(b), .195 * sin(b), .41)], .012, f, n=5, k=4, uv=(1, 14))
    tube([(.4, -.05, .8), (.58, -.05, .75), (.56, -.05, .5), (.32, -.05, .6)], .028, f, n=7, uv=(1, 14))
@jouet("lemur-roux", "banane")
def _():
    j, b = matiere("velours", "f0c132"), matiere("velours", "f8ecc6")
    with pose((0, 0, .12), (0, 0, -18)):
        tube([(-.3, 0, 0), (.02, 0, .06), (.2, 0, .3), (.3, 0, .68), (.28, 0, .92)], [.1, .145, .135, .11, .02], b, n=14); tube([(-.7, 0, .16), (-.6, 0, .09), (-.3, 0, -.01), (.02, 0, .05), (.17, 0, .24)], [.035, .055, .125, .16, .158], j, n=14); boule((-.71, 0, .17), .04, matiere("laine", "6d4a24"))
        for a in (20, 140, 260):
            with pose((.16, 0, .24), (0, 28, 0)):
                with pose(rot=(0, 0, a)): tube([(.11, 0, -.03), (.2, 0, .1), (.36, 0, .06), (.46, 0, -.16)], [.13, .115, .09, .02], j, n=10, plat=.22, normale=(1, 0, 0)); tube([(.1, 0, 0), (.195, 0, .125), (.35, 0, .085), (.44, 0, -.12)], [.11, .1, .075, .015], b, n=10, plat=.15, normale=(1, 0, 0))
@jouet("lemur-roux", "corde-sauter")
def _():
    tube([(-.52, -.35, .07), (-.3, -.1, .04), (-.1, .3, .04), (.35, .42, .05), (.62, .1, .05), (.3, -.2, .05), (-.02, .06, .07), (.2, .36, .08), (.56, .22, .08), (.52, -.12, .06), (.2, -.42, .05), (.12, -.5, .07)], .034, corde("d9bd88", rep=(1, 1)), n=8, uv=(1, 70))
    for p, a in (((-.52, -.35, .075), 205), ((.12, -.5, .075), 250)):
        with pose(p, (0, 90, a)):
            tour([(.035, -.04), (.05, 0), (.06, .06), (.06, .1)], bois("cf9a5c"), 18); z = .1
            for c, h in (("c8382b", .07), ("f4ead2", .06), ("3f8f55", .06), ("f4ead2", .04)): tour([(.063, z), (.068, z + h / 2), (.063, z + h)], laque(c), 18); z += h
            tour([(.062, z), (.075, z + .08), (.07, z + .16), (0, z + .19)], laque("c8382b"), 18, doux=2)

# ---------------------------------------------------------------- Petit cygne
@jouet("cygne", "bateau")
def _():
    m, n = motif("nacre", relief=0, rough=.6), uni("e6ebf5"); g = lambda u: 1 - abs(2 * u - 1) ** 2.2
    for s in (-1, 1):
        drap(lambda u, v, s=s: ((-.34 + .68 * u) * (1 - v) + (-.72 + 1.44 * u) * v, s * .2 * v * g(u), .02 + .42 * v), 12, 4, m, ep=.012); drap(lambda u, v, s=s: ((-.6 + 1.2 * u) * (1 - v) + (-.72 + 1.44 * u) * v, s * (.15 + .07 * v) * g(u), .3 + .15 * v), 12, 3, n, ep=.012)
        drap(lambda u, v, s=s: ((-.34 + .68 * u) * (1 - v), s * .05 * (1 - v), .14 + .66 * v), 5, 5, n if s < 0 else m, ep=.012)
@jouet("cygne", "bulles")
def _():
    b, a = laque("8fc4de"), metal("c9ced8")
    with pose((-.1, 0, .16), (0, 66, 12)):
        anneau(.26, .045, b, at=(0, 0, .5), rot=(90, 0, 0), n=36); barre((0, 0, .05), (0, 0, .25), .035, b); tour([(.04, -.42), (.055, -.38), (.05, -.1), (.055, .02), (.04, .06)], laque("eef1f6"), 20, doux=2); boule((0, 0, -.42), .055, a); boule((0, 0, .5), (.24, .006, .24), verre("bfe3f5", .28), n=20)
        for z in (.03, -.36): anneau(.052, .014, a, at=(0, 0, z), n=20, nn=6)
    for p, r in (((.72, -.1, .5), .12), ((.52, .1, .74), .07), ((.86, 0, .84), .16), ((.28, -.1, .56), .05)): boule(p, r, verre("cfe6fb", .3), n=18); boule((p[0] - r * .4, p[1] - r * .75, p[2] + r * .45), r * .13, lueur("ffffff", .6), n=8)
@jouet("cygne", "coquillage")
def _():
    # Une tour de spires qui grossissent, couchée ; la dernière s'ouvre vers nous
    n, m = motif("nacre", (1, 1), relief=0, rough=.25), laque("f6dfe6", rough=.3)
    with pose((-.5, 0, .3), (0, 90, 0)):
        L = [(x, r) for x, r in ((.0, .03), (.07, .06), (.16, .1), (.27, .15), (.4, .205), (.56, .27))]
        for k, (z, r) in enumerate(L): tour([(r * .5, z - r * .55), (r * .86, z - r * .4), (r, z), (r * .9, z + r * .42), (r * .6, z + r * .6)], n, 44, doux=3, onde=lambda a, t: 1 + .028 * sin(a * 17), lisse=80)
        tour([(.17, .5), (.27, .56), (.295, .68), (.24, .84), (.12, .97), (.03, 1.03)], n, 48, doux=3, onde=lambda a, t: 1 + .028 * sin(a * 17) * (1 - t), lisse=80)
    with pose((.2, -.2, .24), (0, 0, 12)):
        boule((0, 0, 0), (.27, .075, .17), m, (0, 16, 0), n=26); boule((.02, -.055, .0), (.2, .035, .095), laque("d98fa6", rough=.35), (0, 16, 0), n=22); tube([(.28 * cos(a), -.05 - .03 * sin(a), .175 * sin(a) - .08 * cos(a)) for a in (tau * k / 20 for k in range(20))], .03, laque("fbeef0", rough=.25), n=8, k=2, ferme=True)
@jouet("cygne", "balle-perles")
def _():
    for k in range(38): a = k * 2.4; r = .33 * math.sqrt((k % 19 + .5) / 19); boule((r * cos(a), r * sin(a), .1 + .075 * (k // 19) + .09 * (r / .33) ** 2), .05, laque(["f4f1ec", "c9b8e6", "a9cdea", "cfd4dd"][k % 4], rough=.15), n=10)
    boule((0, 0, .46), .46, verre("d8ebf7", .22), n=30); anneau(.462, .012, laque("e9f2f8"), at=(0, 0, .46), n=48, nn=6)
@jouet("cygne", "libellule")
def _():
    b, l, w = (laque(c, rough=.4) for c in ("7fbfd0", "b7a0d6", "f1efe8"))
    with pose(rot=(0, 0, 26)):
        boule((-.42, 0, .36), .15, l); boite((-.12, 0, .33), (.46, .2, .2), b, .08, seg=4)
        for k, (c, r) in enumerate(((b, .1), (w, .09), (l, .083), (w, .075), (b, .068))): boule((.18 + k * .125, 0, .35 + .035 * k), (.075, r, r), c)
        for s in (-1, 1):
            boule((-.5, s * .1, .42), .065, w); boule((-.545, s * .125, .435), .03, laque(ENCRE))
            for x, a, L in ((-.2, 14, .58), (0, -16, .5)):
                with pose((x, s * .06, .45), (s * 12, 0, a * s)): boule((0, s * L * .5, 0), (.105, L * .5, .022), w); boule((0, s * L * .62, .014), (.06, L * .3, .016), [l, b][x > -.1])
            for x in (-.26, .04):
                with pose((x, s * .15, .12), (90, 0, 0)):
                    tour([(0, -.03), (.1, -.03), (.12, -.015), (.12, .015), (.1, .03), (0, .03)], bois("d9ab72"), 24)
                    for z in (-.03, .03): boule((0, 0, z), (.035, .035, .02), l)
        for x in (-.26, .04): barre((x, -.17, .12), (x, .17, .12), .02, bois("b98a50"))
        tube([(-.56, 0, .3), (-.72, -.05, .1), (-.8, -.22, .03), (-.6, -.36, .03)], .016, corde("e9e2d2"), n=6); boule((-.58, -.37, .045), .045, b)

# ---------------------------------------------------------------- Caneton
@jouet("caneton", "canard")
def _():
    j, o = laque("f4c52c", rough=.35), laque("ec6b32", rough=.35)
    with pose(rot=(0, 0, 40)):
        def f(u, v): a, b = tau * u, pi * v; x, y, z = sin(b) * cos(a), sin(b) * sin(a), -cos(b); q = max(0, x) ** 3; return (.42 * x, .31 * y * (1 - .3 * q), .27 * z * (1 if z < 0 else .82) + .26 * q + .27)
        drap(f, 30, 20, j, ep=0, fu=True); boule((-.24, 0, .66), .235, j, n=24); boule((-.22, 0, .47), (.2, .2, .12), j)
        for s in (-1, 1): boule((.08, s * .27, .33), (.22, .07, .13), j, (s * 8, -16, 0)); boule((-.4, s * .125, .74), (.03, .03, .042), laque(ENCRE)); boule((-.428, s * .13, .758), .011, uni("ffffff"))
        boule((-.5, 0, .655), (.12, .11, .035), o, (0, -10, 0)); boule((-.48, 0, .615), (.09, .09, .028), o, (0, 12, 0))
@jouet("caneton", "sous-marin")
def _():
    j, b, r = laque("f2be2a"), laque("27477a"), laque("d9432f")
    with pose((0, 0, .03), (0, 0, -20)):
        with pose((0, 0, .28), (0, 90, 0)):
            tour([(0, -.56), (.14, -.53), (.25, -.4), (.29, -.1), (.28, .2), (.18, .46), (.07, .56), (0, .57)], j, 32, doux=3)
            for z, q in ((-.3, .285), (.24, .27)): anneau(q, .024, b, at=(0, 0, z), n=36, nn=7)
        tour([(.17, 0), (.165, .16), (.14, .19), (0, .2)], j, 24, at=(-.04, 0, .52), s=(1.3, 1, 1)); anneau(.165, .018, b, at=(-.04, 0, .56), n=28, nn=6, s=(1.3, 1, 1)); tube([(-.06, 0, .7), (-.06, 0, .9), (-.1, 0, .97), (-.2, 0, .97)], .035, r, n=10); boule((-.21, 0, .97), (.02, .045, .045), laque("a9d8ea"))
        for s in (-1, 1):
            for x in (-.17, .06):
                with pose((x, s * .283, .3), (90, 0, 0)): anneau(.075, .02, r); boule((0, 0, 0), (.07, .07, .025), laque("8fd0e6"))
            boule((.35, s * .22, .28), (.12, .1, .02), r); boule((.42, 0, .28 + s * .2), (.12, .025, .12), r)
        for k in range(3):
            with pose((.6, 0, .28), (120 * k, 0, 0)): boule((0, 0, .11), (.02, .055, .11), r, (0, 0, 30))
        boule((.6, 0, .28), .045, b)
@jouet("caneton", "seau")
def _():
    r, b, bl = laque("e0503a", rough=.45), laque("f3e6cc", rough=.5), laque("27477a", rough=.45); R = lambda z: .27 + z * .16; j = laque("f2be2a")
    for a, c, m in ((0, .2, r), (.2, .36, bl), (.36, .62, r)): tour([(R(a), a), (R(c), c)], m, 36, bouchons=False)
    tour([(0, .015), (.25, .01), (.27, 0)], r, 36); tour([(.36, .625), (.325, .5), (.262, .08), (0, .07)], laque("b93d2b", rough=.6), 36, dedans=True); anneau(.37, .026, r, at=(0, 0, .62), n=40)
    for s in (-1, 1): boule((s * .375, 0, .56), (.03, .055, .055), b)
    tube([(-.39, 0, .56), (-.36, -.22, .46), (-.2, -.4, .4), (.12, -.41, .4), (.33, -.25, .45), (.39, 0, .56)], .022, corde("d9bd88", rep=(1, 1)), n=7, uv=(1, 34))
    with pose((.08, .06, .28), (8, 20, 12)): barre((0, 0, 0), (0, 0, .5), .03, j); drap(lambda u, v: ((u - .5) * .3 * (1 - .15 * v), -.05 * cos((u - .5) * pi), .48 + .34 * v), 9, 5, j, ep=.03)
@jouet("caneton", "canne")
def _():
    r, b, bl = laque("d9432f"), laque("f3e6cc"), laque("27477a")
    with pose((-.35, 0, .03), (0, 36, 0)):
        tour([(.04, -.05), (.055, 0), (.045, .24), (.03, .28)], bois("cf9a5c"), 16, doux=2); barre((0, 0, .25), (0, 0, 1.25), .024, bois("d9ab72"), r2=.012)
        for z in (.28, .7, 1.2): anneau(.032, .012, bl, at=(0, 0, z), n=16, nn=6)
        tour([(0, -.035), (.075, -.035), (.075, -.02), (.045, -.02), (.045, .02), (.075, .02), (.075, .035), (0, .035)], r, 22, at=(-.07, 0, .36), rot=(90, 0, 0)); barre((-.07, -.03, .36), (-.12, -.09, .36), .012, metal("b9bdc2")); boule((-.12, -.1, .36), .022, bl)
    x, z = -.35 + 1.25 * sin(radians(36)), .03 + 1.25 * cos(radians(36)); tube([(x, 0, z), (x + .03, 0, .85), (x + .02, 0, .56)], .007, bl, n=5); boule((x + .02, 0, .72), .05, b); boule((x + .02, 0, .745), (.052, .052, .03), r)
    with pose((x + .02, 0, .34), (0, -78, 0)):
        boule((0, 0, 0), (.2, .06, .12), laque("f2be2a")); boule((0, 0, 0), (.075, .066, .124), r); plaque([(-.25, 0), (-.3, -.11), (-.16, 0), (-.3, .11)], .05, bl, r=.01); boule((0, 0, .12), (.08, .02, .05), bl)
        for s in (-1, 1): boule((.12, s * .052, .02), .02, laque(ENCRE))
@jouet("caneton", "ballon")
def _():
    with pose((0, 0, .47), (24, 20, 0), .47):
        for k, c in enumerate(("d9432f", "f3e6cc", "f2be2a", "27477a", "f3e6cc", "f2be2a")): drap(lambda u, v, k=k: (sin(pi * (.04 + .92 * v)) * cos(tau * (k + u) / 6), sin(pi * (.04 + .92 * v)) * sin(tau * (k + u) / 6), -cos(pi * (.04 + .92 * v))), 8, 20, laque(c, rough=.35), ep=0)
        for s in (-1, 1): boule((0, 0, s * .965), (.16, .16, .05), laque("f3e6cc", rough=.35))
        boule((0, 0, 1.01), (.05, .05, .02), laque("cfc4ae"))
