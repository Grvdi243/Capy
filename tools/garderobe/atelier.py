"""L'atelier de la garde-robe (Blender 4.5) : des formes, des matières, puis la cuisson en un seul GLB léger par objet.
Repère : x = droite, -y = vers le spectateur (la face), z = haut. `pose(...)` place tout ce qu'on dessine dedans.
Chaque pièce garde ses coordonnées propres (`loc`, fil du bois et grain) et ses UV (`motif`, tissus imprimés).
Cuisson : couleur (creux assombris), rugosité + métal, relief. Verre, tulle et lueurs restent des matières à part."""
import bpy, bmesh, math, os, random
import numpy as np
from contextlib import contextmanager
from math import sin, cos, pi, tau, radians
from mathutils import Vector as V, Matrix, Euler

MOTIFS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "design/garde-robe/motifs")
PIECES, PILE = [], [Matrix.Identity(4)]
RND = random.Random(7)

def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    PIECES.clear(); PILE[:] = [Matrix.Identity(4)]; MATS.clear(); RND.seed(7)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("FILS", 4))
    s.view_settings.view_transform = "Standard"
    s.world = bpy.data.worlds.new("Monde")
    return s

def mat4(at=(0, 0, 0), rot=(0, 0, 0), s=1):
    s = (s, s, s) if isinstance(s, (int, float)) else s
    return Matrix.LocRotScale(V(at), Euler([radians(a) for a in rot]), V(s))

@contextmanager
def pose(at=(0, 0, 0), rot=(0, 0, 0), s=1):
    PILE.append(PILE[-1] @ mat4(at, rot, s))
    try: yield
    finally: PILE.pop()

# ---------------------------------------------------------------- matières
MATS = {}
def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def ton(h, k): return "".join(f"{max(0, min(255, int(int(h[i:i+2], 16) * k))):02x}" for i in (0, 2, 4))

