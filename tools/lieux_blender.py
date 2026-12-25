"""Blender 4.5 : un fond de scène par animal, dans le repère de js/rooms.js."""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import BOIS, ENDUIT, LAQUE, LUEUR, TISSU, adoucir, box, finish, grande_feuille, lathe, marguerite, matiere, mesh, oval, panel, penombre, verts
from paysages_blender import meadow_height, trail


def rushes(x, y, height, bank=False, colors=("63875a", "98af51", "aec465", "80994b", "c6cd74")):
    for j in range(13):
        a = j * 2.4
        dx, dy = cos(a), sin(a)
        h = height * (.42 + .58 * (j % 5) / 4)
        width = .032 if bank else .045
        points = []
        for u in (0, .62, 1):
            r = .11 + .42*h*u*u
            for sign in (-1, 1):
                w = sign*width*(1-.98*u*u)
                points.append((x+r*dx-w*dy, y+r*dy+w*dx, h*u-.045))
        mesh(points, [(0,1,3,2), (2,3,5,4)], colors[j % 5])


def hibiscus(x, y, size, petales, graine):
    """Buisson à larges feuilles vernies et grandes fleurs."""
    matiere(LAQUE)
    for i in range(13):
        a = i*2.4+graine
        grande_feuille(x+.1*size*cos(a),y+.08*size*sin(a),.02,a,size*(.5+.07*(i%4)),size*.13,size*(.42+.09*(i%5)),
                       ("3f8f5e","55a36a","338055")[i%3],"a9d98f")
    for i in range(6):
        a = i*2.4+graine
        color = petales[i%len(petales)]
        marguerite(x+.34*size*cos(a),y+.2*size+.13*size*sin(a),size*(.5+.12*(i%3)),size*.17,color,"ffd35e",5,.56)
    matiere(ENDUIT)


def bank():
    hibiscus(-2.6,5.45,.7,("ff5f6d","ff8a7a"),1)
    hibiscus(1.95,5.4,.72,("ffb03b","ff7d6b"),4)
    hibiscus(-4.75,-7.35,1.25,("ff5f8a","ff8fae"),2)
    hibiscus(4.7,-7.35,1.35,("ff6a55","ffb03b"),5)
    hibiscus(-8.6,-7.35,1.3,("ffb03b","ff5f6d"),0)
    hibiscus(8.7,-7.35,1.3,("ff5f8a","ff8fae"),3)
    premier_plan(True)
    # Deux petites avancées minérales, au-delà de la ligne d'eau.
    for sign in (-1, 1):
        for j in range(11):
            x = sign*(3.68 + j*.55 + .3*sin(j))
            y = -7.95 + .68*cos(j*2.7 + sign)
            size = .29 + .48*(.5+.5*sin(j*4+sign))
            oval(x,y,.015,size,.73*size,size*(.58+.22*cos(j)),
                 ("cfb7ac","e6d3c6","b9a7a3","dcc7ba")[j%4],18)
            rushes(x+.23,y-.27,.47+size*.83, True)


def drape(x, sign):
    # Chaque pan se resserre autour d'une embrasse avant de s'évaser vers le sol.
    cols, rows = 28, 11
    vertices, faces = [], []
    for i in range(rows+1):
        t = i/rows
        width = .23 + (abs(t-.42)*1.43)**1.35
        mid = x + sign*(1.39-.35*width)
        for j in range(cols+1):
            u = j/cols
            a = tau*(u*4+.05*sin(t*5)+.03*sin(9*u))
            vertices.append((mid + (u-.5)*width,
                             -6.45 + .15*width*cos(a) + .038*sin(pi*u),
                             .07 + 4.31*t + .045*sin(a)*(1-t)**5))
            if i and j:
                k = len(vertices)-1
                faces.append((k-cols-2, k-cols-1, k, k-1))
    mesh(vertices, faces, "d29a45")
    box(x+sign*1.30,-6.41,1.88,.3,.19,.085,"a8722c")


