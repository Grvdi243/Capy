"""
Les invités légendaires de Capy (js/invites.js) : du modèle brut tiré de l'image choisie par Glady au personnage prêt pour l'app.
  bash tools/invites.sh [nom…]    (Blender 4.5, un par personnage)
Pour chacun : hauteur ramenée à 1, pieds au sol, face vers -Y ; retouches propres au personnage (RETOUCHES) ; allègement ;
os parallèles aux axes (une rotation nulle = la pose de départ) ; poids calculés par zones, fondus aux jointures ; GLB léger.
Os : OS[nom] = [(os, parent, pivot, zone)], zone(P, C) -> poids de 0 à 1 par point (P : positions, C : couleurs), pris dans
l'ordre sur ce qui reste ; ce que personne ne prend va à « corps ».
"""
import sys, os, math, bpy, bmesh
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion

ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(os.path.dirname(ICI))
nom = sys.argv[sys.argv.index("--") + 1]
A = np.array

def s(a, b, t):
    k = np.clip((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def boite(P, x=None, y=None, z=None, f=.02):
    w = np.ones(len(P))
    for i, r in enumerate((x, y, z)):
        if r is not None: w *= s(r[0] - f, r[0] + f, P[:, i]) * (1 - s(r[1] - f, r[1] + f, P[:, i]))
    return w

# ---------- Les os ----------
def pattes(x, y, haut, f=.02, yb=(-9, 9), orange=True):  # deux pattes sous le ventre : l'une à x négatif (d), l'autre à x positif (g) ; orange : le ventre, plus clair, ne suit pas
    teinte = lambda P, C: np.maximum(P[:, 2] < haut - .045, 1 - s(.62, .74, C[:, 1] / np.maximum(C[:, 0], .02))) if orange else 1
    return [(f"jambe_{k}", "racine", (c * x, y, haut), lambda P, C, c=c: (1 - s(haut - f, haut + f, P[:, 2])) * (P[:, 0] * c > 0) * boite(P, y=yb) * teinte(P, C)) for k, c in (("d", -1), ("g", 1))]
def ailes(x, y, z, x0, zz, yy=(-9, 9), f=.03):
    return [(f"aile_{k}", "corps", (c * x, y, z), lambda P, C, c=c: s(x0 - f, x0 + f, P[:, 0] * c) * boite(P, y=yy, z=zz)) for k, c in (("d", -1), ("g", 1))]
def tete(pivot, a, b, parent="corps", y=9): return ("tete", parent, pivot, lambda P, C: s(a, b, P[:, 2]) * (1 - s(y - .05, y + .05, P[:, 1])))
largeur = lambda z: .055 + (z - .12) * .3  # demi-largeur de la carotte à la hauteur z

OEIL_Y = -.13
def bosse(P, x, z, rx, rz):  # une zone douce du visage, devant
    return .97 * np.exp(-(((P[:, 0] - x) / rx) ** 2 + ((P[:, 2] - z) / rz) ** 2) ** 1.5) * (P[:, 1] < -.03)
def doigts():
    L = []
    for k in range(4):
        a = math.radians(45 + 90 * k); u = A([math.cos(a), math.sin(a)])
        def r(P, u=u): return P[:, :2] - A([0, .045])
        def la(P, u=u): q = r(P); return (q @ u > .1) * (np.abs(q @ A([-u[1], u[0]])) < np.abs(q @ u))
        c = lambda d, u=u: (float(u[0] * d), float(.045 + u[1] * d))
        L.append((f"bout_{k}", f"doigt_{k}", (*c(.36), .345), lambda P, C, u=u, la=la: la(P) * s(.33, .38, r(P) @ u) * (1 - s(np.where(np.hypot(r(P)[:, 0], r(P)[:, 1]) < .29, .372, .42), np.where(np.hypot(r(P)[:, 0], r(P)[:, 1]) < .29, .39, .44), P[:, 2]))))
        L.append((f"doigt_{k}", "racine", (*c(.2), .335), lambda P, C, u=u, la=la: la(P) * s(.17, .22, r(P) @ u) * (1 - s(np.where(np.hypot(r(P)[:, 0], r(P)[:, 1]) < .29, .372, .42), np.where(np.hypot(r(P)[:, 0], r(P)[:, 1]) < .29, .39, .44), P[:, 2]))))
    return L
OS = {
    "racine": [
        *pattes(.055, .01, .14, .025, orange=False), ("bras_d", "corps", (-.17, .01, .46), lambda P, C: s(0, .025, -P[:, 0] - largeur(P[:, 2])) * boite(P, z=(-1, .5))),
        ("bras_g", "corps", (.16, 0, .46), lambda P, C: s(.005, .03, P[:, 0] - largeur(P[:, 2])) * boite(P, z=(.34, .535))),
        tete((0, 0, .46), .4, .62)],
    "ananard": [*pattes(.12, .05, .115), *ailes(.29, .02, .37, .3, (.2, .44)), ("feuilles", "tete", (0, .05, .8), lambda P, C: s(.785, .82, P[:, 2])), tete((0, .05, .42), .36, .5)],
    "plume": [*pattes(.12, .04, .11), *ailes(.15, -.14, .43, .17, (.15, .47), (-.5, .16)), ("queue", "corps", (0, .2, .33), lambda P, C: s(.16, .4, P[:, 1]) * s(.15, .3, P[:, 2])),
        tete((0, -.23, .6), .55, .67, "cou", .2), ("cou", "corps", (0, -.2, .44), lambda P, C: s(.4, .58, P[:, 2]) * (1 - s(-.05, .1, P[:, 1])))],
    "casserole": [*pattes(.11, 0, .095), *ailes(.21, -.1, .36, .22, (.2, .41), (-.3, .1)), ("casserole", "tete", (0, 0, .62), lambda P, C: s(-.012, .012, P[:, 2] - (.553 - .33 * P[:, 1]))), tete((0, -.05, .4), .35, .44, y=.25),
        ("queue", "corps", (0, .15, .22), lambda P, C: s(.12, .3, P[:, 1]))],
    "bouee": [*pattes(.13, .02, .1), tete((0, 0, .5), .43, .55), ("bouee", "corps", (0, 0, .3), lambda P, C: s(.23, .29, np.hypot(P[:, 0], P[:, 1])) * boite(P, z=(.13, .5)))],
    "dodo": [("bulle", "tete", (0, -.4, .57), lambda P, C: (P[:, 1] < -.417) * 1.), *pattes(.11, 0, .095, yb=(-9, .035)), ("couverture", "corps", (0, .1, .33), lambda P, C: s(.06, .3, P[:, 1]) * (1 - s(.26, .36, P[:, 2]))),
        *ailes(.2, -.1, .36, .22, (.18, .41), (-.3, -.02)), tete((0, 0, .41), .36, .46)],
    "bottes": [*[(f"jambe_{k}", "racine", (c * .13, .03, .3), lambda P, C, c=c: (P[:, 0] * c > 0) * (P[:, 2] < .4) * np.maximum(P[:, 2] < .17, s(.55, .42, C[:, 1] / np.maximum(C[:, 0], .02)))) for k, c in (("d", -1), ("g", 1))], *ailes(.2, 0, .46, .2, (.32, .5), (-.2, .15)), tete((0, 0, .5), .45, .56),
        ("queue", "corps", (0, .15, .35), lambda P, C: s(.14, .3, P[:, 1]))],
    "touffe": [*pattes(.1, 0, .1), ("huppe", "tete", (0, .02, .6), lambda P, C: s(.58, .7, P[:, 2])), tete((0, 0, .34), .3, .4)],
    "trompinou": [("pilote", "corps", (0, -.2, .42), lambda P, C: np.maximum((np.minimum(C[:, 2], C[:, 0]) > C[:, 1] * 1.13) * (C[:, 2] > C[:, 0] * .85) * boite(P, x=(-.3, .3), z=(.36, .7)) * (P[:, 1] < -.15), (np.abs(P[:, 0]) < .27) * (P[:, 1] < -.335 + (P[:, 2] - .4) * .4) * (P[:, 2] > .405) * 1.)),
        ("colis", "corps", (0, .07, .74), lambda P, C: s(.74, .78, P[:, 2]))],
    "crochet": [*[(f"{b}_{c}", "tete", (x, OEIL_Y, .637), lambda P, C, k=k: (lis("bras") == k) * 1.) for k, (b, c, x) in enumerate((b, c, x) for b in ("oeil", "paupiere", "bas") for c, x in (("d", -.107), ("g", .107))) for k in (k + 1,)],
        *[(f"sourcil_{c}", "tete", (x, -.16, .765), lambda P, C, x=x: bosse(P, x, .768, .075, .024)) for c, x in (("d", -.105), ("g", .105))],
        *[(f"coin_{c}", "tete", (x, -.19, .549), lambda P, C, x=x: bosse(P, x, .549, .02, .016)) for c, x in (("d", -.052), ("g", .052))], ("bouche", "tete", (0, -.2, .565), lambda P, C: bosse(P, 0, .566, .05, .026)),
        *doigts(), ("couronne", "tete", (0, .045, .82), lambda P, C: s(.805, .825, P[:, 2])), ("tete", "racine", (0, .045, .47), lambda P, C: s(.45, .475, P[:, 2]))],
    "calinou": [],
}
BUDGET = {"racine": 9000, "ananard": 8000, "plume": 8000, "trompinou": 14000, "crochet": 12000, "calinou": 6000, "touffe": 7000}  # triangles ; canetons : 5000
COTE = {"trompinou": 1024, "crochet": 1024, "racine": 1024, "ananard": 1024, "plume": 1024, "calinou": 1024}                            # texture ; canetons : 512

# ---------- Lecture ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f"{RACINE}/design/invites/glb-originaux/{nom}.glb")
o = [x for x in bpy.context.scene.objects if x.type == "MESH"][0]
for x in list(bpy.context.scene.objects):
    if x is not o and x.type == "MESH": raise SystemExit("plusieurs maillages")
M = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); me = o.data; me.transform(M)
if nom == "touffe": me.transform(Matrix.Rotation(math.radians(-90), 4, "Z"))  # l'autre moteur regarde de côté
img = next(i for i in bpy.data.images if i.size[0] > 1); W = img.size[0]
T = A(img.pixels[:], np.float32).reshape(W, W, 4)       # ligne 0 = bas (v = 0)
P = A([v.co for v in me.vertices]); lo, hi = P.min(0), P.max(0); H = hi[2] - lo[2]
me.transform(Matrix.Scale(1 / H, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()

pos = lambda m=me: np.array([v.co for v in m.vertices])
def place(P, m=me): m.vertices.foreach_set("co", P.ravel()); m.update()
def couleurs(m=me):  # la couleur du modèle en chaque point
    uv = np.empty(len(m.loops) * 2); m.uv_layers.active.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2) % 1
    vi = np.empty(len(m.loops), int); m.loops.foreach_get("vertex_index", vi); C = np.zeros((len(m.vertices), 3)); n = np.zeros(len(m.vertices))
    px = T[(uv[:, 1] * (W - 1)).astype(int), (uv[:, 0] * (W - 1)).astype(int), :3]; np.add.at(C, vi, px); np.add.at(n, vi, 1); return C / np.maximum(n, 1)[:, None]
def tourne(P, w, pivot, axe, angle):  # une zone de poids w tourne autour d'un pivot
    R = A(Matrix.Rotation(angle, 3, axe)); return P + w[:, None] * ((P - pivot) @ R.T + pivot - P)
def texels(filtre):  # position 3D de chaque pixel de la texture, pour peindre dans l'espace
    """filtre(P) -> bool par triangle ; renvoie (lignes, colonnes, positions)"""
    me.calc_loop_triangles(); Q = pos(); uvs = me.uv_layers.active.data; L, K, X = [], [], []
    for t in me.loop_triangles:
        p = Q[list(t.vertices)]
        if not filtre(p.mean(0)): continue
        u = A([uvs[i].uv for i in t.loops]) * W; a, b = np.floor(u.min(0)).astype(int) - 1, np.ceil(u.max(0)).astype(int) + 2
        gx, gy = np.meshgrid(np.arange(a[0], b[0]), np.arange(a[1], b[1])); g = np.stack([gx.ravel(), gy.ravel()], 1) + .5
        d = u[1:] - u[0]; D = d[0, 0] * d[1, 1] - d[0, 1] * d[1, 0]
        if abs(D) < 1e-9: continue
        q = g - u[0]; w1 = (q[:, 0] * d[1, 1] - q[:, 1] * d[1, 0]) / D; w2 = (q[:, 1] * d[0, 0] - q[:, 0] * d[0, 1]) / D
        ok = (w1 > -.12) & (w2 > -.12) & (w1 + w2 < 1.12); w1, w2, g = w1[ok], w2[ok], g[ok]
        L.append(np.clip(g[:, 1].astype(int), 0, W - 1)); K.append(np.clip(g[:, 0].astype(int), 0, W - 1)); X.append(p[0] + w1[:, None] * (p[1] - p[0]) + w2[:, None] * (p[2] - p[0]))
    return np.concatenate(L), np.concatenate(K), np.concatenate(X)
def melange(l, k, couleur, a): T[l, k, :3] = T[l, k, :3] * (1 - a[:, None]) + couleur * a[:, None]

# ---------- Allègement ----------
def tris(m): m.calc_loop_triangles(); return len(m.loop_triangles)
def allege(ob, cible):
    n = tris(ob.data)
    if n > cible:
        mod = ob.modifiers.new("d", "DECIMATE"); mod.ratio = cible / n; mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier="d"); taches(ob.data)
def taches(d):
    """Alléger peut étirer un triangle d'un morceau de texture à l'autre : il irait piocher une couleur étrangère. Il prend alors la couleur d'un de ses coins."""
    d.calc_loop_triangles(); uvs = d.uv_layers.active.data; Q = pos(d); R = []; L = [tuple(t.loops) for t in d.loop_triangles]; I = [tuple(t.vertices) for t in d.loop_triangles]
    for l, v in zip(L, I):
        u = A([uvs[i].uv for i in l]); q = Q[list(v)]; R.append(max(np.linalg.norm(u[a] - u[b]) / max(np.linalg.norm(q[a] - q[b]), 1e-5) for a, b in ((0, 1), (1, 2), (2, 0))))
    m = np.median(R); C = couleurs(d); nb = 0
    for l, v, r in zip(L, I, R):
        if r < 2.2 * m: continue
        t = np.median(C[list(v)], 0); u = min((A(uvs[i].uv) for i in l), key=lambda u: np.abs(T[int(u[1] % 1 * (W - 1)), int(u[0] % 1 * (W - 1)), :3] - t).sum()); nb += 1
        for i in l: uvs[i].uv = u
    print("touffes : ", nb, "triangles recolorés")

# ---------- Marges : hors des morceaux dépliés, la texture est noire ; réduite, ce noir bavait en taches ----------
def marges():
    me.calc_loop_triangles(); uvs = me.uv_layers.active.data; U = np.empty(len(me.loops) * 2); uvs.foreach_get("uv", U); U = U.reshape(-1, 2) * W; plein = np.zeros((W, W), bool)
    for t in me.loop_triangles:
        u = U[list(t.loops)]; a, b = np.floor(u.min(0)).astype(int), np.ceil(u.max(0)).astype(int) + 1; gx, gy = np.meshgrid(np.arange(a[0], b[0]) + .5, np.arange(a[1], b[1]) + .5); d = u[1:] - u[0]; D = d[0, 0] * d[1, 1] - d[0, 1] * d[1, 0]
        if abs(D) < 1e-9: continue
        x, y = gx - u[0, 0], gy - u[0, 1]; w1 = (x * d[1, 1] - y * d[1, 0]) / D; w2 = (y * d[0, 0] - x * d[0, 1]) / D; ok = (w1 >= 0) & (w2 >= 0) & (w1 + w2 <= 1)
        plein[np.clip(gy[ok].astype(int), 0, W - 1), np.clip(gx[ok].astype(int), 0, W - 1)] = True
    # Le bord même des morceaux est déjà mêlé de noir : on le rentre d'un pixel, puis on étale la couleur vers l'extérieur
    plein = plein & np.roll(plein, 1, 0) & np.roll(plein, -1, 0) & np.roll(plein, 1, 1) & np.roll(plein, -1, 1)
    for _ in range(24):
        som = np.zeros((W, W, 3), np.float32); nb = np.zeros((W, W), np.float32)
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            q = np.roll(plein, d, (0, 1)); som += np.roll(T[:, :, :3], d, (0, 1)) * q[:, :, None]; nb += q
        neuf = ~plein & (nb > 0); T[neuf, :3] = som[neuf] / nb[neuf][:, None]; plein = plein | neuf
    T[~plein, :3] = T[plein, :3].mean(0)

# ---------- Retouches propres à chacun ----------
def croque():
    """La morsure de Monsieur Racine : un vrai creux, aux bords dentelés, à la chair claire."""
    global P
    c, n = A([.172, -.07, .868]), A([.80, -.30, .52]); n = n / np.linalg.norm(n); u = np.cross(n, [0, 0, 1]); u /= np.linalg.norm(u); v = np.cross(n, u)
    def rel(Q): q = Q - c; h = q @ n; r = np.hypot(q @ u, q @ v); a = np.arctan2(q @ v, q @ u); return h, r, .092 + .013 * np.abs(np.sin(a * 3.5 + .4)), a
    vert = couleurs(); feuille = vert[:, 1] > vert[:, 0] * .9
    for _ in range(2):
        Q = pos(); h, r, R, _a = rel(Q); b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table()
        E = [e for e in b.edges if all(r[v.index] < .125 and abs(h[v.index]) < .1 for v in e.verts)]
        bmesh.ops.subdivide_edges(b, edges=E, cuts=1, use_grid_fill=True); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3]); b.to_mesh(me); b.free()
    Q = pos(); h, r, R, a = rel(Q); C = couleurs(); w = (r < R) * (np.abs(h) < .12) * (C[:, 1] < C[:, 0] * .9)
    fond = -.088 * np.sqrt(np.clip(1 - (r / R) ** 2, 0, 1)) - .012 + .005 * np.sin(a * 9) * (r / R)
    place(Q + ((np.minimum(h, fond) - h) * w)[:, None] * n)
    l, k, X = texels(lambda p: np.linalg.norm(p - c) < .16); h, r, R, a = rel(X); orange = T[l, k, 1] < T[l, k, 0] * .9; bon = orange & (np.abs(h) < .13); l, k, h, r, R, a = [x[bon] for x in (l, k, h, r, R, a)]
    strie = .5 + .5 * np.sin(a * 26 + 3 * np.sin(r * 90)); chair = A([1, .66, .27]) * (.86 + .14 * strie[:, None]) * (1 - .30 * (1 - r / R).clip(0, 1)[:, None])
    melange(l, k, chair, 1 - s(R - .006, R, r)); melange(l, k, A([.80, .33, .08]), .55 * s(R - .004, R + .001, r) * (1 - s(R + .001, R + .01, r)))