def matiere(sorte, couleur="ffffff", e=1, motif=None, rep=(1, 1), rough=None, relief=1, alpha=1, autre=None):
    """sorte : uni, laque, bois, velours, tricot, toile, cuir, metal, motif, paille, corde, osier, pierre, laine, verre, lueur."""
    cle = f"{sorte}|{couleur}|{e}|{motif}|{rep}|{rough}|{relief}|{alpha}|{autre}"
    if cle in MATS: return MATS[cle]
    m = bpy.data.materials.new(f"m{len(MATS)}"); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    out, bs = N.new("ShaderNodeOutputMaterial"), N.new("ShaderNodeBsdfPrincipled")
    L.new(bs.outputs[0], out.inputs[0])
    m["sorte"], m["rough"], m["metal"] = sorte, 0.0, 0.0
    col = rgb(couleur)
    if sorte in ("verre", "lueur"):
        bs.inputs["Base Color"].default_value = col; bs.inputs["Roughness"].default_value = rough or (.08 if sorte == "verre" else .6)
        if sorte == "verre": bs.inputs["Alpha"].default_value = alpha; m.surface_render_method = "BLENDED"
        else: bs.inputs["Emission Color"].default_value = col; bs.inputs["Emission Strength"].default_value = e
        m["direct"] = True; m.use_backface_culling = False
        MATS[cle] = m; return m
    def n(t, **k):
        x = N.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    at = n("ShaderNodeAttribute", attribute_name="loc"); uv = n("ShaderNodeUVMap", uv_map="motif")
    def echelle(src, v):
        x = n("ShaderNodeMapping"); x.inputs["Scale"].default_value = v; L.new(src, x.inputs[0]); return x.outputs[0]
    def bruit(coord, sc, detail=3, dist=0):
        x = n("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = sc; x.inputs["Detail"].default_value = detail; x.inputs["Distortion"].default_value = dist; L.new(coord, x.inputs["Vector"]); return x.outputs["Fac"]
    def rampe(fac, a, b, p=.3, q=.7):
        x = n("ShaderNodeValToRGB"); x.color_ramp.elements[0].position = p; x.color_ramp.elements[1].position = q
        x.color_ramp.elements[0].color, x.color_ramp.elements[1].color = a, b; L.new(fac, x.inputs[0]); return x.outputs[0]
    def image(nom, r):
        x = n("ShaderNodeTexImage"); x.image = bpy.data.images.load(f"{MOTIFS}/{nom}.png", check_existing=True); L.new(echelle(uv.outputs[0], (*r, 1)), x.inputs[0]); return x.outputs[0]
    def mix(a, b, mode="MULTIPLY", f=1):
        x = n("ShaderNodeMix", data_type="RGBA", blend_type=mode); x.inputs[0].default_value = f; L.new(a, x.inputs[6]); L.new(b, x.inputs[7]); return x.outputs[2]
    loc = at.outputs["Vector"]; haut, force = None, .3; metal = 0; r = .75
    k = {"cuir": .86, "pierre": .84, "laine": .88}.get(sorte, .965); c1, c2 = rgb(ton(couleur, k)), rgb(ton(couleur, 1.03))
    if sorte == "bois":
        fil = bruit(echelle(loc, (5 * e, 5 * e, .5 * e)), 3.2, 4, .6)
        C = rampe(fil, rgb(ton(couleur, .8)), rgb(ton(couleur, 1.07)), .32, .68); haut, force, r = fil, .22, .5
    elif sorte in ("uni", "laque", "metal", "velours", "cuir", "pierre", "laine"):
        C = rampe(bruit(loc, {"velours": 5, "pierre": 6, "laine": 30}.get(sorte, 3) * e), c1, c2)
        r = dict(uni=.72, laque=.2, metal=.27, velours=.95, cuir=.5, pierre=.85, laine=.95)[sorte]; metal = sorte == "metal"
        if sorte == "cuir":
            x = n("ShaderNodeTexVoronoi"); x.inputs["Scale"].default_value = 26 * e; L.new(loc, x.inputs["Vector"]); haut, force = x.outputs[0], .12
        elif sorte == "pierre": haut, force = bruit(loc, 9 * e, 6), .5
        elif sorte == "velours": haut, force = bruit(loc, 90 * e, 2), .1
        elif sorte == "laine": haut, force = bruit(loc, 60 * e, 3), .5
    else:
        trame = {"tricot": "h-tricot", "toile": "h-toile", "paille": "h-paille", "corde": "h-corde", "osier": "h-osier", "motif": "h-toile"}[sorte]
        rt = (rep[0] * 8, rep[1] * 8) if sorte == "motif" else rep
        if autre: trame, rt = autre[0], autre[1]
        h = image(trame, rt)
        if sorte == "motif": C = mix(image(motif, rep), rampe(h, (.8, .8, .8, 1), (1, 1, 1, 1), .1, .7)); force, r = .16, .85
        else:
            C = rampe(h, rgb(ton(couleur, {"toile": .86, "tricot": .84, "paille": .74}.get(sorte, .58))), rgb(ton(couleur, 1.06)), .05, .75); force, r = {"toile": .12, "tricot": .4, "paille": .4}.get(sorte, .6), .88
        haut = h
    L.new(C, bs.inputs["Base Color"]); r = rough if rough is not None else r
    bs.inputs["Roughness"].default_value = r; bs.inputs["Metallic"].default_value = float(metal)
    m["rough"], m["metal"] = r, float(metal)
    if haut:
        b = n("ShaderNodeBump"); b.inputs["Strength"].default_value = force * relief; b.inputs["Distance"].default_value = .02; L.new(haut, b.inputs["Height"]); L.new(b.outputs[0], bs.inputs["Normal"])
    em = n("ShaderNodeEmission", name="EM"); em2 = n("ShaderNodeEmission", name="EM2")
    L.new(C, em.inputs[0]); em2.inputs[0].default_value = (1, r, float(metal), 1)
    MATS[cle] = m
    return m
def uni(c, **k): return matiere("uni", c, **k)
def laque(c, **k): return matiere("laque", c, **k)
def bois(c="b9733c", **k): return matiere("bois", c, **k)
def metal(c="d9a441", **k): return matiere("metal", c, **k)
def motif(nom, rep=(1, 1), **k): return matiere("motif", motif=nom, rep=rep, **k)
def corde(c="cfae7c", rep=(1, 12), **k): return matiere("corde", c, rep=rep, **k)
def lueur(c="ffe2a0", e=1.2): return matiere("lueur", c, e=e)
def verre(c="ffffff", alpha=.3, **k): return matiere("verre", c, alpha=alpha, **k)

# ---------------------------------------------------------------- pièces
def piece(P, F, m, uvs=None, lisse=48, soude=True, biseau=0, seg=2, dedans=False):
    """P : points locaux ; F : faces ; uvs : une liste de (u, v) par face."""
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in P]; uvl = bm.loops.layers.uv.new("motif")
    for k, f in enumerate(F):
        if len({tuple(round(c, 7) for c in P[i]) for i in f}) < 3: continue
        try: q = bm.faces.new([vs[i] for i in f])
        except ValueError: continue
        if uvs:
            for l, c in zip(q.loops, uvs[k]): l[uvl].uv = c
    if soude:
        t = max(max(abs(c) for c in p) for p in P) or 1
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5 * t)
    # Les faces regardent dehors : un volume fermé se recalcule, une coque ouverte se tourne loin de son centre
    if all(len(x.link_faces) == 2 for x in bm.edges): bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    else:
        bm.normal_update(); g = sum((v.co for v in bm.verts), V()) / len(bm.verts); t = sum((q.calc_center_median() - g).dot(q.normal) * q.calc_area() for q in bm.faces)
        if (t < 0) != dedans: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    if biseau:
        ar = [x for x in bm.edges if len(x.link_faces) == 2 and x.calc_face_angle(0) > radians(28)]
        bmesh.ops.bevel(bm, geom=ar, offset=biseau, segments=seg, profile=.6, affect="EDGES", clamp_overlap=True)
    if not uvs:                       # dépliage en boîte, à l'échelle
        for q in bm.faces:
            nx, ny, nz = (abs(c) for c in q.normal)
            for l in q.loops:
                x, y, z = l.vert.co; l[uvl].uv = (x, y) if nz >= max(nx, ny) else (y, z) if nx > ny else (x, z)
    me = bpy.data.meshes.new("p"); bm.to_mesh(me); bm.free()
    a = me.attributes.new("loc", "FLOAT_VECTOR", "POINT"); dec = V((RND.random() * 9, RND.random() * 9, RND.random() * 9))
    dim = [max(v.co[i] for v in me.vertices) - min(v.co[i] for v in me.vertices) for i in range(3)] if m.get("sorte") == "bois" else (0, 0, 1)
    plat = dim[2] < .6 * min(dim[0], dim[1])          # un plateau : le fil du bois court à plat, pas debout
    for d, v in zip(a.data, me.vertices): d.vector = (V((v.co.x, v.co.z, v.co.y)) if plat else v.co) + dec
    me.materials.append(m); me.transform(PILE[-1])
    if PILE[-1].determinant() < 0: me.flip_normals()
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=radians(lisse))
    o = bpy.data.objects.new("p", me); bpy.context.scene.collection.objects.link(o); PIECES.append(o)
    return o

