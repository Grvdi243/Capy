"""La couture : tailler vêtements et bijoux sur le corps d'un compagnon, puis les coudre à ses os.
Le tissu est une surface à nous (anneaux le long du corps, UV propres) dont chaque point est mesuré par un rayon sur le corps.
Le chat et le lémur ont deux corps (assis, debout) : tout ce qui n'est pas sur la tête existe en deux versions, `Assis` et `Debout`,
que js/garderobe.js montre avec le bon corps. Chaque point suit les mêmes os que la peau la plus proche."""
from atelier import *
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

FAM = {"chat-blanc": "chat", "chat-gris": "chat", "renard-vanille": "renard", "renard-roux": "renard", "alpaga-beige": "alpaga", "alpaga-noir": "alpaga",
       "lemur-cendre": "lemur", "lemur-roux": "lemur", "cygne": "canard", "caneton": "canard"}

class Corps:
    """Une des silhouettes d'un compagnon : de quoi lancer des rayons, connaître le poil et les os."""
    def __init__(s, o, mats):
        me = o.data; idx = [i for i, m in enumerate(me.materials) if m.name in mats]; keep = [p for p in me.polygons if p.material_index in idx]
        vs = sorted({v for p in keep for v in p.vertices}); n = {v: k for k, v in enumerate(vs)}
        s.P = [me.vertices[v].co.copy() for v in vs]; s.N = [me.vertices[v].normal.copy() for v in vs]; s.F = [[n[v] for v in p.vertices] for p in keep]
        s.bvh = BVHTree.FromPolygons(s.P, s.F); s.kd = KDTree(len(vs)); [s.kd.insert(p, k) for k, p in enumerate(s.P)]; s.kd.balance()
        a = me.attributes.get("_POIL"); s.poil = [V(a.data[v].vector).length if a else 0 for v in vs]
        noms = [g.name for g in o.vertex_groups]; s.W = [{noms[e.group]: e.weight for e in me.vertices[v].groups if e.weight > .01} for v in vs]
    def rayon(s, o, d, loin=9):
        """Le dernier passage de la peau en partant de `o` vers `d` : l'enveloppe extérieure."""
        o, d = V(o), V(d).normalized(); r = None; q = o; t = 0
        for _ in range(8):
            h = s.bvh.ray_cast(q, d, loin - t)
            if h[0] is None: break
            t += h[3] + 1e-4; r = t; q = o + d * t
        return r
    def premier(s, o, d):
        h = s.bvh.ray_cast(V(o), V(d).normalized()); return h[0], h[1]
    def pres(s, p): return s.kd.find(p)[1]
    def poils(s, p, n=6): return sum(s.poil[k] for _, k, _ in s.kd.find_n(p, n)) / n
    def poids(s, p, n=8, sauf=()):
        w = {}
        for q, k, d in s.kd.find_n(p, n):
            f = 1 / (d + 1e-3 * s.H)
            for g, x in s.W[k].items():
                if not g.startswith(sauf or ("\0",)): w[g] = w.get(g, 0) + x * f
        w = dict(sorted(w.items(), key=lambda a: -a[1])[:4]); t = sum(w.values()) or 1
        return {g: x / t for g, x in w.items()} or {"poitrine": 1}

