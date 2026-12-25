"""Les voisins au loin : le hameau de la prairie (vu aussi du salon) et les cabanes de la lagune.
Blender 4.5, depuis la racine : blender -b --factory-startup --python-exit-code 1 -P tools/voisins_blender.py
Sortie : public/models/voisins/{chien,capybara}.glb. Objets : Maisons (matière `relief`), Vitres (allumées la nuit),
Ailes (le moulin, tourne autour de son origine), Barque (origine à la ligne d'eau). Places des fumées et des lueurs : js/voisins.js."""
from math import cos, sin, pi, tau
from pathlib import Path
from random import Random
import json
import sys

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import (BOIS, ENDUIT, LAQUE, TISSU, adoucir, arch, beam, box, faces, finish, grains, lathe,
                            matiere, mesh, oval, palette, panel, penombre, tint, verts)

# Tout ce qui se place dans le pré : x, d (distance vers le fond), angle, rayon à dégager. Lu aussi par paysages_blender.py,
# qui n'y plante ni arbre ni buisson.
HAMEAU = [
    dict(x=.85, d=17.9, a=-.30, l=2.3, p=2.7, h=1.75, toit=1.55, mur="fff4e6", tuile="d9694c", volet="3f7f86", chem=1),
    dict(x=-3.3, d=19.0, a=.42, l=2.1, p=3.0, h=1.6, toit=1.4, mur="f6dccb", tuile="4f7f92", volet="c9553f", chem=-1),
    dict(x=3.6, d=20.4, a=-1.15, l=2.2, p=3.1, h=1.65, toit=1.5, mur="e6eef0", tuile="b9573f", volet="4a7a5a", chem=1),
    dict(x=-7.9, d=18.2, a=.95, l=2.2, p=2.8, h=1.7, toit=1.5, mur="fff4e6", tuile="c9734f", volet="4a6f9a", chem=0),
    dict(x=8.3, d=17.0, a=-.7, l=2.2, p=2.7, h=1.7, toit=1.5, mur="f4d9d0", tuile="55808f", volet="d08a3c", chem=-1),
    # Sur les côtés : seule la caméra d'Espionner, qui regarde de biais, les voit (loin : moins de détails)
    dict(x=-14.2, d=20.6, a=.75, l=2.2, p=2.9, h=1.7, toit=1.5, mur="f6dccb", tuile="4f7f92", volet="c9553f", chem=1, loin=1),
    dict(x=-17.6, d=8.6, a=1.25, l=2.2, p=2.7, h=1.7, toit=1.5, mur="fff4e6", tuile="d9694c", volet="3f7f86", chem=-1, loin=1),
    dict(x=14.6, d=19.6, a=-.8, l=2.2, p=2.9, h=1.7, toit=1.5, mur="fff4e6", tuile="d9694c", volet="4a7a5a", chem=-1, loin=1),
    dict(x=17.8, d=7.8, a=-1.3, l=2.2, p=2.7, h=1.7, toit=1.5, mur="e6eef0", tuile="4f7f92", volet="c9553f", chem=1, loin=1),
]
MOULIN = dict(x=-.9, d=25.2, r=1.7)
CABANES = [
    dict(x=-1.75, d=17.0, a=.28, l=1.9, p=2.1, h=1.45, toit=1.15, mur="ffd9a8", tuile="d1583f", volet="2f8f9a", chem=0),
    dict(x=.95, d=18.0, a=-.32, l=1.8, p=2.0, h=1.4, toit=1.2, mur="4fb0b8", tuile="c98a4f", volet="fff6e6", chem=1),
    dict(x=-4.7, d=20.6, a=.5, l=1.9, p=2.2, h=1.5, toit=1.2, mur="f08f73", tuile="3f8a80", volet="fff6e6", chem=0),
    dict(x=4.1, d=20.4, a=-.45, l=2.0, p=2.2, h=1.5, toit=1.25, mur="fff1dc", tuile="d1583f", volet="3f7f9a", chem=1),
    dict(x=9.9, d=21.4, a=-.6, l=1.9, p=2.2, h=1.5, toit=1.2, mur="cfe3e0", tuile="c9915f", volet="d9694c", chem=0),
    dict(x=-10.3, d=21.6, a=.6, l=1.9, p=2.2, h=1.5, toit=1.2, mur="4fb0b8", tuile="c98a4f", volet="fff6e6", chem=1, loin=1),
    dict(x=-16.2, d=21.2, a=.8, l=1.9, p=2.2, h=1.5, toit=1.2, mur="ffd9a8", tuile="d1583f", volet="2f8f9a", chem=0, loin=1),
    dict(x=15.6, d=21.1, a=-.8, l=1.9, p=2.2, h=1.5, toit=1.2, mur="f08f73", tuile="3f8a80", volet="fff6e6", chem=1, loin=1),
    dict(x=-17.4, d=1.6, a=1.3, l=1.9, p=2.2, h=1.5, toit=1.2, mur="fff1dc", tuile="d1583f", volet="3f7f9a", chem=1, loin=1),
    dict(x=17.6, d=.8, a=-1.35, l=1.9, p=2.2, h=1.5, toit=1.2, mur="4fb0b8", tuile="c98a4f", volet="fff6e6", chem=0, loin=1),
]
PIERRE = ("b9b2ad", "a8a29f", "c9c1b8", "9d9896")