def rayures():
    """Le dos de Madame Crochet retrouve les rayures crème du chapiteau ; ses pinces : quatre, en carré autour de la tête."""
    l, k, X = texels(lambda p: p[2] > .46 and p[2] < .84 and p[1] > -.12); r, g, b = T[l, k, 0], T[l, k, 1], T[l, k, 2]
    a = np.degrees(np.arctan2(np.abs(X[:, 0]), X[:, 1] - .045)); rouge = (r > .45) & (g < r * .55) & (np.hypot(X[:, 0], X[:, 1] - .045) > .1) & (X[:, 1] > -.075)
    q = (a + 11) / 22; bande = (np.floor(q).astype(int) % 2 == 1) & (a < 78); d = np.minimum(q % 1, 1 - q % 1)
    clair = (r / .86).clip(.75, 1.08)[:, None] * A([.955, .905, .81]); melange(l, k, clair, (rouge & bande) * s(0, .03, d))
    Q = pos(); y = Q[:, 1] - .045; r = np.hypot(Q[:, 0], y); bas = Q[:, 2] < .43
    # Six pinces dans le modèle brut (deux devant, deux derrière, deux sur les côtés) : les côtés s'en vont, les autres s'écartent
    az = np.degrees(np.arctan2(np.abs(y), np.abs(Q[:, 0]))); cote = bas & (r > .2) & (az < 24)
    b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.where(cote)[0]], context="VERTS"); b.to_mesh(me); b.free()
    Q = pos(); y = Q[:, 1] - .045; r = np.hypot(Q[:, 0], y); az = np.arctan2(np.abs(y), np.abs(Q[:, 0])); lim = np.where(r < .29, .372, .43); w = s(.1, .2, r) * (1 - s(lim - .012, lim + .012, Q[:, 2]))
    delta = -(math.radians(64) - math.radians(45)) * w * np.sign(Q[:, 0]) * np.sign(y); c_, s_ = np.cos(delta), np.sin(delta)
    place(np.stack([Q[:, 0] * c_ - y * s_, Q[:, 0] * s_ + y * c_ + .045, Q[:, 2]], 1))