class Modele:
    def __init__(s, look, racine):
        s.look, s.fam = look, FAM[look]
        bpy.ops.import_scene.gltf(filepath=f"{racine}/public/models/compagnons/{look}.glb")
        s.peau = next(o for o in bpy.data.objects if o.type == "MESH" and len(o.data.materials) > 2); s.arma = next(o for o in bpy.data.objects if o.type == "ARMATURE")
        for o in list(bpy.data.objects):
            if o not in (s.peau, s.arma): bpy.data.objects.remove(o)
        s.H = max(v.co.z for v in s.peau.data.vertices); noms = {m.name for m in s.peau.data.materials}
        tete = {"Corps"} if s.fam == "lemur" else set()
        s.corps = {"Debout": Corps(s.peau, {"Debout", "Pelage"} | tete), "Assis": Corps(s.peau, {"Assis"} | tete)} if "Assis" in noms else {"Corps": Corps(s.peau, {"Corps"})}
        for c in s.corps.values(): c.H = s.H
        s.os = {b.name: s.arma.data.bones[b.name].head_local.copy() for b in s.arma.data.bones}; s.c = next(iter(s.corps.values())); s.lots = []; s.sel = None
        s.yeux = [sum((s.peau.data.vertices[v].co for v in vs), V()) / len(vs) for vs in ({v for p in s.peau.data.polygons if s.peau.data.materials[p.material_index].name == m for v in p.vertices} for m in ("Yeux", "Yeux1"))]
        s.ryeux = max((s.peau.data.vertices[v].co - s.yeux[0]).length for p in s.peau.data.polygons if s.peau.data.materials[p.material_index].name == "Yeux" for v in p.vertices)

    # -------- repères de coupe : l'axe du corps, du cou vers l'arrière, propre à chaque silhouette
    AXES = {  # points (y, z) en fraction de la hauteur ; le premier est le cou
        ("chat", "Debout"): [(-.01, .40), (.0, .33), (.08, .285), (.2, .27), (.33, .27), (.42, .27)],
        ("chat", "Assis"): [(.02, .40), (.04, .33), (.08, .26), (.13, .19), (.19, .13), (.25, .1)],
        ("lemur", "Debout"): [(-.0, .40), (.0, .34), (.07, .285), (.2, .27), (.33, .27), (.43, .27)],
        ("lemur", "Assis"): [(.0, .40), (.0, .34), (.0, .28), (.01, .21), (.03, .14), (.04, .07)],
        ("renard", "Corps"): [(.03, .5), (.1, .44), (.19, .41), (.32, .41), (.47, .42), (.63, .43)],
        ("alpaga", "Corps"): [(-.2, .46), (-.17, .41), (-.1, .36), (.03, .33), (.17, .33), (.3, .33)],
        ("canard", "Corps"): [(.0, .405), (.01, .36), (.025, .3), (.045, .23), (.06, .15), (.07, .08)],
    }
    def axe(s, nom):
        L = [V((0, y * s.H, z * s.H)) for y, z in s.AXES[(s.fam, nom)]]; return courbe(L, 12)

    # -------- anneaux mesurés
    def anneau_corps(s, nom, v, n=48, marge=0, haut=(0, 0, 1)):
        """Points de l'enveloppe autour de l'axe, à la hauteur v (0 cou, 1 arrière). u = 0 devant (vers le ventre / la poitrine), tourne vers +x."""
        c = s.corps[nom]; A = s.axe(nom); x = v * (len(A) - 1); i = min(len(A) - 2, int(max(0, x))); o = A[i].lerp(A[i + 1], x - i)
        T = (A[min(len(A) - 1, i + 3)] - A[max(0, i - 2)]).normalized(); lat = V((1, 0, 0)); av = lat.cross(T).normalized()
        if av.y > .2 or (abs(av.y) <= .2 and av.z > 0): av = -av           # devant : -y pour un corps droit, vers le bas pour un corps couché
        R = []
        for k in range(n): a = tau * k / n; d = av * cos(a) + lat * sin(a); R.append((d, c.rayon(o, d, .7 * s.H) or 0))
        return o, T, R
    def tube_corps(s, nom, v0, v1, nv=18, n=48, jeu=.012, ample=0, maxi=1.32, lissage=3, gonfle=None, poil=.45):
        """Enveloppe du corps entre v0 et v1 : grille [i][j] de points, lissée ; les pattes qui dépassent sont écartées (maxi)."""
        G, D = [], []; maxi = min(maxi, 1.14) if s.fam == "canard" else maxi
        for i in range(nv):
            v = v0 + (v1 - v0) * i / (nv - 1); o, T, R = s.anneau_corps(nom, v, n); r = sorted(x[1] for x in R if x[1]) or [.1 * s.H]; med = r[len(r) // 2]
            G.append([min(x[1] or med, med * maxi) for x in R]); D.append((o, [x[0] for x in R]))
        M = np.array(G)
        for _ in range(lissage):
            M = np.maximum(M, .25 * np.roll(M, 1, 1) + .5 * M + .25 * np.roll(M, -1, 1)); M[1:-1] = np.maximum(M[1:-1], .25 * M[:-2] + .5 * M[1:-1] + .25 * M[2:])
        for _ in range(2): M = .25 * np.roll(M, 1, 1) + .5 * M + .25 * np.roll(M, -1, 1); M[1:-1] = .25 * M[:-2] + .5 * M[1:-1] + .25 * M[2:]
        c = s.corps[nom]; res = []
        for i, (o, dd) in enumerate(D):
            t = i / (nv - 1); L = []
            for j, d in enumerate(dd):
                p = o + d * float(M[i, j]); e = jeu * s.H + c.poils(p) * poil + ample * s.H * t; e *= gonfle(j / n, t) if gonfle else 1
                L.append(p + d * e)
            res.append(L)
        return res

    # -------- coudre
    def lot(s, nom, poids=None, **k):
        """Les pièces dessinées depuis le dernier appel forment un morceau : poids = nom d'os, fonction(point) ou None (peau la plus proche)."""
        s.lots.append((list(PIECES), nom, poids, k)); PIECES.clear()
    def finir(s, taille=512, tris=6000, ombre=.42):
        """Cuit tout ensemble (une seule texture), puis pose les poids et sépare Assis / Debout par matière."""
        sorties = []; bpy.ops.object.select_all(action="DESELECT")
        for objs, nom, poids, k in s.lots:
            for o in objs:
                g = {}
                for v in o.data.vertices:
                    w = {poids: 1} if isinstance(poids, str) else poids(v.co) if callable(poids) else s.corps.get(nom, s.c).poids(v.co, **k)
                    for b, x in w.items(): g.setdefault(b, []).append((v.index, x))
                for b, L in g.items():
                    vg = o.vertex_groups.new(name=b)
                    for i, x in L: vg.add([i], x, "REPLACE")
                a = o.data.attributes.new("silhouette", "INT", "FACE"); a.data.foreach_set("value", [{"Tete": 0, "Corps": 0, "Debout": 1, "Assis": 2}[nom]] * len(o.data.polygons)); PIECES.append(o)
        s.lots.clear()
        for direct, o in reunir():
            allege(o, tris if not direct else 1600); vals = [a.value for a in o.data.attributes["silhouette"].data]
            if not direct:
                # Les deux silhouettes se recouvrent : on les écarte le temps de la cuisson, sinon elles se font de l'ombre
                parts = np.zeros(len(o.data.vertices), int)
                for p, x in zip(o.data.polygons, vals):
                    for i in p.vertices: parts[i] = x
                dec = 3 * s.H
                for v in o.data.vertices: v.co.x += dec * parts[v.index]
                base = cuire(o, taille, ombre=ombre, portee=.1 * s.H)
                for v in o.data.vertices: v.co.x -= dec * parts[v.index]
            else: base = o.data.materials[0]
            if any(vals) or not direct:
                o.data.materials.clear(); M = {}
                for x in sorted(set(vals)):
                    m = base.copy(); m.name = {0: "Tenue", 1: "TenueDebout", 2: "TenueAssis"}[x] + ("Verre" if direct else ""); o.data.materials.append(m); M[x] = len(o.data.materials) - 1
                for p, x in zip(o.data.polygons, vals): p.material_index = M[x]
            o.data.attributes.remove(o.data.attributes["silhouette"])
            o.parent = s.arma; md = o.modifiers.new("A", "ARMATURE"); md.object = s.arma; sorties.append(o)
        return sorties

    # -------- constructions courantes
    def noms(s): return list(s.corps)
    def pan(s, G, m, uv=(1, 1), ep=.007, u0=0, u1=1, bord=None, fu=None):
        """Coupe un morceau de grille (u0..u1 : 0 devant, tourne vers +x) et lui donne une épaisseur."""
        n = len(G[0]); tour_ = u1 - u0 > .999 if fu is None else fu
        def q(u, v):
            i = v * (len(G) - 1); a = min(len(G) - 2, int(i)); f = i - a; w = ((u0 + (u1 - u0) * u) % 1) * n; j = int(w) % n; h = w - int(w)
            return (G[a][j].lerp(G[a][(j + 1) % n], h)).lerp(G[a + 1][j].lerp(G[a + 1][(j + 1) % n], h), f)
        drap(q, n if tour_ else max(8, int(n * (u1 - u0)) + 1), len(G), m, ep=ep * s.H, fu=tour_, uv=uv)
        if bord:                                                          # ourlet : un cordon le long des bords
            mb, r = bord; N = 40
            for v in (0, 1): tube([q(k / N, v) for k in range(N if tour_ else N + 1)], r * s.H, mb, n=7, k=1, ferme=tour_)
            if not tour_:
                for u in (0, .9999): tube([q(u, k / 12) for k in range(13)], r * s.H, mb, n=7, k=1)
        return q
    def manches(s, nom, m, long=.55, jeu=.012, uv=(1, 1), bord=None, evase=.12):
        """Manches courtes : un tube autour du haut de chaque patte avant (aile du canard)."""
        c = s.corps[nom]
        for g, sg in (("G", 1), ("D", -1)):
            if s.fam == "canard":
                a = s.os["patte_av_" + g]; o = V((sg * .27, .05, .3)) * s.H; e = V((sg * .33, .28, .2)) * s.H; r0, r1, n = .1, .115, 20; T = (e - o); L = T.length * long * 1.2
                T.normalize(); X = T.cross(V((0, 0, 1))).normalized(); Y_ = T.cross(X); G = []
                for i in range(8):
                    # La manche naît sous le corsage : au départ, elle reste petite (vers le haut, le rayon irait jusqu'à la tête)
                    q = o + T * L * (i / 7 - .15); D = [X * cos(tau * k / n) + Y_ * sin(tau * k / n) for k in range(n)]; cap = (.07 + .12 * min(1, i / 3)) * s.H
                    R = np.array([max(.05 * s.H, min(c.rayon(q, d, .3 * s.H) or r0 * s.H, cap)) for d in D])
                    for _ in range(2): R = .25 * np.roll(R, 1) + .5 * np.maximum(R, .5 * np.roll(R, 1) + .5 * np.roll(R, -1)) + .25 * np.roll(R, -1)
                    G.append([q + d * (float(r) + jeu * s.H + c.poils(q) * .5 + evase * .05 * s.H * i / 7) for d, r in zip(D, R)])
            else:
                h, p = s.os["patte_av_" + g], s.os["genou_av_" + g]; bas = V((p.x, p.y, 0));
                if nom == "Assis" and s.fam == "chat": h = V((sg * .1, -.06, .3)) * s.H; bas = V((sg * .085, -.165, .02)) * s.H
                if nom == "Assis" and s.fam == "lemur": h = V((sg * .1, -.1, .24)) * s.H; bas = V((sg * .085, -.19, .02)) * s.H
                T = bas - h; L = T.length * long; T.normalize(); X = V((1, 0, 0)); Y_ = T.cross(X).normalized(); n = 22; G = []
                for i in range(8):
                    q = h + T * L * i / 7; R = [c.rayon(q, d, .16 * s.H) or .07 * s.H for d in (X * cos(tau * k / n) + Y_ * sin(tau * k / n) for k in range(n))]; med = sorted(R)[n // 2]; R = np.minimum(R, med * 1.25)
                    for _ in range(3): R = .25 * np.roll(R, 1) + .5 * R + .25 * np.roll(R, -1)
                    G.append([q + (X * cos(tau * k / n) + Y_ * sin(tau * k / n)) * (float(R[k]) + jeu * s.H + c.poils(q) * .5 + evase * .08 * s.H * i / 7) for k in range(n)])
            s.pan(G, m, uv, u0=0, u1=1, bord=None);
            if bord: tube([G[-1][k] for k in range(0, len(G[-1]), 2)], bord[1] * s.H, bord[0], n=8, k=2, ferme=True, uv=(1, 24))
    def collier(s, nom, chute=.1, jeu=.02, v=.12, n=40):
        """Courbe d'un collier : serrée derrière, elle tombe devant sur la poitrine ; posée à la surface."""
        c = s.corps[nom]; chute *= .45 if s.fam == "renard" else 1; o, T, R = s.anneau_corps(nom, v, n); L = []
        for k, (d, r) in enumerate(R):
            a = tau * k / n; f = (.5 + .5 * cos(a)) ** 1.6; r = min(r or .1 * s.H, sorted(x[1] for x in R)[n // 2] * 1.35); L.append((d, r, f))
        rr = np.array([x[1] for x in L])
        for _ in range(3): rr = np.maximum(rr, .25 * np.roll(rr, 1) + .5 * rr + .25 * np.roll(rr, -1))
        P = []
        for k, (d, _, f) in enumerate(L):
            p = o + d * float(rr[k]); p = p + V((0, 0, -chute * s.H * f)); q = V((0, o.y + .02 * s.H, p.z)); dd = V((p.x, p.y - q.y, 0));
            if chute and f > .05 and dd.length > 1e-6:
                h = c.rayon(q, dd, .6 * s.H)
                if h: h = min(h, dd.length * 1.6 + .05 * s.H); p = q + dd.normalized() * max(h, dd.length * .7)
            e = (p - V((0, o.y, p.z))); e = e.normalized() if e.length > 1e-6 else d; P.append(p + e * (jeu * s.H + c.poils(p) * .75))
        for _ in range(2): P = [P[k - 1] * .25 + P[k] * .5 + P[(k + 1) % n] * .25 for k in range(n)]
        return P
    def surface(s, nom, o, d, jeu=.01):
        """Point posé sur la peau (dehors) dans la direction d depuis o, avec sa normale."""
        c = s.corps[nom]; o, d = V(o) * s.H, V(d).normalized(); r = c.rayon(o, d, 1.2 * s.H) or .1 * s.H; p = o + d * r; k = c.pres(p); n = c.N[k]; n = n if n.dot(d) > 0 else d
        return p + n * (jeu * s.H + c.poils(p) * .6), n
    def crane(s, x=0, y=0):
        """Hauteur du crâne en (x, y), en unités du modèle, sans les oreilles si x = 0."""
        r = s.c.rayon(V((x, y, .6)) * s.H if s.fam != "alpaga" else V((x, y, .7)) * s.H, (0, 0, 1), s.H); return ((.6 if s.fam != "alpaga" else .7) * s.H + (r or .2 * s.H))
