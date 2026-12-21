"""Blender 4.5 : un fond de scène par animal, dans le repère de js/rooms.js."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import arch, beam, box, disk, finish, lathe, mesh, oval, panel

INK, BARK, OAK, PINE = "392c30", "754231", "b76639", "e69b53"
IVORY, GOLD, CORAL, ROSE = "fff4cc", "ffb428", "ec5039", "fa9385"
DEEP, JADE, LIME, MINT = "17534b", "318257", "9ebd40", "65a659"
BLUE, TEAL = "265467", "248d89"


def bud(x, y, z, r, color, depth=1, height=1):
    """Petit volume à six facettes, aplati pour les galets et les feuillages."""
    lathe(x, y, [(.46*r, z-.85*r*height), (r, z), (.48*r, z+.85*r*height)], color, 6, depth)


def leaves(x, y, z, size):
    # Feuilles pliées le long de la nervure, en éventail.
    for j in range(7):
        a = j * 2.4
        reach = size * (.58 if j % 2 else .83)
        h = size * (1.1 if j % 2 else .66)
        def point(t, width, height):
            return (x + t*reach*cos(a) - width*size*sin(a),
                    y + .48*(t*reach*sin(a) + width*size*cos(a)), z + h*height)
        mesh([point(0,0,0), point(.55,-.19,.67), point(1,0,1),
              point(.55,.19,.67), point(.52,0,.81), point(.55,0,.58)],
             [(i,(i+1)%4,4) for i in range(4)] + [((i+1)%4,i,5) for i in range(4)],
             (JADE, MINT, DEEP, LIME)[j%4])


def flower(x, y, z, r, color):
    for j in range(5):
        a = j*tau/5
        bud(x+r*.68*cos(a), y, z+r*.68*sin(a), r*.51, color, .48)
    bud(x, y+.04, z, .45*r, GOLD, .65)


def border(colors):
    # Le premier plan reste bas, en dehors du terrain et du trajet des jouets.
    for s in (-1, 1):
        for i, (x, y, size) in enumerate([(2.24,3.27,.83), (1.79,3.11,.4), (6.4,-2,.94)]):
            leaves(s*x, y, 0, size)
            flower(s*(x-.12), y+.08, size*.67, size*.21, colors[i])
        for i in range(4):
            bud(s*(1.43+i*.19), 3.34+.21*cos(i*4+s), .022, .055+.025*i, "c4a47b", .84, .56)


def bank():
    # Ponton amarré à gauche. Le poisson saute au centre, le voilier passe derrière.
    x = -3.76
    for i in range(8):
        y = -5.05-i*.275
        box(x, y, .115, 1.63+.05*cos(i), .262, .135, (PINE,"d18b51","cf7946")[i%3])
        for s in (-1,1):
            box(x+s*.58,y,.186,.046,.046,.009,BARK)
    for s in (-1,1):
        a = x+s*.79
        for y in (-5.18,-6.84):
            lathe(a,y,[(.127,-.12),(.12,.77),(.092,.8)],BARK,9)
            lathe(a,y,[(.089,.8),(.09,.81)],PINE,9)
            for i in range(2):
                lathe(a,y,[(.14,.55+i*.079),(.14,.618+i*.079)],IVORY,9)
        for i in range(8):
            def rope(t):
                return (a, -5.18-1.66*t, .57-.19*sin(pi*t))
            u,v = rope(i/8),rope((i+1)/8)
            mesh([(a+dx,b,c+dz) for _,b,c in (u,v)
                  for dx,dz in [(-.022,0),(0,.03),(.022,0),(0,-.03)]],
                 [(j,(j+1)%4,4+(j+1)%4,4+j) for j in range(4)],"ebc281")
    # Bouée rayée suspendue au premier poteau.
    for i in range(24):
        a,b = i*tau/24,(i+1)*tau/24
        panel([(x+.47+r*cos(t),.46+r*sin(t)) for r,t in
               ((.315,a),(.315,b),(.176,b),(.176,a))],-4.97,.115,CORAL if i%6 < 4 else IVORY)
    for i in range(10):
        a = -5.8+1.29*i
        r = .86+.17*sin(4*i)
        bud(a,-9.07,.08,r,"a88c72",.58,.46)
        bud(a,-9,.33,r,(JADE,MINT)[i%2],.54,.33+.17*cos(i))
        if i in (0,1,2,6,9):
            leaves(a,-8.92,.41,1.14+.24*sin(i))
    for x,y,r in [(-2.28,-5.7,.32),(-1.78,-5.46,.21),(1.44,-5.63,.37),
                  (2.12,-5.82,.28),(2.3,-5.41,.2),(3.7,-6.46,.44)]:
        lathe(x,y,[(r,-.025),(r,.008)],JADE,10)
        if r > .3:
            for i in range(6):
                a = i*tau/6
                bud(x+.102*cos(a),y+.102*sin(a),.105,.084,ROSE if i%2 else IVORY,1,1.35)
            bud(x,y,.155,.076,GOLD)
    # Coquillages au bord de l'eau.
    for x,y in [(-2.76,-4.18),(-2.36,-4.46),(1.2,-4.58),(3.36,-3.94)]:
        for i in range(5):
            a = (i-2)*.34
            mesh([(x,y,.011), (x+.18*sin(a-.16),y-.21*cos(a-.16),.011),
                  (x+.18*sin(a+.16),y-.21*cos(a+.16),.011)], [(0,2,1)], IVORY if i%2 else ROSE)
    border([CORAL, IVORY, GOLD])


def pot(x, y, z, size):
    r = .32*size
    lathe(x,y,[(r*.72,z),(r,z+1.25*r),(r*1.09,z+1.26*r),(r*1.09,z+1.53*r)],CORAL,10)
    lathe(x,y,[(r*.94,z+.75*r),(r*.99,z+.89*r)],IVORY,10)
    leaves(x,y,z+1.47*r,size*.79)


def lounge():
    # Bibliothèque basse entre les rideaux ; l'affiche existante garde son illustration.
    y = -5.19
    box(0,y-.22,.63,2.1,.07,1.09,BARK)
    for x in (-1,0,1):
        box(x,y,.59,.096,.48,1.18,OAK)
    for z in (.14,.65,1.15):
        box(0,y,z,2.17,.52,.09,PINE)
        box(0,y+.254,z-.04,2.16,.03,.048,BARK)
    for i, (start,z,n) in enumerate([(-.9,.19,5),(.1,.7,6)]):
        for j in range(n):
            x = start+j*.137
            h = .32+.088*sin(j*4+i)
            box(x,y,z+h/2,.12,.34,h,(CORAL,TEAL,GOLD,IVORY,BLUE)[(j+i)%5])
            box(x,y+.176,z+.075,.114,.015,.029,IVORY)
    for i,c in enumerate((BLUE,IVORY,CORAL)):
        box(-.49,y,.746+.091*i,.58-.065*i,.36,.086,c)
    box(.48,y,.36,.72,.4,.32,TEAL)
    box(.48,y+.21,.38,.22,.025,.048,GOLD)
    pot(-.8,y,1.2,.73)
    # Lampe champignon.
    lathe(.78,y,[(.186,1.2),(.17,1.27),(.066,1.3),(.06,1.6)],GOLD,12)
    lathe(.78,y,[(.32,1.54),(.3,1.66),(.2,1.78),(.074,1.84)],CORAL,12)
    lathe(.78,y,[(.32,1.53),(.32,1.58)],IVORY,12)
    for s in (-1,1):
        box(s*.707,-5.435,1.94,.075,.09,1.16,BARK)
        box(0,-5.434,1.94+s*.559,1.48,.09,.07,BARK)
        x = s*2.6
        box(x,-5.34,3.6,2.95,.12,.099,BARK)
        box(x,-5.34,1.13,2.29,.21,.105,OAK)
        for j in (-1,1):
            bud(x+j*1.51,-5.34,3.6,.105,GOLD)
            beam(x+j*1.02,1.1,x+j*.71,.81,-5.399,.095,.105,BARK)
        pot(x+s*.54,-5.19,1.25,.65)
        pot(s*4.63,-5.31,0,1.12)
    # Tapis tissé plat, sous les ombres des pattes. Disques vus du dessus uniquement.
    rings = [(2.13,"923e32"),(2.07,CORAL),(1.96,IVORY),(1.9,BLUE),
             (1.64,IVORY),(1.59,TEAL),(1.49,"57a49a")]
    for j,(r,c) in enumerate(rings):
        mesh([(r*cos(i*tau/56),.29-.79*r*sin(i*tau/56),.003+j*.0015)
              for i in range(56)], [range(56)], c)
    for j in range(36):
        a = tau*j/36
        mesh([(r*cos(t),.29+.79*r*sin(t),.014) for r,t in
              [(1.67,a),(1.768,a+.065),(1.86,a),(1.768,a-.065)]],[(0,1,2,3)],IVORY if j%2 else GOLD)


def garden():
    # Portillon à l'arrivée des pas japonais, entre deux montants de la pergola.
    x,y = -2.44,-5.28
    for i in range(-4,5):
        a = x+.222*i
        h = 1.69-.018*i*i
        box(a,y,h/2,.21,.11,h,TEAL if i%2 else "2c807c")
        box(a,y,h,.214,.124,.05,MINT)
    for h in (.28,1.19):
        box(x,y+.075,h,2,.087,.124,DEEP)
    beam(x-.91,.29,x+.91,1.19,y+.08,.135,.086,DEEP)
    disk(x+.68,y+.154,.99,.094,GOLD)
    for s in (-1,1):
        a = x+s*1.13
        box(a,y,1.13,.205,.28,2.26,IVORY)
        box(a,y,.24,.31,.36,.48,OAK)
        box(a,y,2.15,.32,.38,.13,PINE)
        beam(a,1.76,a-s*.46,2.62,y,.115,.15,OAK)
    for i in range(12):
        def crown(k):
            a = pi*k/12
            return x+1.13*cos(a),2.18+.59*sin(a)
        beam(*crown(i),*crown(i+1),y,.17,.24,IVORY)
    for j in range(15):
        a = pi*j/14
        px,pz = x+1.15*cos(a),2.17+.59*sin(a)
        bud(px,y+.11,pz,.25,(JADE,MINT,LIME)[j%3],.95,.93)
        if j%3 != 1:
            flower(px,y+.31,pz+.03*cos(j),.13,CORAL if j%2 else IVORY)
    # Verger et boîte aux lettres sur le côté droit.
    for x,y,h in [(3.54,-5.88,2.56),(.59,-7.2,2.16),(-5.4,-5.98,2.1)]:
        box(x,y,h/2,.32,.29,h,BARK)
        for s in (-1,1):
            beam(x,1.28,x+s*.84,h,y,.16,.22,BARK)
        for j in range(5):
            a = tau*j/5
            bud(x+.82*cos(a),y,h+.53*sin(a),.91,(MINT,LIME,MINT,JADE,JADE)[j],1,.86)
        for j in range(7):
            a = tau*j/7
            bud(x+.95*cos(a),y+.69,h+.46*sin(a),.145,CORAL if j%3 else GOLD,1,1.16)
    x,y = 1.86,-5.17
    box(x,y,.64,.16,.18,1.28,OAK)
    arch(x,y,1.06,1.42,.72,.48,CORAL)
    box(x,y+.25,1.35,.49,.024,.094,INK)
    box(x,y+.26,1.44,.55,.027,.054,IVORY)
    box(x,y+.28,1.225,.4,.026,.23,IVORY)
    for s in (-1,1):
        beam(x,1.2,x+s*.2,1.325,y+.3,.018,.012,OAK)
    box(x+.395,y,1.71,.053,.085,.59,BARK)
    box(x+.49,y,1.97,.234,.074,.148,GOLD)
    for j in range(7):
        leaves(-.92+j*.84,-5.31,.016,.49+.18*sin(2*j))
    border([GOLD, IVORY, CORAL])


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "lieux"
    out.mkdir(exist_ok=True)
    for species, draw, offset in [("capybara",bank,-16), ("chat",lounge,0), ("chien",garden,16)]:
        draw()
        obj = finish("SM_Env_" + species, 0)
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
                view.region_3d.view_distance = 31
                view.region_3d.view_rotation = (cos(.56),sin(.56),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "lieux.blend"), compress=True)


if __name__ == "__main__":
    build()