def grille(G, m, fu=False, fv=False, bouts=False, lisse=60, uv=(1, 1), dedans=False):
    """G[i][j] : points ; i le long (v), j autour (u). fu : se referme autour ; bouts : bouchons aux deux extrémités."""
    G = [list(map(V, r)) for r in G]; ni, nj = len(G), len(G[0])
    if fu: G = [r + [r[0]] for r in G]; nj += 1
    if fv: G = G + [G[0]]; ni += 1
    P = [p for r in G for p in r]; F, U = [], []
    for i in range(ni - 1):
        for j in range(nj - 1):
            F.append((i * nj + j, i * nj + j + 1, (i + 1) * nj + j + 1, (i + 1) * nj + j))
            U.append([(uv[0] * a / (nj - 1), uv[1] * b / (ni - 1)) for a, b in ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))])
    if bouts:
        for i, sens in ((0, -1), (ni - 1, 1)):
            f = [i * nj + j for j in range(nj - 1)][::sens]; F.append(f); U.append([(.5 + .5 * cos(tau * k / len(f)), .5 + .5 * sin(tau * k / len(f))) for k in range(len(f))])
    return piece(P, F, m, U, lisse, dedans=dedans)

def tour(prof, m, n=28, at=(0, 0, 0), rot=(0, 0, 0), s=1, uv=(1, 1), doux=0, lisse=42, onde=None, dedans=False, bouchons=True):
    """Pièce tournée : prof = [(rayon, hauteur)...]. doux : points ajoutés entre deux (courbe). onde(angle, t) : multiplie le rayon."""
    if doux: prof = courbe([(r, z, 0) for r, z in prof], doux); prof = [(max(0, p[0]), p[1]) for p in prof]
    G = []
    for i, (r, z) in enumerate(prof):
        t = i / (len(prof) - 1)
        G.append([(r * (onde(tau * j / n, t) if onde else 1) * cos(tau * j / n), r * (onde(tau * j / n, t) if onde else 1) * sin(tau * j / n), z) for j in range(n)])
    with pose(at, rot, s): return grille(G, m, fu=True, bouts=bouchons and not dedans and tuple(prof[0]) != tuple(prof[-1]) and (prof[0][0] > 1e-6 or prof[-1][0] > 1e-6), lisse=lisse, uv=uv, dedans=dedans)