def degage(x, d, marge=0, lagune=False):
    """Vrai si cette place est prise par une maison, un jardin ou le moulin."""
    if lagune:
        return any(((x-m["x"])**2+(d-m["d"])**2)**.5 < 1.6+marge for m in CABANES)
    return any(((x-m["x"])**2+(d-m["d"])**2)**.5 < 1.85+marge for m in HAMEAU) or \
        ((x-MOULIN["x"])**2+(d-MOULIN["d"])**2)**.5 < MOULIN["r"]+marge


pieces, vitres = [], []   # objets finis, à réunir à la fin
marques = {"fumees": [], "lueurs": []}


def monde(m, x, y, z):
    """Un point local (y vers la façade) dans le repère de Three."""
    v = m @ Vector((x, -y, z))
    return [round(v.x, 3), round(v.z, 3), round(-v.y, 3)]


def ferme(nom, m, rayon=0, sol=True, liste=None):
    obj = finish(nom, 0)
    if liste is None:
        adoucir(obj, rayon, 1, 50)
        penombre(obj, .7, .5, sol)
    obj.matrix_world = m
    (pieces if liste is None else liste).append(obj)
    return obj


def sur(cote, demi_l, demi_p, dessin):
    """Dessine sur un mur : la façade (0), à droite (1), à gauche (-1). Le dessin se fait face à nous, mur en y = 0."""
    start = len(verts)
    dessin()
    for i in range(start, len(verts)):
        a, b, c = verts[i]
        verts[i] = (a, b-demi_p, c) if not cote else (cote*(demi_l-b), cote*a, c)


def toit(l, p, h, haut, couleur, rnd, loin=False):
    """Deux pans qui se relèvent au bord, un faîte un peu creusé, des tuiles rondes posées une à une."""
    demi, avant = l/2+.30, p/2+.26
    def z(u, v):
        return h-.10 + (haut+.10)*(1-(1.22*u-.22*u*u)) - .07*(1-(v/avant)**2)*(1-u)
    matiere(BOIS)
    for s in (-1, 1):   # la sous-face, puis la planche de rive
        pts = [(s*demi*u, v, z(u, v)-.02) for u in (0, .25, .5, .75, 1) for v in (-avant, 0, avant)]
        mesh(pts, [(3*i+j, 3*i+j+1, 3*i+j+4, 3*i+j+3) for i in range(4) for j in range(2)], "8a5b3f")
        for v in (-avant, avant):
            for i in range(4):
                a, b = i/4, (i+1)/4
                beam(s*demi*a, z(a, v)-.03, s*demi*b*1.01, z(b, v)-.03, v, .11, .07, "f3e6d6")
    matiere(LAQUE)
    rangs, cols = (5, 7) if loin else (8, max(7, round(2*avant/.25)))
    pas = 2*avant/cols
    for s in (-1, 1):
        for j in range(rangs, 0, -1):
            u0, u1 = max(0, (j-1.25)/rangs), j/rangs+.015
            for k in range(cols+(j % 2)):
                v = -avant+(k+.5-(j % 2)*.5)*pas
                gauche, droite = max(-avant, v-pas*.49), min(avant, v+pas*.49)
                if droite-gauche < pas*.3:
                    continue
                m, w = (gauche+droite)/2, (droite-gauche)/2
                teinte = tint(couleur, rnd.uniform(.86, 1.1))
                bord = [(-1, .74), (0, 1), (1, .74)] if loin else [(-1, .74), (-.62, .94), (0, 1), (.62, .94), (1, .74)]
                pts = [(s*demi*u0, m-w, z(u0, m)+.012), (s*demi*u0, m+w, z(u0, m)+.012)]
                for e, t in reversed(bord):
                    u = u0+(u1-u0)*t
                    pts.append((s*demi*u, m+e*w, z(min(1, u), m)+.075-.02*abs(e)))
                n = len(pts)
                bas = [(a, b, c-.055) for a, b, c in pts[2:]]
                mesh(pts+bas, [tuple(range(n)), *((2+i, 3+i, n+1+i, n+i) for i in range(n-3))], teinte)
                palette[-len(bas):] = [tint(teinte, .72)]*len(bas)
    n = 5 if loin else 9
    for k in range(n):   # le faîte
        v = -avant+(k+.5)*2*avant/n
        oval(0, v, z(0, v)+.045, .095, avant/n*1.12, .075, tint(couleur, .92+.1*(k % 2)), 8)


