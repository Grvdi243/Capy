"""Les 50 vêtements et les 50 bijoux, taillés sur leur compagnon (couture.py).
blender -b --factory-startup -P tools/garderobe/tenues.py -- tenues [look | look:nom]…   (voir tools/garderobe.sh)"""
import os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from couture import *
from noms import TENUES
import bpy
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T = {}
def tenue(look, nom, **k):
    def f(fn): T[f"{look}-{nom}"] = (fn, k); return fn
    return f
OR, ARGENT, CUIVRE, ENCRE = "e0a93f", "cfd3da", "c9764a", "2b2730"

# ---------------------------------------------------------------- repères de la tête : centre du crâne, sommet, tour de chapeau (en hauteurs)
CRANE = {"chat": (0, .01, .66), "renard": (0, -.07, .6), "alpaga": (0, -.25, .7), "lemur": (0, -.01, .72), "canard": (0, .02, .66)}
CHAP = {"chat": (.01, .155, .035), "renard": (.0, .15, .06), "alpaga": (-.22, .14, .03), "lemur": (-.01, .235, .1), "canard": (.02, .235, .105)}   # y, rayon, enfoncement

def tete(M, rot=(0, 0, 0), dy=0, dz=0, s=1):
    """Le sommet du crâne : on dessine ensuite en hauteurs de l'animal, z = 0 au bord du chapeau."""
    y, r, e = CHAP[M.fam]; z = M.crane(0, y + dy) / M.H; return pose((0, (y + dy) * M.H, (z - e + dz) * M.H), rot, M.H * s)
def calotte(M, m, amax=1.25, jeu=.012, n=56, nv=14, uv=(1, 1), incl=0, ep=.008, plis=None, garde=.5):
    """Bonnet posé sur le crâne ; les oreilles passent au travers. amax : jusqu'où il descend (radians depuis le sommet), incl > 0 : dégage le front."""
    c = M.c; o = V(CRANE[M.fam]) * M.H; L = []
    for i in range(nv):
        v = max(.02, i / (nv - 1)) * amax; ring = []
        for k in range(n):
            a = tau * k / n; d = V((sin(v) * sin(a), -sin(v) * cos(a), cos(v))); d = Matrix.Rotation(-incl, 3, "X") @ d; ring.append((d, c.rayon(o, d, M.H) or .3 * M.H))
        L.append(ring)
    A = np.array([[x[1] for x in r] for r in L]); w = 6
    ero = np.min([np.roll(A, k, 1) for k in range(-w, w + 1)], 0); ouv = np.max([np.roll(ero, k, 1) for k in range(-w, w + 1)], 0); A = np.minimum(A, ouv * 1.02)
    for _ in range(3): A = .25 * np.roll(A, 1, 1) + .5 * A + .25 * np.roll(A, -1, 1); A[1:-1] = .25 * A[:-2] + .5 * A[1:-1] + .25 * A[2:]
    A[0] = A[0].mean()
    G = [[o + L[i][k][0] * (float(A[i][k]) + jeu * M.H + c.poils(o + L[i][k][0] * float(A[i][k])) * garde + (plis(k / n, i / (nv - 1)) * M.H if plis else 0)) for k in range(n)] for i in range(nv)]
    def q(u, v): i = v * (nv - 1); a = min(nv - 2, int(i)); f = i - a; w_ = (u % 1) * n; j = int(w_) % n; g = w_ - int(w_); return G[a][j].lerp(G[a][(j + 1) % n], g).lerp(G[a + 1][j].lerp(G[a + 1][(j + 1) % n], g), f)
    drap(q, n, nv, m, ep=ep * M.H, fu=True, uv=uv); return q
def bord_rond(M, q, r, m, v=1, uv=(1, 40)): tube([q(k / 36, v) for k in range(36)], r * M.H, m, n=9, k=2, ferme=True, uv=uv)

def chaque(M, f):
    """Dessine f(nom) sur chaque silhouette et la coud."""
    for nom in M.noms(): f(nom); M.lot(nom)
def rigide(M, os_="tete"): M.lot("Tete", os_)
def bouton(M, q, u, v, m, r=.012):
    p = q(u, v); e = 1e-2; n = (q(u + e, v) - p).cross(q(u, min(1, v + e)) - p if v < .98 else p - q(u, v - e)); n = n.normalized() if n.length else V((0, -1, 0)); c = sum((q(k / 8, v) for k in range(8)), V()) / 8; n = n if n.dot(p - c) > 0 else -n
    with pose(p + n * r * .6 * M.H, [degs(a) for a in n.to_track_quat("Z", "Y").to_euler()], M.H): tour([(0, 0), (r, 0), (r * 1.05, r * .3), (r * .8, r * .55), (0, r * .4)], m, 14)

# v (0 cou, 1 arrière) des coupes, selon le corps : (encolure, taille, bas)
COUPE = {"chat": (.06, .5, .72), "lemur": (.06, .5, .72), "renard": (.05, .5, .72), "alpaga": (.12, .48, .72), "canard": (.04, .45, .72)}
def haut(M, m, bas=None, manches=.5, ouvert=0, uv=(3, 2), jeu=.012, ep=.008, bord=None, mm=None, uvm=(1, 1), encolure=None, ample=0, gonfle=None, evase=.12, fait=None, nv=18):
    """Haut ajusté : enveloppe du corps, ouverte devant ou non, avec ou sans manches. fait(nom, q) ajoute les détails."""
    a, t, b = COUPE[M.fam]; a = a if encolure is None else encolure; bas = t if bas is None else bas
    def f(nom):
        G = M.tube_corps(nom, a, bas, nv=nv, jeu=jeu, ample=ample, gonfle=gonfle); q = M.pan(G, m, uv, ep, ouvert, 1 - ouvert, bord)
        if manches: M.manches(nom, mm or m, manches, jeu, uvm, bord, evase)
        if fait: fait(nom, (lambda u, v: q((u - ouvert) / (1 - 2 * ouvert) if ouvert else u, v)))
    chaque(M, f)
def cape(M, m, bas=.42, ample=.05, uv=(4, 2), doublure=None, col=None, ouvert=.045, plis=.012, npl=9, encolure=None, fait=None, jeu=.018, manche_libre=False):
    a = COUPE[M.fam][0] if encolure is None else encolure
    def f(nom):
        G = M.tube_corps(nom, a, bas, jeu=jeu, ample=ample, maxi=1.6, n=64); c = [sum(r, V()) / len(r) for r in G]; G = [[p + (p - c[i]).normalized() * plis * M.H * cos(k / 64 * tau * npl) * (i / (len(G) - 1)) ** 1.3 for k, p in enumerate(r)] for i, r in enumerate(G)]
        q = M.pan(G, m, uv, .009, ouvert, 1 - ouvert); qq = lambda u, v: q((u - ouvert) / (1 - 2 * ouvert), v)
        if col: col(nom, qq)
        if fait: fait(nom, qq)
    chaque(M, f)
def col_plat(M, m, l=.16, uv=(6, 1), u0=.03, ep=.01):
    """Col rabattu : une bande qui part de l'encolure et se couche sur l'épaule."""
    def f(nom, q):
        def g(u, v): w = u0 + (1 - 2 * u0) * u; p, b = q(w, 0), q(w, l * (1.2 if u in (0, 1) else 1)); c = sum((q(k / 8 + .06, .02) for k in range(7)), V()) / 7; n = (p - c); n = V((n.x, n.y, n.z * .2)).normalized(); return p.lerp(b, v) + n * M.H * (.012 + .012 * sin(pi * min(1, v * 1.1))) + V((0, 0, .02 * M.H * (1 - v)))
        drap(g, 40, 6, m, ep=ep * M.H, uv=uv)
    return f
def col_roule(M, m, uv, r=.03, tours=1):
    def f(nom, q):
        for t in range(tours): tube([q(k / 24, .0) + V((0, 0, (.0 + t * r * 1.1) * M.H)) for k in range(24)], r * M.H, m, n=10, k=2, ferme=True, uv=uv)
    return f

def pend(M, P): p = P[0]; w = {n: M.corps[n].poids(p) for n in M.corps}; return p
def perles(M, P, r, ms, pas=1, ecart=1.02):
    """Des perles qui se touchent le long d'une courbe fermée."""
    C = courbe(P, 4, True); L = [0]
    for a, b in zip(C, C[1:] + C[:1]): L.append(L[-1] + (b - a).length)
    n = max(6, int(L[-1] / (2 * r * M.H * ecart))); C.append(C[0])
    for k in range(n):
        q = L[-1] * k / n; j = max(i for i in range(len(L)) if L[i] <= q + 1e-9); j = min(j, len(C) - 2); f = (q - L[j]) / max(1e-9, L[j + 1] - L[j]); rr = r(k / n) if callable(r) else r; boule(C[j].lerp(C[j + 1], f), rr * M.H, ms[k % len(ms)], n=10)
def maillons(M, P, r, m, n=None, ep=.32, plat=.6):
    C = courbe(P, 4, True); L = sum((b - a).length for a, b in zip(C, C[1:] + C[:1])); n = n or int(L / (r * M.H * 1.5)); N = len(C)
    for k in range(n):
        x = k / n * N; i = int(x) % N; p = C[i].lerp(C[(i + 1) % N], x - int(x)); t = (C[(i + 1) % N] - C[i]).normalized(); c = sum(C, V()) / N; o = V((p.x - c.x, p.y - c.y, 0)).normalized(); z = t.cross(o).normalized()
        PILE.append(PILE[-1] @ Matrix(((t.x, z.x, o.x, p.x), (t.y, z.y, o.y, p.y), (t.z, z.z, o.z, p.z), (0, 0, 0, 1))) @ Matrix.Rotation(radians(35 if k % 2 else -35), 4, "X")); anneau(r * M.H, r * ep * M.H, m, s=(1.15, plat + .1, 1), n=16, nn=6); PILE.pop()
def pendentif(M, P, f, dy=0, s=1):
    """Pendentif accroché au point bas du collier : on dessine face à -y, en hauteurs, l'attache à l'origine."""
    p = P[0] + V((0, -.012 * M.H, 0))
    with pose(p, (0, 0, 0), M.H * s * 1.2): f()
def bijou_cou(M, chute, jeu, dessine, pendant=None, v=.1, s=1):
    for nom in M.noms():
        P = M.collier(nom, chute, jeu, v); dessine(P); M.lot(nom, n=14)
        if pendant: w = M.corps[nom].poids(P[0], 14); pendentif(M, P, pendant, s=s); M.lot(nom, lambda p, w=w: w)
def broche(M, f, x=.09, z=.31, s=1):
    zz = {"chat": .3, "lemur": .31, "renard": .33, "alpaga": .36, "canard": .33}[M.fam]; xx = {"chat": .08, "lemur": .09, "renard": .13, "alpaga": .11, "canard": .15}[M.fam]
    yy = {"chat": .02, "lemur": 0, "renard": .1, "alpaga": -.1, "canard": .02}[M.fam]
    for nom in M.noms():
        p, n = M.surface(nom, (xx * .6, yy, zz), (xx, -.3, 0), .012); w = M.corps[nom].poids(p, 14); n = V((n.x, n.y, n.z * .4)).normalized(); q = (-n).to_track_quat("Y", "Z")
        with pose(p, [degs(a) for a in q.to_euler()], M.H * s * 1.2): f()
        M.lot(nom, lambda p, w=w: w)

def patte(M, nom, g, av=True, t=.5, z=None):
    """Centre, axe et rayon d'une patte : on tranche la peau à la hauteur voulue (t : 0 hanche, 1 sol ; ou z en hauteurs)."""
    sg = 1 if g == "G" else -1; H = M.H; c = M.corps[nom]; k = ("av_" if av else "ar_") + g
    if M.fam == "canard": haut_ = M.os["patte_ar_" + g].z; os_ = {"patte_ar_" + g}; z = z if z is not None else .055
    else: haut_ = M.os["patte_" + k].z; os_ = {"patte_" + k, "genou_" + k}
    zc = (z * H) if z is not None else haut_ * (1 - t)
    if nom == "Assis" and M.fam == "lemur":     # sa queue passe devant ses pattes : on mesure par rayons, sans la prendre
        h, b = V((sg * .1, -.1, .24)) * H, V((sg * .085, -.17, .02)) * H; p = h.lerp(b, t); T_ = (b - h).normalized(); X = V((1, 0, 0)); Y_ = T_.cross(X).normalized()
        return p, T_, float(np.median([c.rayon(p, X * cos(tau * j / 16) + Y_ * sin(tau * j / 16), .09 * H) or .06 * H for j in range(16)])) + c.poils(p) * .5, None
    def tranche(z):
        if nom == "Assis": S_ = [p for p in c.P if abs(p.z - z) < .02 * H and .01 * H < sg * p.x < .2 * H and p.z < .3 * H]; m = min(p.y for p in S_); S_ = [p for p in S_ if p.y < m + .13 * H]
        else: S_ = [p for p, w in zip(c.P, c.W) if abs(p.z - z) < .022 * H and sum(w.get(o, 0) for o in os_) > .45] or [p for p in c.P if abs(p.z - z) < .03 * H and sg * p.x > 0]
        A = np.array(S_); lo, hi = np.percentile(A, 3, axis=0), np.percentile(A, 97, axis=0); return V(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, z)), float(max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * .55 + min(hi[0] - lo[0], hi[1] - lo[1]) / 2 * .45)
    p, r = tranche(zc); q, _ = tranche(max(.02 * H, zc - .04 * H)); T_ = (q - p).normalized() if (q - p).length > 1e-6 else V((0, 0, -1)); T_ = (T_ + V((0, 0, -1.2))).normalized()
    return p, T_, r + c.poils(p) * .5, None