def boule(at, r, m, rot=(0, 0, 0), n=20, uv=(1, 1), onde=None):
    r = (r, r, r) if isinstance(r, (int, float)) else r
    k = max(6, n // 2)
    G = [[V((sin(pi * i / k) * cos(tau * j / n), sin(pi * i / k) * sin(tau * j / n), -cos(pi * i / k))) * (onde(tau * j / n, i / k) if onde else 1) for j in range(n)] for i in range(k + 1)]
    with pose(at, rot, r): return grille(G, m, fu=True, uv=uv)

def courbe(pts, k=6, ferme=False):
    """Catmull-Rom qui passe par les points (k segments entre deux)."""
    p = [V(a) for a in pts]; n = len(p); out = []
    g = (lambda i: p[i % n]) if ferme else (lambda i: p[max(0, min(n - 1, i))])
    for i in range(n if ferme else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for j in range(k):
            t = j / k; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not ferme: out.append(p[-1])
    return out

def tube(pts, r, m, n=10, k=6, ferme=False, uv=None, plat=1, bouts=True, normale=None):
    """Tube le long d'une courbe. r : rayon ou liste de rayons ; plat < 1 : ruban aplati."""
    C = courbe(pts, k, ferme) if k else [V(p) for p in pts]; N = len(C)
    R = [r] * N if isinstance(r, (int, float)) else list(np.interp(np.linspace(0, 1, N), np.linspace(0, 1, len(r)), r))
    T = [((C[(i + 1) % N] - C[i - 1]) if ferme else (C[min(N - 1, i + 1)] - C[max(0, i - 1)])).normalized() for i in range(N)]
    u = V(normale) if normale else (T[0].orthogonal())
    G = []; long = sum((C[i + 1] - C[i]).length for i in range(N - 1))
    for i in range(N):
        u = (u - T[i] * u.dot(T[i])); u = u.normalized() if u.length > 1e-6 else T[i].orthogonal().normalized(); w = T[i].cross(u)
        G.append([C[i] + (u * cos(tau * j / n) * plat + w * sin(tau * j / n)) * R[i] for j in range(n)])
    return grille(G, m, fu=True, fv=ferme, bouts=bouts and not ferme, uv=uv or (1, max(1, round(long / (max(R) * 7)))))

def barre(a, b, r, m, n=12, r2=None, arrondi=True):
    """Cylindre d'un point à un autre, bords arrondis ; le fil du bois suit la longueur."""
    a, b = V(a), V(b); d = b - a; h = d.length; r2 = r if r2 is None else r2; c = min(r, r2, h / 2) * .28 if arrondi else 0
    q = d.to_track_quat("Z", "Y").to_matrix().to_4x4(); q.translation = a; PILE.append(PILE[-1] @ q)
    try: return tour([(r - c, 0), (r, c), (r2, h - c), (r2 - c, h)] if c else [(r, 0), (r2, h)], m, n, uv=(1, max(1, h / (r * 6))))
    finally: PILE.pop()

def boite(at, dim, m, r=.02, rot=(0, 0, 0), seg=2):
    w, d, h = (x / 2 for x in dim); lo = max(range(3), key=lambda i: dim[i])
    P = [(x * w, y * d, z * h) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    # le fil du bois suit la plus grande dimension : on dessine la longueur sur z, puis on la recouche
    if lo != 2 and m.get("sorte") == "bois":
        swap = Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))) if lo == 0 else Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
        inv = swap.inverted(); P = [tuple(inv @ V(p)) for p in P]
        PILE.append(PILE[-1] @ mat4(at, rot) @ swap)
        try: return piece(P, F, m, biseau=min(r, w * .9, d * .9, h * .9), seg=seg)
        finally: PILE.pop()
    with pose(at, rot): return piece(P, F, m, biseau=min(r, w * .9, d * .9, h * .9), seg=seg)