def disque(x, y, z, r, couleur, n=7):
    mesh([(x, y+.02, z)]+[(x+r*cos(k*tau/n), y, z+r*sin(k*tau/n)) for k in range(n)], [(0, 1+k, 1+(k+1) % n) for k in range(n)], couleur)


def fenetre(x, z, w, h, volet, fleurs, rnd, ronde=False):
    matiere(BOIS)
    if ronde:
        panel([(x+w*.62*cos(i*tau/18), z+w*.62*sin(i*tau/18)) for i in range(18)], .03, .07, "fff6ea")
    else:
        box(x, .03, z, w+.13, .07, h+.13, "fff6ea")
        box(x, .06, z-h/2-.08, w+.24, .15, .055, "f3e6d6")
        if volet:
            for s in (-1, 1):
                a = x+s*(w*.75+.09)
                box(a, .035, z, w*.46, .05, h+.10, volet)
                for k in range(4):
                    box(a, .066, z+(k-1.5)*h*.24, w*.34, .016, .035, tint(volet, .8))
    if fleurs:
        box(x, .13, z-h/2-.13, w+.10, .15, .12, "a5683f")
        matiere(ENDUIT)
        oval(x, .14, z-h/2-.03, w*.54, .08, .07, "68a65a", 7)
        for k in range(4):
            disque(x+(k-1.5)*w*.27, .215, z-h/2+.01+.04*(k % 2), .052, fleurs[k % len(fleurs)])


def croisee(x, z, w, h, ronde=False):
    matiere(BOIS)
    haut = w*1.0 if ronde else h
    box(x, .085, z, .035, .02, haut, "fff6ea")
    box(x, .085, z, w, .02, .035, "fff6ea")