def plumes():
    """Touffe est lisse à l'arrière (l'image ne montrait que l'avant) : ses plumes de devant, retournées, couvrent la nuque."""
    Q = pos(); haut = (Q[:, 2] > .56) & (np.hypot(Q[:, 0], Q[:, 2] - .62) > .16) & (Q[:, 1] < .05)
    for angle, k in ((180, 1.0), (138, .9), (-138, .9)):
        n = o.copy(); n.data = me.copy(); bpy.context.scene.collection.objects.link(n); b = bmesh.new(); b.from_mesh(n.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.where(~haut)[0]], context="VERTS"); b.to_mesh(n.data); b.free()
        allege(n, 1500); c = V((0, NUQUE, .6)); n.data.transform(Matrix.Translation(c + V((0, .03, -.03))) @ Matrix.Rotation(math.radians(angle), 4, "Z") @ Matrix.Scale(k, 4) @ Matrix.Translation(-c)); n.select_set(True)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
NUQUE = .02
def yeux():
    """Madame Crochet : de vrais yeux (ils suivent du regard), des paupières turquoise avec leurs cils, par-dessus ceux qui étaient peints ; et une peau assez fine pour bouger."""
    global OEIL_Y, YEUX
    for n, bx, bz in ((1, .2, (.5, .8)), (1, .19, (.53, .60)), (1, .19, (.735, .80))):
        Q = pos(); b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); m = (Q[:, 1] < -.03) & (np.abs(Q[:, 0]) < bx) & (Q[:, 2] > bz[0]) & (Q[:, 2] < bz[1])
        bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if m[e.verts[0].index] and m[e.verts[1].index]], cuts=n, use_grid_fill=True); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3]); b.to_mesh(me); b.free()
    Q = pos(); R = .069; cz = .637; pres = (np.abs(np.abs(Q[:, 0]) - .107) < .022) & (np.abs(Q[:, 2] - cz) < .022) & (Q[:, 1] < -.05); OEIL_Y = float(Q[pres][:, 1].min()) + R - .016
    # La petite image des yeux : à gauche l'iris (vu de face), à droite les paupières (de bas en haut : bord noir, turquoise ; puis la peau de la paupière du bas)
    n = 256; G = np.ones((n, n * 2, 4), np.float32); y, x = np.mgrid[0:n, 0:n]; X, Y = (x + .5) / n * 2 - 1, (y + .5) / n * 2 - 1; d = np.hypot(X, Y)
    def mets(m, c): G[:, :n, :3] = G[:, :n, :3] * (1 - m[..., None]) + A(c) * m[..., None]
    G[:, :n, :3] = A([.95, .925, .90]) * (1 - .22 * s(.55, 1, d))[..., None]; di = np.hypot(X, Y + .02)
    mets(1 - s(.70, .735, di), [.20, .09, .03]); ambre = A([.62, .33, .09]) + (A([.96, .66, .25]) - A([.62, .33, .09])) * s(.35, -.55, Y)[..., None]; strie = (.97 + .03 * np.sin(np.arctan2(Y + .02, X) * 46))[..., None]; m = 1 - s(.64, .69, di); G[:, :n, :3] = G[:, :n, :3] * (1 - m[..., None]) + ambre * strie * m[..., None]
    mets(1 - s(.47, .51, di), [.045, .04, .055]); mets(1 - s(.115, .14, np.hypot(X + .27, Y - .27)), [1, 1, 1]); mets(1 - s(.07, .09, np.hypot(X - .28, Y - .25)), [1, 1, 1])
    v = (np.arange(n) + .5) / n; col = A([.50, .71, .67]) + (A([.33, .52, .50]) - A([.50, .71, .67])) * s(.35, .95, v)[:, None]; col = col + .10 * np.exp(-((v - .42) / .12) ** 2)[:, None]; k = 1 - s(.15, .18, v); col = col * (1 - k[:, None]) + A([.05, .045, .05]) * k[:, None]; G[:, n:n + 128, :3] = col[:, None, :]
    col = np.tile(A([.90, .80, .74]), (n, 1)); k = 1 - s(.07, .10, v); col = col * (1 - k[:, None]) + A([.12, .10, .11]) * k[:, None]; G[:, n + 128:, :3] = col[:, None, :]
    im = bpy.data.images.new("t_yeux", n * 2, n); im.pixels.foreach_set(G.ravel().astype(np.float32)); im.pack(); YEUX = bpy.data.materials.new("yeux"); YEUX.use_nodes = True; N = YEUX.node_tree; t = N.nodes.new("ShaderNodeTexImage"); t.image = im; N.links.new(t.outputs[0], N.nodes["Principled BSDF"].inputs["Base Color"]); N.nodes["Principled BSDF"].inputs["Roughness"].default_value = .72
    pieces = [(o, 0)]; bpy.ops.object.select_all(action="DESELECT")
    def piece(b, ident): bmesh.ops.recalc_face_normals(b, faces=b.faces); mm = bpy.data.meshes.new("p"); b.to_mesh(mm); b.free(); mm.materials.append(YEUX); ob = bpy.data.objects.new("p", mm); bpy.context.scene.collection.objects.link(ob); pieces.append((ob, ident))
    for j, c in enumerate((-1, 1)):
        ctr = V((c * .107, OEIL_Y, cz))
        b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=22, v_segments=14, radius=R); uv = b.loops.layers.uv.new("UVMap")
        for f in b.faces:
            for l in f.loops: p = l.vert.co / R; l[uv].uv = ((p.x * .5 + .5) * .5, p.z * .5 + .5) if p.y < .1 else (.012, .5)
        for w in b.verts: w.co += ctr
        piece(b, 1 + j)
        for ident, rayon, e0, e1, ub in ((3 + j, R * 1.055, 21, 168, .75), (5 + j, R * 1.04, -66, -170, .95)):  # paupière du haut, paupière du bas : des coques qui tournent autour de l'oeil
            b = bmesh.new(); uv = b.loops.layers.uv.new("UVMap"); I, J = 16, 9; g = []
            for a in np.linspace(-80, 80, I):   # a : de gauche à droite ; e : de l'avant vers l'arrière, par-dessus (ou par-dessous)
                rang = []
                for q, t_ in enumerate(np.linspace(0, 1, J)):
                    e = math.radians(e0 + (e1 - e0) * t_ ** 1.2); h = math.radians(a); ep = rayon * (1.05 if q == 0 else 1); rang.append((b.verts.new(ctr + V((math.sin(h), -math.cos(h) * math.cos(e), math.cos(h) * math.sin(e))) * ep), t_))
                g.append(rang)
            for i in range(I - 1):
                for q in range(J - 1):
                    f = b.faces.new([g[i][q][0], g[i + 1][q][0], g[i + 1][q + 1][0], g[i][q + 1][0]])
                    for l, t_ in zip(f.loops, (g[i][q][1], g[i + 1][q][1], g[i + 1][q + 1][1], g[i][q + 1][1])): l[uv].uv = (ub * .5 + (.25 if ub < .9 else .49), min(.98, .02 + t_ * 1.5))
            if ident < 5:  # les cils, vers le coin extérieur
                for a, L in ((74, .040), (60, .036), (45, .029), (29, .021), (12, .015)):
                    h, e = math.radians(a * c), math.radians(e0 - 1); d0 = V((math.sin(h), -math.cos(h) * math.cos(e), math.cos(h) * math.sin(e))); base = ctr + d0 * rayon * 1.0; dir_ = (d0 * .8 + V((c * .55, -.15, .42))).normalized(); lat = dir_.cross(V((0, 1, 0))).normalized() * .0055
                    tri = [b.verts.new(base + lat), b.verts.new(base - lat), b.verts.new(base + dir_ * L + V((0, 0, L * .25))), b.verts.new(base + V((0, -.004, 0)))]
                    for f in ((0, 1, 3), (0, 3, 2), (3, 1, 2), (1, 0, 2)):
                        fa = b.faces.new([tri[i] for i in f])
                        for l in fa.loops: l[uv].uv = (.62, .04)
            piece(b, ident)
    for ob, ident in pieces:
        at = ob.data.attributes.new("bras", "FLOAT", "POINT"); at.data.foreach_set("value", np.full(len(ob.data.vertices), ident, np.float32)); ob.select_set(True)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