def plaque(cont, ep, m, at=(0, 0, 0), rot=(0, 0, 0), r=.01, seg=2, s=1, bombe=0):
    """Contour (x, z) antihoraire vu de face, épaisseur ep selon y ; bombe : gonfle les deux faces (coussin, peluche)."""
    n = len(cont)
    with pose(at, rot, s):
        if bombe:
            c = V((sum(p[0] for p in cont) / n, 0, sum(p[1] for p in cont) / n)); G = []
            K = 6
            for sg in (-1, 1):
                L = [[c + (V((x, 0, z)) - c) * cos(pi / 2 * i / K) ** .8 * 1.0 + V((0, sg * (ep / 2 * 0 + bombe * sin(pi / 2 * i / K)), 0)) for x, z in cont] for i in range(K + 1)]
                G = L[::-1] + G if sg < 0 else G + L[1:]
            return grille(G, m, fu=True, lisse=70)
        P = [(x, -ep / 2, z) for x, z in cont] + [(x, ep / 2, z) for x, z in cont]
        F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, k + n, (k + 1) % n + n, (k + 1) % n) for k in range(n)]
        return piece(P, F, m, biseau=r, seg=seg)

def anneau(R, r, m, at=(0, 0, 0), rot=(0, 0, 0), n=32, nn=10, uv=None, s=1):
    with pose(at, rot, s):
        return grille([[((R + r * cos(tau * j / nn)) * cos(tau * i / n), (R + r * cos(tau * j / nn)) * sin(tau * i / n), r * sin(tau * j / nn)) for j in range(nn)] for i in range(n)], m, fu=True, fv=True, uv=uv or (1, round(R / r * .9)))

