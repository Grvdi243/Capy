"""La kermesse du tir à la corde : le décor, rendu en couches.
blender -b --factory-startup --python-exit-code 1 -P tools/kermesse/decor.py -- <dossier> [échelle] [échantillons] [couches,séparées]"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from atelier import *

arg = sys.argv[sys.argv.index("--")+1:]; OUT = Path(arg[0]); ECH = float(arg[1]) if len(arg) > 1 else .25; SPP = int(arg[2]) if len(arg) > 2 else 24
COUCHES = arg[3].split(",") if len(arg) > 3 else ["fond", "barriere", "guirlandes"]
bpy.ops.wm.read_factory_settings(use_empty=True); scene = studio(ECH, SPP); R = Random(7)
CREME, TOMATE, MOUTARDE, BLEU, FORET = "fff3dc", "dc4a30", "f5b432", "2f7fa8", "1f8a63"


# ---------- Le ciel et les nuages ----------
def ciel():
    n = Noeuds("ciel"); e = n.n("Emission"); c = n.n("TexCoord"); s = n.n("SeparateXYZ"); n.lie(c.outputs["Generated"], s.inputs[0])
    n.lie(n.rampe(s.outputs[2], (0, "e8f8fb"), (.3, "a9e0f5"), (.62, "5dbdec"), (1, "2f9ade")), e.inputs[0]); n.lie(e.outputs[0], n.t.nodes["Material Output"].inputs[0])
    o = surf("ciel", lambda u, v: ((u-.5)*150, 95, -12+v*56), 4, 4, n.m); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    blanc = une("nuage", lambda n: n.fin("ffffff", 1, n.grain(1.3, 5), .5, Subsurface_Weight=.7, Subsurface_Scale=1.5, Emission_Color=(.75, .87, 1, 1), Emission_Strength=.3))
    for x, y, z, t, g in ((-13, 78, 20, 1.5, 3), (9, 84, 25, 1.9, 5), (24, 80, 17, 1.4, 8), (-29, 82, 24, 1.7, 2), (1, 88, 13.5, 1.05, 9)):
        r = Random(g); boules = [((k*1.25+r.uniform(-.3, .3), r.uniform(-.5, .5), r.uniform(-.1, .35)+1.05*(1-abs(k)/3.4)), [(1.6-.27*abs(k))*r.uniform(.85, 1.15)]*3, "ffffff") for k in range(-3, 4)] + [((r.uniform(-2, 2), 0, r.uniform(1, 2)), [r.uniform(.6, 1.05)]*3, "ffffff") for _ in range(5)]
        o = bete("nuage", boules, blanc, .16, 4); d = o.modifiers.new("d", "DISPLACE"); q = bpy.data.textures.new("q", "CLOUDS"); q.noise_scale = .8; d.texture = q; d.strength = .5; o.location = (x, y, z); o.scale = (t, t, t*.8); o.visible_shadow = False


# ---------- Les arbres ----------
feuille = une("feuille", lambda n: n.fin(n.attribut("teinte"), .5, Subsurface_Weight=.35, Subsurface_Scale=.08))
def arbres():
    ecorce, modeles = bois("a5764f", "5b3b26"), []
    for g, vert in ((1, ("2f8446", "9bd460")), (2, ("3a8a3a", "b6dc62")), (3, ("23775a", "7cc873"))):
        r = Random(g); boules = [((0, 0, 3.1), 1.15), ((-.95, .1, 2.6), .85), ((.95, -.1, 2.7), .9), ((.25, -.5, 2.35), .8), ((-.4, .3, 3.75), .8), ((.5, .2, 3.7), .7)]
        boules = [((x+r.uniform(-.2, .2), y, z+r.uniform(-.15, .15)), k*r.uniform(.9, 1.1)) for (x, y, z), k in boules]
        modeles.append((feuillage(f"houppier{g}", boules, 11000, .118, feuille, g, vert), bete(f"dedans{g}", [(c, [k*.82]*3, vert[0]) for c, k in boules], teinte(.9), .1, 3),
            tige(f"tronc{g}", [(0, 0, -.1), (.05, 0, .6), (-.06, 0, 1.4), (.02, 0, 2.6)], [.34, .2, .17, .1], ecorce), tige(f"branche{g}", [(0, 0, 1.3), (.35, 0, 1.8), (.7, 0, 2.5)], [.1, .08, .05], ecorce)))
    for k, (x, y, e, t) in enumerate([(-6.6, 11, 1.5, 0), (.35, 13.5, 1.35, 1), (7.3, 10.5, 1.45, 2), (-3.4, 17, 1.5, 3), (8.6, 17, 1.7, 4), (-10, 16, 1.8, 5), (12, 20, 2, 1), (-14, 22, 2, 2), (2.3, 24, 1.5, 1.7), (-7.2, 25, 1.7, .6)]):
        for p in modeles[k % 3]: copie(p, (x, y, 0), e, t)
    for m in modeles:
        for p in m: p.location = (0, -200, 0)
    # Buissons au pied des stands, bois sur les collines
    for k in range(24): copie(modeles[k % 3][0], (R.uniform(-13, 13), R.uniform(11, 21), -1.25), R.uniform(.45, .75), R.uniform(0, 6))
    return modeles


def colline(x, y): return max(0, y-24)*.055+3.4*max(0, min(1, (y-28)/24))*(1+.55*sin(x*.085+1.1)+.35*sin(x*.19+y*.05))*.9
def lointain(modeles):
    n = Noeuds("pre_loin"); g = n.grain(.35, 6); m = n.fin(n.melange(n.attribut("teinte", "Fac"), n.rampe(g, (.35, "6fbf55"), (.65, "a4d86c")), n.rampe(g, (.3, "a8d6b4"), (.7, "c4e5c4"))), .95)
    o = surf("collines", lambda u, v: ((u-.5)*110, 20+v*58, colline((u-.5)*110, 20+v*58)-.03), 160, 90, m); colore(o, lambda p, _: [min(1, max(0, (p.y-26)/34))]*3)
    for k in range(230):
        x, y = R.uniform(-42, 42), R.uniform(27, 62)
        if bruit(x*.09, y*.09, 3) > -.02: copie(modeles[k % 3][0], (x, y, colline(x, y)-1.2*.7), R.uniform(.55, .9), R.uniform(0, 6))
    # Le village au loin
    tuile, mur = une("tuile", lambda n: n.fin(n.rampe(n.grain(9, 3), (.3, "b9553c"), (.7, "e08a5c")), .8, n.grain(26, 2), .6)), une("crepi", lambda n: n.fin(n.rampe(n.grain(3), (.3, "efe2cc"), (.7, "fff8ea")), .9, n.grain(20), .3))
    for x, y, l, h, t in ((-9.4, 35, 2.2, 1.7, .2), (-6.6, 37, 2, 2, -.3), (-11.9, 38, 2.3, 1.8, .5), (-4.2, 36, 1.7, 1.4, .1), (-7.9, 40, 1.3, 2.9, 0)):
        z = colline(x, y)-.3; bloc("maison", (x, y, z+h/2), (l, l*.8, h), mur, (0, 0, t), .08, .02, x); p = 1.9 if l < 1.5 else 1.15
        o = surf("toit", lambda u, v: tuple(Vector(((1-v)*l*.68*(1+.06*sin(v*9))*(cos(tau*u+pi/4) if l < 1.5 else max(-1, min(1, 1.5*cos(tau*u+pi/4)))), (1-v)*l*.62*(sin(tau*u+pi/4) if l < 1.5 else max(-1, min(1, 1.5*sin(tau*u+pi/4)))), v**.9*p))), 32, 8, tuile, True); o.location = (x, y, z+h); o.rotation_euler.z = t
        for k in (-.45, .45): bloc("fenetre", (x+k*l*.55*cos(t)+sin(t)*l*.41, y-l*.41*cos(t)+k*l*.55*sin(t), z+h*.55), (.26, .06, .42), uni("47667a", .2), (0, 0, t), .02)


def brin(pied=.42):                                     # l'herbe : sombre au pied, claire à la pointe
    if f"brin{pied}" in bpy.data.materials: return bpy.data.materials[f"brin{pied}"]
    n = Noeuds(f"brin{pied}"); i = n.n("HairInfo"); c = n.rampe(n.grain(.9, 4), (.3, "4d9a3a"), (.5, "74bd48"), (.72, "a2d95c")); b = n.n("Math", operation="MULTIPLY_ADD"); b.inputs[1].default_value = 1.17-pied; b.inputs[2].default_value = pied; n.lie(i.outputs["Intercept"], b.inputs[0])
    return n.fin(n.melange(1.0, c, b.outputs[0], "MULTIPLY"), .55)


def touffes(zones, haut, n):
    """Herbe haute par endroits : (x, y, largeur, profondeur)."""
    rien = une("rien", lambda n: n.fin("ffffff", Alpha=0))      # la bande qui les porte ne se voit pas
    for k, (x, y, l, p) in enumerate(zones):
        o = surf("touffe", lambda u, v: (x+l*(u-.5)*(1-.25*abs(2*v-1)), y+p*(v-.5), -.03), 24, 4, rien)
        if o.data.polygons[0].normal.z < 0: o.data.flip_normals()   # les brins poussent du côté de la normale
        poils(o, brin(.86), int(n*l), haut, 7, .0095, .002, .06, graine=k+5)


# ---------- Le sol : pelouse, terre battue, fosse de boue ----------
def fosse(x, y):                                      # 1 au bord de la fosse, plus petit dedans
    a = np.arctan2(y+.15, x); return np.hypot(x/1.12, (y+.15)/.86)/(1+.07*np.sin(3*a+1)+.045*np.sin(7*a)+.03*np.sin(11*a+2))
def terre(x, y): return min(1, max(0, 1.35-np.hypot(x/4.6, (y+.1)/1.35)+.28*bruit(x*1.1, y*1.6, 0)+.12*bruit(x*4, y*5, 1)))*1.0
def sol(leger):
    n = Noeuds("sol"); g, f = n.grain(1.1, 8), n.grain(22, 6); t = n.rampe(g, (.3, "b07c4e"), (.55, "cf9c68"), (.75, "dcb283")); v = n.rampe(g, (.3, "3f8a35"), (.7, "68b244"))
    s = n.n("SeparateColor"); n.lie(n.attribut("teinte"), s.inputs[0]); h = n.melange(s.outputs[1], n.melange(s.outputs[0], v, t), "7b4d2d"); m = n.fin(h, .92, f, .7)
    def f(u, v):
        x, y = (u-.5)*30, -8+v*34; d = fosse(x, y); return x, y, .05*np.exp(-((d-1.08)/.1)**2)-(.09 if d < .98 else 0)+.012*bruit(x*2, y*2, 5)
    o = surf("sol", f, 420, 400, m); colore(o, lambda p, _: (terre(p.x, p.y)**.8, float(np.exp(-((fosse(p.x, p.y)-1.05)/.16)**2)), 0))
    vg = o.vertex_groups.new(name="herbe")
    for q in o.data.vertices:
        x, y, _ = q.co; w = max(0, 1-1.7*terre(x, y))*(1 if fosse(x, y) > 1.2 else 0)*(1 if abs(x) < 2.3+.5*(y+13)*.9 else 0)*(1 if y < 1 else .8 if y < 5 else .35)
        vg.add([q.index], w, "REPLACE")
    poils(o, brin(), 26000 if leger else 60000, .17, 7, .0085, .002, .035, "herbe")
    # La boue : épaisse, brillante, avec des plis
    n = Noeuds("boue"); g = n.grain(2.6, 6, None, 1.5); r = n.rampe(g, (.3, "5a3119"), (.55, "86512c"), (.75, "a56a3d"))
    n.fin(r, .5, n.grain(4.2, 5, None, 2.2), 1, Specular_IOR_Level=.35, Coat_Weight=.12, Coat_Roughness=.1)
    def b(u, v): a, k = tau*u, max(.001, v)*1.0; q = 1+.07*sin(3*a+1)+.045*sin(7*a)+.03*sin(11*a+2); x, y = 1.12*k*q*cos(a), .86*k*q*sin(a)-.15; return x, y, .02+.045*bruit(x*3.2, y*4.5, 2)+.03*np.exp(-((k-.93)/.07)**2)
    surf("boue", b, 96, 30, n.m, True)
    for _ in range(46):                                # mottes et cailloux
        a, k = R.uniform(0, tau), R.uniform(1.12, 1.9); t = R.uniform(.018, .055); o = bete("motte", [((0, 0, 0), (t, t*.9, t*.7), "8a5a36"), ((t*.6, 0, 0), (t*.6, t*.6, t*.5), "8a5a36")], une("motte", lambda n: n.fin(n.rampe(n.grain(30), (.3, "6f4427"), (.7, "a87448")), .85)), t*.18, 1); o.location = (1.12*k*cos(a), .86*k*sin(a)-.15, t*.3)


def marguerites(n, zone, e=1):
    jaune = uni("f8b81f", .7); petale = une("petale", lambda n: n.fin("fffaf2", .6, Subsurface_Weight=.3, Subsurface_Scale=.03)); coeurs = []
    for t, c in ((1, petale), (.8, une("petale2", lambda n: n.fin("ff8fa3", .6, Subsurface_Weight=.3, Subsurface_Scale=.03))), (.85, une("petale3", lambda n: n.fin("ffd34d", .6, Subsurface_Weight=.3, Subsurface_Scale=.03)))):
        b = bmesh.new()
        for k in range(11):
            a = k*tau/11; q = [b.verts.new((r*cos(a+d), r*sin(a+d), z)) for r, d, z in ((.012, 0, .01), (.035, -.24, .018), (.06, -.17, .012), (.066, 0, .006), (.06, .17, .012), (.035, .24, .018))]; b.faces.new(q)
        d = bpy.data.meshes.new("fleur"); b.to_mesh(d); b.free(); d.materials.append(c); f = pose("fleur", d); f.location = (0, -200, 0); g = bete("coeur", [((0, 0, .018), (.02, .02, .013), "ffffff")], jaune, .003, 1); g.location = (0, -200, 0); coeurs.append((f, g))
    for _ in range(n):
        x, y = zone()
        if terre(x, y) > .25: continue
        i = (R.uniform(.35, .9), R.uniform(-.3, .3)); k = R.uniform(.8, 1.35)*e; h = R.uniform(.13, .2)*e
        for p in coeurs[0 if R.random() < .7 else R.choice((1, 2))]: copie(p, (x, y, h), k, 0, i)


# ---------- La fête ----------
def chapiteau(x, y, r, bas, haut, a, b, n=12):
    """Toile tendue entre ses mâts : elle se creuse entre les côtes, retombe en festons, les murs font des plis."""
    creux = lambda u: abs(sin(pi*u*n))**.8
    def toit(u, v): c = creux(u); k = (1-v)**1.0; q = r*(k*(1-.05*c)+.02); return x+q*cos(tau*u), y+q*sin(tau*u), bas+(haut-bas)*(v**1.55)-.11*c*k
    def feston(u, v): c = creux(u*2); q = r*(1.0-.045*creux(u))+.03+.02*sin(u*tau*n*4)*v; return x+q*cos(tau*u), y+q*sin(tau*u), bas-.11*creux(u)+.03-v*(.16+.17*c)
    def mur(u, v): q = r*(.93+.022*sin(u*tau*n*5)*(1-.5*v)); return x+q*cos(tau*u), y+q*sin(tau*u), v*(bas-.05)
    surf("toit", toit, n*14, 26, toile(a, b, n/2*2/2), True, .015); surf("mur", mur, n*20, 12, toile(a, b, n/2*2/2), True); surf("feston", feston, n*24, 6, toile(MOUTARDE), True, .012)
    tige("galon", [(x+(r+.045)*cos(tau*k/72), y+(r+.045)*sin(tau*k/72), bas+.03-.11*creux(k/72)) for k in range(72)], .028, uni("c98f2a", .5), True)
    for k in range(n): t = tau*k/n; tige("cote", [(x+r*q*cos(t), y+r*q*sin(t), bas+(haut-bas)*((1-q)**1.55)+.02) for q in (1, .75, .5, .25, .05)], .016, uni("c98f2a", .5))
    tour("bouton", x, y, [(.02, haut-.05), (.16, haut), (.1, haut+.1), (.05, haut+.16), (.1, haut+.24), (.1, haut+.33), (.02, haut+.4)], uni("e0a52c", .3, Metallic=.6))
    fanion(x, y, haut+.38, TOMATE)


def fanion(x, y, z, c, s=1):
    tige("hampe", [(x, y, z), (x, y, z+.75)], .018, bois()); surf("fanion", lambda u, v: (x+s*u*.75, y+.07*sin(u*7)*u, z+.72-.1*u-.36*v*(1-u*.72)+.03*sin(u*8)), 24, 8, toile(c), epais=.008)


def stand(x, y, a, b, l=3.1, p=1.5, bas=2.15, garnir=None):
    """Baraque de foire : poteaux tournés, auvent rayé qui pend, comptoir, enseigne peinte."""
    b1 = bois("d29a63", "8a5833")
    for i in (-1, 1):
        for j in (-1, 1): tour("poteau", x+i*l*.46, y+j*p*.42, [(.07, 0), (.075, .5), (.055, .6), (.055, 1.5), (.085, 1.6), (.05, 1.7), (.055, bas+.35)], peint(CREME))
    def auvent(u, v): k = abs(sin(pi*u*7)); return x+(u-.5)*l*1.12, y+p*.55-v*p*1.35, bas+.85-.72*v**1.35-.05*k*v
    def bord(u, v): k = abs(sin(pi*u*14))**.8; return x+(u-.5)*l*1.12, y+p*.55-p*1.35-.03-.015*sin(u*60)*v, bas+.13-.05*abs(sin(pi*u*7))+.02-v*(.12+.17*k)
    surf("auvent", auvent, 126, 18, toile(a, b, 7), epais=.018); surf("bord", bord, 140, 6, toile(b, a, 7), epais=.012)
    surf("fond_stand", lambda u, v: (x+(u-.5)*l*.95, y+p*.42+.04*sin(u*50), .1+v*(bas+.4)), 90, 8, toile(tuple_hex(a, .72)))
    bloc("comptoir", (x, y-p*.42, 1.0), (l*1.02, .5, .08), b1, (0, 0, 0), .03); surf("jupe", lambda u, v: (x+(u-.5)*l, y-p*.42-.24-.03*sin(u*70)*(1-v*.6), v*.97), 160, 8, toile(b, a, 7))
    if garnir: garnir(x, y, l, p, bas)


def peluches(x, y, l, p, bas):                          # les lots, suspendus et sur l'étagère
    for k in range(7):
        c = (TOMATE, MOUTARDE, "7cc4e8", "f29ab0", "8fcf9a", "c9a4e0", "f0a15c")[k]; z = bas-.12-.12*(k % 2); o = bete("ours", [((0, 0, 0), (.13, .1, .15), c), ((0, -.02, .2), (.12, .1, .11), c), ((-.09, 0, .3), (.05, .035, .05), c), ((.09, 0, .3), (.05, .035, .05), c), ((0, -.1, .17), (.05, .05, .04), CREME), ((-.12, -.03, .05), (.05, .05, .09), c), ((.12, -.03, .05), (.05, .05, .09), c), ((-.07, -.07, -.13), (.055, .07, .055), c), ((.07, -.07, -.13), (.055, .07, .055), c)], teinte(.95, Sheen_Weight=.6), .014, 3)
        o.location = (x+(k-3)*l*.135, y-p*.5, z-.3); o.scale = [.95]*3; tige("fil", [(o.location.x, o.location.y, z), (o.location.x, o.location.y, bas+.2)], .006, uni("8a5833"))
        for s in (-1, 1): e = bete("oeil", [((0, 0, 0), (.016, .012, .018), "ffffff")], uni("1a1420", .1), .003, 0); e.location = (o.location.x+s*.045, o.location.y-.115, o.location.z+.21)


def grande_roue(x, y, z, r):
    fer, or_ = peint("e85a3c", .35), peint(CREME, .35); n = 12
    for d in (-.35, .35):
        for q, e in ((r, .07), (r*.86, .04), (r*.32, .05)): tige("cercle", [(x+q*cos(tau*k/64), y+d, z+q*sin(tau*k/64)) for k in range(64)], e, fer if q == r else or_, True)
        for k in range(n): t = tau*k/n; tige("rayon", [(x, y+d, z), (x+r*cos(t), y+d, z+r*sin(t))], .032, or_); u = t+tau/n; tige("croix", [(x+r*.86*cos(t), y+d, z+r*.86*sin(t)), (x+r*cos(u), y+d, z+r*sin(u))], .018, or_)
        for s in (-1, 1): tige("pied", [(x, y+d*1.6, z), (x+s*r*.62, y+d*2.6, 0)], .1, peint(BLEU, .4))
        o = tour("moyeu", 0, 0, [(.01, 0), (.34, .02), (.4, .08), (.2, .16), (.01, .2)], peint(MOUTARDE, .3)); o.rotation_euler = (pi/2 if d < 0 else -pi/2, 0, 0); o.location = (x, y+d, z)
    for k in range(n):
        t = tau*k/n+.05; a, h = x+r*cos(t), z+r*sin(t); c = (TOMATE, MOUTARDE, BLEU, FORET)[k % 4]; tige("axe", [(a, y-.4, h), (a, y+.4, h)], .035, or_)
        tour("nacelle", a, y, [(.05, h-1.0), (.3, h-.98), (.43, h-.84), (.46, h-.6), (.49, h-.56), (.44, h-.55)], peint(c, .3), 28); surf("dais", lambda u, v: (a+.56*(1-v)*cos(tau*u), y+.56*(1-v)*sin(tau*u), h-.16+.26*v**1.3-.04*abs(sin(8*pi*u))*(1-v)), 64, 8, toile(c, CREME, 8), True)
        for s in range(4): u = tau*s/4+.4; tige("montant", [(a+.42*cos(u), y+.42*sin(u), h-.58), (a+.42*cos(u), y+.42*sin(u), h-.13)], .014, or_)


def montgolfiere(x, y, z, r):
    n = 16; k = lambda v: (sin(pi*min(1, .1+.9*v)**.78))**.72 if v < 1 else 0
    surf("ballon", lambda u, v: (x+r*k(v)*(1-.035*(1-abs(sin(pi*u*n))))*cos(tau*u), y+r*k(v)*(1-.035*(1-abs(sin(pi*u*n))))*sin(tau*u), z-r*1.15+2.25*r*v), n*10, 48, une("ballon", lambda n_: ballon(n_, n)), True)
    b = bois("c99355", "7d4d2c", 0); tour("nacelle", x, y, [(.01, z-r*1.95), (.2*r, z-r*1.95), (.24*r, z-r*1.62), (.26*r, z-r*1.6)], b, 24, .03)
    for i in range(6): t = tau*i/6; tige("corde", [(x+.22*r*cos(t), y+.22*r*sin(t), z-r*1.62), (x+.36*r*cos(t), y+.36*r*sin(t), z-r*1.1)], .012*r, uni("6b4a2f"))


def ballon(n, cotes):
    s = n.n("SeparateXYZ"); n.lie(n.n("UVMap").outputs[0], s.inputs[0]); m = n.n("Math", operation="MULTIPLY"); m.inputs[1].default_value = cotes/2; n.lie(s.outputs[0], m.inputs[0]); f = n.n("Math", operation="FRACT"); n.lie(m.outputs[0], f.inputs[0]); g = n.n("Math", operation="GREATER_THAN"); g.inputs[1].default_value = .5; n.lie(f.outputs[0], g.inputs[0])
    c = n.melange(g.outputs[0], TOMATE, CREME); r = n.rampe(s.outputs[1], (0, "ffffff"), (.36, "ffffff"), (.361, "000000"), (.5, "000000"), (.501, "ffffff")); b = n.melange(g.outputs[0], MOUTARDE, BLEU)
    return n.fin(n.melange(r, b, c), .6, n.grain(60, 2), .1, Subsurface_Weight=.2, Subsurface_Scale=.3, Sheen_Weight=.2)


def ballons(x, y, z, n, g):                             # grappe de ballons de baudruche
    r = Random(g)
    for k in range(n):
        c = (TOMATE, MOUTARDE, "4fb3ea", "57c98e", "f288a8")[k % 5]; a, b, h = x+r.uniform(-.42, .42), y+r.uniform(-.2, .2), z+r.uniform(-.35, .45)
        tour("baudruche", a, b, [(.006, h-.31), (.03, h-.29), (.014, h-.265), (.09, h-.2), (.19, h-.05), (.215, h+.08), (.17, h+.2), (.08, h+.265), (.004, h+.28)], uni(c, .16, Subsurface_Weight=.35, Subsurface_Scale=.12, Coat_Weight=.6), 28)
        tige("ficelle", [(a, b, h-.3), ((a+x)/2+.03, (b+y)/2, h-.8), (x, y, z-1.7)], .004, uni("f4ead8"))


def gradins():
    for k in range(3): b = bois("c98f5a", "80522f", 0); bloc("gradin", (0, 3.25+k*.72, .16+.3*k), (11.6, .5, .09), b, rond=.02, graine=k); [bloc("jambe", (x, 3.25+k*.72, .06+.15*k), (.1, .4, .12+.3*k), b, rond=.02) for x in range(-5, 6)]


def barriere():
    blanc = une("chaux", lambda n: (lambda g: n.fin(n.rampe(g, (.3, "b98a5e"), (.37, "f3ead9"), (.7, "fffaf0")), .7, g, .5))(n.grain(1.5, 9, (7, 7, .8), 1)))
    couche = une("chaux2", lambda n: (lambda g: n.fin(n.rampe(g, (.3, "b98a5e"), (.36, "f3ead9"), (.7, "fffaf0")), .7, g, .5))(n.grain(1.5, 9, (.8, 7, 7), 1)))
    for z in (.3, .64): [bloc("lisse", (x, 2.36, z+R.uniform(-.01, .01)), (2.06, .055, .1), couche, (0, R.uniform(-.008, .008), 0), .02, .008, x) for x in range(-6, 7, 2)]
    k = 0
    for i in range(-23, 24):                             # lattes à tête ronde, jamais deux pareilles
        x = i*.262+R.uniform(-.012, .012); h = .86+R.uniform(-.03, .03); l = .15+R.uniform(-.012, .012); k += 1
        surf("latte", lambda u, v: (lambda t: (x+l/2*(2*u-1)*(1 if t < .84 else max(.02, (1-((t-.84)/.16)**2))**.5), 2.3-.012*sin(pi*u), .02+h*t+.01*bruit(x*9, t*3, u)))(v), 6, 24, blanc, epais=.035).rotation_euler = (0, R.uniform(-.018, .018), 0)
    ruban = [toile(TOMATE), toile(BLEU), toile(MOUTARDE)]
    for i, x in enumerate((-4.6, -2.3, 0, 2.3, 4.6)):    # drapés et cocardes le long de la barrière
        if x < 4.6: surf("drape", lambda u, v: (x+2.3*u, 2.24-.035*sin(v*9+u*3), .8-.62*(u*(1-u)*4)**.9*(.55+.45*v)*.62-.16*v*(u*(1-u)*4)**.5), 60, 14, ruban[i % 3], epais=.008)
        for q, c in ((.17, CREME), (.12, (TOMATE, BLEU, MOUTARDE)[(i+1) % 3])): surf("cocarde", lambda u, v: (x+q*v*cos(tau*u), 2.18-(.02 if q < .15 else 0)-.018*sin(u*tau*16)*v, .78+q*v*sin(tau*u)), 128, 6, toile(c), True, .006)
        o = bete("bouton", [((0, 0, 0), (.045, .025, .045), MOUTARDE)], uni("f5b432", .35), .008, 1); o.location = (x, 2.13, .78)
        for s in (-1, 1): surf("pan", lambda u, v: (x+s*(.03+.05*v)+.05*(u-.5)*(1+v), 2.17+.012*sin(v*8), .72-.36*v-(.04*abs(u-.5)*2 if v > .9 else 0)), 6, 14, toile((TOMATE, BLEU, MOUTARDE)[(i+1) % 3]), epais=.006)


def paille(x, y, z, t, tourne, g):
    m = une("paille", lambda n: n.fin(n.rampe(n.grain(9, 5), (.3, "c98f35"), (.7, "f0c766")), .85, n.grain(40, 4), .8)); b = une("brin_paille", lambda n: n.fin(n.rampe(n.grain(14, 3), (.3, "d9a548"), (.7, "ffe08a")), .7))
    o = bloc("botte", (x, y, z+t*.27), (t*.95, t*.52, t*.52), m, (0, 0, tourne), t*.07, .03, g); poils(o, b, 5200, .07*t, 2, .0045, .003, .09, graine=g)
    for k in (-.24, .24): c, s = cos(tourne), sin(tourne); q = t*.275; tige("lien", [(x+k*t*c-e*s, y+k*t*s+e*c, z+t*.27+h) for e, h in ((-q, -q), (-q, q), (q, q), (q, -q))], .012, uni("b8452e", .8), True)


ciel(); A = arbres(); lointain(A); sol(ECH < .5)
marguerites(210, lambda: (R.uniform(-6, 6), R.uniform(-6.5, 1.9)), .62)
chapiteau(-3.1, 9.2, 2.35, 2.35, 4.7, TOMATE, CREME)
stand(3.0, 7.6, BLEU, CREME, garnir=peluches)
stand(.1, 11.5, FORET, CREME, 2.8)
grande_roue(4.6, 19, 5.1, 3.9); montgolfiere(-3.6, 27, 11.2, 1.5); montgolfiere(-13.5, 50, 15.2, 1.5)
ballons(-.62, 6.4, 3.0, 9, 4); ballons(5.2, 6, 2.7, 7, 6); gradins()
groupe[0] = "barriere"; barriere()
paille(-3.35, 1.85, 0, .95, .16, 1); paille(-3.3, 1.95, .5, .74, -.2, 2); paille(3.45, 1.85, 0, .95, -.2, 3)
touffes([(0, 2.12, 13, .16)], .2, 700); touffes([(-2.75, 2.0, .7, .16), (-.95, 2.05, .5, .1), (1.25, 2.05, .6, .1), (2.8, 2.0, .7, .16)], .33, 700)
marguerites(26, lambda: (R.uniform(-5.4, 5.4), R.uniform(1.85, 2.15)), 1.2)
groupe[0] = "guirlandes"
for y, z, c in ((1.95, 3.35, .62), (4.9, 4.15, .75)):
    f = lambda u: (-6.2+12.4*u, y, z-c*4*(u % (1/2)*2)*(1-(u % (1/2))*2)*.6)
    tige("corde", [f(k/60) for k in range(61)], .014, uni("f4ead8", .9))
    for k in range(37):
        a, b = f((k+.18)/37), f((k+.82)/37); g = R.uniform(0, 6); m = toile(*(((TOMATE,), (CREME, TOMATE, 4), (MOUTARDE,), (BLEU,), (CREME, BLEU, 4), (FORET,))[k % 6]))
        surf("pavillon", lambda u, v: (a[0]+(b[0]-a[0])*(.5+(u-.5)*(1-v)**.85), y-.05*sin(u*4+g)*v-.03*v*v, a[2]+(b[2]-a[2])*u-.34*v+.008*sin(u*9+g)), 12, 12, m, epais=.006)
for x in (-6.15, 6.15): tige("mat", [(x, 1.95, 0), (x, 1.95, 3.6)], .06, peint(CREME))
OUT.mkdir(parents=True, exist_ok=True)
for c in COUCHES: rendre(OUT/f"{c}.png", c, c != "fond")
if ECH >= 1: bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"kermesse.blend"), compress=True)
