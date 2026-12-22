"""Les 25 plats (environ 1 unité de large) : 5 par animal, accordés à son lieu.
Salon : faïence bleu-vert, moutarde, tomate. Prairie : écorce, feuilles, terre cuite. Lagune : coquillage, coco, nénuphar.
bash tools/garderobe.sh plats [id…]  ->  public/models/plats/<animal>-<plat>.glb et public/shop/plats/<animal>-<plat>.webp"""
from atelier import *
import atelier as A
J = {}
def plat(animal, nom, **k):
    def f(fn): J[f"{animal}-{nom}"] = (fn, k); return fn
    return f

CANARD, MOUTARDE, TOMATE, CREME, ENCRE = "2f8f8b", "e5ad3a", "d9492f", "fbf1dc", "2b2730"
HERBE, FEUILLAGE, TENDRE = "4f9a45", "3a7d43", "a9cf62"

# ---------------------------------------------------------------- matières des aliments
def peint(tons, axe="v", rough=.5, relief=0, grain=20, taches=None, raies=None, cases=None, ecailles=None):
    """Couleur qui suit la forme. tons : [(place 0-1, couleur)] le long (v) ou autour (u).
    taches : (couleur, taille, seuil) ; raies : (nombre, pente, couleur, part) en chevrons autour de u = 0,25 ;
    cases : (nu, nv, [couleurs]) = une couleur et une bosse par grain ; ecailles : taille des petites bosses."""
    cle = f"peint|{tons}|{axe}|{rough}|{relief}|{grain}|{taches}|{raies}|{cases}|{ecailles}"
    if cle in A.MATS: return A.MATS[cle]
    m = bpy.data.materials.new(f"m{len(A.MATS)}"); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    def n(t, **k):
        x = N.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def calc(op, a, b=None):
        x = n("ShaderNodeMath", operation=op)
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[0]
    def rampe(fac, stops, dur=False):
        x = n("ShaderNodeValToRGB"); e = x.color_ramp.elements
        if dur: x.color_ramp.interpolation = "CONSTANT"
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = c if isinstance(c, tuple) else rgb(c)
        L.new(fac, x.inputs[0]); return x.outputs[0]
    def mix(f, a, b):
        x = n("ShaderNodeMix", data_type="RGBA"); L.new(f, x.inputs[0]); L.new(a, x.inputs[6])
        if isinstance(b, str): x.inputs[7].default_value = rgb(b)
        else: L.new(b, x.inputs[7])
        return x.outputs[2]
    def bruit(sc, detail=2):
        x = n("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = sc; x.inputs["Detail"].default_value = detail; L.new(loc, x.inputs["Vector"]); return x.outputs["Fac"]
    out, bs = n("ShaderNodeOutputMaterial"), n("ShaderNodeBsdfPrincipled"); L.new(bs.outputs[0], out.inputs[0])
    loc = n("ShaderNodeAttribute", attribute_name="loc").outputs["Vector"]
    sep = n("ShaderNodeSeparateXYZ"); L.new(n("ShaderNodeUVMap", uv_map="motif").outputs[0], sep.inputs[0]); u, v = sep.outputs[0], sep.outputs[1]
    fac = calc("ADD", u if axe == "u" else v, calc("MULTIPLY", calc("SUBTRACT", bruit(4), .5), .06))
    C = rampe(fac, tons) if len(tons) > 1 else rampe(bruit(3), [(.3, ton(tons[0][1], .95)), (.7, ton(tons[0][1], 1.04))])
    haut = None
    if cases:
        nu, nv, cs = cases; cu, cv = calc("MULTIPLY", u, nu), calc("MULTIPLY", v, nv)
        x = n("ShaderNodeCombineXYZ"); L.new(calc("FLOOR", cu), x.inputs[0]); L.new(calc("FLOOR", cv), x.inputs[1])
        w = n("ShaderNodeTexWhiteNoise", noise_dimensions="2D"); L.new(x.outputs[0], w.inputs["Vector"])
        d = [calc("POWER", calc("ABSOLUTE", calc("SUBTRACT", calc("FRACT", c), .5)), 2.6) for c in (cu, cv)]
        haut = calc("SUBTRACT", 1, calc("MULTIPLY", calc("ADD", *d), 5))
        x = n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY"); x.inputs[0].default_value = 1
        L.new(rampe(w.outputs["Value"], [(i / len(cs), c) for i, c in enumerate(cs)], True), x.inputs[6]); L.new(rampe(haut, [(.0, (.5, .42, .36, 1)), (.45, (1, 1, 1, 1))]), x.inputs[7]); C = x.outputs[2]
    if raies:
        nb, pente, c, part = raies; f = calc("FRACT", calc("ADD", calc("MULTIPLY", v, nb), calc("MULTIPLY", calc("ABSOLUTE", calc("SUBTRACT", u, .25)), pente)))
        C = mix(rampe(calc("ABSOLUTE", calc("SUBTRACT", f, .5)), [(part, (1, 1, 1, 1)), (part + .07, (0, 0, 0, 1))]), C, c)
    if taches:
        c, sc, seuil = taches; C = mix(rampe(bruit(sc, 1), [(seuil, (0, 0, 0, 1)), (min(1, seuil + .05), (1, 1, 1, 1))]), C, c)
    if ecailles:
        x = n("ShaderNodeTexVoronoi"); x.inputs["Scale"].default_value = ecailles; L.new(loc, x.inputs["Vector"]); haut = calc("SUBTRACT", 1, x.outputs[0])
        x = n("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY"); x.inputs[0].default_value = 1; L.new(C, x.inputs[6]); L.new(rampe(haut, [(.35, (.72, .66, .66, 1)), (.75, (1, 1, 1, 1))]), x.inputs[7]); C = x.outputs[2]
    elif relief and not cases: haut = bruit(grain, 3)
    L.new(C, bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = rough
    if haut and relief:
        b = n("ShaderNodeBump"); b.inputs["Strength"].default_value = relief; b.inputs["Distance"].default_value = .02; L.new(haut, b.inputs["Height"]); L.new(b.outputs[0], bs.inputs["Normal"])
    m["sorte"], m["rough"], m["metal"] = "peint", rough, 0.0
    em, em2 = n("ShaderNodeEmission", name="EM"), n("ShaderNodeEmission", name="EM2"); L.new(C, em.inputs[0]); em2.inputs[0].default_value = (1, rough, 0, 1)
    A.MATS[cle] = m
    return m
def miroir(t): return [(p / 2, c) for p, c in t] + [(1 - p / 2, c) for p, c in t[::-1][1:]]
def verte(c=FEUILLAGE, clair=None):
    """Feuille : nervure claire au milieu, bords plus foncés."""
    k = clair or ton(c, 1.45); return peint([(0, ton(c, .85)), (.4, c), (.485, k), (.515, k), (.6, c), (1, ton(c, .85))], "u", rough=.55)
def faience(c): return laque(c, rough=.28)
def au(k, n): return k * 2.39996, math.sqrt((k + .5) / n)      # tournesol : angle, rayon
def h(a, b): return a + (b - a) * RND.random()

# ---------------------------------------------------------------- formes communes
def bol(r, haut, ext, inte, ep=.05, n=40, bord=None):
    tour([(r * .5, 0), (r * .53, haut * .06), (r * .5, haut * .13), (r * .8, haut * .42), (r * .96, haut * .78), (r, haut)], ext, n, doux=3, bouchons=False)
    tour([(0, haut * .22), (r * .5, haut * .25), (r * .85, haut * .62), (r - ep, haut)], inte, n, doux=3, dedans=True)
    anneau(r - ep / 2, ep * .55, bord or ext, at=(0, 0, haut), n=n, nn=8)
def assiette(r, haut, m, bord=None, n=44, fond=None):
    tour([(0, .025), (r * .62, .03), (r * .9, haut), (r * .97, haut + .012), (r, haut), (r * .95, haut - .025), (r * .64, 0), (0, 0)], m, n)
    if fond: tour([(0, .031), (r * .6, .034)], fond, n, bouchons=False)
    if bord: anneau(r * .965, .017, bord, at=(0, 0, haut + .006), n=n, nn=7)
def folio(at, long, large, m, rot=(0, 0, 0), arc=.3, nu=5, nv=7, pli=.2, coeur=0):
    """Feuille d'une seule épaisseur, vers +x (48 triangles ; nu=3, nv=5 : 16)."""
    def f(u, v):
        x = (u - .5) * 2; w = large / 2 * sin(pi * min(1, .06 + .94 * v ** (1.5 if coeur else 1))) ** .7
        return (long * (v + coeur * (abs(x) - .5) * v * v), w * x, long * arc * (v - 1.6 * v * v) + pli * w * abs(x))
    with pose(at, rot): return drap(f, nu, nv, m, ep=0, lisse=180)
def demi(prof, peau, chair, n=20, doux=3, creux=.004):
    """La moitié d'un fruit coupé : la peau derrière, la tranche vers -y. Renvoie le contour de la tranche."""
    P = [(max(0, p[0]), p[1]) for p in courbe([(r, z, 0) for r, z in prof], doux)]
    grille([[(r * cos(pi * j / n), r * sin(pi * j / n), z) for j in range(n + 1)] for r, z in P], peau)
    c = [(r, z) for r, z in P if r > 1e-4]; c = c + [(-r, z) for r, z in c[::-1]]
    plaque(c, creux * 2, chair, r=creux * .4, seg=1); return c
def reduit(c, k, dz=0, kx=None):
    z0 = sum(p[1] for p in c) / len(c); return [(x * (kx or k), z0 + (z - z0) * k + dz) for x, z in c]
def persil(at, s, rot=(0, 0, 0), c="4e9a3f"):
    m = verte(c)
    with pose(at, rot, s):
        tube([(0, 0, 0), (.12, 0, .05), (.26, 0, .05)], .014, uni(c), n=5, k=2)
        for a, x, l in ((0, .24, .26), (55, .2, .2), (-55, .2, .2), (80, .12, .15), (-80, .12, .15)): folio((x, 0, .05), l, l * .75, m, (0, -14, a), .2)
def aneth(at, s, rot=(0, 0, 0)):
    m = uni("5f9a45")
    with pose(at, rot, s):
        tube([(0, 0, 0), (.3, .03, .05), (.62, 0, .04)], [.014, .006], m, n=5, k=3)
        for k in range(9):
            x = .12 + .055 * k
            for q in (-1, 1): tube([(x, 0, .04), (x + .1, q * (.12 - .008 * k), .07)], [.009, .004], m, n=4, k=1)
def poisson(L, H, W, dos, flanc, ventre, bande=None, taches=None, nage=None, rough=.3):
    """Couché le long de x, la tête en -x, le dos en +z ; H et W : demi-hauteur et demi-largeur."""
    t = [(0, dos), (.2, dos), (.33, bande or flanc), (.5, bande or flanc), (.62, flanc), (.8, ventre), (1, ventre)]
    m, nag = peint(miroir(t), "u", rough=rough, taches=taches), uni(nage or ton(dos, 1.15), rough=.5)
    R = [(0, .1), (.03, .3), (.1, .58), (.2, .84), (.36, 1), (.54, .92), (.72, .62), (.86, .33), (.95, .22), (1, .2)]
    X, Yv = zip(*R); G = []
    for i in range(23):
        q = i / 22; k = float(np.interp(q, X, Yv)); w = W * k * (1 if q < .75 else 1 - .6 * (q - .75) / .25)
        G.append([(-L / 2 + L * .84 * q, w * sin(tau * j / 18), H * k * cos(tau * j / 18)) for j in range(18)])
    grille(G, m, fu=True, bouts=True)
    x = L * .34
    plaque([(x - .02 * L, -H * .17), (x + .07 * L, -H * .42), (x + .17 * L, -H * .98), (x + .125 * L, 0), (x + .17 * L, H * .98), (x + .07 * L, H * .42), (x - .02 * L, H * .17)], W * .22, nag, r=.004)
    plaque([(-L * .1, H * .9), (L * .12, H * .72), (L * .13, H * 1.12), (-L * .02, H * 1.42)], W * .2, nag, r=.004)
    plaque([(L * .06, -H * .8), (L * .15, -H * .98), (L * .17, -H * .55)], W * .2, nag, r=.004)
    for s in (-1, 1):
        boule((-L * .405, s * W * .56, H * .16), (H * .19, W * .16, H * .19), uni("fff6dc", rough=.3), n=12); boule((-L * .408, s * W * .67, H * .16), (H * .12, W * .13, H * .12), laque(ENCRE), n=10)
        tube([(-L * .3, s * W * .72, H * .62), (-L * .265, s * W * .95, 0), (-L * .3, s * W * .72, -H * .58)], H * .035, uni(ton(flanc, .72)), n=5, k=4)
        boule((-L * .17, s * W * 1.0, -H * .22), (L * .075, W * .1, H * .17), nag, rot=(0, 24, 0), n=10)
def rondin(r, haut, n=36):
    e = peint([(0, "6b4630"), (1, "7d543a")], relief=.9, grain=9, rough=.9, taches=("5a3a28", 7, .56)); o = lambda a, t: 1 + .025 * sin(a * 5 + 1) + .02 * sin(a * 11)
    tour([(r * .97, 0), (r, .015), (r, haut - .012), (r * .96, haut)], e, n, onde=o)
    b = [(0, "c98f57"), (.12, "eac592"), (.2, "d6a56b"), (.3, "eac592"), (.42, "d9ab72"), (.52, "efce9e"), (.63, "d6a56b"), (.76, "efce9e"), (.9, "e0b57e"), (1, "a87345")]
    tour([(0, haut + .004), (r * .5, haut + .004), (r * .955, haut + .001)], peint(b, rough=.7), n, onde=o, bouchons=False)
def romarin(at, L, rot=(0, 0, 0)):
    with pose(at, rot):
        tube([(0, 0, 0), (L * .5, .01, .03), (L, 0, .02)], .009, bois("8a6a45"), n=5, k=3); m = [uni("5d8a55"), uni("78a468")]
        for k in range(22): a = k * 2.4; x = L * (.1 + .9 * k / 22); tube([(x, 0, .02), (x + .05, .07 * cos(a), .03 + .06 * sin(a))], [.011, .005], m[k % 2], n=4, k=1)

# ================================================================ CHAT, au salon
@plat("chat", "croquettes", vue=(.4, -1, .62), tris=9000, ombre=.45)
def _():
    bol(.46, .3, faience(CANARD), faience(CREME), bord=faience(CREME)); anneau(.445, .016, faience(MOUTARDE), at=(0, 0, .215), n=40, nn=6)
    boule((0, 0, .24), (.38, .38, .12), uni("a9683a"), n=20); m = [peint([(0, c)], relief=.5, grain=30, rough=.8) for c in ("c98a4a", "a9683a", "dba35c")]
    corps = [(-.075 + .075 * (1 - cos(a)) - .0, .047 * sin(a)) for a in (tau * k / 12 for k in range(12))]
    c = [(.082 * cos(a), .05 * sin(a)) for a in (radians(d) for d in range(-145, 146, 29))] + [(-.125, .055), (-.105, 0), (-.125, -.055)]
    for k in range(54):
        a, q = au(k, 54); q *= .36
        plaque(c, .042, m[k % 3], at=(q * cos(a), q * sin(a), .262 + .15 * (1 - (q / .37) ** 2) + h(-.008, .012)), rot=(90 + h(-26, 26), h(-22, 22), h(0, 360)), r=.013, seg=1)

def coins(w, d, r, n=6):
    return [(sx * (w / 2 - r) + r * cos(a), sy * (d / 2 - r) + r * sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (radians(a0 + 90 * k / n) for k in range(n + 1))]
@plat("chat", "sardines", vue=(.45, -1, .72))
def _():
    w, d, H = 1.0, .7, .2; g = lambda e, z: [(x, y, z) for x, y in coins(w - 2 * e, d - 2 * e, .16 - e)]; or_ = metal("dcae55", rough=.3)
    grille([g(.02, 0), g(0, .02), g(0, H)], faience(TOMATE), fu=True); grille([g(-.004, .06), g(-.007, .07), g(-.007, .13), g(-.004, .14)], faience(CREME), fu=True)
    grille([g(.02, H), g(.03, .04)], or_, fu=True, dedans=True); tube(g(.008, H), .02, or_, n=8, k=0, ferme=True)
    plaque(coins(w - .06, d - .06, .13), .03, laque("e3a536", rough=.12), at=(0, 0, .1), rot=(90, 0, 0), r=.002, seg=1)
    for k, y in enumerate((-.2, 0, .2)):
        with pose((.02 * (-1) ** k, y, .15), (-90 if k % 2 else 90, 0, 180 if k % 2 else 0)): poisson(.84, .097, .066, "3f6a86", "b9cbd3", "f1f3ee", nage="7f9aa8")
    p = [V(q) for q in courbe([(0, d / 2 - .01, H + .01), (0, d / 2 + .07, H + .12), (0, d / 2 + .08, H + .28), (0, d / 2 - .02, H + .38), (0, d / 2 - .13, H + .33), (0, d / 2 - .13, H + .22), (0, d / 2 - .04, H + .19), (0, d / 2, H + .26)], 5)]
    def couvercle(u, v): i = v * (len(p) - 1); a = p[int(i)].lerp(p[min(len(p) - 1, int(i) + 1)], i % 1); return ((u - .5) * (w - .16), a.y, a.z)
    drap(couvercle, 3, 36, or_, ep=.014); anneau(.07, .014, or_, at=(0, d / 2 - .15, H + .22), rot=(75, 0, 0), n=20, nn=7)

@plat("chat", "saumon", vue=(.4, -1, .75))
def _():
    with pose(s=(1, .74, 1)): assiette(.56, .07, faience(MOUTARDE), faience(CREME))
    chair = peint([(0, "f28455"), (.5, "f79a68"), (1, "f28455")], "u", rough=.38, raies=(8, 5, "ffe0c8", .055))
    def pave(dz, k, m, ht):
        G = []
        for i in range(17):
            t = i / 16; f = (1 - .9 * abs(2 * t - 1) ** 7) ** .5; w, z = .225 * (1.06 - .22 * t) * f * k, ht * (1 - .42 * t) * f
            G.append([(-.38 + .76 * t, w * (1 if cos(a) > 0 else -1) * abs(cos(a)) ** .62, dz + max(0, z * (.5 + .5 * sin(a)) if sin(a) > -.6 else 0)) for a in (tau * j / 28 for j in range(28))])
        grille(G, m, fu=True, bouts=True)
    with pose((0, 0, 0), (0, 0, 14)):
        pave(.04, 1.03, peint([(0, "6d7f8a")], rough=.3), .05); pave(.062, 1, chair, .19)
    aneth((-.3, -.17, .06), .85, (0, 0, -6)); aneth((-.12, .0, .235), .5, (0, 10, 24)); o = laque("f2682c", rough=.12)
    for x, y, z in ((.32, -.24, .06), (.38, -.17, .065), (.4, -.25, .075), (.35, -.2, .11)): boule((x, y, z + .025), .036, o, n=12)

@plat("chat", "crevettes", vue=(.35, -1, .72))
def _():
    assiette(.54, .07, faience(CANARD), faience(CREME)); t = [(0, "f58a62"), (.13, "f79a72")]
    for k in range(6): t += [(.2 + .12 * k, "f3764f"), (.26 + .12 * k, "ffcdb0")]
    corps, vif = peint(t + [(1, "ef6540")], rough=.32), uni("ef6540", rough=.35)
    def crevette():
        P = [(.17 * cos(radians(a)), 0, .17 + .17 * sin(radians(a)) * 1.02) for a in (205, 170, 130, 90, 50, 10, -30, -62)]
        r = [.022, .062, .083, .086] + [x for i in range(5) for x in (.09 - .0095 * i, .073 - .0095 * i)] + [.026]
        tube(P, r, corps, n=12, k=5, uv=(1, 1))
        for q in (-1, 1):
            boule((-.185, q * .05, .16), .02, laque(ENCRE), n=8); tube([(-.16, q * .02, .09), (-.27, q * .08, .14), (-.33, q * .16, .3)], [.009, .004], vif, n=4, k=4)
            boule((.03, q * .035, .0), (.07, .035, .014), vif, rot=(0, 18, q * 25), n=8)
            for i in range(4): a = radians(150 - 34 * i); tube([(.1 * cos(a), q * .03, .17 + .1 * sin(a)), (.045 * cos(a) - .02, q * .05, .15 + .03 * sin(a))], [.012, .005], vif, n=4, k=1)
        boule((.045, 0, .0), (.065, .03, .013), vif, rot=(0, 18, 0), n=8)
    for a in range(5):
        with pose((.25 * cos(tau * a / 5 + .3), .25 * sin(tau * a / 5 + .3), .06), (-24, 0, 72 * a + 17 + 90), .92): crevette()
    with pose((0, 0, .2), (-70, 0, 30), .95): crevette()
    for a in (20, 140, 265): persil((.03 * cos(radians(a)), .03 * sin(radians(a)), .05), .95, (0, -16, a))

@plat("chat", "mousse", vue=(.25, -1, .8), ombre=.45)
def _():
    with pose(s=(1.06, .82, 1)): assiette(.54, .07, faience(CREME), faience(TOMATE))
    c, clair = "eba183", uni("f8cdb4", rough=.42); chair = peint([(0, c)], rough=.4, relief=.3, grain=20, taches=("f3b79b", 12, .58))
    with pose((-.06, 0, .045), (0, 0, 8)):
        plaque([(.36 * cos(a) * (1 - .1 * cos(a)), .2 * sin(a) * (1 - .22 * cos(a))) for a in (tau * k / 40 for k in range(40))], .02, chair, rot=(-90, 0, 0), bombe=.17)
        plaque([(.24, .05), (.3, .07), (.46, .2), (.5, .17), (.44, 0), (.5, -.17), (.46, -.2), (.3, -.07), (.24, -.05)][::-1], .02, chair, rot=(-90, 0, 0), bombe=.085)
        dz = lambda x, y: .02 + .166 * max(0, 1 - ((x + .02) / .37) ** 2 - (y / .215) ** 2) ** .56
        def bosse(pts, r): tube([(x, y, dz(x, y)) for x, y in pts], r, clair, n=6, k=3)
        bosse([(-.17 + .035 * cos(a), .125 * sin(a)) for a in (radians(d) for d in range(-80, 81, 20))], .012)
        for i in range(4):
            x = -.06 + .078 * i; n_ = 3 - (i > 2)
            for j in range(n_): y = (j - (n_ - 1) / 2) * (.1 - .012 * i); bosse([(x + .034 * cos(a), y + (.046 - .005 * i) * sin(a)) for a in (radians(d) for d in range(-90, 91, 30))], .0095)
        boule((-.255, .035, dz(-.255, .035)), (.03, .03, .018), uni("fffaf0", rough=.3), n=12); boule((-.255, .035, dz(-.255, .035) + .014), (.016, .016, .01), laque(ENCRE), n=10)
    persil((.12, -.33, .07), .62, (0, -8, 12)); persil((-.38, .24, .07), .5, (0, -8, 150))

# ================================================================ RENARD, dans la prairie
@plat("renard", "oeufs", vue=(.35, -1, .72), tris=9000, ombre=.45)
def _():
    tour([(.1, .0), (.34, .03), (.43, .14), (.42, .24), (.33, .2), (.2, .11), (0, .09)], matiere("laine", "6e4e33"), 26); m = [bois(c, e=2) for c in ("8d6440", "a97c50", "6f4c31", "c39a66")]
    for k in range(86):
        a, R, z, d = h(0, tau), h(.34, .46), h(.05, .29), h(.6, 1.2) * RND.choice((-1, 1)); R -= .25 * max(0, .12 - z)
        tube([((R + e) * cos(a + d * t), (R + e) * sin(a + d * t), z + f) for t, e, f in ((0, h(0, .06), h(-.02, .02)), (.5, 0, h(-.02, .03)), (1, h(0, .07), h(-.02, .05)))], [.014, .012, .008], m[k % 4], n=5, k=2)
    def oeuf(at, rot, c, t):
        with pose(at, rot): tour([(.135 * sin(pi * i / 12) * (1 - .13 * cos(pi - pi * i / 12)), -.18 * cos(pi * i / 12)) for i in range(13)], peint([(0, c)], rough=.42, taches=(t, 13, .66)), 20)
    oeuf((-.14, -.06, .25), (24, -34, 0), "f6e6cb", "b98a5e"); oeuf((.15, -.05, .25), (18, 38, 0), "a9d3d0", "6e8f86"); oeuf((.0, .15, .26), (-34, 6, 0), "dfa678", "a5683f")
    for a, r in ((200, .44), (330, .45), (75, .46)): folio((r * cos(radians(a)), r * sin(radians(a)), .24), .2, .12, verte(HERBE), (0, -28, a + 40), .4)

@plat("renard", "baies", vue=(.35, -1, .7), tris=12000)
def _():
    e = peint([(0, "6b4630"), (.8, "8a5e40"), (1, "9c6c49")], relief=.8, grain=8, rough=.9); bol(.45, .27, e, bois("d9a871"), bord=bois("b98352")); corde_ = corde("d9c08d", rep=(1, 40)); anneau(.42, .02, corde_, at=(0, 0, .17), n=36, nn=6, uv=(1, 60))
    boule((0, 0, .2), (.38, .38, .1), uni("4a2a3d"), n=18)
    def grappe(at, s, c, rot):
        ms = [laque(ton(c, k), rough=.25) for k in (.88, 1, 1.12)]
        with pose(at, rot, s):
            boule((0, 0, .08), (.075, .075, .09), uni(ton(c, .6)), n=8)
            for i, (z, r, n_) in enumerate(((.0, .062, 7), (.05, .085, 9), (.105, .078, 8), (.155, .048, 6), (.185, .0, 1))):
                for k in range(n_): a = tau * (k + .5 * (i % 2)) / n_; boule((r * cos(a), r * sin(a), z), .033, ms[(k + i) % 3], n=7)
    def myrtille(at, r=.068):
        b = peint([(0, "2f4a86"), (.75, "4a68a8"), (1, "31477c")], rough=.55); boule(at, r, b, n=14, rot=(RND.random() * 50 - 25, RND.random() * 50 - 25, 0)); x, y, z = at
        anneau(r * .32, r * .13, uni("24386b"), at=(x, y - r * .25, z + r * .93), rot=(14, 0, 0), n=10, nn=5)
    F, M = "e0364c", "4b2350"
    for x, y, z, c, ro in ((-.17, -.17, .29, F, (70, 0, 20)), (.13, -.21, .28, M, (74, 0, -25)), (.0, .02, .33, F, (28, 20, 0)), (-.21, .1, .29, M, (10, -30, 0)), (.2, .06, .3, F, (12, 40, 0)), (.05, .24, .28, M, (-30, 0, 0))): grappe((x, y, z), 1.12, c, ro)
    for k, (x, y, z) in enumerate(((-.03, -.27, .3), (-.3, -.04, .28), (.31, -.08, .29), (-.09, -.09, .37), (.11, -.08, .37), (-.1, .26, .3), (.24, .22, .29), (.02, -.17, .36))): myrtille((x, y, z))
    for a, r in ((205, .33), (240, .34), (20, .36), (120, .36)): folio((r * cos(radians(a)), r * sin(radians(a)), .28), .28, .19, verte(HERBE), (0, -10, a), .5, 5, 6)

@plat("renard", "poulet", vue=(.35, -1, .66))
def _():
    rondin(.52, .1); peau = peint([(0, "b9632a"), (.45, "d98a3a"), (.8, "c4702e"), (1, "9c4f22")], rough=.3, relief=.35, grain=14, taches=("c4702f", 6, .58)); os_ = uni("fbf0dc", rough=.45)
    def pilon(at, rot, s=1):
        with pose(at, rot, s):
            tour([(0, -.02), (.12, .0), (.205, .09), (.225, .2), (.185, .35), (.1, .49), (.062, .58), (.066, .61), (.03, .62)], peau, 28, doux=3, onde=lambda a, t: 1 + .035 * sin(2 * a + 5 * t))
            barre((0, 0, .56), (0, 0, .8), .034, os_, n=10)
            for q in (-1, 1): boule((q * .035, 0, .81), .05, os_, n=12)
    pilon((-.32, .1, .31), (0, 84, 14), .98); pilon((-.18, -.23, .29), (0, 82, -26), .84)
    romarin((-.4, -.3, .12), .42, (0, 0, 10)); romarin((.12, .32, .12), .36, (0, 0, -20))
    b = laque("c9293a", rough=.2)
    for x, y in ((.36, -.02), (.42, .06), (.35, .1)): boule((x, y, .135), .035, b, n=10)

@plat("renard", "champignons", vue=(.35, -1, .42), tris=8500, ombre=.4)
def _():
    boule((0, 0, .0), (.5, .4, .09), peint([(0, "5d8f3c")], relief=1, grain=26, rough=.95, taches=("86b552", 9, .55)), n=30, onde=lambda a, t: 1 + .06 * sin(3 * a) + .04 * sin(7 * a))
    pied = peint([(0, "d9c096"), (.5, "f6ead0"), (1, "fff7e6")], rough=.75, relief=.25, grain=12); des = peint([(0, "f4e3b0"), (1, "e6cd8c")], relief=.6, grain=45, rough=.9)
    def cepe(at, s, rot, c="a8622f"):
        cap = peint([(0, ton(c, 1.45)), (.22, ton(c, 1.15)), (.7, c), (1, ton(c, .9))], rough=.38)
        with pose(at, rot, s):
            tour([(0, 0), (.1, .0), (.15, .07), (.14, .18), (.105, .3), (.095, .42)], pied, 22, doux=3); tour([(.08, .4), (.2, .385), (.27, .41)], des, 28, bouchons=False, dedans=False)
            tour([(.268, .405), (.292, .43), (.285, .49), (.22, .59), (.11, .645), (0, .655)], cap, 30, doux=3)
    cepe((-.13, .05, .05), 1.05, (4, -5, 0)); cepe((.25, -.02, .05), .72, (6, 12, 0), "b9733c"); cepe((-.35, -.14, .04), .5, (8, -14, 0), "c08043")
    g = peint([(0, "f4c04a"), (.6, "efa52c"), (1, "f7b93c")], rough=.6)
    for x, y, s, r in ((.08, -.27, .8, (10, 6, 0)), (.2, -.31, .56, (12, 16, 0)), (-.03, -.31, .5, (14, -14, 0))):
        with pose((x, y, .03), r, s): tour([(0, 0), (.04, 0), (.045, .1), (.075, .18), (.15, .255), (.155, .27), (.13, .262), (.05, .215), (0, .2)], g, 20, doux=2, onde=lambda a, t: 1 + .1 * t * sin(5 * a))
    for k in range(16): a = tau * k / 16 + h(-.1, .1); x, y = .42 * cos(a), .33 * sin(a); tube([(x, y, .02), (x * 1.06, y * 1.06, .13), (x * 1.2, y * 1.2, h(.17, .25))], [.014, .01, .003], uni((HERBE, "77b04c")[k % 2]), n=4, k=2)
    folio((.33, -.22, .07), .24, .15, peint([(0, "d0672c"), (.5, "eda64a"), (1, "d0672c")], "u"), (0, -8, -28), .35)

@plat("renard", "truite", vue=(.3, -1, .74))
def _():
    b = bois("a06c43", e=1.2)
    for k, (y, l) in enumerate(((-.21, 1.08), (.0, 1.16), (.21, 1.04))): boite((.01 * k, y, .04), (l, .2, .075), b, .02)
    for y in (-.21, 0, .21):
        for x in (-.46, .46): boule((x, y, .078), (.018, .018, .01), metal("6d6a66"), n=8)
    for x, y, a in ((-.1, .17, 160), (.18, .16, 25), (-.2, -.13, 200), (.22, -.13, -22)): folio((x, y, .085), .42, .24, verte(HERBE), (0, -4, a), .16, 5, 7)
    with pose((-.01, 0, .17), (-90, 0, 6)): poisson(1.08, .17, .1, "66793f", "dfe0c4", "fbf3e0", bande="ee8f80", taches=("3b4427", 17, .64), nage="c98a5c")
    aneth((-.2, -.2, .13), .75, (0, -4, -4))
    for x, y in ((.36, -.2), (.42, -.13), (-.42, .2)): boule((x, y, .11), .036, laque("c9293a", rough=.2), n=10)

# ================================================================ ALPAGA, dans la prairie
@plat("alpaga", "foin", vue=(.55, -1, .5), tris=11000)
def _():
    W, D, H = .92, .56, .5; p = [uni(c, rough=.9) for c in ("e8c765", "d3a945", "f2dc8c", "b9b35a")]
    boite((0, 0, H / 2 + .02), (W, D, H), peint([(0, "d8ad48")], rough=.95, relief=1, grain=34, taches=("ebcb70", 16, .52)), .06, seg=3)
    for k in range(330):
        f = RND.random(); l = h(.1, .26); a = h(-.5, .5) + (0 if RND.random() < .72 else pi / 2)
        if f < .4: c, d = V((h(-.42, .42), -D / 2 - .004, h(.08, H - .02))), V((cos(a), h(-.18, .06), sin(a)))
        elif f < .75: c, d = V((h(-.42, .42), h(-.24, .24), H + .024)), V((cos(a), sin(a), h(-.05, .22)))
        else: q = RND.choice((-1, 1)); c, d = V((q * (W / 2 + .004), h(-.24, .24), h(.08, H - .02))), V((q * h(.1, .7), cos(a) * .8, sin(a)))
        tube([c - d * l * .5, c, c + d * l * .5 + V((0, 0, h(-.02, .02)))], .0095, p[k % 4], n=4, k=1)
    for x in (-.24, .24):
        with pose((x, 0, H / 2 + .02)): grille([[(q * .045, y, z) for y, z in coins(D + .035, H + .035, .07)] for q in (-1, 1)], motif("andin-raies", (6, .5)), fu=True)
        noeud((x, -.04, H + .05), .15, uni("c8317a"))
    for k in range(26): a = tau * k / 26; x, y = h(.5, .62) * cos(a), h(.32, .44) * sin(a); tube([(x, y, .015), (x + h(-.1, .1), y + h(-.1, .1), .02)], .008, p[k % 4], n=4, k=1)
    for x, z, s in ((.0, .38, .1), (.09, .3, .075), (-.08, .29, .07)): fleur((x, -D / 2 - .03, z), s, uni("fffdf5"), uni("f0b429"), n=8, large=1.2)

@plat("alpaga", "carottes", vue=(.3, -1, .62), tris=9000, ombre=.35)
def _():
    o = peint([(0, "e8761f"), (.5, "f28a2c"), (.93, "ee8026"), (1, "c98a3a")], rough=.45, relief=.12, raies=(11, 1.1, "cf6418", .025)); f = [verte("62b045"), verte("86c95a")]
    p = [(0, 0), (.018, .03), (.045, .16), (.07, .32), (.092, .48), (.1, .56), (.085, .605), (.04, .615)]
    def carotte(at, rot, s):
        with pose(at, rot, s):
            tour(p, o, 18, doux=3, onde=lambda a, t: 1 + .035 * sin(t * 46) * sin(a * 1.0 + 9 * t))
            for k in range(4):
                a = tau * k / 4 + .5; q = [V((0, 0, .6)), V((.06 * cos(a), .06 * sin(a), .75)), V((.16 * cos(a), .16 * sin(a), .95 + .05 * (k % 2)))]; tube(q, [.016, .008], uni("7cb255"), n=5, k=3)
                for i in range(6):
                    t = .25 + .75 * i / 5; c = q[0].lerp(q[1], t * 2) if t < .5 else q[1].lerp(q[2], t * 2 - 1); s2 = 1.2 - .45 * abs(i - 2.5) / 2.5
                    for w in (-1, 1): folio(tuple(c), .15 * s2, .085 * s2, f[(k + i) % 2], (h(-20, 20), -55 + h(-12, 12), degs(a) + w * 62), .3, 3, 5)
    carotte((-.55, -.15, .1), (0, 90, 6), 1.05); carotte((-.56, .03, .1), (0, 90, -2), 1.12); carotte((-.5, .2, .1), (0, 90, -11), 1.0); carotte((-.47, -.05, .25), (0, 88, 3), .98)
    tube([(.05 + .012 * cos(a * 2), .02 + .21 * cos(a), .16 + .165 * sin(a)) for a in (tau * k / 12 for k in range(12))], .024, corde("d9b878", rep=(1, 20)), n=8, k=3, ferme=True, uv=(1, 18)); noeud((.05, -.18, .24), .16, corde("d9b878", rep=(2, 6)), rot=(-20, 0, 0))

@plat("alpaga", "mais", vue=(.3, -1, .8), tris=11000, ombre=.45)
def _():
    husk = [peint([(0, "a9c46a"), (.6, "dbd58d"), (1, "efe3b0")], rough=.75), peint([(0, "93b65a"), (.7, "cfd384"), (1, "e8dca2")], rough=.75)]
    def epi(at, rot, cs, s=1):
        with pose(at, rot, s):
            q = [(0, 0), (.07, .0), (.105, .06), (.118, .2), (.112, .4), (.088, .56), (.05, .67), (0, .7)]; P = [(p.x, p.y) for p in courbe([(r, z, 0) for r, z in q], 6)]; nu, nv = 12, 15; G = []
            for i in range(nv * 3 + 1):
                v = i / (nv * 3); k = v * (len(P) - 1); r = P[int(k)][0] + (P[min(len(P) - 1, int(k) + 1)][0] - P[int(k)][0]) * (k % 1); z = P[int(k)][1] + (P[min(len(P) - 1, int(k) + 1)][1] - P[int(k)][1]) * (k % 1)
                G.append([(max(0, r) * (.93 + .1 * abs(sin(pi * nu * j / (nu * 3))) * abs(sin(pi * nv * v))) * cos(tau * j / (nu * 3)), max(0, r) * (.93 + .1 * abs(sin(pi * nu * j / (nu * 3))) * abs(sin(pi * nv * v))) * sin(tau * j / (nu * 3)), z) for j in range(nu * 3)])
            grille(G, peint([(0, cs[0])], rough=.28, relief=.7, cases=(nu, nv, cs)), fu=True)
            barre((0, 0, -.12), (0, 0, .02), .04, uni("b8c777"), n=10)
            for k in range(6): a = 60 * k + 15; folio((.05 * cos(radians(a)), .05 * sin(radians(a)), -.02), h(.3, .4), .2, husk[k % 2], (0, -66 - 8 * (k % 2), a), .28, 5, 8, .45)
    epi((-.36, .2, .15), (0, 84, 34), ["f7c93c", "f2b52a", "fbdb6a", "f5c234"], 1.08)
    epi((-.36, -.26, .14), (0, 85, -24), ["6a2c5e", "8a3a72", "4c2148", "a5568c"], 1.0)
    epi((-.38, -.03, .2), (0, 84, 4), ["d9492f", "f2b83a", "f7e6b8", "8a3a72", "e8842c"], .98)

POMME = [(0, .075), (.05, .04), (.12, .0), (.2, .03), (.262, .14), (.285, .27), (.255, .4), (.17, .475), (.08, .465), (.03, .425), (0, .41)]
@plat("alpaga", "pommes", vue=(.35, -1, .5))
def _():
    lob = lambda a, t: 1 + .022 * sin(5 * a) * abs(2 * t - 1)
    def tige(z=.41): tube([(0, 0, z), (.01, 0, z + .08), (.045, 0, z + .15)], [.013, .017], bois("6b4a2f"), n=7, k=3); folio((.01, 0, z + .08), .24, .13, verte(HERBE), (0, -24, 20), .5, 5, 6)
    rouge = peint([(0, "e9a83f"), (.14, "d63a2c"), (.6, "cc2b28"), (.93, "e0582f"), (1, "e8c04a")], rough=.24, taches=("e2553a", 5, .58)); jaune = peint([(0, "cfd95a"), (.4, "f0cf4a"), (.8, "e9c23f"), (1, "a9bf45")], rough=.26, taches=("ef9a45", 3.2, .6))
    with pose((-.27, .1, 0), (0, -6, 0)): tour(POMME, rouge, 30, doux=3, onde=lob); tige()
    with pose((.23, .17, 0), (3, 8, 40), .92): tour(POMME, jaune, 30, doux=3, onde=lob); tige()
    with pose((.1, -.27, .16), (-52, 0, 8), .92), pose((0, 0, -.24)):
        c = demi(POMME, rouge, uni("fff3d2", rough=.4)); plaque(reduit(c, .5, .0, .34), .012, uni("f3dda4", rough=.4), at=(0, -.005, 0), r=.003, seg=1)
        for q in (-1, 1): boule((q * .036, -.014, .235), (.019, .012, .036), laque("5a3520"), rot=(0, q * 14, 0), n=10)
        tube([(0, 0, .41), (.01, 0, .5)], .014, bois("6b4a2f"), n=6, k=2)
    folio((-.42, -.2, .015), .3, .17, verte("5fa348"), (0, -4, 24), .2, 5, 7)

@plat("alpaga", "trefle", vue=(.3, -1, .85), tris=10000, ombre=.35)
def _():
    t = peint([(0, "b9552f"), (1, "cf6a3c")], rough=.8, relief=.15); bol(.42, .26, t, uni("8f4426"), bord=t)
    for k in range(12):
        a = tau * k / 12
        with pose((.39 * cos(a), .39 * sin(a), .16), (-14, 0, degs(a) + 90)): fleur((0, 0, 0), .056, uni("fff6e2"), uni("f0b429"), n=6, large=1.2)
    boule((0, 0, .22), (.37, .37, .13), uni("3f7a35"), n=20)
    fs = [peint([(0, ton(c, .8)), (.36, c), (.5, "d9ecae"), (.62, c), (1, ton(c, 1.08))], rough=.6) for c in ("4a9a3f", "63b04a", "3b8a3c")]
    def lobe(m, l):
        # un coeur, la pointe au centre du trèfle
        def f(u, v): x = (u - .5) * 2; w = l * .56 * sin(pi * (.06 + .8 * v)) ** .75; return (l * v * (.8 + .2 * sin(pi * min(1, abs(x) * 1.15))) - l * .1 * v * v * (1 - abs(x)), w * x, l * (.12 * v + .13 * abs(x) * v))
        drap(f, 7, 6, m, ep=0, lisse=180)
    for k in range(25):
        a, q = au(k, 25); x, y, z = .47 * q * cos(a), .47 * q * sin(a), .34 + .2 * (1 - q * q) + (.05 if k % 2 else 0); tube([(x * .5, y * .5, .24), (x * .85, y * .85, z - .06), (x, y, z)], .01, uni("6fae4c"), n=4, k=2)
        for i in range(3):
            with pose((x, y, z), (0, -4 + 16 * q * cos(radians(120 * i)), degs(a) + 120 * i)): lobe(fs[k % 3], .13)
    r = [uni(c) for c in ("ee82ad", "f8b0ca", "dd6597")]
    for x, y, z in ((-.2, -.2, .56), (.17, -.17, .62), (.0, .14, .68), (-.31, .12, .54), (.33, .14, .54)): tube([(x * .5, y * .5, .3), (x, y, z - .05)], .012, uni("6fae4c"), n=5, k=1); pompon((x, y, z), .085, r, 52, .17)

# ================================================================ LÉMUR, dans la prairie
@plat("lemur", "bananes", vue=(.25, -1, .5))
def _():
    m = [peint([(0, "6b5130"), (.05, "a9b04a"), (.16, "f2cf3f"), (.55, "f7d648"), (.86, "f0c935"), (.95, "b9983a"), (1, "4a3722")], rough=.45, taches=(c, 9, .71)) for c in ("b98a35", "a9782e")]
    def banane(rot, s=1):
        with pose((-.42, 0, .3), rot, s): tube([(0, 0, .0), (.1, 0, -.09), (.27, 0, -.185), (.5, 0, -.17), (.72, 0, -.04), (.82, 0, .08)], [.03, .034, .05, .082, .09, .088, .08, .05, .026, .022], m[int(abs(rot[2])) % 2], n=9, k=5, uv=(1, 1)); boule((.82, 0, .08), (.026, .026, .02), uni("4a3722"), n=8)
    for a in (-30, -11, 9, 28): banane((0, 0, a))
    for a in (-20, 0, 19): banane((0, -17, a), .9)
    boule((-.43, 0, .32), (.075, .13, .07), uni("8a7a3a"), n=14); tube([(-.43, 0, .33), (-.52, 0, .42)], [.05, .042], peint([(0, "8a7a3a"), (1, "5b4326")]), n=9, k=2)

MANGUE = [(0, 0), (.1, .012), (.21, .09), (.265, .24), (.255, .42), (.18, .58), (.08, .66), (0, .675)]
@plat("lemur", "mangue", vue=(.3, -1, .66), ombre=.4)
def _():
    g = verte("3f8a45")
    for a, l in ((18, .62), (168, .6), (-70, .42)): folio((0, 0, .02), l, .34, g, (0, -3, a), .16, 5, 8)
    peau = peint([(0, "e2483a"), (.35, "f0713a"), (.7, "f7b13c"), (1, "8fae46")], rough=.4, taches=("d93a4a", 2.6, .57))
    with pose((.3, .25, .24), (0, -72, 24)): tour(MANGUE, peau, 28, doux=3, onde=lambda a, t: 1 - .1 * abs(sin(a))); tube([(0, 0, .66), (.02, 0, .74)], .022, bois("6b4a2f"), n=6, k=2)
    P = [uni("ffb327", rough=.32), uni("ffc247", rough=.32)]
    with pose((-.08, -.12, .14), (8, 0, -14)):
        # la joue retournée : la peau dessous, les cubes s'écartent sur le dessus
        tour([(0, -.11), (.17, -.08), (.29, .0), (.335, .06), (.325, .075), (0, .07)], peau, 32, doux=2, onde=lambda a, t: 1 + .24 * cos(a) ** 2); boule((0, 0, .06), (.38, .29, .09), uni("ee9420", rough=.35), n=22)
        for i in range(-3, 4):
            for j in range(-2, 3):
                u, v = i / 3.4, j / 2.5
                if u * u + v * v > 1.02: continue
                boite((.37 * u, .285 * v, .1 + .11 * (1 - (u * u + v * v)) + .015), (.082, .082, .13), P[(i + j) % 2], .02, (-40 * v, 42 * u, 0))

@plat("lemur", "papaye", vue=(.35, -1, .62))
def _():
    p = [(0, 0), (.11, .01), (.225, .09), (.27, .24), (.245, .42), (.165, .6), (.09, .73), (.035, .79), (0, .8)]
    peau = peint([(0, "f0a53a"), (.4, "eeb03c"), (.7, "b9b548"), (1, "6f9a45")], rough=.45, taches=("e8843a", 3, .6)); g = verte("3f8a45")
    for a, l in ((8, .66), (190, .6), (60, .5)): folio((0, .05, .015), l, .3, g, (0, -3, a), .12, 5, 8)
    with pose((-.36, .3, .27), (0, 84, -6)): tour(p, peau, 28, doux=3); barre((0, 0, .78), (0, 0, .85), .028, uni("6f8a45"), n=8)
    with pose((-.4, -.17, .2), (-62, 0, 0)), pose((0, 0, 0), (0, 82, 0)), pose((0, 0, 0)):
        c = demi(p, peau, uni("f58a3c", rough=.36)); k = reduit(c, .66, -.06, .52); plaque(k, .012, uni("d95f2a", rough=.4), at=(0, -.006, 0), r=.003, seg=1); n_ = laque("2a2422", rough=.18); z0 = sum(q[1] for q in k) / len(k)
        for i in range(44): a, q = au(i, 44); x, z = q * .118 * cos(a), q * .235 * sin(a); boule((x * (1 - .55 * z / .235), -.022 - .022 * (1 - q), z0 + z - .01), h(.023, .029), n_, n=8)

@plat("lemur", "litchis", vue=(.3, -1, .55), tris=9000)
def _():
    peau = [peint([(0, c)], rough=.6, relief=1, ecailles=17) for c in ("e8405a", "d9334f", "f0646a")]; g = verte("3f8a45")
    P = [(-.28, -.1, .13), (-.02, -.2, .13), (-.17, .14, .13), (.12, .08, .13), (.33, -.02, .13), (-.1, -.02, .33), (.14, -.05, .32)]
    for k, q in enumerate(P):
        boule(q, (.142, .142, .135), peau[k % 3], n=22, rot=(h(0, 90), h(0, 90), 0)); tube([(q[0], q[1], q[2] + .12), (q[0] * .6 + .02, q[1] * .6 + .1, q[2] + .24), (.02, .2, .52)], .012, bois("7d5638"), n=5, k=3)
    tube([(.02, .2, .5), (.0, .3, .62), (.06, .38, .74)], [.022, .028], bois("7d5638"), n=7, k=3)
    for a, r in ((20, -20), (160, -8), (-40, 6), (215, 14), (90, -40)): folio((.02, .24, .55), .38, .16, g, (0, r, a), .5, 5, 7)
    with pose((.24, -.31, .125), (12, 14, 0)):
        boule((0, 0, .02), .118, uni("fdf4ec", rough=.12), n=22)
        tour([(.03, -.13), (.09, -.105), (.13, -.03), (.136, .02), (.122, .025), (.11, -.03)], peau[0], 24, doux=2, onde=lambda a, t: 1 + .05 * t * sin(6 * a), bouchons=False)

@plat("lemur", "figues", vue=(.35, -1, .66))
def _():
    assiette(.54, .08, matiere("paille", "dcb872", rep=(26, 6), relief=1.2), corde("c0392b", rep=(1, 50)))
    p = [(0, 0), (.08, .005), (.165, .06), (.195, .15), (.165, .26), (.085, .35), (.04, .42), (.036, .46), (0, .465)]
    peau = peint([(0, "3f2648"), (.45, "5b3568"), (.72, "7d5080"), (.9, "93a05a"), (1, "a9b565")], rough=.5, raies=(0, 60, "6d467a", .06)); cote = lambda a, t: 1 + .02 * cos(9 * a)
    for at, rot, s in (((-.27, .12, .06), (-8, -12, 0), 1), ((.03, .24, .06), (-14, 5, 0), 1.05), ((.3, .1, .06), (-4, 16, 0), .95)):
        with pose(at, rot, s): tour(p, peau, 26, doux=3, onde=cote)
    coeur = peint([(0, "d0405a")], rough=.3, relief=.8, grain=40, taches=("f5c98a", 24, .6))
    for at, rot in (((-.14, -.2, .2), (-54, 0, 10)), ((.19, -.19, .2), (-54, 0, -16))):
        with pose(at, rot, .98), pose((0, 0, -.2)):
            c = demi(p, peau, uni("f7e3c8", rough=.5)); k = [(x, z) for x, z in reduit(c, .8, -.035) if z < .345]; plaque(k, .02, coeur, at=(0, -.006, 0), r=.006, seg=1); plaque([(x * .38, .165 + (z - .165) * .5) for x, z in k], .012, uni("f3b7a0", rough=.4), at=(0, -.013, 0), r=.004, seg=1)
    folio((-.02, -.02, .1), .3, .2, verte(HERBE), (0, -30, 80), .5, 5, 6)

# ================================================================ CANARD, à la lagune
def nenuphar(at, r, rot=0, c="4f9a55"):
    m = peint([(0, ton(c, 1.5)), (.12, ton(c, 1.15)), (.85, c), (1, ton(c, .8))], rough=.42)
    def f(u, v): a = radians(14 + 332 * u); return (r * v * cos(a), r * v * sin(a), .012 + .035 * v ** 4 + .006 * cos(a * 12) * v)
    with pose(at, (0, 0, rot)):
        drap(f, 46, 7, m, ep=.012)
        for k in range(9): a = radians(30 + 37.5 * k); tube([(r * .05 * cos(a), r * .05 * sin(a), .022), (r * .9 * cos(a), r * .9 * sin(a), .044)], [.009, .004], uni(ton(c, 1.4)), n=4, k=1)
@plat("canard", "petits-pois", vue=(.3, -1, .72), tris=9000)
def _():
    nenuphar((0, 0, 0), .55, 250); cosse = peint([(0, "5fa83f"), (.5, "7cc04f"), (1, "5fa83f")], "u", rough=.42); poi = [uni(c, rough=.3) for c in ("8fce4a", "a3da5c", "7cbf40")]
    def gousse(at, rot, s=1, ouverte=True):
        L, W = .82, .105; dz = lambda x: .26 * (x / L * 2) ** 2 * .3
        def f(u, v): w = W * max(.02, sin(pi * v)) ** .55; a = pi * (.93 + 1.14 * u) if ouverte else tau * u; x = (v - .5) * L; return (x, w * cos(a) * (1 if ouverte else .75), w * sin(a) * 1.05 + W + dz(x))
        with pose(at, rot, s):
            drap(f, 11 if ouverte else 12, 19, cosse, ep=.016 if ouverte else 0, fu=not ouverte)
            if ouverte:
                for k in range(7): x = (k - 3) * .098; r = .064 - .0055 * abs(k - 3); boule((x, 0, W * 1.02 + dz(x)), r, poi[k % 3], n=12)
            tube([(L / 2 - .02, 0, W + dz(L / 2)), (L / 2 + .06, 0, W + .11), (L / 2 + .1, .02, W + .17)], [.02, .012], uni("5b9a3c"), n=6, k=3)
            for a in (50, 170, 290): folio((L / 2 - .02, 0, W + dz(L / 2)), .1, .05, uni("5b9a3c"), (0, 30, a), .3)
    gousse((-.02, -.16, .04), (-24, 0, 8)); gousse((.02, .2, .04), (-20, 0, -12), .95); gousse((-.12, .03, .14), (0, 0, 28), .72, False)
    for x, y in ((.33, -.31), (.4, -.2), (-.36, -.32), (.24, -.38), (.42, .04)): boule((x, y, .1), .058, poi[1], n=12)

@plat("canard", "laitue", vue=(.3, -1, .62), tris=12000, ombre=.34, chaud=0)
def _():
    ms = [peint([(0, "f7f6d2"), (.3, a), (.68, b), (1, c)], rough=.5) for a, b, c in (("dcec9c", "a6d65e", "7cbd45"), ("e8f1ac", "bbe070", "93cc55"), ("f3f5c0", "d6ea94", "b4d968"))]
    for couche, (nb, incl, L, W, z, mm) in enumerate(((8, 70, .58, .54, .04, 0), (7, 50, .52, .5, .06, 1), (6, 31, .45, .44, .07, 1), (5, 14, .36, .36, .08, 2))):
        for k in range(nb):
            ph = h(0, 9)
            def f(u, v):
                x = (u - .5) * 2; r = v ** .8; w = W / 2 * (.2 + .8 * sin(pi * .5 * min(1, v * 1.5)) ** 1.2) * math.sqrt(max(0, 1 - max(0, (v - .55) / .45) ** 2 * .72)); b = max(abs(x), max(0, v - .5) * 2) ** 3 * v
                return (w * x, .13 * W * (x * x - 1) * 1.5 * (1 - .4 * v) - .032 * b * sin(3.1 * tau * (x * .5) + ph) - .02 * b * sin(v * 17 + ph) - .16 * L * v ** 3, L * (v - .16 * v * abs(x) ** 2.4))
            with pose((0, 0, z), (0, 0, 360 * k / nb + 24 * couche)), pose((0, -.03, 0), (incl, 0, 0)):
                drap(f, 13, 11, ms[mm], ep=0, lisse=180)
    boule((0, 0, .2), (.13, .13, .16), ms[2], n=14)

@plat("canard", "pasteque", vue=(.3, -1, .52), tris=8000)
def _():
    R = .42; peau = peint([(0, "79b04c"), (1, "79b04c")], "u", rough=.35, raies=(0, 17, "2c6b3a", .2)); chair, blanc, vert, pep = peint([(0, "e8413c")], rough=.4, relief=.25, grain=22), uni("f2f3d0", rough=.5), uni("3f8a45", rough=.4), laque("2a2422")
    cer = lambda r, n=36: [(r * cos(tau * k / n), r * sin(tau * k / n)) for k in range(n)]
    with pose((-.07, .2, .37), (-38, 0, 0)):
        with pose(rot=(-90, 0, 0)): tour([(R * sin(pi / 2 * i / 10), R * cos(pi / 2 * i / 10)) for i in range(11)][::-1], peau, 36, bouchons=False)
        plaque(cer(R * .998), .012, vert, r=.003, seg=1); plaque(cer(R * .95), .02, blanc, r=.004, seg=1); plaque(cer(R * .87), .034, chair, r=.01)
        for r, n_ in ((.13, 6), (.25, 12)):
            for k in range(n_): a = tau * k / n_ + r; boule((r * cos(a), -.018, r * sin(a)), (.013, .008, .023), pep, rot=(0, 90 - degs(a), 0), n=8)
    def tranche(at, rot, s=1):
        with pose(at, rot, s):
            a0, a1 = radians(238), radians(302); arc = lambda r, sens=1: [(r * cos(a0 + (a1 - a0) * k / 12), r * sin(a0 + (a1 - a0) * k / 12)) for k in range(13)][::sens]
            plaque([(0, -.03)] + arc(.44), .12, chair, r=.012); plaque(arc(.47) + arc(.435, -1), .118, blanc, r=.004, seg=1); plaque(arc(.505) + arc(.465, -1), .122, vert, r=.012)
            for x, z in ((0, -.18), (-.07, -.28), (.07, -.28), (-.13, -.37), (0, -.36), (.13, -.37)):
                for q in (-1, 1): boule((x, q * .061, z), (.013, .007, .022), pep, n=8)
    tranche((.2, -.12, .1), (-80, 0, 34)); tranche((-.2, -.1, .1), (-82, 0, -30), .9)

@plat("canard", "graines", vue=(.25, -1, .85), tris=11000, ombre=.4)
def _():
    nac = peint([(0, "ee8468"), (.4, "f6b096"), (.52, "ec7f62"), (.66, "fad3bd"), (.77, "ee8a6c"), (.9, "fde3d2"), (1, "f4a488")], rough=.3)
    def f(u, v):
        a = radians(-90 + (u - .5) * 206); k = cos(u * tau * 11); r = .54 * v * (1 + .014 * k * v) * (1 - .1 * abs(2 * u - 1) ** 3); return (-r * sin(a + pi / 2) * -1, -.3 + .04 + r * cos(a + pi / 2) * 1.02, .02 + .24 * v ** 2.4 + .021 * k * v ** .7)
    drap(f, 89, 10, nac, ep=.018); plaque([(-.17, -.045), (.17, -.045), (.115, .07), (-.115, .07)], .05, uni("ee8468", rough=.35), at=(0, -.29, .045), rot=(-90, 0, 0), r=.018)
    gr = [uni("f5b92e", rough=.4), uni("d9a55c", rough=.7), laque("3a3230", rough=.4), uni("efe6d2", rough=.5), uni("8fbf4a", rough=.4), uni("b5653a", rough=.6)]
    boule((0, .02, .07), (.3, .27, .08), uni("a8743c", rough=.8), n=18)
    for k in range(104):
        a, q = au(k, 104); x, y, z = .31 * q * cos(a), .02 + .28 * q * sin(a), .125 + .1 * (1 - q * q) + h(-.008, .012); t = k % 6; rot = (h(-35, 35), h(-35, 35), h(0, 360))
        if t in (0, 3): boule((x, y, z), (.04, .033, .024), gr[0], rot, n=7)
        elif t in (1, 5): boule((x, y, z), (.045, .019, .018), gr[1 if t == 1 else 5], rot, n=6)
        elif t == 2:
            with pose((x, y, z), rot): boule((0, 0, 0), (.055, .028, .017), gr[2], n=7); boule((0, 0, .006), (.05, .008, .014), gr[3], n=6)
        else: boule((x, y, z), .031, gr[4], n=8)

@plat("canard", "lentilles", vue=(.3, -1, .72), tris=9000, ombre=.3)
def _():
    coco = peint([(0, "5b3b28"), (.6, "75503a"), (1, "8a6246")], rough=.6, relief=.7, grain=18, taches=("4a2f20", 10, .6)); bol(.48, .32, coco, uni("f7ecd6", rough=.5), ep=.06, bord=uni("e9d3ab", rough=.6))
    tour([(0, .235), (.4, .235)], laque("3fa7a0", rough=.08), 36, bouchons=False); v = [peint([(0, ton(c, 1.15)), (1, ton(c, .9))], rough=.45) for c in ("7cc142", "95d04f", "5fa83a")]
    for k in range(120):
        a, q = au(k, 120)
        if RND.random() < .12: continue
        x, y = .385 * q * cos(a), .385 * q * sin(a)
        if (x + .12) ** 2 + (y - .06) ** 2 < .022: continue
        b = h(0, tau)
        for i in range(3 if k % 3 == 0 else 2): t = b + i * 2.2; r = h(.021, .031); tour([(0, .012), (r * .7, .01), (r, 0)], v[(k + i) % 3], 8, at=(x + .024 * cos(t), y + .024 * sin(t), .238 + .003 * i), rot=(h(-6, 6), h(-6, 6), 0), bouchons=False)
    p = [peint([(0, "f7a9c0"), (.6, "fcd6e0"), (1, "fff4f6")], rough=.5), peint([(0, "f28fae"), (.7, "f9c0d0"), (1, "fdeaf0")], rough=.5)]
    for nb, inc, L, k in ((8, -16, .19, 0), (7, -40, .165, 1), (5, -62, .13, 0)):
        for i in range(nb): folio((-.12, .06, .25), L, .085, p[k], (0, inc, 360 * i / nb + 20 * k + inc), .1, 5, 6, .55)
    boule((-.12, .06, .3), (.042, .042, .04), uni("f5b92e"), n=10)
