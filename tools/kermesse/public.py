"""Le public de la kermesse : huit bêtes du village, deux attitudes (elles regardent, elles acclament), en une seule planche.
blender -b --factory-startup --python-exit-code 1 -P tools/kermesse/public.py -- <dossier> [taille d'une case] [échantillons] [bêtes,séparées]"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from atelier import *

arg = sys.argv[sys.argv.index("--")+1:]; OUT = Path(arg[0]); CASE = int(arg[1]) if len(arg) > 1 else 192; SPP = int(arg[2]) if len(arg) > 2 else 24
CREME = "fff1dd"
# corps, ventre, oreille (dedans), museau, iris ; formes d'oreilles ; accessoire
BETES = dict(
    lapin=dict(c="f1dcc0", v="fffaf0", o="f3a9a4", m="fffaf0", i="6b4a2c", oreille="longue", mis="paille"),
    ours=dict(c="a8693c", v="d9a878", o="d9a878", m="e8c49b", i="3a2415", oreille="ronde", mis="foulard"),
    souris=dict(c="a9adbd", v="e6e6ee", o="f0a8b0", m="e6e6ee", i="2c3a4a", oreille="grande", mis="noeud"),
    herisson=dict(c="e9c79c", v="fbe8cc", o="c98f62", m="fbe8cc", i="3a2415", oreille="petite", mis=None),
    grenouille=dict(c="7cc45a", v="e4f2b4", o=None, m="a2d876", i="8a5a14", oreille=None, mis="casquette"),
    hibou=dict(c="8e6bb0", v="e5d3ee", o=None, m="8e6bb0", i="d98a12", oreille="aigrette", mis="foulard"),
    cochon=dict(c="f3a6a8", v="fbd0cd", o="e07f86", m="ee8e94", i="3f5a78", oreille="pliee", mis="noeud"),
    mouton=dict(c="fff6e8", v="fff6e8", o="f0b7a6", m="f3d8bd", i="4a3a2a", oreille="cote", mis="paille"))
CHOIX = arg[3].split(",") if len(arg) > 3 else list(BETES)
bpy.ops.wm.read_factory_settings(use_empty=True); scene = studio(1, SPP)
TOILES = {"foulard": ("dc4a30", CREME), "noeud": ("f5b432", None), "casquette": ("2f7fa8", CREME)}


def yeux(x, z, y, r, iris, grand=1):
    for s in (-1, 1):
        def coul(p, _n, c=(x*s, z)):
            d = np.hypot(p.x*r, p.z*r+.0*r)/r; return rgb("0e0b12") if d < .56 or d > .9 else tuple(np.array(rgb(iris))*(1.9 if p.z < 0 else .9))
        d = bpy.data.meshes.new("oeil"); b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=48, v_segments=32, radius=1); b.to_mesh(d); b.free(); o = pose("oeil", d); d.materials.append(teinte(.12, Specular_IOR_Level=.25)); colore(o, coul); lisse(o)
        o.scale = (r*.92, r*.62, r*1.06*grand); o.location = (x*s, y, z); o.rotation_euler = (0, 0, s*.28)
        for dx, dz, t in ((-.3, .38, .27), (.28, -.3, .12)):   # l'éclat, comme chez les compagnons
            e = bete("eclat", [((0, 0, 0), (t*r, t*r*.4, t*r), "ffffff")], une("eclat", lambda n: n.fin("ffffff", .3, Emission_Color=(1, 1, 1, 1), Emission_Strength=1)), t*r*.2, 0); e.location = (x*s+dx*r, y-r*.62, z+dz*r)


def animal(nom, q, joie, ox):
    """Un mètre de haut environ : grosse tête, corps en poire, bras courts. joie : bras en l'air, bouche ouverte."""
    avant = set(bpy.data.objects); c, v = q["c"], q["v"]; hib = nom == "hibou"; gre = nom == "grenouille"; mou = nom == "mouton"
    b = [((0, 0, .3), (.27, .23, .31), c), ((0, -.1, .27), (.19, .16, .24), v), ((0, -.02, .74), (.33, .29, .285), c)]
    b += [((s*.17, -.09, .63), (.15, .15, .12), v if not hib else c) for s in (-1, 1)] if not mou else [((0, -.13, .7), (.235, .2, .22), q["m"])]
    if not gre and not hib: b += [((0, -.27, .655), (.105, .09, .078), q["m"])]
    if gre: b += [((s*.17, -.05, .98), (.115, .1, .11), c) for s in (-1, 1)] + [((0, -.14, .62), (.27, .17, .1), v)]
    if hib: b += [((s*.135, -.2, .78), (.15, .09, .16), v) for s in (-1, 1)]
    for s in (-1, 1):                                        # les bras
        if joie: b += [((s*.3, -.05, .5), (.075, .07, .1), c), ((s*.39, -.08, .63), (.068, .065, .11), c), ((s*.45, -.1, .76), (.078, .07, .085), c)]
        else: b += [((s*.235, -.13, .42), (.075, .08, .1), c), ((s*.2, -.21, .345), (.07, .075, .075), c)]
    oreilles = {"longue": [((s*.13+s*.04*k, .02, 1.02+.115*k), (.068, .04, .1), c) for s in (-1, 1) for k in range(4)], "ronde": [((s*.24, .02, .97), (.1, .06, .1), c) for s in (-1, 1)], "grande": [((s*.3, .03, .98), (.17, .05, .175), c) for s in (-1, 1)],
        "petite": [((s*.24, -.02, .93), (.07, .045, .07), c) for s in (-1, 1)], "aigrette": [((s*(.2+.035*k), .0, .97+.055*k), (.07-.018*k, .055-.012*k, .07), c) for s in (-1, 1) for k in range(3)], "pliee": [((s*.2, -.02, .98), (.1, .055, .09), c) for s in (-1, 1)]+[((s*.225, -.1, .955), (.07, .045, .06), c) for s in (-1, 1)],
        "cote": [((s*.33, -.06, .78), (.12, .05, .06), q["m"]) for s in (-1, 1)]}.get(q["oreille"], [])
    if q["o"] and q["oreille"] in ("longue", "ronde", "grande"):
        oreilles += {"longue": [((s*.13+s*.04*k, -.028, 1.05+.115*k), (.036, .025, .08), q["o"]) for s in (-1, 1) for k in range(3)], "ronde": [((s*.24, -.035, .965), (.055, .035, .055), q["o"]) for s in (-1, 1)], "grande": [((s*.3, -.012, .975), (.115, .032, .12), q["o"]) for s in (-1, 1)]}[q["oreille"]]
    m = une("peau"+nom, lambda n: n.fin(n.attribut("teinte"), .35 if gre else .8, n.grain(30), .15, Subsurface_Weight=.25, Subsurface_Scale=.05)); o = bete("corps", b+oreilles, m, .016, 5, 12)
    if not gre:
        g = o.vertex_groups.new(name="poil")
        for x in o.data.vertices:
            p = x.co; pres = min(np.hypot(p.x-s*.135, p.z-.79) for s in (-1, 1)) if p.y < -.12 else 1
            nez = np.hypot(p.x, (p.z-.67)*1.1) if p.y < -.29 else 1; bouche = np.hypot(p.x, p.z-.6) if joie and p.y < -.2 else 1; g.add([x.index], 0 if pres < .078 or nez < .045 or bouche < .075 else 1, "REPLACE")
        poil = une("poil"+nom, lambda n: (lambda h: n.fin(n.melange(1.0, n.attribut("teinte"), n.rampe(h.outputs["Intercept"], (0, "ded4d2"), (.6, "ffffff")), "MULTIPLY"), .75))(n.n("HairInfo")))
        poils(o, poil, 9000, {"mouton": .05, "ours": .04, "hibou": .04}.get(nom, .026), 5, .0022, .0006, .006, "poil", frise=.012 if mou else 0)
    if mou:                                                    # la toison : des boucles
        r = Random(3); t = bete("toison", [((.3*sin(a)*cos(e), .05+.2*cos(a)*cos(e), .8+.24*sin(e)), (.1, .1, .1), c) for a, e in ((r.uniform(-2.2, 2.2), r.uniform(.25, 1.5)) for _ in range(38))], m, .014, 3); poils(t, poil, 5000, .035, 5, .0024, .0008, .015, frise=.014)
    if nom == "herisson":                                      # les piquants, en couronne
        dos = bete("dos", [((0, .1, .82), (.37, .25, .31), "7a4f35"), ((0, .13, .38), (.33, .22, .34), "7a4f35")], teinte(.9), .02, 3); poils(dos, une("piquant", lambda n: n.fin(n.rampe(n.n("HairInfo").outputs["Intercept"], (0, "4d2f20"), (.6, "8a5b3c"), (1, "f3dcb4")), .5)), 2600, .13, 2, .008, .0012, .01)
    # Le visage
    if gre: yeux(.17, .995, -.115, .078, q["i"])
    elif hib: yeux(.135, .79, -.27, .1, q["i"])
    else: yeux(.14, .785, -.28 if mou else -.255, .092, q["i"])
    nez = {"lapin": "e58a86", "ours": "2b1a14", "souris": "e8808c", "herisson": "2b1a14", "mouton": "d98a80"}.get(nom); av = -.345
    if nez: x = bete("nez", [((0, 0, 0), (.035, .022, .025), nez)], uni(nez, .2, Coat_Weight=.6), .005, 1); x.location = (0, -.362, .69)
    if nom == "cochon":
        x = bete("groin", [((0, -.35, .675), (.088, .045, .066), q["m"])], teinte(.4, Subsurface_Weight=.3, Subsurface_Scale=.04), .008, 2); av = -.375
        for s in (-1, 1): y = bete("narine", [((s*.03, -.394, .677), (.012, .008, .021), "8f3f48")], uni("8f3f48"), .003, 0)
    if hib: x = bete("bec", [((0, -.31, .71), (.036, .04, .035), "f2a02c"), ((0, -.33, .675), (.022, .028, .034), "e88c1c")], teinte(.35), .006, 2)
    noir = uni("4a2320", .5)
    if not hib:
        z = .585 if gre else .625 if not nom == "cochon" else .6; l = .13 if gre else .066 if joie else .05; y = -.3 if gre else -.335
        if joie:
            x = bete("bouche", [((0, y+.012, z-.025), (l*.85, .04, .055 if gre else .062), "6e2420")], uni("6e2420", .4), .005, 1); x = bete("langue", [((0, y-.014, z-.058), (l*.5, .028, .024), "f0817c")], uni("f0817c", .4), .004, 1)
        else: tige("sourire", [(l*t, y-.012+.05*abs(t)**2*(l/.1), z+.028*t*t) for t in (-1, -.6, -.2, .2, .6, 1)], .0065, noir)
    for s in (-1, 1):                                          # les joues
        x = bete("joue", [((s*.225, -.2, .69), (.045, .014, .03), "ff9a8c")], une("joue", lambda n: n.fin("ff8f86", .9, Alpha=.0 if False else 1)), .006, 1); x.rotation_euler = (0, 0, 0); x.hide_render = not gre
    # Ce qu'elle porte
    mis = q["mis"]
    if mis == "foulard":
        t = toile(*TOILES[mis], 9) if nom == "ours" else toile("f5b432", CREME, 9); surf("tour", lambda u, w: ((.225+.03*sin(pi*w))*cos(tau*u), -.03+(.215+.03*sin(pi*w))*sin(tau*u), .515+.07*(w-.5)+.012*sin(u*40)), 80, 8, t, True)
        surf("pointe", lambda u, w: ((u-.5)*.3*(1-w)**.8, -.265-.02*sin(pi*u)-.015*sin(w*8), .51-.2*w), 14, 12, t, epais=.008)
    if mis == "noeud":
        t = toile("dc4a30" if nom == "souris" else "2f7fa8"); X, Z, Y = (.17, 1.06, -.09) if nom == "souris" else (0, .5, -.27)
        for s in (-1, 1): surf("boucle", lambda u, w: (X+s*(.02+.11*w), Y-.035*cos(tau*u)*sin(pi*min(1, w*1.05))**.6, Z+(.02+.05*sin(pi*w*.62))*sin(tau*u)), 24, 10, t, True)
        x = bete("noeud", [((X, Y-.02, Z), (.028, .026, .03), "ffffff")], t, .006, 1)
    if mis == "paille":
        p = une("chapeau", lambda n: n.fin(n.rampe(n.grain(30, 3, (1, 1, 5)), (.3, "d8a24a"), (.7, "f7d68c")), .8, n.grain(60, 2, (1, 1, 6)), .6)); h = 1.0
        o1 = [surf("bord", lambda u, w: ((.13+.2*w)*cos(tau*u), (.12+.18*w)*sin(tau*u), h+.0-.035*w*w+.018*sin(3*tau*u)*w), 64, 8, p, True, .012), surf("calotte", lambda u, w: ((.145*(1-w**4.5*.98))*cos(tau*u), (.135*(1-w**4.5*.98))*sin(tau*u), h+.13*w**.6), 48, 12, p, True), surf("galon", lambda u, w: (.15*cos(tau*u), .14*sin(tau*u), h+.012+.035*w), 48, 2, toile("dc4a30" if nom == "lapin" else "1f8a63"), True, .008)]
        for x in o1: x.rotation_euler = (.12, .1, 0); x.location = (-.07 if nom == "lapin" else -.02, -.1, .1 if mou else .02) 
    if mis == "casquette":
        t = toile(*TOILES[mis], 4); h = .93; o1 = [surf("dome", lambda u, w: (.16*cos(tau*u)*cos(w*pi/2), .15*sin(tau*u)*cos(w*pi/2), h+.13*sin(w*pi/2)), 40, 12, t, True), surf("visiere", lambda u, w: (.15*cos(pi+pi*u)*(1+.2*w), -.02+.15*sin(pi+pi*u)*(1+.75*w), h+.01-.03*w), 30, 6, toile("dc4a30"), epais=.01)]
        for x in o1: x.location.y = .05; x.location.z = .03
    vide = bpy.data.objects.new("place", None); bpy.context.scene.collection.objects.link(vide)
    for x in set(bpy.data.objects)-avant-{vide}: x.parent = vide
    vide.location = (ox, 0, 0); return vide


L, H = 1.16, 1.62                                          # une case : largeur, hauteur du monde (le lapin est le plus grand)
c = scene.camera; c.data.type = "ORTHO"; c.data.sensor_fit = "HORIZONTAL"; scene.render.resolution_x, scene.render.resolution_y = CASE, round(CASE*H/L); c.data.ortho_scale = L
c.location = (0, -8, .77+8*np.tan(.11)); c.rotation_euler = (pi/2-.11, 0, 0); scene.render.film_transparent = True; scene.render.image_settings.color_mode = "RGBA"; OUT.mkdir(parents=True, exist_ok=True)
for nom in CHOIX:
    for joie in (0, 1):
        v = animal(nom, BETES[nom], joie, 0); scene.render.filepath = str(OUT/f"{nom}-{joie}.png"); bpy.ops.render.render(write_still=True)
        for x in list(v.children)+[v]: bpy.data.objects.remove(x)