def maison(c, z0, rnd, pilotis=False, nom="maison"):
    l, p, h = c["l"], c["p"], c["h"]
    m = Matrix.Translation((c["x"], c["d"], z0)) @ Matrix.Rotation(c["a"], 4, "Z") @ Matrix.Scale(c.get("e", .84), 4)
    demi = l/2
    matiere(BOIS if pilotis else ENDUIT)
    # Le corps, pignons compris : ils suivent la courbe du toit
    demi_t = demi+.30
    def pente(x):
        u = abs(x)/demi_t
        return h-.10+(c["toit"]+.10)*(1-(1.22*u-.22*u*u))-.06
    haut = [(x*demi, pente(x*demi)) for x in (1, .75, .5, .25, 0, -.25, -.5, -.75, -1)]
    panel([(-demi, .0), (demi, .0), *haut], 0, p, c["mur"])
    if pilotis:   # bardage : des planches
        n = 9
        for k in range(n):
            zz = .12+k*(h-.15)/n
            for y in (p/2,):
                box(0, y+.012, zz, l, .025, .02, tint(c["mur"], .82))
            for s in (-1, 1):
                box(s*(demi+.012), 0, zz, .025, p, .02, tint(c["mur"], .82))
    else:         # soubassement de pierres
        for k in range(0 if c.get("loin") else 18):
            t = rnd.random()
            cote = k % 3
            x, y = (-demi+l*((k//3+.5)/6), p/2) if cote == 0 else ((demi if cote == 1 else -demi), -p/2+p*((k//3+.5)/6))
            oval(x, y, .11+.05*(k % 2), .22+.05*t, .09 if cote == 0 else .22, .15+.04*t, PIERRE[k % 4], 6)
    matiere(BOIS)
    poutre = "9a6645" if not pilotis else "fff6ea"
    for s in (-1, 1):
        for y in (-p/2, p/2):
            box(s*(demi-.02), y, h/2, .12, .12, h, poutre)
    box(0, p/2+.01, h-.02, l+.02, .07, .1, poutre)
    # La porte et ses fenêtres
    cote = -1 if c["chem"] > 0 else 1
    px = cote*l*.22
    fleurs = [("ff7d6b", "fff3dc"), ("ffb03b", "fff3dc"), ("ff8fae", "ffe0a0")][rnd.randrange(3)]
    baies = [(0, -cote*l*.2, h*.53, .42, .54, False), (0, 0, h+c["toit"]*.33, .36, .36, True)]
    for s in (-1, 1):
        baies += [(s, -p*.23, h*.55, .44, .54, False), (s, p*.23, h*.55, .44, .54, False)]
    def facade():
        arch(px, .03, .02, .78, .62, .09, "f3e6d6")
        arch(px, .06, .02, .78, .50, .08, c["volet"])
        for k in (-1, 0, 1):
            box(px+k*.13, .102, .5, .012, .01, .82, tint(c["volet"], .75))
        oval(px+.16, .115, .52, .032, .032, .032, "f2c26b", 8)
        matiere(ENDUIT)
        box(px, .22, .03, .84, .36, .08, "c9c1b8")
    sur(0, demi, p/2, facade)
    for mur, x, z, w, hh, ronde in baies:
        sur(mur, demi, p/2, lambda: fenetre(x, z, w, hh, None if ronde else c["volet"], None if ronde or c.get("loin") else fleurs, rnd, ronde))
        sur(mur, demi, p/2, lambda: croisee(x, z, w, hh, ronde))
    if c["chem"]:
        x, y = c["chem"]*l*.24, -p*.18
        base, sommet = pente(x)-.2, h+c["toit"]+.42
        matiere(ENDUIT)
        box(x, y, (base+sommet)/2, .34, .34, sommet-base, "c98a70" if not pilotis else "d8d2ca")
        box(x, y, sommet, .44, .44, .10, "a8705a" if not pilotis else "b9b2ad")
        lathe(x, y, [(.10, sommet+.04), (.085, sommet+.2), (.10, sommet+.22)], "b9654b", 10)
        marques["fumees"].append(monde(m, x, y, sommet+.24))
    if pilotis:
        matiere(BOIS)
        box(0, .12, -.05, l+.5, p+.9, .1, "b98a62")
        for k in range(12):
            box(0, -p/2-.28+k*(p+.85)/11, .005, l+.5, .015, .015, "8f6646")
        for s in (-1, 1):
            for y in (-p/2-.1, 0, p/2+.4):
                lathe(s*(l/2+.12), y, [(.075, -1.5), (.065, 0)], "8f6646", 8)
            for y in (p/2+.5, p/2+.05):
                box(s*(l/2+.2), y, .2, .05, .05, .42, "f3e6d6")
            box(s*(l/2+.2), p/2+.28, .4, .05, .5, .04, "f3e6d6")
    ferme(nom, m, sol=not pilotis)
    toit(l, p, h, c["toit"], c["tuile"], rnd, bool(c.get("loin")))
    obj = finish(nom+"-toit", 0)
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=.6)
    obj.matrix_world = m
    pieces.append(obj)
    # Les vitres : la couleur des sommets est celle de la nuit (une fenêtre sur quatre dort)
    for i, (mur, x, z, w, hh, ronde) in enumerate(baies):
        dort = mur and rnd.random() < .4
        lueur = "2c3a5c" if dort else rnd.choice(("ffd08a", "ffbf73", "ffdca6"))
        if ronde:
            sur(mur, demi, p/2, lambda: panel([(x+w*.5*cos(k*tau/18), z+w*.5*sin(k*tau/18)) for k in range(18)], .068, .012, lueur))
        else:
            sur(mur, demi, p/2, lambda: box(x, .068, z, w, .012, hh, lueur))
        if not dort and not ronde:
            marques["lueurs"].append(monde(m, x, p/2+.2, z) if not mur else monde(m, mur*(demi+.2), -mur*x if mur else 0, z))
    ferme(nom+"-vitres", m, liste=vitres)


def cloture(points, sol, couleur="f7efe4"):
    """Des piquets un peu de travers, deux lisses."""
    rnd = Random(9)
    matiere(BOIS)
    for (xa, da), (xb, db) in zip(points, points[1:]):
        long = ((xb-xa)**2+(db-da)**2)**.5
        n = max(2, round(long/.26))
        for k in range(n):
            t = k/n
            x, d = xa+(xb-xa)*t, da+(db-da)*t
            h = .46+rnd.uniform(-.03, .03)
            z = sol(x, d)
            panel([(x-.045, z-.08), (x+.045, z-.08), (x+.045+rnd.uniform(-.02, .02), z+h), (x, z+h+.07), (x-.045, z+h)], -d, .04, couleur)
        for zz in (.16, .36):
            za, zb = sol(xa, da)+zz, sol(xb, db)+zz
            pts = [(xa, -da+.03, za-.03), (xb, -db+.03, zb-.03), (xb, -db+.03, zb+.03), (xa, -da+.03, za+.03)]
            mesh(pts+[(a, b+.03, c) for a, b, c in pts], [(4, 5, 6, 7), (7, 6, 2, 3), (0, 1, 5, 4)], tint(couleur, .92))


def linge(xa, xb, d, z, couleurs):
    """Une corde à linge entre deux poteaux : draps et petites chemises."""
    matiere(BOIS)
    for x in (xa, xb):
        box(x, -d, z+.55, .06, .06, 1.25, "9a6645")
    beam(xa, z+1.1, (xa+xb)/2, z+1.03, -d, .016, .016, "f7efe4")
    beam((xa+xb)/2, z+1.03, xb, z+1.1, -d, .016, .016, "f7efe4")
    matiere(ENDUIT)
    n = len(couleurs)
    for i, c in enumerate(couleurs):
        w = (xb-xa)/n*.74
        x0 = xa+(xb-xa)*(i+.13)/n
        haut = (.62, .4, .52)[i % 3]
        pts = [(x0+w*u, -d+.05*sin(5*u+i)*v, z+1.05-haut*v) for v in (0, .5, 1) for u in (0, .25, .5, .75, 1)]
        mesh(pts, [(5*r+k, 5*r+k+1, 5*r+k+6, 5*r+k+5) for r in range(2) for k in range(4)], c)


def moulin(z0):
    m = Matrix.Translation((MOULIN["x"], MOULIN["d"], z0)) @ Matrix.Rotation(-.22, 4, "Z")
    matiere(ENDUIT)
    lathe(0, 0, [(1.02, -.6), (1.0, .0), (.97, .35), (.84, 1.6), (.74, 2.7), (.72, 2.85)], "fff4e6", 28)
    for k in range(22):
        a = tau*k/22
        oval(.99*cos(a), .99*sin(a), .06+.05*(k % 2), .17, .15, .14, PIERRE[k % 4], 8)
    matiere(LAQUE)
    for j in range(7):   # une calotte de bardeaux
        a, b = j/7, (j+1)/7
        lathe(0, 0, [(.90*cos(a*pi/2)+.05, 2.82+.95*sin(a*pi/2)-.05), (.90*cos(b*pi/2)+.01, 2.82+.95*sin(b*pi/2))], tint("4f7f92", .9+.1*(j % 2)), 24)
    matiere(BOIS)
    arch(0, 1.0, .02, .85, .62, .12, "f3e6d6")
    arch(0, 1.03, .02, .85, .5, .12, "c9553f")
    box(0, .92, 1.75, .5, .1, .6, "f3e6d6")
    lathe(0, 0, [(.06, 3.0)]*2, "9a6645", 6)
    box(0, .95, 3.05, .16, .6, .16, "9a6645")
    ferme("moulin", m)
    panel([(-.18, 1.52), (.18, 1.52), (.18, 1.98), (-.18, 1.98)], .985, .012, "ffd08a")
    ferme("moulin-vitres", m, liste=vitres)
    marques["lueurs"].append(monde(m, 0, 1.15, 1.75))
    # Les ailes, dessinées autour de leur axe
    matiere(BOIS)
    for k in range(4):
        start = len(verts)
        box(0, 0, 1.0, .075, .06, 2.0, "9a6645")
        for i in range(7):
            box(.2, 0, .5+i*.235, .40, .035, .03, "b98a62")
        box(.39, 0, 1.2, .03, .035, 1.46, "b98a62")
        matiere(ENDUIT)
        box(.21, -.02, 1.2, .35, .012, 1.40, "fff9ef")
        matiere(BOIS)
        a = k*pi/2
        for i in range(start, len(verts)):
            x, y, z = verts[i]
            verts[i] = (x*cos(a)-z*sin(a), y, x*sin(a)+z*cos(a))
    oval(0, .03, 0, .13, .1, .13, "c9553f", 12)
    ailes = finish("Ailes", 0)
    adoucir(ailes, 0)
    ailes.matrix_world = m @ Matrix.Translation((0, -1.3, 3.05))
    return ailes


def barque():
    """Une barque à voile, proue à droite. Ligne d'eau en z = 0."""
    matiere(BOIS)
    n, rows = 13, []
    for i in range(n):
        t = i/(n-1)
        w = .36*sin(pi*min(1, .10+.86*t))**.7
        leve = .16*(2*t-1)**2+.05*t
        x = -1.0+2.0*t
        rows.append([(x, -w, .26+leve), (x, -w*.72, .02+leve*.7), (x, 0, -.10+leve*.8), (x, w*.72, .02+leve*.7), (x, w, .26+leve)])
    pts = [p for r in rows for p in r]
    mesh(pts, [(5*i+k, 5*i+k+1, 5*i+k+6, 5*i+k+5) for i in range(n-1) for k in range(4)], "d9694c")
    palette[-len(pts):] = [("fff6ea", "d9694c", "a94f3a", "d9694c", "fff6ea")[i % 5] for i in range(len(pts))]
    for x in (-.45, .35):
        box(x, 0, .22, .16, .58, .04, "c98f5b")
    lathe(-.02, 0, [(.032, .0), (.022, 2.05)], "9a6645", 8)
    matiere(ENDUIT)
    for bas, haut, larg, c in ((.45, 1.95, -.82, "fff9ef"), (.5, 1.75, .66, "f2b53c")):
        pts, m = [], 7
        for j in range(m):
            v = j/(m-1)
            for i in range(5):
                u = i/4
                pts.append((larg*u*(1-v)**.9+(.03 if larg > 0 else -.03), .20*sin(pi*u)*(1-v)+.03, bas+(haut-bas)*v))
        mesh(pts, [(5*j+i, 5*j+i+1, 5*j+i+6, 5*j+i+5) for j in range(m-1) for i in range(4)], c)
    obj = finish("Barque", 0)
    adoucir(obj, 0)
    return obj


def ponton(points):
    matiere(BOIS)
    for (xa, da), (xb, db) in zip(points, points[1:]):
        long = ((xb-xa)**2+(db-da)**2)**.5
        ux, ud = (xb-xa)/long, (db-da)/long
        n = round(long/.17)
        for k in range(n):
            x, d = xa+(xb-xa)*(k+.5)/n, da+(db-da)*(k+.5)/n
            c = ("b98a62", "c79a70", "a97a55")[k % 3]
            p = [(x+s*ux*.075-t*ud*.33, -(d+s*ud*.075+t*ux*.33)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            mesh([(a, b, z) for z in (.40, .45) for a, b in p], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], c)
            if k % 5 == 0:
                for t in (-1, 1):
                    lathe(x-t*ud*.31, -(d+t*ux*.31), [(.05, -1.2), (.045, .62)], "8f6646", 7)


def reunit(objets, nom):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objets:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objets[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = nom
    obj.data.color_attributes.active_color = obj.data.color_attributes["Pigment"]
    objets.clear()
    return obj


def hameau():
    from paysages_blender import meadow_height
    rnd = Random(77)
    for i, c in enumerate(HAMEAU):
        maison(c, meadow_height(c["x"], c["d"])-.04, rnd, nom=f"maison{i}")
    cloture([(-.95, 15.35), (.3, 15.1), (1.9, 15.35), (2.5, 16.2)], meadow_height)
    cloture([(-5.3, 17.2), (-4.4, 16.5), (-3.2, 16.6)], meadow_height)
    cloture([(4.0, 17.3), (5.3, 17.7), (6.0, 18.8)], meadow_height)
    linge(-6.6, -5.0, 19.2, meadow_height(-5.8, 19.2), ("fff9ef", "f2a48f", "8fc3cc"))
    linge(2.35, 3.95, 16.7, meadow_height(3.1, 16.7), ("fff9ef", "8fc3cc", "f2c26b"))
    ferme("jardins", Matrix(), 0, False)
    return [moulin(colline(MOULIN["x"], MOULIN["d"])-.1), cotes(False)]


def colline(x, d):
    """La première chaîne de paysages_blender.py (`hills`, j = 0)."""
    u = (d-22-1.15*sin(x*.31))/15
    peaks = 1.47+.42*cos(.63*x)+.21*sin(1.34*x)+.12*sin(x*2.9)+min(1, abs((x+2)/12))*(1.9+.68*sin(x*.85))
    return -.36+peaks*sin(pi*max(0, min(1, u)))**1.37


def rive_du_fond(x, d):
    j = (d-18.5-.53*sin(x*.85))/.86
    return -.23+.66*max(0, sin(pi*max(0, min(10, j))/10))**.65*(1+.28*cos(.67*x))


def cabanes():
    rnd = Random(31)
    for i, c in enumerate(CABANES):
        maison(c, .5 if 6 < c["d"] < 19 else .32 if c["d"] < 6 else rive_du_fond(c["x"], c["d"])+.3, rnd, True, f"cabane{i}")
    ponton([(-1.35, 15.35), (-.55, 17.0), (-.15, 19.6)])
    ponton([(-.5, 17.3), (.15, 17.0)])
    ferme("pontons", Matrix(), 0, False)
    return [barque(), cotes(True)]


def cotes(lagune):
    """Le paysage se referme sur les côtés : des collines, des arbres, des buissons. La caméra d'Espionner (js/cameras.js)
    y regarde de biais ; sans eux, on voyait la fin du terrain. Même matière que les feuillages de paysages_blender.py."""
    import paysages_blender as pays
    rnd = Random(58)
    pied, haut = ("e6cfb4", "a9bf8c") if lagune else ("86ad58", "8fb668")
    def bord(d):   # où commence la colline
        return 24.5+1.5*sin(d*.31+1)+.8*sin(d*.77)
    for s in (-1, 1):
        for j in (1, 0):
            rows = []
            for t in range(9):
                u, row = t/8, []
                for i in range(-20, 47):
                    d = i*.92
                    x = bord(d)-24.5+24+j*10+16*u+1.1*sin(d*.31+j)
                    pics = 2.7+3.1*j+(.75+.35*j)*cos(.33*d+j+s)+.4*sin(.74*d+2*s)+.12*sin(1.9*d+j)
                    pics *= 1-pays.doux(24, 41, d)   # elle s'éteint derrière la chaîne du fond : pas de bord coupé
                    base, tip = (("5e9886", "9fbe9c"), ("8ab3ae", "bdd4c5"))[j]
                    c = pays.blend(base, tip, .15+.7*sin(pi*u)+.1*sin(d*.82))
                    if not j:
                        c = pays.blend(pays.blend(pied, haut, u*7), c, (u-.06)*4.2)
                    row.append((s*x, d, -.36+pics*sin(pi*u)**1.37, c))
                rows.append(row)
            pays.surface(rows)
    def pose(dessin, d, h=0):
        """Dessiné à d = 16 (la lumière des feuilles y est réglée), puis amené à sa place."""
        start = len(verts)
        dessin()
        for i in range(start, len(verts)):
            a, b, c = verts[i]
            verts[i] = (a, b+d-16, c+h)
    sol = (lambda x, d: 0) if lagune else pays.meadow_height
    for s in (-1, 1):
        n = 0
        while n < 20:   # des arbres clairsemés, jamais en rangée
            x, d = s*rnd.uniform(12.2, 23.5), rnd.uniform(-11, 15.5)
            if degage(x, d, 1.1, lagune) or (lagune and 5 < d) or (abs(x) < 16 and d < -1):
                if not lagune or d <= 5:
                    continue
                n += 1
                continue
            n += 1
            if lagune:
                taille, penche = rnd.uniform(1.5, 2.9), rnd.uniform(-.7, .7)
                pose(lambda: pays.palm(x, 16, -.1, taille, penche), d)
            else:
                taille = rnd.uniform(1.9, 3.3)
                pose(lambda: pays.tree(rnd, x, 16, taille), d, sol(x, d)-pays.meadow_height(x, 16))
        for k in range(46):   # des buissons, serrés au pied de la colline pour fondre un sol dans l'autre
            serre = k < 30
            d = -15+k*1.35 if serre else rnd.uniform(-4, 15)
            x = s*(bord(d)+rnd.uniform(.2, 2.2) if serre else rnd.uniform(11.5, 22))
            if degage(x, d, .3, lagune) or (lagune and not serre and d > 5):
                continue
            g = rnd.uniform(.5, .85) if serre else rnd.uniform(.16, .4)
            ton = rnd.choice(("acc480", "a9c59e", "c0d795"))
            h = sol(x, d) if abs(x) < 24 else .1
            for i in range(3):
                pose(lambda: pays.spray(x, 16, -.06, g*3.6, g*2, i*1.05, g*.86, 2 if lagune and not serre else 1, ton), d, h)
            if lagune and k % 3 == 0:   # quelques rochers
                r = rnd.uniform(.25, .6)
                pays.mound(x-s*.9, d+.4, .08, r, r*.8, r*.7, "a08d8a", "ecdccf", 10)
        if not lagune:
            for k in range(90):   # et des fleurs dans l'herbe
                x, d, g = s*rnd.uniform(10.5, 22), rnd.uniform(-5, 14), rnd.uniform(.12, .28)
                if not degage(x, d, .2):
                    pose(lambda: pays.spray(x, 16, -.02, g*3.8, g*1.6, k*1.3, g*.55, 3), d, sol(x, d))
    obj = finish("Cotes", 0)
    uv = obj.data.uv_layers.new(name="Feuillage")
    for loop in obj.data.loops:
        uv.data[loop.index].uv = pays.foliage_uv.get(loop.vertex_index, (0, 0))
    obj.data.shade_smooth()
    obj.data.normals_split_custom_set_from_vertices([pays.foliage_normal.get(v.index, v.normal) for v in obj.data.vertices])
    pays.foliage_uv.clear(); pays.foliage_normal.clear()
    return obj


def build():
    sortie = ROOT / "public" / "models" / "voisins"
    sortie.mkdir(exist_ok=True)
    places = {}
    for lieu, dessin in (("chien", hameau), ("capybara", cabanes)):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version = 0
        pieces.clear(); vitres.clear()
        marques.update(fumees=[], lueurs=[])
        a_part = dessin()
        objets = [reunit(pieces, "Maisons"), reunit(vitres, "Vitres"), *a_part]
        total = 0
        for o in objets:
            o.data.calc_loop_triangles()
            print(lieu, o.name, len(o.data.loop_triangles), "triangles", flush=True)
            total += len(o.data.loop_triangles)
        assert total <= 76_000, total
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.export_scene.gltf(filepath=str(sortie / (lieu+".glb")), use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_materials="NONE",
                                  export_active_vertex_color_when_no_material=True, export_animations=False)
        places[lieu] = dict(marques)
        bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / f"voisins-{lieu}.blend"), compress=True)
    lignes = ["// Écrit par tools/voisins_blender.py : les cheminées qui fument et les fenêtres allumées, en mètres (x, y, z)."]
    lignes.append("export const PLACES = " + json.dumps(places) + ";\n")
    (ROOT / "js" / "voisins-places.js").write_text("\n".join(lignes), encoding="utf-8")


if __name__ == "__main__":
    build()