def bracelet(M, f, g="G", t=.62, jeu=.008, cotes=None):
    """f(rayon, 16 points) dessine autour de la patte, axe z, dans le repère local."""
    if M.fam == "canard":                      # ses pattes sont sous son ventre : le bracelet se passe à l'aile
        c, H = M.c, M.H; A = np.array([p for p, w in zip(c.P, c.W) if w.get("patte_av_G", 0) > .6]); a, b = V((.27, .05, .3)) * H, V((.34, .3, .19)) * H; T_ = (b - a).normalized(); q = (-T_).to_track_quat("Z", "Y"); X, Y_ = q @ V((1, 0, 0)), q @ V((0, 1, 0)); o = a.lerp(b, .62)
        B = A[np.abs((A - np.array(o)) @ np.array(T_)) < .03 * H] - np.array(o); u, v = B @ np.array(X), B @ np.array(Y_); rx, ry = np.ptp(u) / 2 + jeu * H, np.ptp(v) / 2 + jeu * H; o = o + X * float((u.max() + u.min()) / 2) + Y_ * float((v.max() + v.min()) / 2); r = float(rx + ry) / 2
        with pose(o, [degs(x) for x in q.to_euler()], (float(rx) / r, float(ry) / r, 1)): f(r)
        M.lot("Corps", "patte_av_G"); return
    if M.fam == "renard": t = max(t, .88)      # pattes courtes : plus haut, la patte se fond dans le ventre et le bracelet y disparaît
    for nom in M.noms():
        for gg in (cotes or (g,)):
            p, T_, r, _ = patte(M, nom, gg, True, t); q = (-T_).to_track_quat("Z", "Y"); 
            with pose(p, [degs(a) for a in q.to_euler()]): f(r + jeu * M.H)
            if M.fam == "canard": M.lot(nom, "patte_ar_" + gg)
            elif nom == "Assis": w = M.corps[nom].poids(p, 10); M.lot(nom, lambda p, w=w: w)
            else: M.lot(nom, "genou_av_" + gg)
def queue(M, f, jeu=.006):
    """f(rayon) dessine autour de la queue, axe z."""
    for nom in M.noms():
        c = M.corps[nom]
        if nom == "Assis" and M.fam == "lemur": S_ = [p for p in c.P if p.x > .2 and p.z < .14]
        else: b = "queue_a2" if nom == "Assis" else "queue2"; S_ = [p for p, w in zip(c.P, c.W) if w.get(b, 0) > .55]
        A = np.array(S_); m = A.mean(0); d = np.linalg.svd(A - m)[2][0]; k = np.abs((A - m) @ d) < .035 * M.H; B = A[k] if k.sum() > 6 else A; m2 = (B.min(0) + B.max(0)) / 2; X = B - m2; X = X - np.outer(X @ d, d); r = float(np.percentile(np.linalg.norm(X, axis=1), 80)); p = V(m2); q = V(d).to_track_quat("Z", "Y"); w = c.poids(p, 12)
        with pose(p, [degs(a) for a in q.to_euler()]): f(r + jeu * M.H + c.poils(p, 20) * .55)
        M.lot(nom, lambda p, w=w: w)
OREILLE = {  # où pendre une boucle : départ du rayon et direction (en hauteurs), côté gauche
 "chat": ((.17, .02, .85), (1, -.3, .05)), "renard": ((.1, -.03, .84), (1, -.45, .1)), "alpaga": ((.16, -.22, .84), (1, -.35, .1)), "lemur": ((.3, 0, .7), (1, -.5, -.35)), "canard": ((.2, 0, .6), (1, -.25, -.1))}
def oreilles(M, f, cotes=(1, -1), jeu=.004, os_=True):
    for sg in cotes:
        (x, y, z), (a, b, c_) = OREILLE[M.fam]; p, n = M.surface(M.noms()[0], (sg * x, y, z), (sg * a, b, c_), jeu)
        with pose(p, (0, 0, sg * 38), M.H * 1.35): f(sg)
        M.lot("Tete", ("oreille_" + ("G" if sg > 0 else "D")) if os_ and M.fam not in ("canard", "renard") else "tete")
def front(M, dz=0, incl=.0, arc=2.0, jeu=.006, haut_=.95):
    """Arc posé sur le front, d'une tempe à l'autre par le sommet avant : pour diadèmes et bandeaux. Renvoie q(u) et sa normale."""
    o = V(CRANE[M.fam]) * M.H; c = M.c; n = 41; A = []
    for k in range(n): a = arc * (k / (n - 1) - .5); d = V((sin(a) * sin(haut_), -cos(a) * sin(haut_), cos(haut_))).normalized(); A.append((d, c.rayon(o, d, M.H) or .3 * M.H))
    r = np.array([x[1] for x in A]); w = 5; e = np.array([r[max(0, k - w):k + w + 1].min() for k in range(n)]); r = np.minimum(r, np.array([e[max(0, k - w):k + w + 1].max() for k in range(n)]) * 1.01)
    for _ in range(3): r[1:-1] = .25 * r[:-2] + .5 * r[1:-1] + .25 * r[2:]
    P = [o + d * (float(x) + jeu * M.H + c.poils(o + d * float(x)) * .6) for (d, _), x in zip(A, r)]
    return P, [x[0] for x in A]

# ================================================================ ANGORA BLANC
@tenue("chat-blanc", "beret")
def _(M):
    m = matiere("laine", "b41f33", relief=.5)
    with tete(M, (4, -16, 0), dz=.0):
        tour([(.15, 0), (.17, .0), (.175, .018), (.155, .024)], m, 44); tour([(.155, .02), (.225, .03), (.262, .07), (.245, .12), (.16, .155), (.05, .168), (0, .168)], m, 48, doux=3, onde=lambda a, t: 1 + .02 * sin(a * 3 + 1)); tube([(0, 0, .16), (.004, 0, .19), (.016, 0, .205)], .01, m, n=8); boule((.2, -.16, .085), .013, metal(OR))
    rigide(M)
@tenue("chat-blanc", "cape")
def _(M):
    v, s = matiere("velours", "d98a92"), uni("f0a7ae", rough=.4)
    def nd(nom, q): p = (q(.05, .06) + q(.95, .06)) / 2; noeud(p + V((0, -.03 * M.H, -.005 * M.H)), .115 * M.H, s, pans=1.5)
    cape(M, v, .4, .05, col=col_plat(M, v), fait=nd)
def volants(M, m, v, long, couches=3, ond=22, uv=(1, 1), dir_=.55, base=None, ep=0, n=132):
    """Jupe en corolle autour de la taille."""
    def f(nom):
        c = M.corps[nom]
        for k in range(couches):
            G = M.tube_corps(nom, v - .01 + k * .012, v + .03 + k * .012, nv=2, n=n, jeu=.012 + .004 * k); o, T_, _ = M.anneau_corps(nom, v, 8); L = long * (1 - .13 * k) * M.H
            def q(u, t, k=k): w = (u % 1) * n; j = int(w) % n; p = G[0][j].lerp(G[0][(j + 1) % n], w - int(w)); r = (p - o); r = (r - T_ * r.dot(T_)).normalized(); e = sin(tau * u * ond + k * 1.3); return p + (r * (1 - .25 * k) + T_ * (dir_ + .3 * k)).normalized() * L * t + T_ * M.H * .018 * e * t ** .8 + T_ * M.H * .03 * t * t
            drap(q, n, 6, m[k % len(m)], ep=ep * M.H, fu=True, uv=uv)
        G = M.tube_corps(nom, v - .02, v + .03, nv=4, jeu=.016); M.pan(G, base or m[0], (6, 1), .012)
    chaque(M, f)
@tenue("chat-blanc", "tutu", tris=9000)
def _(M): volants(M, [uni("f6b7c3", rough=.9), uni("f3a5b5", rough=.9), uni("f9cad2", rough=.9)], .52, .15, base=uni("ee93a6", rough=.4))
@tenue("chat-blanc", "gilet")
def _(M):
    m, c = matiere("tricot", "f1e6d0", rep=(1, 1)), matiere("tricot", "e6d8bd", rep=(1, 1), autre=("h-cote", (1, 1))); p = laque("fbf7ef", rough=.12)
    haut(M, m, ouvert=.05, uv=(9, 5), uvm=(4, 3), bord=(c, .013), jeu=.014, fait=lambda nom, q: [bouton(M, q, .945, .14 + .18 * k, p, .014) for k in range(5)])
def foulard(M, m, v=.1, pans=True, uv=(7, 1), r=.034, cote=.06, long=.17, chute=.02):
    def f(nom):
        P = M.collier(nom, chute, .022, v); tube(P[::2], r * M.H, m, n=12, k=3, ferme=True, uv=uv, plat=1); p = P[2] + V((0, -.02 * M.H, 0)); boule(p, (.034 * M.H, .03 * M.H, .034 * M.H), m, n=12)
        if pans:
            for s, a in ((-1, 24), (1, -14)):
                with pose(p, (12, a, 0), M.H): drap(lambda u, t, s=s: ((u - .5) * (.03 + .12 * t) , -.012 - .014 * sin(pi * t) + .006 * sin(u * 9 + s) * t, -long * t * (1 - .25 * abs(u - .5) * 2)), 9, 8, m, ep=.006, uv=(1, 1))
    chaque(M, f)