def lounge():
    plante()
    vie_du_salon()
    matiere(BOIS)
    box(0,-6.64,.065,18.4,.09,.13,"c8a27e")
    for x in (-6.31, -2.12, 2.12, 6.31):
        box(x,-6.5,4.4,3.8,.075,.075,"b08c6a")
        for sign in (-1, 1):
            oval(x+sign*1.9,-6.5,4.4,.085,.08,.08,"c8a27e")
            matiere(TISSU)
            drape(x,sign)
            matiere(BOIS)


def pot_fleuri(x, y, z, s, pot, petales, graine):
    matiere(LAQUE)
    lathe(x,y,[(.11*s,z),(.16*s,z+.2*s),(.18*s,z+.21*s),(.18*s,z+.26*s),(.14*s,z+.26*s)],pot,16)
    for i in range(6):
        a = i*2.4+graine
        grande_feuille(x,y,z+.22*s,a,(.26+.04*(i%3))*s,.055*s,(.16+.05*(i%3))*s,("4f8f63","5fa06d","437f59")[i%3],"a5cf98")
    for i in range(5):
        a = i*2.4+graine
        marguerite(x+.15*s*cos(a),y+.08*s+.04*s*sin(a),z+(.42+.05*(i%3))*s,.075*s,petales[i%len(petales)],"f6c667",5,.5)