def drap(f, nu, nv, m, ep=.01, fu=False, uv=(1, 1), lisse=60):
    """Tissu : f(u, v) -> point, u et v de 0 à 1. ep : épaisseur (deux faces et un ourlet)."""
    G = [[V(f(j / (nu if fu else nu - 1), i / (nv - 1))) for j in range(nu)] for i in range(nv)]
    if not ep: return grille(G, m, fu=fu, uv=uv, lisse=lisse)
    N = [[None] * nu for _ in range(nv)]
    for i in range(nv):
        for j in range(nu):
            a = (G[i][(j + 1) % nu] - G[i][j - 1]) if fu else (G[i][min(nu - 1, j + 1)] - G[i][max(0, j - 1)])
            b = G[min(nv - 1, i + 1)][j] - G[max(0, i - 1)][j]; q = a.cross(b); N[i][j] = q.normalized() if q.length > 1e-12 else V((0, 0, 1))
    A = [[G[i][j] + N[i][j] * ep / 2 for j in range(nu)] for i in range(nv)]; B = [[G[i][j] - N[i][j] * ep / 2 for j in range(nu)] for i in range(nv)]
    if fu:
        L = A + [[(A[-1][j] + B[-1][j]) / 2 + (G[-1][j] - G[-2][j]).normalized() * ep * .5 for j in range(nu)]] + B[::-1] + [[(A[0][j] + B[0][j]) / 2 + (G[0][j] - G[1][j]).normalized() * ep * .5 for j in range(nu)]]
        return grille(L, m, fu=True, fv=True, uv=(uv[0], uv[1] * 2), lisse=lisse)
    P = [p for r in A for p in r] + [p for r in B for p in r]; k = nu * nv; F, U = [], []
    q = lambda i, j: (uv[0] * j / (nu - 1), uv[1] * i / (nv - 1))
    for i in range(nv - 1):
        for j in range(nu - 1):
            a, b, c, d = i * nu + j, i * nu + j + 1, (i + 1) * nu + j + 1, (i + 1) * nu + j; t = [q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)]
            F += [(a, b, c, d), (d + k, c + k, b + k, a + k)]; U += [t, t[::-1]]
    bord = [(0, j) for j in range(nu)] + [(i, nu - 1) for i in range(1, nv)] + [(nv - 1, j) for j in range(nu - 2, -1, -1)] + [(i, 0) for i in range(nv - 2, 0, -1)]
    for (i, j), (g, h) in zip(bord, bord[1:] + bord[:1]):
        a, b = i * nu + j, g * nu + h; F.append((b, a, a + k, b + k)); U.append([q(g, h), q(i, j), q(i, j), q(g, h)])
    return piece(P, F, m, U, lisse)

# ---------------------------------------------------------------- petits motifs communs
def cercle(r, n=28, a0=0, a1=tau, rz=None): return [(r * cos(a0 + (a1 - a0) * k / n), (rz or r) * sin(a0 + (a1 - a0) * k / n)) for k in range(n if abs(a1 - a0 - tau) < 1e-6 else n + 1)]
def etoile(R, r=.5, n=5, a0=pi / 2): return [((R if k % 2 == 0 else R * r) * cos(a0 + pi * k / n), (R if k % 2 == 0 else R * r) * sin(a0 + pi * k / n)) for k in range(2 * n)]
def lune(R, creux=.62, dec=.5, n=22):
    """Croissant ouvert vers la droite."""
    r2 = R * (1 - .0); d = R * dec; x = d / 2; h = math.sqrt(max(.01, R * R - x * x)); a = math.atan2(h, x); q = math.atan2(h, x - d)
    ext = [(R * cos(a + (tau - 2 * a) * k / n), R * sin(a + (tau - 2 * a) * k / n)) for k in range(n + 1)]
    inte = [(d + R * cos(-q + (-(tau - 2 * q)) * k / n), R * sin(-q + (-(tau - 2 * q)) * k / n)) for k in range(1, n)]
    return ext + inte

def fleur(at, r, petales, coeur, n=5, rot=(0, 0, 0), ep=.22, large=1, creux=.25):
    """Fleur tournée vers -y."""
    with pose(at, rot):
        for k in range(n):
            with pose(rot=(0, 360 * k / n, 0)): boule((0, -r * .06, r * .56), (r * .3 * large * 5 / n * 1.15, r * ep * .5, r * .46), petales, rot=(degs(creux), 0, 0), n=10)
        boule((0, -r * .16, 0), (r * .27, r * .2, r * .27), coeur, n=10)
def degs(a): return a * 180 / pi

def feuille(at, long, large, m, rot=(0, 0, 0), courbure=.3, n=7):
    """Feuille qui part vers +x, arquée vers le bas, pliée sur sa nervure."""
    def f(u, v):
        w = large / 2 * sin(pi * min(1, .04 + .96 * v)) ** .75; x = (u - .5) * 2
        return (long * v, w * x, long * courbure * (v - 1.6 * v * v) + .18 * w * abs(x))
    with pose(at, rot): return drap(f, 5, n, m, ep=large * .05)