YEUX = None
def crochet(): rayures(); yeux()
RETOUCHES = {"touffe": plumes, "racine": croque, "crochet": crochet}

# ---------- Câlinou : bras refaits à neuf (laiton et caoutchouc), quatre moufles pareilles, touffes de poils ----------
def calinou():
    global me, o
    P = pos(); C = couleurs()
    corps = (((P - [0, .06, .487]) / [.342, .345, .305]) ** 2).sum(1) < 1.0; chapeau = (P[:, 2] > .725) & (np.abs(P[:, 0]) < .31); rouge = (C[:, 0] > .4) & (C[:, 1] < C[:, 0] * .42)
    moufle = (P[:, 0] < -.31 - .1 * (P[:, 2] < .6)) & (P[:, 2] > .518)
    def garde(masque, ident):
        n = o.copy(); n.data = me.copy(); n.name = ident; bpy.context.scene.collection.objects.link(n); b = bmesh.new(); b.from_mesh(n.data); b.verts.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[b.verts[i] for i in np.where(~masque)[0]], context="VERTS"); b.to_mesh(n.data); b.free(); return n
    c = garde((corps & ~(rouge & (P[:, 2] < .33))) | chapeau, "corps"); allege(c, 6500); m = garde(moufle, "moufle"); allege(m, 750)
    # Là où le modèle brut avait des bras en trop, il reste des trous : une boule de la couleur du pelage, juste sous la peau
    Cc = couleurs(c.data); tl = np.where((Cc[:, 2] > Cc[:, 0] * 1.25) & (pos(c.data)[:, 1] > .1))[0]; ref_ = next(l.index for l in c.data.loops if l.vertex_index == tl[len(tl) // 2]); u0 = c.data.uv_layers.active.data[ref_].uv.copy()
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=3, radius=1); uv = b.loops.layers.uv.new("UVMap")
    for v in b.verts: v.co = V((v.co.x * .28, .14 + v.co.y * .21, .485 + v.co.z * .25))
    for fa in b.faces:
        for lo_ in fa.loops: lo_[uv].uv = u0
    bmd = bpy.data.meshes.new("dessous"); b.to_mesh(bmd); b.free(); bmd.materials.append(me.materials[0]); dessous = bpy.data.objects.new("dessous", bmd); bpy.context.scene.collection.objects.link(dessous)
    # couleurs unies : une petite palette ajoutée dans un coin libre de la texture
    pal = {"laiton": (.56, .40, .22), "sombre": (.15, .12, .12), "anneau": (.70, .52, .29)}; uvp = {}
    libre = T[:, :, 3] < 2  # le coin haut droit
    for i, (k, coul) in enumerate(pal.items()): T[W - 30:, W - 30 * (i + 1):W - 30 * i, :3] = coul; uvp[k] = ((W - 30 * i - 15) / W, (W - 15) / W)
    pieces = [(c, None), (dessous, None)]
    Q = pos(m.data); poignet = Q[Q[:, 2] < Q[:, 2].min() + .06].mean(0); axe = Q.mean(0) - poignet; axe /= np.linalg.norm(axe)
    bras = {"haut_d": [(-.27, 0, .43), (-.38, -.03, .405), (-.455, -.04, .46), (-.475, -.05, .54)], "bas_d": [(-.12, -.03, .235), (-.17, -.06, .13), (-.27, -.08, .10), (-.355, -.09, .15)]}
    bras |= {k.replace("_d", "_g"): [(-x, y, z) for x, y, z in v] for k, v in bras.items()}
    for ident, pts in bras.items():
        pts = [V(p) for p in pts]; g = ident.endswith("_g")
        cr = [pts[0] * (1 - t) ** 3 + pts[1] * 3 * t * (1 - t) ** 2 + pts[2] * 3 * t * t * (1 - t) + pts[3] * t ** 3 for t in np.linspace(0, 1, 22)]
        b = bmesh.new(); uv = b.loops.layers.uv.new("UVMap"); n = 10; avant = None; ref = V((0, 1, 0))
        for i, p in enumerate(cr):
            d = (cr[min(i + 1, 21)] - cr[max(i - 1, 0)]).normalized(); a = d.cross(ref).normalized(); q = d.cross(a); f = (i % 7) / 7; joint = i % 7 in (0, 6)
            r = .034 if joint else .027 + .002 * math.sin(i * 2.6); an = [b.verts.new(p + (a * math.cos(t) + q * math.sin(t)) * r) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
            if avant:
                mat = "anneau" if joint or (i - 1) % 7 in (0, 6) else ("sombre" if (i // 7) % 2 == 0 else "laiton")
                for j in range(n):
                    fa = b.faces.new((avant[j], avant[(j + 1) % n], an[(j + 1) % n], an[j])); fa.smooth = True
                    for lo_ in fa.loops: lo_[uv].uv = uvp[mat]
            avant = an
        # collerette contre le corps
        d = (cr[1] - cr[0]).normalized(); a = d.cross(ref).normalized(); q = d.cross(a); R = [(.066, -.03), (.07, 0), (.06, .022), (.034, .026)]; ann = [[b.verts.new(cr[0] + d * h + (a * math.cos(t) + q * math.sin(t)) * r) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)] for r, h in R]
        for x, y in zip(ann, ann[1:]):
            for j in range(16):
                fa = b.faces.new((x[j], x[(j + 1) % 16], y[(j + 1) % 16], y[j])); fa.smooth = True
                for lo_ in fa.loops: lo_[uv].uv = uvp["laiton"]
        bmesh.ops.recalc_face_normals(b, faces=b.faces); mm = bpy.data.meshes.new(ident); b.to_mesh(mm); b.free(); mm.materials.append(me.materials[0]); t = bpy.data.objects.new(ident, mm); bpy.context.scene.collection.objects.link(t)
        mo = m.copy(); mo.data = m.data.copy(); mo.name = "moufle_" + ident; bpy.context.scene.collection.objects.link(mo); q = pos(mo.data) - poignet
        if g: q[:, 0] *= -1
        ax = axe * ([-1, 1, 1] if g else [1, 1, 1]); bout = cr[21] - cr[19]; vers = V(ax) if ident.startswith("haut") else (bout.normalized() + V((-.35 if not g else .35, -.1, .25))).normalized()
        rot = A(V(ax).rotation_difference(vers).to_matrix()); q = q @ rot.T * (.92 if ident.startswith("bas") else 1) + A(cr[21]) + A(vers) * .004; place(q, mo.data)
        if g: mo.data.flip_normals()
        pieces += [(t, ident), (mo, ident)]
    # Touffes : de petites mèches courbes, de la couleur du pelage à leur pied
    rng = np.random.default_rng(4); cm = c.data; cm.calc_loop_triangles(); Q = pos(cm); C = couleurs(cm); teal = (C[:, 2] > C[:, 0] * 1.25) & (C[:, 1] > .3); N = A([v.normal for v in cm.vertices]); uvd = cm.uv_layers.active.data
    cand = [t for t in cm.loop_triangles if all(teal[i] for i in t.vertices)]; aire = A([t.area for t in cand]); choix = rng.choice(len(cand), 2600, p=aire / aire.sum()); b = bmesh.new(); uv = b.loops.layers.uv.new("UVMap"); poses = []
    for i in choix:
        t = cand[i]; w = rng.dirichlet((1, 1, 1)); p = w @ Q[list(t.vertices)]; n = w @ N[list(t.vertices)]; n /= np.linalg.norm(n)
        visage = p[1] < -.06 and abs(p[0]) < .245 and .285 < p[2] < .70
        if visage or p[2] > .79 or (p[2] > .74 and p[1] < -.12) or any(np.linalg.norm(p - x) < .031 for x in poses): continue
        if any(np.linalg.norm(p - A(v[0])) < .085 for v in bras.values()): continue
        u = w @ A([uvd[k].uv for k in t.loops]); tx = T[int(u[1] % 1 * (W - 1)), int(u[0] % 1 * (W - 1))]
        if tx[1] < .33 or tx[2] < tx[0] * 1.2: continue
        poses.append(p); bas = A([0, 0, -1.]) - n * -n[2]; nb = np.linalg.norm(bas); bas = bas / nb if nb > .2 else A([1., 0, 0]); bas = bas + rng.normal(0, .25, 3); cote = np.cross(n, bas); cote /= np.linalg.norm(cote)
        L = rng.uniform(.05, .085); g = rng.uniform(.02, .03); a0 = [p - n * .012 + cote * g, p - n * .012 - cote * g, p + n * .016]; m1 = p + bas * L * .5 + n * L * .30; a1 = [m1 + cote * g * .7, m1 - cote * g * .7, m1 + n * g * .55]; fin = p + bas * L * 1.02 + n * L * .42
        v0, v1, vf = [b.verts.new(x) for x in a0], [b.verts.new(x) for x in a1], b.verts.new(fin)
        F = [(v0[j], v0[(j + 1) % 3], v1[(j + 1) % 3], v1[j]) for j in range(3)] + [(v1[j], v1[(j + 1) % 3], vf) for j in range(3)]
        for f in F:
            fa = b.faces.new(f); fa.smooth = True
            for lo_ in fa.loops: lo_[uv].uv = u
    bmesh.ops.recalc_face_normals(b, faces=b.faces); pm = bpy.data.meshes.new("poils"); b.to_mesh(pm); b.free(); pm.materials.append(me.materials[0]); po = bpy.data.objects.new("poils", pm); bpy.context.scene.collection.objects.link(po); pieces.append((po, None))
    print("touffes", len(poses))
    # Un seul maillage ; chaque bras garde sa marque pour ses os
    noms = ["haut_d", "bas_d", "haut_g", "bas_g"]
    for ob, ident in pieces:
        at = ob.data.attributes.new("bras", "FLOAT", "POINT"); at.data.foreach_set("value", np.full(len(ob.data.vertices), noms.index(ident) + 1 if ident else 0, np.float32))
    bpy.data.objects.remove(o); bpy.data.objects.remove(m); bpy.ops.object.select_all(action="DESELECT")
    for ob, _ in pieces: ob.select_set(True)
    bpy.context.view_layer.objects.active = c; bpy.ops.object.join(); o = c; me = c.data
    for i, k in enumerate(noms):
        x = bras[k]; coude = [(1 / 8) * x[0][j] + 3 / 8 * x[1][j] + 3 / 8 * x[2][j] + 1 / 8 * x[3][j] for j in range(3)]
        def zone(P, C, i=i): return (lis("bras") == i + 1) * 1.
        def bout(P, C, i=i, x=x, coude=coude): d = V(x[3]) - V(x[0]); return (lis("bras") == i + 1) * s(-.03, .03, (P - A(coude)) @ A(d.normalized()))
        OS[nom] += [(f"main_{k}", f"bras_{k}", tuple(coude), bout), (f"bras_{k}", "corps", x[0], zone)]
def lis(attr): a = me.attributes[attr]; v = np.empty(len(me.vertices), np.float32); a.data.foreach_get("value", v); return np.round(v)
marges()                                                # sur le dépliage d'origine, avant que l'allègement ne le bouge
if nom != "calinou": allege(o, BUDGET.get(nom, 5000))   # puis alléger : les retouches gardent tout leur relief
bpy.ops.object.select_all(action="DESELECT")
if nom in RETOUCHES: RETOUCHES[nom]()
if nom == "calinou": calinou()

# ---------- Poids et os ----------
P = pos(me); C = couleurs(me); n = len(P); reste = np.ones(n); poids = {}
if nom == "crochet": OS[nom] = [(b, p, (c[0], OEIL_Y, c[2]) if b.split("_")[0] in ("oeil", "paupiere", "bas") else c, z) for b, p, c, z in OS[nom]]
for b, _, _, zone in OS[nom]:
    w = np.clip(np.asarray(zone(P, C), float), 0, 1) * reste; poids[b] = w; reste = reste - w
poids["corps"] = reste
OSS = [("racine", None, (0, 0, 0)), ("corps", "racine", (0, .05 if nom != "racine" else 0, .16 if nom != "calinou" else .5))] + [(b, p, c) for b, p, c, _ in OS[nom]]
ordre = {b: i for i, (b, _, _) in enumerate(OSS)}
bpy.ops.object.select_all(action="DESELECT")
ar = bpy.data.objects.new("os", bpy.data.armatures.new("os")); bpy.context.scene.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar; ar.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
for b, _, c in OSS: e = ar.data.edit_bones.new(b); e.head = c; e.tail = V(c) + V((0, 0, .08)); e.roll = 0
for b, p, _ in OSS:
    if p: ar.data.edit_bones[b].parent = ar.data.edit_bones[p]
bpy.ops.object.mode_set(mode="OBJECT")
o.vertex_groups.clear(); W4 = np.stack([poids.get(b, np.zeros(n)) for b, _, _ in OSS], 1); haut4 = np.sort(W4, 1)[:, -4][:, None]; W4 = np.where(W4 >= haut4, W4, 0); W4 /= W4.sum(1, keepdims=True)
for j, (b, _, _) in enumerate(OSS):
    g = o.vertex_groups.new(name=b)
    for i in np.where(W4[:, j] > .004)[0]: g.add([int(i)], float(W4[i, j]), "REPLACE")
o.parent = ar; o.modifiers.new("a", "ARMATURE").object = ar; o.name = "peau"  # pas le nom d'un os : le chargeur le renommerait
for a in [a.name for a in me.attributes if a.name == "bras"]: me.attributes.remove(me.attributes[a])
for f in me.polygons: f.use_smooth = True

# ---------- Matière et export ----------
c = COTE.get(nom, 512); sortie = bpy.data.images.new("t_" + nom, W, W); sortie.colorspace_settings.name = "sRGB"; T[:, :, 3] = 1; sortie.pixels.foreach_set(T.ravel()); sortie.scale(c, c); sortie.pack()
mt = bpy.data.materials.new(nom); mt.use_nodes = True; N = mt.node_tree; bs = N.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = .72; bs.inputs["Metallic"].default_value = 0; t = N.nodes.new("ShaderNodeTexImage"); t.image = sortie; N.links.new(t.outputs[0], bs.inputs["Base Color"])
if YEUX: me.materials[0] = mt
else: me.materials.clear(); me.materials.append(mt)
bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); ar.select_set(True); bpy.context.view_layer.objects.active = ar
dest = f"{RACINE}/public/models/invites/{nom}.glb"; os.makedirs(os.path.dirname(dest), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=dest, export_format="GLB", use_selection=True, export_yup=True, export_animations=False, export_attributes=False, export_tangents=False, export_morph=False, export_image_format="JPEG", export_image_quality=86)
print("FAIT", nom, "tris", tris(me), "os", len(OSS), "Ko", os.path.getsize(dest) // 1024, "vides", [b for b, _, _ in OSS if b != "racine" and poids.get(b, np.zeros(1)).sum() < 5])