def vie_du_salon():
    """Couleurs et vie le long du mur : tableaux, fleurs aux fenêtres, guirlande de petites lampes."""
    for x, z, w, h, fond, formes in (
            (-.5,2.95,.46,.62,"f3e3cf",(("e2694f",.15,.06),("f2b53c",.08,-.13))),
            (.5,2.72,.46,.52,"2f5d62",(("f2c26b",.13,.05),("8fc0bc",.07,-.12))),
            (.5,3.36,.34,.34,"f3e3cf",(("5d9697",.10,0),))):
        matiere(BOIS)
        box(x,-6.67,z,w,.06,h,"a56c40")
        matiere(ENDUIT)
        box(x,-6.637,z,w-.08,.012,h-.08,fond)
        for color, radius, dz in formes:
            for k, tone in enumerate((color,fond,color)):
                rr = radius*(1-.32*k)
                panel([(x+rr*cos(i*tau/20),z+dz+rr*sin(i*tau/20)) for i in range(20)],-6.626+.004*k,.004,tone)
    for i, x in enumerate((-6.31,-2.12,2.12,6.31)):
        pot_fleuri(x-.55,-6.53,1.3,1.05,("e9a13b","d9634a","f1e6d8","3f7274")[i],("ffa63d","fff3dc"),i)
        pot_fleuri(x+.5,-6.53,1.3,.85,("f1e6d8","e9a13b","d9634a","e9a13b")[i],("fff6ea","6fa8dc"),i+3)
    for span in range(-2,2):
        previous = None
        for k in range(13):
            t = k/12
            x, z = 4.2*(span+t), 4.42-1.35*t*(1-t)
            if previous:
                matiere(LAQUE)
                a, b = previous
                mesh([(a,-6.24,b-.007),(x,-6.24,z-.007),(x,-6.24,z+.007),(a,-6.24,b+.007)],[(0,1,2,3)],"4a3a30")
            previous = (x,z)
            if k%2:
                matiere(LUEUR)
                oval(x,-6.24,z-.07,.043,.043,.058,("ffd98a","ffc46b","fff0c4")[k//2%3],10)


def plante():
    """Au premier plan du salon, au bord du cadre : une grande plante dans un pot de grès."""
    x, y = -2.05, 5.35
    matiere(LAQUE)
    lathe(x,y,[(.2,-.02),(.27,.02),(.31,.2),(.3,.36),(.33,.38),(.33,.43),(.27,.43),(.26,.36)],"e9e4e4",28)
    for i in range(11):
        a = i*2.4
        grande_feuille(x+.05*cos(a),y+.05*sin(a),.36,a,.52+.05*(i%4),.15+.012*(i%3),.42+.055*(i%6),
                       ("5b9271","6ba57c","4f8568")[i%3],"b9d9b4")


def premier_plan(rives=False):
    """Deux bouquets au bord bas du cadre, devant la zone de jeu : ils donnent l'échelle et la profondeur."""
    # Volontairement dissymétrique : une masse à gauche, un rappel plus bas à droite.
    touffes = [(-1.72,5.2,.72),(-1.42,5.5,.42),(-2.15,5.05,.86),(-2.7,5.3,.66),(-3.4,5.1,.8),
               (1.95,5.45,.46),(2.35,5.1,.62),(3.05,5.3,.74)]
    for j,(x,y,h) in enumerate(touffes):
        if rives:
            rushes(x,y,h*.86,True)
            if j not in (1,6):
                oval(x+(.5 if x<0 else -.5)*h,y-.12,.03,.17+.26*h,.15+.18*h,.09+.2*h,("e6d3c6","cfb7ac","dcc7ba","c4aea6")[j%4],20)
            continue
        rushes(x,y,h*.7,False,("7fae4a","8fbf55","9cc75e","86b54e","b0d272"))
        for k in range(1+j%3):
            marguerite(x+.15*cos(j+2.4*k),y+.1+.05*k,h*(.92-.2*k),.105-.014*k,("fffdf8","ffe3dc","f4ecff")[(j+k)%3])


def garden():
    premier_plan()
    # Des bouquets épars de part et d'autre du raccord avec le pré, jamais en rangée : une rangée dessine une limite.
    rnd = Random(73)
    verts_tendres = ("7fae4a","8fbf55","9cc75e","86b54e","b0d272")
    for k in range(15):
        cx, cy = -10.6+k*1.52+rnd.uniform(-.7,.7), -rnd.uniform(6.9,11.2)
        for j in range(rnd.randint(1,4)):
            x, y = cx+rnd.gauss(0,.42), min(-6.5, cy+rnd.gauss(0,.4))
            if abs(x-trail(-y)) < .7 and y < -8.7:
                continue
            h, sol = rnd.uniform(.2,.44), meadow_height(x,-y)
            start = len(verts)
            rushes(x,y,h,False,verts_tendres)
            if j%2:
                oval(x,y,h*.66,.06,.054,.052,("ffe7b0","f5aa5b","f79388")[(j+k)%3],6)
            verts[start:] = [(a,b,c+sol) for a,b,c in verts[start:]]
    for sign in (-1,1):
        for j in range(13):
            rushes(sign*rnd.uniform(8.6,13.5), rnd.uniform(-6,5.5), rnd.uniform(.22,.5),False,verts_tendres)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "lieux"
    out.mkdir(exist_ok=True)
    for species, draw, offset in [("capybara",bank,-22), ("chat",lounge,0), ("chien",garden,22)]:
        draw()
        obj = finish("SM_Env_" + species, 0)
        if species == 'capybara':
            adoucir(obj, 0)
        if species == 'chat':
            adoucir(obj, .02, 1, 80)
            penombre(obj, .3, .45)
        collection = bpy.data.collections.new("COL_" + species)
        bpy.context.scene.collection.children.link(collection)
        collection.objects.link(obj)
        bpy.context.scene.collection.objects.unlink(obj)
        obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(out / (species + ".glb")),
                                  use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_materials="NONE",
                                  export_active_vertex_color_when_no_material=True,
                                  export_animations=False)
        obj.select_set(False)
        obj.location.x = offset  # Séparer les maquettes dans Blender uniquement.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 44
                view.region_3d.view_rotation = (cos(.56),sin(.56),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "lieux.blend"), compress=True)


if __name__ == "__main__":
    build()