def pompon(at, r, mats, n=140, epais=.1):
    """Brins de laine en boule."""
    mats = mats if isinstance(mats, (list, tuple)) else [mats]
    boule(at, r * .72, mats[0], n=14)
    for k in range(n):
        z = 1 - 2 * (k + .5) / n; a = k * 2.39996; q = math.sqrt(1 - z * z); d = V((q * cos(a), q * sin(a), z)); c = V(at)
        tube([c + d * r * .5, c + d * r * .9, c + d * r * (.98 + .08 * RND.random())], [r * epais * .8, r * epais, r * epais * .35], mats[k % len(mats)], n=5, k=1)

def gland(at, r, h, m, m2=None, brins=9):
    """Pampille de fils qui pend sous `at`."""
    x, y, z = at; boule((x, y, z - r * .5), r * .62, m2 or m, n=10)
    for k in range(brins):
        a = tau * k / brins; tube([(x + r * .3 * cos(a), y + r * .3 * sin(a), z - r), (x + r * .62 * cos(a), y + r * .62 * sin(a), z - r - h * .5), (x + r * .7 * cos(a), y + r * .7 * sin(a), z - r - h)], r * .26, m, n=5, k=2)

def noeud(at, s, m, rot=(0, 0, 0), pans=1.0, ep=.05):
    """Noeud de ruban : deux boucles, un coeur, deux pans."""
    with pose(at, rot, s):
        for sg in (-1, 1):
            tube([(0, 0, 0), (sg * .28, -.05, .2), (sg * .62, -.04, .26), (sg * .72, 0, .02), (sg * .5, .02, -.12), (sg * .1, 0, -.02)], [.07, .15, .19, .17, .14, .07], m, n=10, k=4, plat=.38, normale=(0, 1, 0))
            if pans: tube([(sg * .04, -.02, -.02), (sg * .16, -.06, -.3), (sg * .3, -.02, -.62 * pans - .1)], [.06, .11, .15], m, n=8, k=4, plat=.2, normale=(0, 1, 0))
        boule((0, -.05, 0), (.13, .11, .14), m, n=12)

def grelot(at, r, m=None):
    m = m or metal("c9a24a"); boule(at, r, m, n=16); anneau(r * .99, r * .07, m, at=at, n=20, nn=6); boite((at[0], at[1] - r * .55, at[2] - r * .72), (r * .16, r * .9, r * .3), uni("3a2f22"), r=.001)

# ---------------------------------------------------------------- cuisson et export
def reunir():
    """Une pièce à cuire (matières opaques) et, à part, les matières transparentes ou lumineuses."""
    lots = {}
    for o in PIECES: lots.setdefault(bool(o.data.materials[0].get("direct")), []).append(o)
    res = []
    for direct, objs in lots.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        res.append((direct, bpy.context.view_layer.objects.active))
    PIECES.clear()
    return res

def allege(o, tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / n; d.use_collapse_triangulate = False
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="d")