@tenue("chat-blanc", "foulard")
def _(M): foulard(M, motif("cerises", relief=.3, rough=.45))
@tenue("chat-blanc", "collier-perles")
def _(M): bijou_cou(M, .035, .016, lambda P: perles(M, P, .0165, [laque("f7efe6", rough=.12)]))
def diademe(M, m, pierres, h=.085, larg=1.5, haut_=.72, spir=True):
    P, D_ = front(M, arc=larg, haut_=haut_); H = M.H; tube(P, .008 * H, m, n=8, k=1); n = len(P); up = V((0, .1, 1)).normalized(); f = lambda t: .28 + .72 * max(0, 1 - abs(t) * 1.25) ** .8
    S = [P[k] + up * h * H * f(2 * k / (n - 1) - 1) * (.72 + .28 * abs(cos(pi * 3.5 * (2 * k / (n - 1) - 1)))) for k in range(5, n - 5)]; tube(S, .006 * H, m, n=7, k=1)
    for j, k in enumerate(range(6, n - 5, 4)):
        t = 2 * k / (n - 1) - 1; a = P[k]; b = S[k - 5]; L = (b - a).length; 
        if spir:
            for s in (-1, 1): d = (P[min(n - 1, k + 1)] - P[k - 1]).normalized() * s; tube([a, a + up * L * .45 + d * L * .32, a + up * L * .75 + d * L * .1, a + up * L * .5 + d * L * .04], .0042 * H, m, n=6, k=4)
        boule(b + up * .008 * H, (.012 if abs(t) > .1 else .018) * H, pierres[j % len(pierres)], n=10)
    p = P[n // 2] + up * h * .5 * H + V((0, -.012 * H, 0)); boule(p, (.016 * H, .009 * H, .024 * H), pierres[0], n=12); return P, S
@tenue("chat-blanc", "diademe")
def _(M): diademe(M, metal(OR), [laque("e5537e", rough=.08), laque("f3a6bd", rough=.08)], h=.13, larg=1.9); rigide(M)
@tenue("chat-blanc", "bracelet-breloques")
def _(M):
    o = metal(OR); h = M.H
    def f(r):
        n = 16
        for k in range(n):
            with pose((r * cos(tau * k / n), r * sin(tau * k / n), 0), (90 * (k % 2), 0, 360 * k / n + 90)): anneau(.0125 * h, .0042 * h, o, s=(1.2, .8, 1), n=12, nn=6)
        for a, c, q in ((-90, "e5537e", 0), (-140, "f3a6bd", 1), (-40, "c91f3a", 2)):
            x, y = r * cos(radians(a)), r * sin(radians(a)); p = (x * 1.08, y * 1.08, -.028 * h); barre((x * 1.05, y * 1.05, 0), p, .003 * h, o, 6)
            if q == 1: boule(p, (.017 * h, .008 * h, .015 * h), o, n=10); [boule((p[0] + dx * h, p[1], p[2] + .017 * h), .0065 * h, o, n=8) for dx in (-.012, 0, .012)]
            else: boule(p, (.014 * h, .009 * h, .019 * h), laque(c, rough=.08), n=12)
    bracelet(M, f)
@tenue("chat-blanc", "broche-camelia")
def _(M):
    iv, o = laque("f6ecd8", rough=.3), metal(OR)
    def f():
        for i, (n, r, s) in enumerate(((6, .04, .03), (5, .024, .024))):
            for k in range(n):
                with pose((0, -.006 - .008 * i, 0), (0, 360 * (k + .5 * i) / n, 0)): boule((0, 0, r), (s, .007, s * .9), iv, (20, 0, 0), n=12); tube([(s * 1.02 * cos(a), -.004, r + s * .92 * sin(a)) for a in (tau * j / 10 for j in range(10))], .0022, o, n=5, k=2, ferme=True)
        boule((0, -.022, 0), .012, laque("d13a5c", rough=.08), n=10); [boule((.014 * cos(tau * k / 6), -.02, .014 * sin(tau * k / 6)), .0045, o, n=7) for k in range(6)]
    broche(M, f)
@tenue("chat-blanc", "boucles-rubis")
def _(M):
    o, r = metal(OR), laque("c4122f", rough=.05)
    oreilles(M, lambda s: (boule((0, -.004, 0), (.013, .009, .015), r, n=12), anneau(.0145, .003, o, rot=(90, 0, 0), n=16, nn=6), barre((0, -.004, -.014), (0, -.004, -.032), .003, o, 6), boule((0, -.004, -.058), (.019, .013, .026), r, n=14), tube([(.0205 * cos(a), -.004, -.058 + .0275 * sin(a)) for a in (tau * k / 12 for k in range(12))], .0032, o, n=6, k=2, ferme=True)))

# ================================================================ CHAT GRIS
def chapeau(M, m, ruban, rc, hc, bord, creux=0, pince=0, releve=.02, rot=(0, 0, 0), dz=0, dy=0, uv=(10, 3), hr=.035, uvb=(14, 2), fait=None, plat=.86, s=1, fond=None):
    """Calotte + bord : rc tour de tête, hc hauteur, bord largeur (en hauteurs). plat : profil légèrement ovale."""
    with tete(M, rot, dy=dy, dz=dz, s=s):
        pr = [(rc, 0), (rc * 1.0, hc * .35), (rc * .93, hc * .75), (rc * .8, hc * .96), (rc * .55, hc * (1.02 - creux * .5)), (rc * .25, hc * (1 - creux)), (0, hc * (1 - creux))] if not fond else fond
        def forme(a, t): return 1 - pince * max(0, -sin(a)) ** 6 * sin(pi * min(1, t * 1.1)) if pince else 1
        with pose(s=(plat, 1, 1)):
            tour(pr, m, 48, doux=3, onde=forme, uv=uv, lisse=70)
            drap(lambda u, v: ((rc - .004 + bord * v) * cos(tau * u) * (1 + .03 * v), (rc - .004 + bord * v) * sin(tau * u), -.004 + releve * v * v * (1.4 * abs(cos(tau * u)) ** 2 + .3) - .35 * releve * v * (1 - abs(cos(tau * u)))), 60, 6, m, ep=.009, fu=True, uv=uvb)
            if ruban: tour([(rc * 1.012 + .002, .004), (rc * 1.012 + .004, hr)], ruban, 48)
            if fait: fait(rc)
    rigide(M)
@tenue("chat-gris", "feutre")
def _(M):
    m, r = matiere("laine", "80502f", relief=.4), uni("5a3520", rough=.4); chapeau(M, m, r, .165, .165, .1, creux=.14, pince=.1, releve=.04, rot=(5, 0, 0), dz=.055, fait=lambda c: (boite((.02, c * 1.02, .02), (.02, .012, .034), r, .003), boite((c * .72, -c * .74, .02), (.045, .014, .032), r, .004, (0, 0, 45))))
@tenue("chat-gris", "impermeable")
def _(M):
    m, b, c = matiere("toile", "c9a877", rep=(1, 1)), laque("5e4126", rough=.3), matiere("cuir", "8a5a33", e=6)
    def d(nom, q):
        for k in range(3): bouton(M, q, .955, .16 + .2 * k, b, .015); bouton(M, q, .09, .16 + .2 * k, b, .015)
        tube([q(k / 30, .68) for k in range(30)], .02 * M.H, m, n=10, k=2, ferme=True, plat=.5, uv=(1, 20)); p = q(0.0, .68); boite(p + V((0, -.012 * M.H, 0)), (.05 * M.H, .014 * M.H, .046 * M.H), c, .006 * M.H, (12, 0, 0)); col_plat(M, m, .2, (8, 1), .015)(nom, q)
        for s in (-1, 1): tube([q(.5 + s * .3, .02) , q(.5 + s * .28, .12)], .012 * M.H, m, n=8, k=2)
    haut(M, m, bas=.6, manches=.62, ouvert=.004, uv=(34, 16), uvm=(12, 8), ample=.02, jeu=.016, fait=d, evase=.25)
def papillon(M, m, s=.2, chute=.0, ruban=None):
    def f(nom):
        P = M.collier(nom, chute, .012, .08); tube(P[::2], .014 * M.H, ruban or m, n=8, k=3, ferme=True, plat=.7); p = P[0] + V((0, -.016 * M.H, .002 * M.H)); w = M.corps[nom].poids(p, 12)
        with pose(p, s=s * M.H):
            for sg in (-1, 1): 
                drap(lambda u, v, sg=sg: (sg * (.08 + .52 * v), -.06 - .1 * sin(pi * v) + .035 * cos((u - .5) * 3 * tau) * (1 - v) + .02 * cos((u - .5) * 2 * tau), (u - .5) * (.2 + .55 * v ** .8)), 14, 9, m, ep=.05)
            boite((0, -.09, 0), (.17, .16, .24), m, .05, seg=3)
    chaque(M, f)
@tenue("chat-gris", "noeud-papillon")
def _(M): papillon(M, matiere("velours", "d99a26"), .24)
@tenue("chat-gris", "gilet-tweed")
def _(M):
    b = laque("4a3322", rough=.3); m, s = motif("tweed", autre=("h-toile", (22, 14)), rep=(5, 4)), uni("4a3b30")
    haut(M, m, manches=0, ouvert=.012, uv=(1, 1), jeu=.014, bord=(s, .006), fait=lambda nom, q: [bouton(M, q, .97, .3 + .18 * k, b, .014) for k in range(4)])
@tenue("chat-gris", "pull-raye")
def _(M):
    m = motif("marin", (1, 5), autre=("h-tricot", (10, 7)), relief=2.5); c = matiere("tricot", "22335f", rep=(1, 1), autre=("h-cote", (1, 1)))
    haut(M, m, manches=.5, mm=motif("marin", (1, 3), autre=("h-tricot", (5, 3)), relief=2.5), bord=(c, .016), jeu=.014, fait=col_roule(M, c, (1, 40), .022))
def montre(o, cad="f6efdf"):
    anneau(.012, .003, o, at=(0, 0, .0), rot=(90, 0, 0), n=16, nn=6); barre((0, 0, -.012), (0, 0, -.022), .007, o, 10)
    with pose((0, 0, -.062), (90, 0, 0)): tour([(0, -.01), (.034, -.01), (.041, -.004), (.041, .006), (.036, .011)], o, 32, bouchons=False); tour([(.036, .009), (0, .0095)], laque(cad), 32, dedans=False); [boite((.029 * cos(tau * k / 12), .029 * sin(tau * k / 12), .0105), (.007, .0022, .0015), uni(ENCRE), .0005, (0, 0, 30 * k)) for k in range(12)]; [boite((.5 * l * cos(a), .5 * l * sin(a), .0115), (l, .003, .0015), uni(ENCRE), .0005, (0, 0, degs(a))) for l, a in ((.017, 2.5), (.025, .8))]
@tenue("chat-gris", "montre")
def _(M): a = metal(ARGENT); bijou_cou(M, .07, .016, lambda P: maillons(M, P, .009, a), lambda: montre(a), s=1.15)
@tenue("chat-gris", "chaine")
def _(M): bijou_cou(M, .05, .018, lambda P: maillons(M, P, .019, metal(ARGENT), ep=.36))
def medaille(m, dessin, ruban=None, r=.042):
    if ruban: 
        for s in (-1, 1): boite((s * .008, 0, -.012), (.018, .006, .04), uni(ruban[s > 0]), .002, (0, s * 18, 0))
    z = -.03 - r; anneau(.01, .003, m, at=(0, 0, -.026), rot=(90, 0, 0), n=14, nn=6)
    with pose((0, 0, z), (90, 0, 0)): tour([(0, -.006), (r * .95, -.006), (r, 0), (r * .95, .007), (r * .86, .005), (0, .005)], m, 36)
    with pose((0, -.007, z)): dessin(r)
@tenue("chat-gris", "medaille")
def _(M):
    a = metal(ARGENT)
    def poisson(r): boule((-.1 * r, 0, 0), (r * .46, .004, r * .28), metal("a3abb8"), n=16); plaque([(r * .3, 0), (r * .62, -r * .28), (r * .52, 0), (r * .62, r * .28)], .006, metal("a3abb8"), r=.001); boule((-r * .34, -.004, r * .06), .003, uni(ENCRE), n=6); [tube([(-.05 * r + k * r * .16, -.004, r * .16), (k * r * .16 + .03 * r, -.0045, 0), (-.05 * r + k * r * .16, -.004, -r * .16)], .0014, a, n=5) for k in (-1, 0, 1)]
    bijou_cou(M, .04, .014, lambda P: tube(P, .011 * M.H, matiere("toile", "27406e", rep=(2, 40)), n=8, k=1, ferme=True, plat=.5), lambda: medaille(a, poisson, ("27406e", "d9952a")), s=1.1)
@tenue("chat-gris", "anneau-queue")
def _(M):
    a, h = metal(ARGENT), M.H
    queue(M, lambda r: (tour([(r, -.026 * h), (r + .009 * h, -.026 * h), (r + .009 * h, .026 * h), (r, .026 * h), (r, -.026 * h)], a, 32), [anneau(r + .009 * h, .0045 * h, a, at=(0, 0, z * h), n=32, nn=6) for z in (-.024, .024)], boule((0, -(r + .012 * h), 0), (.018 * h, .01 * h, .016 * h), laque("2750b8", rough=.05), n=12), anneau(.018 * h, .003 * h, a, at=(0, -(r + .012 * h), 0), rot=(90, 0, 0), n=18, nn=6)))
@tenue("chat-gris", "broche-plume")
def _(M):
    a, b = metal(ARGENT), metal("8f9bb0")
    def f():
        with pose(rot=(0, 34, 0)):
            tube([(0, -.012, -.07), (.004, -.014, 0), (0, -.012, .07)], [.004, .0035, .0015], a, n=6)
            for k in range(13):
                t = k / 12; L = .03 * sin(pi * (.12 + .82 * t)) ** .7
                for s in (-1, 1): boule((s * L * .55, -.01, -.045 + .105 * t + L * .35), (L * .62, .003, .0062), [a, b][k % 3 == 1], (0, -s * 42, 0), n=8)
    broche(M, f, s=1.1)

# ================================================================ RENARD VANILLE
PAILLE = "e3bd77"
@tenue("renard-vanille", "chapeau-paille")
def _(M):
    l = uni("b9a3dc", rough=.45); chapeau(M, matiere("paille", PAILLE, rep=(1, 1)), l, .185, .135, .12, releve=.0, rot=(-2, -10, 0), dz=.045, dy=.02, uv=(5, 2), uvb=(7, 1), hr=.045, fait=lambda c: noeud((-c * .75, -c * .8, .02), .12, l, (0, 0, -42), pans=1.1))
@tenue("renard-vanille", "robe", tris=9000)
def _(M):
    m = motif("fleurs", (3, 1), relief=.3); d = uni("fbf4e6")
    haut(M, motif("fleurs", (3, 2), relief=.3), bas=.4, manches=0, uv=(1, 1), jeu=.012, bord=(d, .007)); volants(M, [m, uni("fbf4e6")], .4, .17, couches=2, ond=14, dir_=1.15, base=d, ep=.004)
    def b(nom):
        q = M.pan(M.tube_corps(nom, .08, .2, nv=3, jeu=.02), d, (1, 1), .001) if False else None
        for s in (-1, 1):
            for k in range(6): G = M.collier(nom, 0, .03, .16); p = G[int((.5 + s * (.17 + .02 * k)) * 40) % 40]; boule(p + V((0, 0, .008 * M.H)), (.022 * M.H, .016 * M.H, .026 * M.H), m, n=8)
    chaque(M, b)
@tenue("renard-vanille", "chale")
def _(M):
    m = matiere("tricot", "f0e2c6", rep=(1, 1), relief=1.6); 
    def f(nom, q):
        [boule(q(.06 + .88 * k / 30, 1) , .014 * M.H, m, n=8) for k in range(31)]; p = (q(.05, .1) + q(.95, .1)) / 2 + V((0, -.02 * M.H, 0)); noeud(p, .085 * M.H, m, pans=0); [(tube([p, p + V((s * .03, -.02, -.1)) * M.H, p + V((s * .035, -.02, -.17)) * M.H], .007 * M.H, m, n=6, k=3), gland(p + V((s * .035, -.02, -.165)) * M.H, .014 * M.H, .035 * M.H, matiere("laine", "f0e2c6"), brins=6)) for s in (-1, 1)]
    cape(M, m, .36, .03, uv=(14, 5), ouvert=.05, plis=.005, fait=f)
@tenue("renard-vanille", "couronne-fleurs", tris=8000)
def _(M):
    H = M.H; y, r, e = CHAP["renard"]
    with tete(M, (6, 0, 0), dz=.035, dy=-.01):
        R_ = .235
        for k in range(2): tube([(R_ * cos(a) + .006 * cos(a * 7 + k * 3), R_ * .95 * sin(a), .012 * sin(a * 5 + k * 2.5)) for a in (tau * j / 28 for j in range(28))], .0085, uni("8a6238"), n=6, k=2, ferme=True)
        for k in range(17):
            a = tau * k / 17; c = ["b29bdb", "f2c14e", "fbf6ea", "d2c1ec", "f6d98a"][k % 5]; p = (R_ * cos(a), R_ * .95 * sin(a), .012); fleur((p[0] * 1.06, p[1] * 1.06, p[2]), [.05, .036, .042][k % 3], uni(c), uni("e9a92f" if c != "f2c14e" else "9a6a2a"), [5, 8, 6][k % 3], (-28, 0, degs(a) + 90), ep=.2, large=1.1); feuille((p[0], p[1], p[2] - .004), .07, .03, uni(["7fa05c", "94b371"][k % 2]), (0, -12, degs(a) + (50 if k % 2 else 120)), .2)
    rigide(M)
def bottes(M, m, semelle, haut_=.2):
    """Quatre bottes : un tube qui suit le galbe de la patte, un bout rond, une semelle."""
    nom = M.noms()[0]; H = M.H; Z = [.03, .06, .09, .12, haut_]
    for g in "GD":
        for av in (True, False):
            L = [patte(M, nom, g, av, z=z) for z in Z]; e = .013 * H; r0 = L[0][2] + e; b = V((L[0][0].x, L[0][0].y, 0)); G = [[(b.x + r0 * cos(a) * k, b.y + r0 * sin(a) * k, z * H) for a in (tau * j / 26 for j in range(26))] for z, k in ((.012, .97),)] + [[(p.x + (q + e) * cos(a), p.y + (q + e) * sin(a), p.z) for a in (tau * j / 26 for j in range(26))] for p, _, q, _ in L]
            grille(G, m, fu=True, lisse=70); tube([V(x) for x in G[-1][::2]], .011 * H, m, n=8, k=2, ferme=True); tour([(0, 0), (r0 * 1.05, 0), (r0 * 1.1, .008 * H), (r0 * 1.08, .026 * H), (r0 * .9, .028 * H)], semelle, 28, at=(b.x, b.y - .01 * H, 0)); boule((b.x, b.y - r0 * .3, .04 * H), (r0 * .95, r0 * .92, .045 * H), m, n=18)
            M.lot(nom, f"genou_{'av' if av else 'ar'}_{g}")
@tenue("renard-vanille", "bottes")
def _(M): bottes(M, laque("8fb394", rough=.32), uni("efe6d2"), .145)
@tenue("renard-vanille", "goutte-ambre")
def _(M):
    o, a = metal(OR), laque("e8901c", rough=.04)
    bijou_cou(M, .06, .014, lambda P: (tube(P, .0085 * M.H, corde("a9b88c", rep=(1, 1)), n=7, k=1, ferme=True, uv=(1, 90)), [boule(P[k], .014 * M.H, o, n=8) for k in (2, 3, 37, 38)]), lambda: (tour([(.006, .004), (.016, -.004), (.012, -.012)], o, 16), tour([(0, -.095), (.02, -.09), (.031, -.068), (.026, -.045), (.01, -.018), (.004, -.008)][::1], a, 24, doux=3), boule((.026, -.005, -.02), .009, laque("b29bdb", rough=.06), n=10)), s=1.25)
@tenue("renard-vanille", "medaillon")
def _(M):
    o = metal(OR)
    def f():
        anneau(.012, .003, o, rot=(90, 0, 0), n=14, nn=6)
        with pose((0, 0, -.052), (90, 0, 0)): anneau(.038, .007, o, n=34); tour([(0, -.006), (.036, -.006), (.036, -.003), (0, -.003)], laque("f7f0df"), 30); [boule((.0445 * cos(tau * k / 20), .0445 * sin(tau * k / 20), 0), .0035, o, n=6) for k in range(20)]
        fleur((-.008, -.004, -.046), .022, uni("9a82cf"), uni("f2c14e"), 5, ep=.15); fleur((.014, -.004, -.064), .015, uni("fbf6ea"), uni("f2c14e"), 5, ep=.15); [feuille((x, -.003, z), .022, .01, uni("7fa05c"), (90, a, 0), .05) for x, z, a in ((-.012, -.072, 40), (.012, -.04, -60))]; boule((0, -.008, -.052), (.037, .005, .037), verre("ffffff", .16), n=20)
    bijou_cou(M, .06, .014, lambda P: tube(P, .0085 * M.H, corde("b9a3dc", rep=(1, 1)), n=7, k=1, ferme=True, uv=(1, 90)), f, s=1.25)
def tresse(r, h, cs, e=.012, n=3, tours=9):
    for k in range(n): tube([((r + e * h * .8 * cos(a * tours * 2 + tau * k / n * 2) * .5) * cos(a), (r + e * h * .8 * cos(a * tours * 2 + tau * k / n * 2) * .5) * sin(a), e * h * 1.25 * sin(a * tours + tau * k / n)) for a in (tau * j / 72 for j in range(72))], e * h * .72, cs[k % len(cs)], n=7, k=1, ferme=True, uv=(1, 40))
@tenue("renard-vanille", "bracelet-tresse")
def _(M): bracelet(M, lambda r: (tresse(r, M.H, [matiere("cuir", "b9713e", e=5), matiere("cuir", "a35f31", e=5), corde("e6d3ac", rep=(1, 1))]), [fleur((r * 1.12 * cos(a), r * 1.12 * sin(a), 0), .026 * M.H, uni(c), uni("f2c14e"), 5, (0, 0, degs(a) + 90), ep=.2) for a, c in ((-pi / 2, "b29bdb"), (-pi / 2 - .75, "fbf6ea"), (-pi / 2 + .75, "f6d98a"))]))
@tenue("renard-vanille", "barrette-abeille")
def _(M):
    o, n_ = metal(OR), laque(ENCRE, rough=.2); p, n = M.surface(M.noms()[0], (.12, -.08, .72), (.6, -.75, .55), .008)
    with pose(p, [degs(a) for a in (n).to_track_quat("Z", "Y").to_euler()], M.H * 1.25):
        boite((0, 0, -.004), (.085, .014, .004), o, .002)
        with pose((0, 0, .008), (0, 0, -24)):
            [boule((0, -.012 - .013 * k, .004), (.0165 - .0018 * k * k * .6, .0085, .0145 - .0015 * k * k * .6), [o, n_][k % 2], n=12) for k in range(4)]; boule((0, .008, .005), .0145, o, n=12); boule((0, .026, .005), .0105, n_, n=12); [(tube([(s * .004, .034, .008), (s * .012, .045, .014)], .0014, o, n=5, k=1), boule((s * .012, .045, .014), .003, o, n=6), boule((s * .033, .004, .012), (.028, .0125, .002), laque("f7d98c", rough=.1), (0, 0, s * 24), n=12), boule((s * .025, -.014, .011), (.019, .009, .002), laque("f9e4ac", rough=.1), (0, 0, -s * 18), n=12)) for s in (-1, 1)]
    rigide(M)
@tenue("renard-vanille", "boucles-feuilles")
def _(M): oreilles(M, lambda s: [boule((s * (.004 + .008 * (k % 2)), -.006, .02 - k * .0165), (.0145, .004, .0085), [metal(OR), metal("d9b25a"), laque("9fbf86", rough=.2)][k % 3], (0, s * (38 if k % 2 else -38), 0), n=10) for k in range(6)] + [tube([(0, -.004, .034), (s * .006, -.006, -.02), (0, -.004, -.07)], .0032, metal(OR), n=6), boule((0, -.006, -.076), .008, laque("e8901c", rough=.06), n=10)])

# ================================================================ RENARD ROUX
def bandana(M, m, uv=(1, 1), long=.24, v=.12, r=.026, noeud_=True, u=.0):
    def f(nom):
        P = M.collier(nom, .02, .02, v); n = len(P); tube(P[::2], r * M.H, m, n=10, k=3, ferme=True, uv=(5, .4)); c = M.corps[nom]
        def g(a, t):
            w = (a - .5) * 14 * (1 - t); k = w % n; i = int(k); p = P[i].lerp(P[(i + 1) % n], k - i); q = p + V((0, 0, -long * M.H * t)); o = V((0, P[n // 2].y * .6 + P[0].y * .4, q.z)); d = V((q.x, q.y - o.y, 0)); h = c.rayon(o, d, .6 * M.H); 
            if h and d.length > 1e-6: q = o + d.normalized() * max(min(h + (.02 * M.H + c.poils(q) * .5), d.length * 1.5), d.length * .85)
            return q
        drap(g, 19, 11, m, ep=.007 * M.H, uv=uv)
        if noeud_: p = P[n // 2] + V((0, .02 * M.H, .012 * M.H)); boule(p, .028 * M.H, m, n=10); [tube([p, p + V((s * .05, .035, .0)) * M.H, p + V((s * .09, .03, -.045)) * M.H], [.012 * M.H, .026 * M.H, .008 * M.H], m, n=8, k=3, plat=.35, normale=(0, 0, 1)) for s in (-1, 1)]
    chaque(M, f)
@tenue("renard-roux", "bandana")
def _(M): bandana(M, motif("bandana", relief=.3))
@tenue("renard-roux", "doudoune")
def _(M):
    m, s, z = uni("3b6a4a", rough=.55), uni("2b4f38"), metal("d9b26a"); nb = 5
    def g(u, t): return .7 + 2.6 * abs(sin(pi * nb * t)) ** .6 * (.6 + .4 * abs(sin(pi * 11 * u)) ** .5)
    def d(nom, q): tube([q(k / 26, 0) + V((0, 0, .012 * M.H)) for k in range(26)], .034 * M.H, m, n=12, k=2, ferme=True); tube([q(0, .02 + .96 * k / 12) for k in range(13)], .012 * M.H, s, n=8, k=2, plat=.6); [bouton(M, q, .035, .15 + .2 * k, z, .011) for k in range(4)]
    haut(M, m, bas=.56, manches=0, jeu=.018, gonfle=g, bord=(s, .011), fait=d, nv=41)
@tenue("renard-roux", "chapeau-aventurier")
def _(M):
    t, c = matiere("toile", "cdb285", rep=(1, 1)), matiere("cuir", "8a5a33", e=5)
    chapeau(M, t, c, .185, .125, .1, creux=.06, releve=-.025, rot=(4, 0, 0), dz=.045, dy=.01, uv=(24, 8), uvb=(32, 4), hr=.03, fait=lambda r: [boule((s * r * .98, y, .07), .006, metal(CUIVRE), n=7) for s in (-1, 1) for y in (-.02, .02)])
@tenue("renard-roux", "sac-a-dos", tris=8000)
def _(M):
    t, v, c, o = matiere("toile", "d0b88a", rep=(5, 5)), matiere("toile", "4c6a45", rep=(5, 5)), matiere("cuir", "8a4f2c", e=5), metal("d9b26a"); nom = M.noms()[0]; H = M.H; A = M.axe(nom); i = int(.62 * len(A)); p, n = M.surface(nom, (0, A[i].y / H, A[i].z / H), (0, 0, 1), .004)
    def coussin(at, d, m, k=.35):
        w, e, h = (x / 2 for x in d); g = lambda x: abs(x) ** k * (1 if x > 0 else -1); drap(lambda u, b: (at[0] + w * g(cos(tau * u)) * abs(sin(pi * b)) ** k, at[1] + e * g(sin(tau * u)) * abs(sin(pi * b)) ** k, at[2] - h * g(cos(pi * b))), 28, 16, m, ep=0, fu=True, uv=(3, 2), lisse=80)
    with pose(p, (0, 0, 0), H * .88):
        coussin((0, .01, .1), (.24, .22, .22), t); coussin((0, .0, .2), (.25, .235, .06), v, .4); [coussin((s * .135, .01, .065), (.06, .13, .11), v) for s in (-1, 1)]; coussin((0, .125, .065), (.15, .05, .11), v); tube([(-.03, -.02, .235), (0, -.02, .262), (.03, -.02, .235)], .009, c, n=7)
        for s in (-1, 1): boite((s * .065, .118, .165), (.022, .01, .11), c, .003); boite((s * .065, .126, .13), (.03, .008, .024), o, .003); boite((s * .065, -.108, .165), (.022, .01, .11), c, .003)
        rouleau = matiere("laine", "b4552f"); barre((-.13, .01, .262), (.13, .01, .262), .036, rouleau, 18); [anneau(.0375, .006, c, at=(x, .01, .262), rot=(0, 90, 0), n=20, nn=6) for x in (-.08, .08)]
    w = M.corps[nom].poids(p, 20); M.lot(nom, lambda q, w=w: w)
    for v_ in (.45, .72): G = M.tube_corps(nom, v_, v_ + .035, nv=3, jeu=.01); M.pan(G, c, (12, 1), .008)
    M.lot(nom)
def echarpe(M, m, uv=(3, 1), r=.045, long=.26, franges=None, tours=1, v=.08, u=5, larg=.085):
    def f(nom):
        for t in range(tours): P = M.collier(nom, .025 + .03 * t, .016 + .012 * t, v + .05 * t); tube([p + V((0, 0, .008 * M.H * sin(k * .9 + t))) for k, p in enumerate(P[::2])], [r * M.H * (1 + .12 * sin(k * 1.7)) for k in range(16)] + [r * M.H], m, n=12, k=3, ferme=True, uv=(uv[1], uv[0] * 1.4))
        P = M.collier(nom, .03, .05, v + .03); p = P[u]; c = M.corps[nom]
        def pan(dx, L, rot):
            def g(a, t):
                q = p + V(((a - .5) * larg + dx * t, -.012, -L * t)) * M.H; o = V((0, P[20].y * .5 + p.y * .5, q.z)); d = V((q.x * .6, q.y - o.y, 0)); h = c.rayon(o, d, .6 * M.H); q2 = V((q.x, q.y, q.z))
                if h: y = o.y + d.normalized().y * h - .03 * M.H - c.poils(q) * .5; q2.y = min(max(y, q.y - .1 * M.H), q.y + .07 * M.H)
                return q2 + V((0, .004 * M.H * sin(a * 7), 0))
            G = [[g(a / 6, t / 9) for a in range(7)] for t in range(10)]
            for _ in range(2): G[1:-1] = [[G[i - 1][j] * .25 + G[i][j] * .5 + G[i + 1][j] * .25 for j in range(7)] for i in range(1, 9)]
            drap(lambda a, t: G[round(t * 9)][round(a * 6)], 7, 10, m, ep=.014 * M.H, uv=(uv[1] * .7, uv[0] * .6))
            if franges: [tube([G[-1][0].lerp(G[-1][-1], k / 10), G[-1][0].lerp(G[-1][-1], k / 10) + V((0, 0, -.035 * M.H))], .0045 * M.H, franges[k % len(franges)], n=5, k=1) for k in range(11)]
        pan(.02, long, 0); pan(-.05, long * .8, 0)
    chaque(M, f)
@tenue("renard-roux", "echarpe")
def _(M): echarpe(M, motif("ecossais", autre=("h-toile", (18, 18)), relief=2), (3, 1), franges=[matiere("laine", c) for c in ("2f5a40", "a8452f", "e8d3ab")])
def boussole(o):
    anneau(.012, .003, o, rot=(90, 0, 0), n=14, nn=6)
    with pose((0, 0, -.05), (90, 0, 0)): tour([(0, -.008), (.035, -.008), (.04, 0), (.038, .008), (.033, .008), (.032, .003)], o, 32, bouchons=False); tour([(.033, .003), (0, .0035)], laque("f2e3c4"), 32, dedans=False)
    with pose((0, -.006, -.05), (0, 28, 0)): plaque([(-.005, 0), (.005, 0), (0, .025)], .003, laque("c8382b"), r=.0005); plaque([(-.005, 0), (0, -.025), (.005, 0)], .003, laque("4a4e58"), r=.0005); boule((0, -.002, 0), .003, o, n=6)
@tenue("renard-roux", "boussole")
def _(M): bijou_cou(M, .07, .014, lambda P: tube(P, .0085 * M.H, matiere("cuir", "6d3f22", e=5), n=7, k=1, ferme=True), lambda: boussole(metal(CUIVRE)), s=1.35)
@tenue("renard-roux", "croc")
def _(M): bijou_cou(M, .06, .014, lambda P: tresse_cou(M, P, ["3b6a4a", "b4552f", "d9bd88"]), lambda: (tube([(0, 0, -.004), (.004, 0, -.035), (-.006, 0, -.072), (-.024, 0, -.098)], [.017, .018, .012, .002], bois("a9713a", e=8), n=14), [anneau(.0175, .004, corde("d9bd88", rep=(1, 10)), at=(0, 0, -.008 - .008 * k), n=16, nn=6) for k in range(3)]), s=1.3)
def tresse_cou(M, P, cs, e=.0085):
    C = courbe(P, 2, True); n = len(C)
    for k in range(3): tube([p + V((0, 0, e * 1.0 * M.H * sin(j * .8 + tau * k / 3))) + (p - V((0, P[20].y * .5 + P[0].y * .5, p.z))).normalized() * e * .7 * M.H * cos(j * 1.6 + tau * k / 3) for j, p in enumerate(C)], e * .72 * M.H, corde(cs[k], rep=(1, 1)), n=6, k=1, ferme=True, uv=(1, 60))
@tenue("renard-roux", "bracelet-cuir")
def _(M): bracelet(M, lambda r: (tresse(r, M.H, [matiere("cuir", c, e=5) for c in ("6d3f22", "8a4f2c", "4c6a45")], e=.014), boite((0, -r * 1.1, 0), (.045 * M.H, .012 * M.H, .04 * M.H), metal(CUIVRE), .004 * M.H), boite((0, -r * 1.1 - .003 * M.H, 0), (.026 * M.H, .012 * M.H, .022 * M.H), matiere("cuir", "6d3f22", e=5), .002 * M.H)))
@tenue("renard-roux", "anneau-oreille")
def _(M): oreilles(M, lambda s: (anneau(.03, .0065, metal(CUIVRE), at=(0, -.002, -.026), rot=(90, 0, 60), n=30, nn=10), boule((0, -.004, .004), .0085, metal(CUIVRE), n=10)), cotes=(1,))
@tenue("renard-roux", "medaille-montagne")
def _(M):
    c = metal(CUIVRE)
    def mont(r): plaque([(-r * .66, -r * .42), (r * .66, -r * .42), (r * .3, r * .12), (r * .14, -r * .06), (-r * .12, r * .46)], .006, metal("a35a34"), r=.001); plaque([(-r * .24, r * .24), (-r * .13, r * .14), (-r * .03, r * .22), (-r * .12, r * .46)][::1], .009, metal("e9b08c"), r=.0008); boule((r * .42, 0, r * .44), r * .12, metal("e9b08c"), n=8)
    bijou_cou(M, .055, .014, lambda P: tresse_cou(M, P, ["3b6a4a", "8a4f2c", "d9bd88"]), lambda: medaille(c, mont), s=1.3)

# ================================================================ ALPAGA BEIGE
LAINES = ["d3246a", "1f97a0", "f2b632", "e8622f", "7d3b8f"]
@tenue("alpaga-beige", "poncho", tris=9000)
def _(M):
    m = motif("andin-raies", (1, 1), autre=("h-tricot", (24, 9)), relief=2.5); L = [matiere("laine", c) for c in LAINES]
    def f(nom, q):
        tube([q(k / 24, 0) for k in range(24)], .02 * M.H, matiere("tricot", "7a2c6d", rep=(1, 1)), n=9, k=2, ferme=True, uv=(2, 30))
        for k in range(64): p, a = q(k / 64, 1), q(k / 64, .9); d = (p - a).normalized() * .4 + V((0, 0, -1)); tube([p, p + d.normalized() * .042 * M.H], .0055 * M.H, L[k % 5], n=5, k=1)
    cape(M, m, .47, .055, uv=(3, 1), ouvert=0, plis=.008, npl=7, fait=f)
@tenue("alpaga-beige", "chullo", tris=8000)
def _(M):
    m = motif("andin", (3, 1), autre=("h-tricot", (22, 9)), relief=2.5); H = M.H; q = calotte(M, m, 1.12, .014, incl=.28); b = matiere("tricot", "c9285f", rep=(1, 1)); bord_rond(M, q, .015, b); p = q(0, 0); L = [matiere("laine", c) for c in LAINES]
    pompon(tuple(p + V((0, .0, .04 * H))), .062 * H, L, 90, .13)
    for s in (-1, 1):
        u = .5 + s * .27; a, e = q(u - .055, 1), q(u + .055, 1); c = (a + e) / 2; n = V((s, -.15, 0)).normalized(); co = M.c
        def g(x, t): r = a.lerp(e, .5 + (x - .5) * (1 - .55 * t ** 1.6)) + V((0, 0, -.2 * H * t)); h = co.rayon(V((0, r.y, r.z)), V((s, 0, 0)), H); r.x = s * max(abs(r.x) * .9, (h or 0) + .02 * H + co.poils(r) * .5) if h else r.x; return r
        drap(g, 9, 10, m, ep=.012 * H, uv=(.4, 1)); f = g(.5, 1); tube([f, f + V((s * .012, 0, -.06)) * H, f + V((s * .012, -.01, -.13)) * H], .0085 * H, corde("c9285f", rep=(1, 1)), n=6, uv=(1, 12)); pompon(tuple(f + V((s * .012, -.01, -.155)) * H), .036 * H, L, 46, .16)
    rigide(M)
@tenue("alpaga-beige", "montecristi")
def _(M): chapeau(M, matiere("paille", "ecd6a6", rep=(1, 1)), uni("2b2523", rough=.45), .15, .12, .095, creux=.18, pince=.1, releve=.02, rot=(2, -5, 0), dz=.01, uv=(6, 2), uvb=(8, 1), hr=.032, fait=lambda r: boite((r * .7, -r * .74, .017), (.035, .014, .028), uni("2b2523", rough=.45), .004, (0, 0, 45)))
@tenue("alpaga-beige", "couverture", tris=9000)
def _(M):
    m = motif("andin", (2, 1), autre=("h-toile", (18, 9)), relief=2); L = [matiere("laine", c) for c in LAINES]
    def f(nom):
        G = M.tube_corps(nom, .5, .96, jeu=.02, maxi=1.4); q = M.pan(G, m, (1, 1), .012, .2, .8); tube([q(k / 24, v) for v in (0, 1) for k in range(1)] if False else [q(k / 24, 0) for k in range(25)], .009 * M.H, L[0], n=7, k=1); tube([q(k / 24, 1) for k in range(25)], .009 * M.H, L[0], n=7, k=1); [tube([q(u, k / 12) for k in range(13)], .009 * M.H, L[2], n=7, k=1) for u in (0, .9999)]
        for u in (0, .9999):
            for k in range(7): gland(q(u, k / 6), .017 * M.H, .05 * M.H, L[k % 5], L[(k + 2) % 5], brins=7)
        M.pan(M.tube_corps(nom, .66, .685, nv=3, jeu=.008), corde("c9285f", rep=(1, 1)), (1, 30), .01)
    chaque(M, f)
@tenue("alpaga-beige", "jambieres")
def _(M):
    m = motif("jambieres", (1, 1), autre=("h-tricot", (5, 4)), relief=2.5); b = matiere("tricot", "c9285f", rep=(1, 1), autre=("h-cote", (1, 1))); H = M.H; nom = M.noms()[0]
    for g in "GD":
        for av in (True, False):
            L = [patte(M, nom, g, av, z=z) for z in (.045, .065, .09, .115, .135)]; G = [[(p.x + (q + (.012 + .006 * sin(pi * i / 4)) * H) * cos(a), p.y + (q + (.012 + .006 * sin(pi * i / 4)) * H) * sin(a), p.z) for a in (tau * j / 28 for j in range(28))] for i, (p, _, q, _) in enumerate(L)]
            grille(G, m, fu=True, uv=(1, 1), lisse=70); [tube([V(x) for x in G[i][::2]], .012 * H, b, n=8, k=2, ferme=True, uv=(1, 16)) for i in (0, -1)]
            M.lot(nom, f"genou_{'av' if av else 'ar'}_{g}")
@tenue("alpaga-beige", "pompons-oreilles")
def _(M):
    L = [matiere("laine", c) for c in LAINES]
    oreilles(M, lambda s: (tube([(0, 0, .01), (0, -.01, -.02)], .004, corde("c9285f"), n=5), pompon((0, -.014, -.042), .032, L, 50, .16), gland((0, -.014, -.066), .017, .062, L[1], L[0], brins=9), [gland((x, -.018, -.07), .009, .055, L[k], brins=5) for k, x in ((2, .012), (3, -.012))]))
@tenue("alpaga-beige", "collier-otavalo", tris=9000)
def _(M):
    A, B = laque("c42a2a", rough=.12), metal(OR)
    for nom in M.noms():
        for k in range(4): P = M.collier(nom, .02 + .042 * k, .012 + .004 * k, .07 + .03 * k); perles(M, P, .0125 + .0012 * k, [A, A, A, B] if k % 2 else [A, B, laque("1f97a0", rough=.12), A], ecart=1.05)
        M.lot(nom, n=14)
def soleil(m, r, n=12, z=0, visage=True):
    tour([(0, -.003), (r * .62, -.003), (r * .66, .002), (r * .5, .008), (0, .01)], m, 26, at=(0, 0, z), rot=(90, 0, 0)); [plaque([(-r * .13, r * .6), (r * .13, r * .6), (0, r * (1.05 if k % 2 else .88))], .005, m, at=(0, 0, z), rot=(0, 360 * k / n, 0), r=.0006) for k in range(n)]
    if visage: [boule((s * r * .22, -.0095, z + r * .14), (r * .07, .002, r * .09), uni("5a4326"), n=7) for s in (-1, 1)]; tube([(-r * .22, -.0095, z - r * .16), (0, -.0105, z - r * .28), (r * .22, -.0095, z - r * .16)], r * .035, uni("5a4326"), n=5)
@tenue("alpaga-beige", "bracelet-soleil")
def _(M):
    h = M.H; m = motif("andin", (3, .3), autre=("h-toile", (16, 3)), relief=2)
    def f(r):
        tour([(r, -.026 * h), (r + .008 * h, -.026 * h), (r + .008 * h, .026 * h), (r, .026 * h), (r, -.026 * h)], m, 36, uv=(1, 1)); [anneau(r + .007 * h, .006 * h, corde(c, rep=(1, 24)), at=(0, 0, z * h), n=32, nn=6) for z, c in ((-.026, "f2b632"), (.026, "1f97a0"))]
        with pose((0, -r - .012 * h, -.028 * h), s=h): soleil(metal(OR), .032, z=-.012)
    bracelet(M, f, t=.35)
@tenue("alpaga-beige", "epingle-soleil")
def _(M): broche(M, lambda: (soleil(metal(ARGENT), .055, 14), barre((0, .0, -.03), (.0, -.004, -.12), .0045, metal(ARGENT), 8, r2=.0015), [(tube([(s * .03, -.006, -.045), (s * .034, -.01, -.066)], .002, metal(ARGENT), n=5, k=1), boule((s * .034, -.01, -.074), .009, laque(c, rough=.1), n=9)) for s, c in ((-1, "d8432f"), (1, "1f97a0"))]), s=1.15)
@tenue("alpaga-beige", "chaine-front")
def _(M):
    a = metal(ARGENT); P, D_ = front(M, arc=2.5, haut_=.95); H = M.H; n = len(P); tube(P, .0065 * H, corde("e6d3ac", rep=(1, 1)), n=7, k=1, uv=(1, 60)); tour_ = [P[-1], V((P[-1].x * .9, .02 * H + P[-1].y * .2, P[-1].z)), V((0, P[-1].y * .0 + .0, P[-1].z - .0 * H))]
    for k in range(3, n - 3, 5):
        p = P[k] + D_[k] * .006 * H; q = P[min(n - 1, k + 5)] + D_[min(n - 1, k + 5)] * .006 * H; 
        if k + 5 < n - 2: m = (p + q) / 2 + V((0, -.006 * H, -.034 * H)); [boule(p.lerp(m, t) if j == 0 else m.lerp(q, t), .0036 * H, a, n=6) for j in (0, 1) for t in (0, .2, .4, .6, .8)]
        with pose(p + V((0, -.004 * H, -.01 * H)), (0, 0, degs(math.atan2(D_[k].x, -D_[k].y))), H): boule((0, 0, .006), .008, laque(["1f97a0", "d3246a"][(k // 5) % 2], rough=.1), n=9); barre((0, 0, 0), (0, -.002, -.016), .002, a, 5); tour([(0, -.002), (.0155, -.002), (.0165, 0), (.0155, .002), (0, .0025)], a, 18, at=(0, -.003, -.031), rot=(90, 0, 0))
    rigide(M)

# ================================================================ ALPAGA NOIR
@tenue("alpaga-noir", "cape-etoilee")
def _(M):
    m, o = motif("etoiles", (1, 1), autre=("h-toile", (26, 12)), relief=.6), metal(OR); v = matiere("velours", "24305f")
    def f(nom, q): p = [q(u, .05) for u in (.06, .94)]; [boule(x + V((0, -.012, 0)) * M.H, .02 * M.H, o, n=12) for x in p]; tube([p[0] + V((0, -.016, 0)) * M.H, (p[0] + p[1]) / 2 + V((0, -.03, -.014)) * M.H, p[1] + V((0, -.016, 0)) * M.H], .006 * M.H, o, n=7); tube([q(.07 + .86 * k / 20, 0) + V((0, 0, .008 * M.H)) for k in range(21)], .03 * M.H, v, n=10, k=2)
    cape(M, m, .5, .06, uv=(4, 2), ouvert=.05, fait=f)
@tenue("alpaga-noir", "melon")
def _(M): chapeau(M, matiere("laine", "2c2a32", relief=.25), uni("6b3560", rough=.4), .145, .135, .062, releve=.03, rot=(3, 6, 0), dz=.008, hr=.036, fond=[(.145, 0), (.147, .05), (.135, .1), (.095, .135), (.045, .15), (0, .153)], fait=lambda r: noeud((r * .98, 0, .02), .05, uni("6b3560", rough=.4), (0, 0, 90), pans=0))
@tenue("alpaga-noir", "pull-col")
def _(M):
    m, c = matiere("tricot", "7a3566", rep=(1, 1), relief=1.4), matiere("tricot", "6b2c59", rep=(1, 1), autre=("h-cote", (1, 1)))
    def f(nom, q):
        for t in range(2): tube([q(k / 24, .0) + V((0, 0, (.012 + .035 * t) * M.H)) for k in range(24)], .036 * M.H, c, n=12, k=2, ferme=True, uv=(3, 24))
    haut(M, m, uv=(13, 7), uvm=(5, 3), bord=(c, .018), jeu=.018, manches=.55, fait=f)
@tenue("alpaga-noir", "veste-brodee")
def _(M):
    m, o = matiere("velours", "24305f"), metal("d9ab4e", rough=.4)
    def f(nom, q):
        H = M.H
        for s in (0, 1):
            e = lambda u: u if s == 0 else 1 - u; tube([q(e(.085), .04 + .92 * k / 10) for k in range(11)], .007 * H, o, n=6, k=2)
            for k in range(5): c = q(e(.13), .13 + .17 * k); d = q(e(.17), .13 + .17 * k) - c; z = (q(e(.13), .17 + .17 * k) - c); n = d.cross(z).normalized(); n = n if n.dot(c - (q(.25, .5) + q(.75, .5)) / 2) > 0 else -n; tube([c + n * .006 * H + d * .9 * cos(a) * (1 - a / 9) + z * .75 * sin(a) * (1 - a / 9) for a in (j * .75 for j in range(11))], .0052 * H, o, n=6, k=2)
        tube([q(.05 + .9 * k / 24, .93) for k in range(25)], .007 * H, o, n=6, k=2); [bouton(M, q, .955, .2 + .2 * k, metal(OR), .012) for k in range(4)]
    haut(M, m, ouvert=.04, uv=(1, 1), bord=(o, .0065), jeu=.016, manches=.5, fait=f)
@tenue("alpaga-noir", "echarpe-franges")
def _(M): echarpe(M, matiere("tricot", "aeb3bd", rep=(1, 1), relief=1.2), (22, 6), r=.05, long=.3, franges=[matiere("laine", c) for c in ("aeb3bd", "9aa0ac")])
@tenue("alpaga-noir", "croissant")
def _(M):
    a, b = metal(ARGENT), laque("2f437e", rough=.12)
    def f(): anneau(.01, .003, a, rot=(90, 0, 0), n=14, nn=6); [plaque(lune(r, dec=.5), e, m, at=(0, 0, -.058), rot=(0, -25, 0), r=.003) for r, e, m in ((.05, .014, a),)]; plaque([(x * .84 - .003, z * .84) for x, z in lune(.05, dec=.5)], .018, b, at=(0, 0, -.058), rot=(0, -25, 0), r=.001); [plaque(etoile(.0065, .4, 4), .0215, a, at=(x, 0, z), r=.0004) for x, z in ((-.038, -.05), (-.026, -.086), (-.024, -.022))]
    bijou_cou(M, .08, .012, lambda P: maillons(M, P, .008, a), f, s=1.35)
@tenue("alpaga-noir", "chaine-etoile")
def _(M):
    o = metal(OR); bijou_cou(M, .07, .014, lambda P: maillons(M, P, .02, o, ep=.36), lambda: (anneau(.012, .004, o, rot=(90, 0, 0), n=14, nn=6), plaque(etoile(.045, .55), .013, o, at=(0, 0, -.055), r=.004), boule((0, -.008, -.055), .013, laque("7a3a9a", rough=.05), n=12), [boule((.027 * cos(pi / 2 + tau * k / 5), -.007, -.055 + .027 * sin(pi / 2 + tau * k / 5)), .005, laque("3a5fc0", rough=.05), n=8) for k in range(5)]), s=1.25)
@tenue("alpaga-noir", "boucle-etoile")
def _(M): o = metal(OR); oreilles(M, lambda s: (boule((0, -.003, .004), .009, o, n=10), barre((0, -.004, 0), (0, -.006, -.026), .003, o, 6), plaque(etoile(.036, .52), .011, o, at=(0, -.007, -.056), r=.003), boule((0, -.014, -.056), .011, laque("7a3a9a", rough=.05), n=12)), cotes=(1,))
def perles_patte(M, r, rp, ms, sp=None):
    h = M.H; n = max(8, round(tau * r / (2 * rp * h * 1.02)))
    for k in range(n): a = tau * k / n; boule((r * cos(a), r * sin(a), 0), rp * h, (sp if sp and k % (n // 4) == 0 else ms[k % len(ms)]), n=12)
@tenue("alpaga-noir", "bracelet-onyx")
def _(M): bracelet(M, lambda r: (perles_patte(M, r + .008 * M.H, .017, [laque("26242c", rough=.06)], metal(OR)), boule((0, -r - .012 * M.H, -.034 * M.H), .013 * M.H, laque("7a3a9a", rough=.05), n=12), barre((0, -r - .012 * M.H, -.012 * M.H), (0, -r - .012 * M.H, -.03 * M.H), .003 * M.H, metal(ARGENT), 6)), t=.35)
@tenue("alpaga-noir", "broche-constellation")
def _(M):
    a = metal(ARGENT); S = [(-.07, .012), (-.035, .035), (.0, .018), (.03, .042), (.066, .024), (.028, -.022), (-.01, -.03)]; C = ["7a3a9a", "f4f6fb", "3a5fc0", "f4f6fb", "7a3a9a", "3a5fc0", "f4f6fb"]
    def f(): [barre((S[i][0], -.008, S[i][1]), (S[j][0], -.008, S[j][1]), .0028, metal(OR), 6) for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 2))]; [(plaque(etoile(.017 if k % 2 == 0 else .013, .45, 4 if k % 2 else 5), .007, a if k % 2 else metal(OR), at=(x, -.008, z), r=.001), boule((x, -.013, z), .0065, laque(C[k], rough=.05), n=9)) for k, (x, z) in enumerate(S)]
    broche(M, f, s=1.15)

# ================================================================ LÉMUR CENDRÉ
@tenue("lemur-cendre", "turban", tris=8000)
def _(M):
    m = motif("wax-rose", (2, 1), relief=.3); H = M.H; q = calotte(M, m, 1.12, .02, incl=.46, uv=(1, 1), plis=lambda u, v: .012 * abs(sin(u * 7 * tau + v * 6)) * sin(pi * min(1, v + .15))); bord_rond(M, q, .032, m, uv=(1, 4)); o = V(CRANE["lemur"]) * H
    for s in (-1, 1): tube([q(.5 + s * .42, .98), q(.5 + s * .4, .6), q(.02, .38), q(.5 - s * .4, .55)], [.03 * H, .042 * H, .045 * H, .035 * H], m, n=10, k=5, plat=.6, uv=(1, 2))
    p = q(0, .5) + V((0, -.03, .02)) * H; boule(p, (.05 * H, .038 * H, .05 * H), m, n=14); [boule(p + V((s * .05, .0, .045)) * H, (.05 * H, .024 * H, .034 * H), m, (0, -s * 38, 0), n=12) for s in (-1, 1)]; rigide(M)
@tenue("lemur-cendre", "boubou", tris=9000)
def _(M):
    m = motif("wax-vert", (2, 1), relief=.3); b = uni("e8822f"); g = matiere("toile", "c2246b", rep=(6, 3))
    def f(nom, q):
        H = M.H; tube([q(k / 26, .0) for k in range(26)], .016 * H, b, n=8, k=2, ferme=True); tube([q(k / 40, 1) for k in range(40)], .011 * H, b, n=7, k=2, ferme=True)
        drap(lambda u, v: (lambda p, c: p + (p - c).normalized() * .012 * H)(q((u - .5) * .15 * (1 - .75 * v ** 2), .02 + .5 * v), (q(.25, .3) + q(.75, .3)) / 2), 9, 12, g, ep=.006 * H); [tube([(lambda p, c: p + (p - c).normalized() * .019 * H)(q(s * .078 * (1 - .75 * v ** 2), .02 + .5 * v), (q(.25, .3) + q(.75, .3)) / 2) for v in (k / 10 for k in range(11))], .0065 * H, uni("f0b93a"), n=6, k=1) for s in (-1, 1)]
    haut(M, m, bas=.66, manches=.6, mm=motif("wax-vert", (1, .5), relief=.3), bord=None, ample=.05, jeu=.018, evase=.7, fait=f)
@tenue("lemur-cendre", "jupe-raphia", tris=9000)
def _(M):
    r = [matiere("laine", c) for c in ("e2bd7a", "d3a95f", "ecd09a")]
    def f(nom):
        n = 90; G = M.tube_corps(nom, .5, .54, nv=2, n=n, jeu=.018); o, T_, _ = M.anneau_corps(nom, .5, 8)
        for c in range(2):
            for k in range(n): p = G[0][k]; e = (p - o); e = (e - T_ * e.dot(T_)).normalized(); j = RND.random(); L = (.17 + .03 * j) * M.H; tube([p + e * .004 * M.H * c, p + (e * (.55 + .2 * c) + T_ * .7).normalized() * L * .5, p + (e * (.55 + .25 * c) + T_).normalized() * L], [.0085 * M.H, .0095 * M.H, .003 * M.H], r[(k + c) % 3], n=4, k=2, plat=.5)
        q = M.pan(M.tube_corps(nom, .475, .54, nv=4, jeu=.026), motif("wax-rose", (3, .3), relief=.5), (1, 1), .012); [boule(q(k / 26, .5) , .012 * M.H, laque(["1f8a5b", "f0b93a"][k % 2], rough=.2), n=8) for k in range(26)]
    chaque(M, f)
@tenue("lemur-cendre", "lunettes-coeur")
def _(M):
    H = M.H; mo, v = laque("e0457f", rough=.1), verre("d8507e", .55, rough=.05); A, B = M.yeux; r = M.ryeux * .86; c = [(16 * sin(t) ** 3 / 17, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 17) for t in (tau * k / 32 for k in range(32))][::-1]; dev = {}
    for e, s in ((A, 1), (B, -1)):
        d = V((e.x * .55, -1, 0)).normalized(); p = e + d * (M.ryeux * 1.12); dev[s] = (p, d)
        with pose(p, (0, 0, degs(math.atan2(d.x, -d.y))), r): plaque(c, .05, v, r=.002); tube([(x, 0, z) for x, z in c], .085, mo, n=8, k=1, ferme=True)
    a, b = dev[1][0], dev[-1][0]; m = (a + b) / 2; tube([a.lerp(m, .72) + V((0, -.0, .12 * r)), m + V((0, -.1 * r, .22 * r)), b.lerp(m, .72) + V((0, 0, .12 * r))], .09 * r, mo, n=8)
    for s in (-1, 1): p, d = dev[s]; o = p + V((s * r * .92, .12 * r, .35 * r)); f = V((s * .34, -.02, .73)) * H; tube([o, o.lerp(f, .5) + V((s * .02 * H, 0, 0)), f], .06 * r, metal(OR), n=7)
    M.lot("Tete", "tete")
def etole(M, m, bord, fr, bas=.3):
    def f(nom, q): tube([q(.075, .0 + k / 10) for k in range(11)], .008 * M.H, bord, n=6, k=1); tube([q(.925, k / 10) for k in range(11)], .008 * M.H, bord, n=6, k=1)
    cape(M, m, bas, .02, uv=(3, 1), ouvert=.07, plis=.012, npl=5, fait=f); echarpe(M, m, (3, 1), r=.03, long=.24, franges=fr, larg=.1)
@tenue("lemur-cendre", "etole", tris=9000)
def _(M): etole(M, uni("12805a", rough=.35), uni("f0b93a"), [matiere("laine", c) for c in ("e8822f", "c2246b")])
@tenue("lemur-cendre", "creoles")
def _(M): o = metal(OR); oreilles(M, lambda s: (anneau(.062, .0085, o, at=(0, 0, -.062), rot=(90, 0, 62), n=44, nn=10), [boule((.062 * cos(a) * cos(radians(62)), .062 * cos(a) * sin(radians(62)), -.062 + .062 * sin(a)), .0125, laque(["d3246a", "12805a"][k % 2], rough=.1), n=8) for k, a in enumerate((-2.4, -1.95, -1.57, -1.2, -.75))]))
@tenue("lemur-cendre", "collier-couleurs", tris=9000)
def _(M):
    C = [laque(c, rough=.15) for c in ("12805a", "e8822f", "c2246b", "f0b93a", "12805a")]
    for nom in M.noms():
        for k in range(4): perles(M, M.collier(nom, .01 + .036 * k, .014 + .006 * k, .06 + .035 * k), .0165, [C[k], C[k], C[k], metal(OR)], ecart=1.04)
        M.lot(nom, n=14)
@tenue("lemur-cendre", "spirale-queue")
def _(M):
    h, o = M.H, metal(OR)
    def f(r): r += .006 * h; tube([(r * cos(t), r * sin(t), (-.055 + .11 * t / (3 * tau)) * h) for t in (3 * tau * k / 40 for k in range(41))], [.005 * h, .0095 * h, .0095 * h, .005 * h], o, n=9, k=2); fleur((r * 1.12, -.004 * h, .06 * h), .034 * h, laque("ef6f9e", rough=.3), metal(OR), 5, (0, 0, 90), ep=.3); boule((r * 1.05, 0, -.058 * h), .012 * h, laque("12805a", rough=.1), n=9)
    queue(M, f)
@tenue("lemur-cendre", "manchettes")
def _(M):
    h, o = M.H, metal(OR)
    def f(r): r += .004 * h; tour([(r, -.036 * h), (r + .008 * h, -.036 * h), (r + .008 * h, .036 * h), (r, .036 * h), (r, -.036 * h)], o, 34); [anneau(r + .008 * h, .0065 * h, o, at=(0, 0, z * h), n=34, nn=7) for z in (-.034, .034)]; [boule(((r + .009 * h) * cos(tau * k / 12), (r + .009 * h) * sin(tau * k / 12), 0), .0115 * h, laque(["d3246a", "12805a", "e8822f"][k % 3], rough=.08), n=9) for k in range(12)]
    bracelet(M, f, cotes=("G", "D"), t=.55)
@tenue("lemur-cendre", "diademe-hibiscus")
def _(M):
    P, S_ = diademe(M, metal(OR), [laque("12805a", rough=.08), laque("e8822f", rough=.08)], h=.085, larg=2.0, haut_=.72); H = M.H; n = len(P)
    for k, r in ((n // 2, .062), (n // 2 - 9, .044), (n // 2 + 9, .044)): p = P[k] + V((0, -.02, .035)) * H; fleur(p, r * H, laque("ef6f9e", rough=.35), uni("c4285f"), 5, (0, 0, degs(math.atan2(p.x, -p.y + CRANE["lemur"][1] * H))), ep=.22, large=1.15); tube([p + V((0, -.012, 0)) * H, p + V((0, -.034, .012)) * H], .0045 * H, uni("f6d36a"), n=6, k=2)
    rigide(M)

# ================================================================ LÉMUR ROUX
@tenue("lemur-roux", "casquette")
def _(M):
    m, n_ = matiere("toile", "dd5f2a", rep=(1, 1)), uni(ENCRE); H = M.H; q = calotte(M, m, .92, .012, incl=.3, uv=(30, 12)); [tube([q(k / 6 + .083, v / 8) for v in range(9)], .0045 * H, uni("b94a1e"), n=5, k=1) for k in range(6)]; boule(q(0, 0) + V((0, 0, .006 * H)), .016 * H, m, n=10)
    def vis(u, v): a = (u - .5) * .36; p = q(a, 1); d = V((p.x * .35, -1, 0)).normalized(); return p + d * .17 * H * v * cos((u - .5) * pi) ** .55 + V((0, 0, -.03 * v * v - .02 * (2 * u - 1) ** 2 * v)) * H
    drap(vis, 21, 8, m, ep=.012 * H, uv=(12, 5)); bord_rond(M, q, .007, m); rigide(M)
@tenue("lemur-roux", "sweat", tris=8000)
def _(M):
    m, n_ = matiere("toile", "dd5f2a", rep=(1, 1)), matiere("tricot", "2f2a30", rep=(1, 1), autre=("h-cote", (1, 1)))
    def f(nom, q):
        H = M.H
        for s in (-1, 1): a = q(s * .045, .06); tube([a, a + V((0, -.025, -.05)) * H, a + V((s * .004, -.02, -.12)) * H], .0065 * H, corde("2f2a30", rep=(1, 1)), n=6, uv=(1, 14))
        # La capuche, rabattue dans le dos
        def cap(u, v): w = .5 + (u - .5) * .74; p = q(w, 0); c = (q(.25, 0) + q(.75, 0)) / 2; e = V((p.x - c.x, p.y - c.y, 0)).normalized(); k = sin(pi * u) ** .7; return p + e * H * (.012 + .085 * sin(pi * min(1, v * .95 + .02)) * (.35 + .65 * k)) + V((0, 0, H * (.055 * (1 - 2 * v) * (.5 + .5 * k) - .06 * v * k)))
        drap(cap, 26, 12, m, ep=.014 * H, uv=(16, 6)); drap(lambda u, v: (lambda p, c: p + (p - c).normalized() * .012 * H)(q((u - .5) * .26 * (1 - .28 * v), .82 - .36 * v), (q(.25, .6) + q(.75, .6)) / 2), 12, 8, m, ep=.008 * H, uv=(9, 5))
    haut(M, m, bas=.58, uv=(34, 16), uvm=(12, 8), bord=(n_, .017), jeu=.018, manches=.6, evase=.3, fait=f)
@tenue("lemur-roux", "blouson")
def _(M):
    m, n_, z = uni("2457c4", rough=.35), matiere("tricot", "24242c", rep=(1, 1), autre=("h-cote", (1, 1))), metal(ARGENT)
    def f(nom, q): H = M.H; tube([q(k / 24, 0) + V((0, 0, .008 * H)) for k in range(24)], .024 * H, n_, n=10, k=2, ferme=True, uv=(2, 40)); tube([q(0, .02 + .96 * k / 14) for k in range(15)], .008 * H, z, n=6, k=2); [tube([(lambda p: p + V((p.x, p.y, 0)).normalized() * .012 * H)(q(e(.09 + .012 * k), .38 + .05 * k)) for k in range(5)], .009 * H, uni("e8702a"), n=7, k=2) for e in (lambda u: u, lambda u: 1 - u)]  # liserés orange, posés sur le tissu
    haut(M, m, bas=.55, bord=(n_, .019), jeu=.022, manches=.58, evase=.5, gonfle=lambda u, t: 1 + .35 * sin(pi * t) + .12 * sin(u * 40) * t, fait=f)
@tenue("lemur-roux", "casque-audio")
def _(M):
    H = M.H; b, n_, a = laque("2457c4", rough=.2), matiere("cuir", "26242c", e=5), metal(ARGENT); c = V(CRANE["lemur"]) * H; P = []
    for k in range(17): t = radians(-8 + 196 * k / 16); d = V((cos(t), .06, sin(t))).normalized(); P.append((d, M.c.rayon(c, d, H) or .4 * H))
    r = [x[1] for x in P]; m = sorted(r[4:13])[4]; Q = [c + d * (min(x, m * 1.12) if 3 < k < 13 else max(m * 1.02, min(x, .4 * H))) + d * .03 * H for k, (d, x) in enumerate(P)]; tube(Q[2:-2], .024 * H, n_, n=12, k=3, plat=.55, normale=(0, 1, 0)); tube([q + (q - c).normalized() * .012 * H for q in Q[2:-2]], .014 * H, b, n=8, k=3)
    for sg, q in ((1, Q[1]), (-1, Q[-2])):
        p = V((sg * .335, -.01, .67)) * H; h = M.c.rayon(V((0, p.y, p.z)), (sg, 0, 0), H); p.x = sg * (h or .33 * H) * 1.0; tube([Q[2] if sg > 0 else Q[-3], p + V((sg * .03, 0, .07)) * H, p + V((sg * .035, 0, .02)) * H], .012 * H, a, n=8)
        with pose(p, (0, sg * 90, 0), H): anneau(.062, .026, n_, at=(0, 0, .004), n=32, nn=10); tour([(.07, .01), (.078, .02), (.074, .044), (.05, .055), (0, .057)], b, 32, doux=1); anneau(.052, .005, a, at=(0, 0, .054), n=30, nn=6); boule((0, 0, .056), (.03, .03, .006), a, n=14)
    rigide(M)
@tenue("lemur-roux", "bob")
def _(M):
    m = motif("wax-bleu", (2, 1), relief=.3); H = M.H; q = calotte(M, m, .98, .014, incl=.24, uv=(1, 1)); c = sum((q(k / 12, 1) for k in range(12)), V()) / 12
    drap(lambda u, v: q(u, 1) + (q(u, 1) - c).normalized() * .085 * H * v + V((0, 0, -.08 * H * v)), 56, 6, m, ep=.012 * H, fu=True, uv=(1.4, .4)); bord_rond(M, q, .006, uni("141c3a")); rigide(M)
@tenue("lemur-roux", "grosse-chaine")
def _(M): bijou_cou(M, .065, .02, lambda P: maillons(M, P, .024, metal("d7dbe2", rough=.18), ep=.38, plat=.62))
@tenue("lemur-roux", "note")
def _(M):
    b, a = laque("2457c4", rough=.12), metal(ARGENT)
    def f(): anneau(.011, .003, a, rot=(90, 0, 0), n=14, nn=6); [(boule((-.012, y, -.088), (r, .008, r * .74), m, (0, -20, 0), n=14), barre((.0055, y, -.088), (.0055, y, -.012), r * .32, m, 8), tube([(.0055, y, -.014), (.026, y, -.032), (.03, y, -.052)], [r * .42, r * .5, r * .18], m, n=8, plat=.6, normale=(0, 1, 0))) for r, m, y in ((.0215, a, 0), (.0165, b, -.005))]
    bijou_cou(M, .07, .014, lambda P: tube(P, .008 * M.H, matiere("cuir", "26242c", e=5), n=7, k=1, ferme=True), f, s=1.35)
@tenue("lemur-roux", "perles-bois")
def _(M): bracelet(M, lambda r: perles_patte(M, r + .009 * M.H, .019, [bois("9a5a2c", e=9), bois("4a2f22", e=9), bois("b9713e", e=9)], laque("2457c4", rough=.2)))
@tenue("lemur-roux", "clou-oreille")
def _(M): a = metal(ARGENT); oreilles(M, lambda s: (boule((0, -.012, 0), (.021, .015, .021), laque("2a6be0", rough=.03), n=12), anneau(.0215, .0045, a, at=(0, -.006, 0), rot=(90, 0, 0), n=22, nn=7), [barre((.021 * cos(t), -.004, .021 * sin(t)), (.016 * cos(t), -.021, .016 * sin(t)), .004, a, 6) for t in (.78, 2.36, 3.93, 5.5)]), cotes=(1,))
@tenue("lemur-roux", "anneau-queue")
def _(M):
    a, h = metal(ARGENT), M.H; queue(M, lambda r: (tour([(r, -.03 * h), (r + .009 * h, -.03 * h), (r + .009 * h, .03 * h), (r, .03 * h), (r, -.03 * h)], a, 34), [anneau(r + .0095 * h, .0055 * h, laque(c, rough=.15), at=(0, 0, z * h), n=34, nn=6) for z, c in ((-.014, "e8702a"), (.004, "2457c4"), (.02, "2457c4"))]))

# ================================================================ PETIT CYGNE
@tenue("cygne", "tutu-plumes", tris=9000)
def _(M):
    s = uni("f4f3f6", rough=.35); haut(M, s, bas=.44, encolure=.14, manches=0, jeu=.014, bord=(uni("dfe6f3"), .008)); volants(M, [uni("cfe0f2", rough=.9), uni("e6eef8", rough=.9), uni("bcd3ec", rough=.9)], .46, .19, couches=3, ond=20, dir_=.35, base=uni("e9eef7", rough=.4))
    def f(nom):
        n = 26; G = M.tube_corps(nom, .44, .5, nv=2, n=n, jeu=.03); o, T_, _ = M.anneau_corps(nom, .46, 8)
        for k in range(n): p = G[0][k]; e = (p - o); e = (e - T_ * e.dot(T_)).normalized(); d = (e + T_ * .45).normalized(); L = (.1 + .03 * (k % 2)) * M.H; w = d.cross(T_).normalized(); drap(lambda u, t, p=p, d=d, w=w, L=L: p + d * L * t + w * (u - .5) * .06 * M.H * sin(pi * min(1, .12 + .86 * t)) ** .7 - T_ * .02 * M.H * t * t, 5, 7, uni("fbfbfd"), ep=.003 * M.H)
    chaque(M, f)
@tenue("cygne", "cape-lilas")
def _(M):
    m, a = uni("c3a8e6", rough=.28), metal(ARGENT)
    def f(nom, q): [tube([q(.05 + .9 * k / 60, 1) + V((0, 0, .008 * M.H * sin(k * 1.6))) for k in range(61)], .014 * M.H, uni("d6c3f0", rough=.3), n=8, k=1)]; p = (q(.05, .06) + q(.95, .06)) / 2 + V((0, -.02 * M.H, 0)); fleur(p, .05 * M.H, a, laque("a9cdea", rough=.05), 6, ep=.3)
    cape(M, m, .5, .05, ouvert=.045, col=col_plat(M, m, .18), fait=f)
@tenue("cygne", "chaussons")
def _(M): palmes(M, uni("efe3ee", rough=.28), uni("c3b3dc", rough=.35), False)
def palmes(M, m, m2, bottes_):
    """Chaussures pour pieds palmés : bout large, mesuré sur le pied."""
    H = M.H; me = M.peau.data; g = {x.name: x.index for x in M.peau.vertex_groups}
    for c in "GD":
        P = [v.co for v in me.vertices if any(e.group == g["patte_ar_" + c] and e.weight > .6 for e in v.groups)]; lo = V([min(p[i] for p in P) for i in range(3)]); hi = V([max(p[i] for p in P) for i in range(3)]); ce = (lo + hi) / 2; d = (hi - lo) / 2; e = .024 * H; ar = V((ce.x, hi.y - .04 * H, 0))
        def pied(u, v): a = tau * u; k = 1 - .3 * max(0, sin(a)); r = sin(pi * (.5 + .5 * v)) ** .55; return (ce.x + (d.x + e) * k * cos(a) * r, ce.y + (d.y + e) * sin(a) * r, .002 * H + (hi.z + .05 * H) * v ** .8)
        drap(pied, 30, 9, m, ep=0, fu=True); drap(lambda u, v: (lambda p: (p[0], p[1], -.002 * H + .012 * H * v))(pied(u, 0)), 30, 2, m2, ep=.008 * H, fu=True)
        if bottes_: tour([(.046 * H, .02 * H), (.05 * H, .06 * H), (.056 * H, .1 * H)], m, 24, at=(ar.x, ar.y, 0), doux=2); anneau(.056 * H, .01 * H, m2, at=(ar.x, ar.y, .1 * H), n=24, nn=8)
        else: [tube([(ar.x + .05 * H * cos(a + k * pi), ar.y + .05 * H * sin(a + k * pi) - .02 * H * (1 - t), (.03 + .085 * t) * H) for t, a in ((j / 14, j * .42) for j in range(15))], .007 * H, m2, n=6, k=2, plat=.5) for k in (0, 1)]; noeud((ar.x, ar.y - .05 * H, .1 * H), .055 * H, m2, pans=.8)
        M.lot("Corps", "patte_ar_" + c)
@tenue("cygne", "cache-coeur")
def _(M):
    m = matiere("tricot", "c9d3e8", rep=(1, 1)); c = matiere("tricot", "b9c5e0", rep=(1, 1), autre=("h-cote", (1, 1)))
    def f(nom, q):
        H = M.H; ce = (q(.25, .5) + q(.75, .5)) / 2
        for s in (1, -1): tube([(lambda p: p + (p - ce).normalized() * (.014 + .006 * s) * H)(q(s * (.13 - .26 * k / 12), .0 + .85 * k / 12)) for k in range(13)], .017 * H, c, n=8, k=2, uv=(2, 14))
        p = q(.12, .8); noeud(p + (p - ce).normalized() * .02 * H, .075 * H, c, (0, 0, 40), pans=1.2)
    haut(M, m, bas=.5, uv=(12, 6), uvm=(6, 4), bord=(c, .014), jeu=.016, manches=.6, fait=f)
@tenue("cygne", "bonnet-bain", tris=9000)
def _(M):
    H = M.H; q = calotte(M, uni("cbbbe8", rough=.5), 1.0, .008, incl=.42); o = V(CRANE["canard"]) * H
    for k in range(58): t = ((k + .5) / 58) ** .55 * .95; p = q(k * .381966, t); n = (p - o).normalized(); e = (n).to_track_quat("Z", "Y"); c = ["c3a8e6", "a9cdea", "f1effa", "d6c3f0"][k % 4]; [None for _ in ()]; PILE.append(PILE[-1] @ Matrix.LocRotScale(p, e, V((1, 1, 1)))); fleur((0, 0, .006 * H), .056 * H, uni(c), uni("f7e3a0"), 5, (-90, 0, k * 40), ep=.2); PILE.pop()
    bord_rond(M, q, .012, uni("b7a3dd")); rigide(M)
def couronne(M, m, pierres, r=.15, h=.12, n=8):
    with tete(M, (0, 0, 0), dz=.065):
        tour([(r, 0), (r + .008, 0), (r + .008, .03), (r, .03), (r, 0)], m, 48); [anneau(r + .006, .006, m, at=(0, 0, z), n=48, nn=7) for z in (0, .03)]
        for k in range(n * 2): a = tau * k / (2 * n); boule(((r + .01) * cos(a), (r + .01) * sin(a), .015), .0085, pierres[k % len(pierres)], n=8)
        for k in range(n):
            a = tau * (k + .5) / n; H_ = h * (1.15 if k % 2 == 0 else .85); f = lambda t, z, q=1: ((r + .006 + .02 * z / h) * cos(a + t), (r + .006 + .02 * z / h) * sin(a + t), z); w = pi / n
            for s in (-1, 1): tube([f(s * w, .03), f(s * w * .55, H_ * .55), f(0, H_)], .0055, m, n=6, k=4); tube([f(s * w * .85, .035), f(s * w * .2, .055), f(s * w * .1, H_ * .5), f(s * w * .4, H_ * .52)], .0035, m, n=5, k=4)
            boule(f(0, H_ + .008), .011, m, n=10); boule(f(0, H_ * .55), (.011, .011, .016), pierres[k % len(pierres)], n=10)
    rigide(M)
@tenue("cygne", "couronne", tris=9000)
def _(M): couronne(M, metal(ARGENT), [laque("9fd0f0", rough=.04), laque("d8c6f0", rough=.04)])
@tenue("cygne", "perles-eau")
def _(M): bijou_cou(M, .035, .02, lambda P: perles(M, P, .021, [laque(c, rough=.1) for c in ("f6f1ec", "d9c9f0", "cfe0f2", "f3eef4", "e6d9ec")]))
@tenue("cygne", "anneau-patte")
def _(M):
    a, h = metal(ARGENT), M.H; bracelet(M, lambda r: (tour([(r, -.012 * h), (r + .009 * h, -.012 * h), (r + .009 * h, .012 * h), (r, .012 * h), (r, -.012 * h)], a, 30), barre((0, -r - .008 * h, -.008 * h), (0, -r - .012 * h, -.02 * h), .003 * h, a, 6), boule((0, -r - .013 * h, -.03 * h), (.011 * h, .008 * h, .015 * h), laque("7fc0ee", rough=.04), n=12)), t=.45)
@tenue("cygne", "broche-libellule")
def _(M):
    a, b, l = metal(ARGENT), laque("8fc8ea", rough=.12), laque("c3a8e6", rough=.12)
    def f():
        with pose((0, -.01, 0), (0, 24, 0)):
            boule((0, 0, .034), .013, a, n=10); boule((0, -.002, .014), (.011, .01, .016), laque("7fc0ee", rough=.05), n=10); [boule((0, 0, -.008 - .0145 * k), .0082 - .0007 * k, [laque("f3f1f5", rough=.1), a][k % 2], n=8) for k in range(6)]
            for s in (-1, 1): [(boule((s * L * .56, .002, z), (L * .5, .003, w), m, (0, -s * r, 0), n=14), tube([(s * L * .56 + L * .5 * cos(t) * cos(radians(r)) - 0, .001, z + s * L * .5 * cos(t) * sin(radians(r)) + w * sin(t)) for t in (tau * j / 16 for j in range(16))], .0022, a, n=5, k=1, ferme=True)) for L, w, z, r, m in ((.085, .0155, .026, 16, b), (.07, .013, .004, -14, l))]
    broche(M, f, s=1.2)
@tenue("cygne", "peigne")
def _(M):
    n_, a = motif("nacre", (1, 1), relief=0, rough=.15), metal(ARGENT); p, n = M.surface("Corps", (.12, -.05, .8), (.55, -.45, .8), 0); H = M.H; e = n.to_track_quat("Z", "Y")
    PILE.append(PILE[-1] @ Matrix.LocRotScale(p, e, V((H, H, H)) * 1.5) @ mat4(rot=(0, 0, -40)))
    [barre((-.066 + .012 * k, 0, .01), (-.066 + .012 * k, 0, -.035), .003, n_, 6) for k in range(12)]; drap(lambda u, v: ((u - .5) * .16 * (1 + .1 * v), .0, .005 + (.022 + .05 * sin(pi * u) ** .8) * v + .004 * cos(u * 5 * tau) * v), 26, 6, n_, ep=.01); tube([((u - .5) * .176, 0, .005 + .022 + .05 * sin(pi * u) ** .8 + .004 * cos(u * 5 * tau)) for u in (k / 24 for k in range(25))], .0045, a, n=6, k=1)
    for x, z, r, c in ((0, .046, .034, "f4f1fa"), (-.045, .034, .024, "d6c3f0"), (.045, .034, .024, "bcd8f0")): fleur((x, -.008, z), r, laque(c, rough=.15), laque("7fc0ee", rough=.05), 6, ep=.25)
    PILE.pop(); rigide(M)

# ================================================================ CANETON
@tenue("caneton", "cire", tris=8000)
def _(M):
    m, b = laque("f2c01f", rough=.28), laque("f6efdc", rough=.25)
    def f(nom, q):
        H = M.H; [bouton(M, q, .05, .16 + .2 * k, b, .017) for k in range(4)]; tube([q(0.015, .02 + .97 * k / 10) for k in range(11)], .008 * H, uni("d9a514"), n=6, k=2)
        for e in (lambda u: u, lambda u: 1 - u): drap(lambda u, v, e=e: (lambda p, c: p + (p - c).normalized() * .012 * H)(q(e(.12 + .1 * u), .62 + .2 * v), (q(.25, .6) + q(.75, .6)) / 2), 7, 6, m, ep=.012 * H)
        def cap(u, v): w = .5 + (u - .5) * .8; p = q(w, 0); c = (q(.25, 0) + q(.75, 0)) / 2; d = V((p.x - c.x, p.y - c.y, 0)).normalized(); k = sin(pi * u) ** .7; return p + d * H * (.014 + .08 * sin(pi * min(1, v * .95 + .02)) * (.35 + .65 * k)) + V((0, 0, H * (.04 * (1 - 2 * v) * (.5 + .5 * k) - .05 * v * k)))
        drap(cap, 26, 12, m, ep=.014 * H)
    haut(M, m, bas=.6, ouvert=.004, manches=.7, jeu=.02, ample=.03, bord=(uni("d9a514"), .007), evase=.5, fait=f)
@tenue("caneton", "bonnet-marin")
def _(M):
    b, n_, o = matiere("toile", "f5f0e4", rep=(10, 6)), uni("22335f"), metal(OR)
    with tete(M, (3, -9, 0), dz=.035):
        r = .195; tour([(r, 0), (r + .01, .004), (r + .012, .05), (r + .004, .056)], n_, 48); [anneau(r + .012, .004, uni("f5f0e4"), at=(0, 0, z), n=48, nn=6) for z in (.017, .038)]; tour([(r, .052), (r + .055, .075), (r + .066, .1), (r + .035, .124), (.09, .136), (0, .138)], b, 48, doux=3)
        with pose((0, -r - .058, .092), (-22, 0, 0)): barre((0, 0, -.026), (0, 0, .018), .004, o, 8); anneau(.008, .003, o, at=(0, 0, .026), rot=(90, 0, 0), n=14, nn=6); barre((-.014, 0, .01), (.014, 0, .01), .0032, o, 6); tube([(-.022, 0, -.008), (-.014, 0, -.024), (0, 0, -.029), (.014, 0, -.024), (.022, 0, -.008)], .004, o, n=6)
        for s in (-1, 1): drap(lambda u, v, s=s: (s * .02 + (u - .5) * .03 + s * .03 * v, r + .012 + .035 * v, .03 - .11 * v), 5, 6, n_, ep=.005)
    rigide(M)
@tenue("caneton", "mariniere")
def _(M):
    m = motif("marin-fin", (1, 6), autre=("h-tricot", (18, 11)), relief=1); n_ = uni("22335f")
    haut(M, m, bas=.5, mm=motif("marin-fin", (1, 3), autre=("h-tricot", (8, 5)), relief=1), bord=(n_, .011), jeu=.014, manches=.55, fait=lambda nom, q: marin_col(M, nom, q, n_))
def marin_col(M, nom, q, m, noeud_=True):
    H = M.H; ce = (q(.25, .4) + q(.75, .4)) / 2; e = lambda p, k: p + (p - ce).normalized() * k * H; L = lambda u: .2 + .18 * max(0, cos((u - .5) * tau)) ** .6 + .16 * max(0, cos(u * tau)) ** 8
    for r, c, k in ((1, m, .014), ): drap(lambda u, v: e(q(.012 + .976 * u, L(u) * v), k), 52, 7, c, ep=.01 * H)
    [tube([e(q(.03 + .94 * u, L(u) * f), .022) for u in (j / 40 for j in range(41))], .0045 * H, uni("f5f0e4"), n=5, k=1) for f in (.72, .86)]
    if noeud_: p = e(q(0, .36), .03); boule(p, .026 * H, uni("e0503a"), n=10); [tube([p, p + V((s * .025, -.01, -.05)) * H, p + V((s * .04, -.005, -.12)) * H], [.012 * H, .024 * H, .008 * H], m, n=8, k=3, plat=.4, normale=(0, 1, 0)) for s in (-1, 1)]
@tenue("caneton", "bottes-corail")
def _(M): palmes(M, laque("ee6f5e", rough=.25), uni("f3e6cc"), True)
@tenue("caneton", "foulard-marin")
def _(M):
    def f(nom): G = M.tube_corps(nom, .04, .5, jeu=.004); n = len(G[0]); q = lambda u, v: (lambda a, w: G[a][int(w) % n].lerp(G[a][(int(w) + 1) % n], w % 1).lerp(G[min(len(G) - 1, a + 1)][int(w) % n].lerp(G[min(len(G) - 1, a + 1)][(int(w) + 1) % n], w % 1), v * (len(G) - 1) - a))(min(len(G) - 2, int(max(0, v) * (len(G) - 1))), (u % 1) * n); marin_col(M, nom, q, uni("22335f"))
    chaque(M, f)
@tenue("caneton", "pendentif-ancre")
def _(M):
    o = metal(OR)
    bijou_cou(M, .06, .018, lambda P: tresse_cou(M, P, ["22335f", "d9432f", "f3e6cc"], .011), lambda: (anneau(.013, .004, o, at=(0, 0, -.004), rot=(90, 0, 0), n=16, nn=7), barre((0, 0, -.016), (0, 0, -.088), .006, o, 10), barre((-.022, 0, -.03), (.022, 0, -.03), .0052, o, 8), tube([(-.038, 0, -.062), (-.026, 0, -.083), (0, 0, -.092), (.026, 0, -.083), (.038, 0, -.062)], [.003, .007, .0075, .007, .003], o, n=9), [plaque([(s * a, b) for a, b in ((.028, -.066), (.038, -.074), (.044, -.05))][::s], .008, o, r=.001) for s in (-1, 1)]), s=1.35)
@tenue("caneton", "collier-coquillages")
def _(M):
    C = ["f3dfc9", "ef8f78", "f2c14e", "3f5f9a", "fbf4e8"]
    def f(P):
        H = M.H; tube(P, .006 * H, corde("d9bd88", rep=(1, 1)), n=6, k=1, ferme=True, uv=(1, 80))
        for k in range(0, 40, 3):
            p = P[k]; c = V((0, P[20].y * .5 + P[0].y * .5, p.z)); d = (p - c).normalized()
            with pose(p + d * .008 * H + V((0, 0, -.016 * H)), (0, 0, degs(math.atan2(d.x, -d.y))), H * 1.5): [boule((.0115 * j, 0, -.0035 * abs(j)), (.0095, .008, .026 - .003 * abs(j)), laque(C[(k // 3) % 5], rough=.35), (0, -13 * j, 0), n=8) for j in (-2, -1, 0, 1, 2)]; boule((0, .001, .022), .0075, laque("f6efe0"), n=7)
    bijou_cou(M, .03, .02, f)
@tenue("caneton", "bracelet-marin")
def _(M): bracelet(M, lambda r: (tresse(r + .004 * M.H, M.H, [corde(c, rep=(1, 1)) for c in ("d9bd88", "e6d3ac", "27477a")], e=.012, tours=6), boite((0, -r * 1.12, 0), (.03 * M.H, .014 * M.H, .034 * M.H), metal(OR), .005 * M.H)), t=.42)
@tenue("caneton", "medaille-gouvernail")
def _(M):
    o = metal(OR)
    def f():
        [boite((s * .009, 0, -.01), (.018, .006, .045), uni(c), .002, (0, s * 14, 0)) for s, c in ((-1, "22335f"), (1, "d9432f"))]
        with pose((0, 0, -.072), (90, 0, 0)): anneau(.034, .0065, o, n=32); anneau(.013, .005, o, n=20); boule((0, 0, .002), .008, laque("22335f", rough=.1), n=10); [(barre((.01 * cos(a), .01 * sin(a), 0), (.044 * cos(a), .044 * sin(a), 0), .0035, o, 7), boule((.05 * cos(a), .05 * sin(a), 0), (.006, .006, .006), o, n=8)) for a in (tau * k / 8 for k in range(8))]
    broche(M, f, s=1.25)
@tenue("caneton", "anneau-pirate")
def _(M): o = metal(OR); oreilles(M, lambda s: (anneau(.04, .009, o, at=(0, -.006, -.034), rot=(90, 0, 64), n=32, nn=10), boule((0, -.012, -.085), .013, laque("d9432f", rough=.08), n=10)), cotes=(1,))

# ---------------------------------------------------------------- fabrication
def sans(objs, garde_):
    """Copies de travail avec une seule silhouette, pour la photo."""
    r = []
    for o in objs:
        c = o.copy(); c.data = o.data.copy(); c.modifiers.clear(); bpy.context.scene.collection.objects.link(c); bm = bmesh.new(); bm.from_mesh(c.data); mm = [m.name for m in c.data.materials]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not garde_(mm[f.material_index])], context="FACES"); bm.to_mesh(c.data); bm.free(); r.append(c)
    return [c for c in r if len(c.data.polygons)]
if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 2:]; preuve = os.environ.get("PREUVE"); rate = 0
    ids = [i for x in a for i in ([f"{x}-{n}" for l in TENUES[x].values() for n in l] if x in TENUES else [x.replace(":", "-")])]
    for i in ids:
        t = time.time(); look = next(l for l in FAM if i.startswith(l + "-")); glb = f"{R}/public/models/garde-robe/{i}.glb"
        try:
            fn, k = T[i]; neuf(); M = Modele(look, R); fn(M); objs = M.finir(k.get("taille", 512), k.get("tris", 6000))
            exporter([M.arma, *objs], glb); vue = lambda n: "Assis" not in n if "Assis" not in M.corps else "Debout" not in n
            ph = sans(objs, vue); vignette(ph, f"{R}/public/shop/garde-robe/{i}.webp", vue=(.45, -1, .3))
            if preuve:
                corps = {"Tenue"}; c = sans([M.peau], lambda n: n not in ("Debout", "Pelage") if "Assis" in M.corps else True); vignette(ph + c, f"{preuve}/{i}-a.webp", 300, (.5, -1, .12), 10)
                d = sans(objs, lambda n: "Assis" not in n); c = sans([M.peau], lambda n: n != "Assis"); vignette(d + c, f"{preuve}/{i}-b.webp", 300, (1, -.45, .2), 10)
            print(f"FAIT {i} {sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)} tris {os.path.getsize(glb) // 1024} Ko {time.time() - t:.1f} s", flush=True)
        except Exception: rate += 1; print(f"RATE {i}", traceback.format_exc()[-500:], flush=True)
    sys.exit(1 if rate else 0)