def cuire(o, taille=512, ombre=.6, portee=None, marge=4, chaud=0, fin=20):
    """chaud : 0 = creux gris, 1 = creux dorés (aliments) ; fin : échantillons des creux."""
    s = bpy.context.scene; me = o.data
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    at = me.uv_layers.new(name="atlas"); me.uv_layers.active = at; at.active_render = True
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=radians(62), island_margin=2.2 / taille, area_weight=.4, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    dim = max(o.dimensions); s.world.light_settings.distance = portee or dim * .22
    IM = {}
    def passe(nom, sorte, spp):
        im = bpy.data.images.new(nom, taille, taille, alpha=False, float_buffer=False); im.colorspace_settings.name = "sRGB" if nom == "couleur" else "Non-Color"
        for sl in o.material_slots:
            N, L = sl.material.node_tree.nodes, sl.material.node_tree.links
            t = N.get("CIBLE") or N.new("ShaderNodeTexImage"); t.name = "CIBLE"; t.image = im; N.active = t; t.select = True
            out = next(x for x in N if x.type == "OUTPUT_MATERIAL"); src = {"couleur": "EM", "orm": "EM2"}.get(nom)
            L.new((N[src] if src else next(x for x in N if x.type == "BSDF_PRINCIPLED")).outputs[0], out.inputs[0])
        s.cycles.samples = spp
        bpy.ops.object.bake(type=sorte, margin=marge, use_clear=True); IM[nom] = im
        return im
    c, orm, nor, ao = passe("couleur", "EMIT", 4), passe("orm", "EMIT", 1), passe("normale", "NORMAL", 4), passe("ao", "AO", fin)
    def lit(im): a = np.empty(taille * taille * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(-1, 4)
    a, b = lit(c), lit(ao)[:, :1]; k = 1 - ombre * (1 - np.clip(b, 0, 1)); a[:, :3] *= np.maximum(k, 1e-3) ** np.array([1 - .45 * chaud, 1, 1 + .3 * chaud]); c.pixels.foreach_set(a.ravel()); c.update()
    m = bpy.data.materials.new("Matiere"); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; bs = N["Principled BSDF"]
    def img(im): t = N.new("ShaderNodeTexImage"); t.image = im; return t
    L.new(img(c).outputs[0], bs.inputs["Base Color"])
    sep = N.new("ShaderNodeSeparateColor"); L.new(img(orm).outputs[0], sep.inputs[0]); L.new(sep.outputs[1], bs.inputs["Roughness"]); L.new(sep.outputs[2], bs.inputs["Metallic"])
    nm = N.new("ShaderNodeNormalMap"); L.new(img(nor).outputs[0], nm.inputs["Color"]); L.new(nm.outputs[0], bs.inputs["Normal"])
    for im in IM.values(): im.pack()
    me.uv_layers.remove(me.uv_layers["motif"]); me.uv_layers[0].name = "UVMap"
    if "loc" in me.attributes: me.attributes.remove(me.attributes["loc"])
    me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.material_index = 0
    return m

def exporter(objs, chemin, qualite=82):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=chemin, export_format="GLB", use_selection=True, export_yup=True, export_animations=False, export_image_format="WEBP", export_image_quality=qualite, export_attributes=False, export_tangents=False, export_morph=False)

def vignette(objs, chemin, taille=320, vue=(.5, -1, .42), spp=24):
    """La photo de la boutique : fond transparent, trois quarts, lumière neutre."""
    s = bpy.context.scene
    for o in s.objects: o.hide_render = o not in objs
    s.world.use_nodes = True; s.world.node_tree.nodes["Background"].inputs[0].default_value = (.86, .9, 1, 1); s.world.node_tree.nodes["Background"].inputs[1].default_value = .55
    P = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    d = V(vue).normalized(); q = d.to_track_quat("Z", "Y"); I = q.inverted(); Q = [I @ p for p in P]
    lo, hi = [min(p[i] for p in Q) for i in range(3)], [max(p[i] for p in Q) for i in range(3)]; T = max(hi[0] - lo[0], hi[1] - lo[1])
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); cam.data.type = "ORTHO"; cam.data.ortho_scale = T * 1.1; cam.data.clip_end = T * 20; cam.data.clip_start = T * .01
    cam.rotation_euler = q.to_euler(); cam.location = q @ V(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2] + T * 3)); s.collection.objects.link(cam); s.camera = cam
    c = q @ V([(lo[i] + hi[i]) / 2 for i in range(3)]); L = []
    for p, e, z in (((-1.6, -2, 2.4), 95, 1.6), ((2.2, -1.2, 1.2), 32, 2), ((.6, 2.2, 1.8), 60, 1.4)):
        l = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA")); l.data.energy = e * T * T; l.data.size = z * T; l.location = c + V(p) * T; l.rotation_euler = (c - l.location).to_track_quat("-Z", "Y").to_euler(); s.collection.objects.link(l); L.append(l)
    r = s.render; r.resolution_x = r.resolution_y = taille; r.film_transparent = True; r.image_settings.file_format = "WEBP"; r.image_settings.color_mode = "RGBA"; r.image_settings.quality = 88; r.filepath = chemin
    s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 4
    os.makedirs(os.path.dirname(chemin), exist_ok=True); bpy.ops.render.render(write_still=True)
    for x in (cam, *L): bpy.data.objects.remove(x)
