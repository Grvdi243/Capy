"""Prairie et lagune. Blender 4.5, lancé depuis la racine avec -b --factory-startup -P."""
from math import cos, exp, pi, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import faces, finish, grains, marguerite, mesh, palette, verts
from sols_blender import pelouse
from voisins_blender import degage


# x = droite, d = distance vers le fond (z négatif dans Three), h = hauteur.
def blend(lo, hi, t):
    t = min(1, max(0, t))
    return bytes(round(a+(b-a)*t) for a,b in zip(bytes.fromhex(lo), bytes.fromhex(hi))).hex()


def surface(rows, loop=False):
    """Grille à pigments variables, éventuellement fermée autour d'un axe."""
    n = len(rows[0])
    faces = []
    for j in range(len(rows)-1):
        for i in range(n if loop else n-1):
            a, b = j*n+i, j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    samples = [v for row in rows for v in row]
    mesh([(x,-d,h) for x,d,h,_ in samples], faces, "ffffff")
    palette[-len(samples):] = [color for *_,color in samples]


def mound(x, d, h, w, length, height, bottom, top, n=7):
    """Roches bombées et légèrement asymétriques."""
    rows = []
    for dz, radius in [(-1,.09),(-.38,.98),(.43,.88),(.86,.56),(1,.07)]:
        row = []
        for j in range(n):
            angle = tau*j/n
            k = radius*(1+.11*sin(3*angle+x+d)+.08*cos(5*angle+h))
            color = blend(bottom,top,.49+.48*dz-.19*cos(angle))
            row.append((x+w*cos(angle)*k,d+length*sin(angle)*k,h+dz*height,color))
        rows.append(row)
    cap = len(palette)
    surface(rows, True)
    # Fermer les pôles à l'aide des mêmes sommets, sans couper les normales lissées.
    faces.extend((range(cap+n-1,cap-1,-1), range(cap+4*n,cap+5*n)))


# Les quatre motifs dessinés dans js/vegetation.js sont partagés par les deux paysages.
# u = 0 réserve les sommets du terrain, des pierres et du bois, immobiles.
foliage_uv = {}
foliage_normal = {}


def spray(x, d, h, w, height, angle, tilt, tile, color="ffffff", centre=None):
    """Plan incliné ancré à sa base. Les bouquets se recouvrent en profondeur."""
    dx, dd = .5*w*cos(angle), .5*w*sin(angle)
    tx, td = -tilt*sin(angle), tilt*cos(angle)
    start = len(verts)
    mesh([(x-dx,-d+dd,h), (x+dx,-d-dd,h),
          (x+dx+tx,-d-dd-td,h+height), (x-dx+tx,-d+dd-td,h+height)],
         [(0,1,2,3)], color)
    for i, (u,v) in enumerate(((0,0),(1,0),(1,1),(0,1))):
        # La lumière tourne autour du houppier entier, pas autour de chaque carte de feuilles.
        a,b,c = verts[start+i]
        if centre:
            normal = Vector((a-centre[0], b-centre[1], c-centre[2]+.12*w))
        else:
            normal = Vector(((u-.5)*1.1, .55, .35+.75*v))
        foliage_normal[start+i] = normal.normalized()
        foliage_uv[start+i] = ((tile%2 + .01 + .98*u)/2, (1-tile//2 + .01 + .98*v)/2)


def trunk(x,d,h,size,lean,thickness,depth=0):
    rows = []
    for k,r in [(0,1.5),(.18,.95),(.58,.68),(1,.28)]:
        row = []
        for j in range(7):
            a = tau*j/7
            row.append((x+lean*k*(.53+.47*k)+thickness*r*cos(a), d+depth*k+thickness*r*sin(a),
                        h+(k-.055)*size, blend("503331","db9d56", .33-.24*cos(a)+.11*sin(j*4)+.18*k)))
        rows.append(row)
    surface(rows, True)


def hills():
    # Deux chaînes en volume. La vallée reste basse au milieu, face au soleil.
    for j in range(2):
        rows = []
        for t in range(7):
            u = t/6
            row = []
            for i in range(-65,66):
                x = .68*i
                d = 22 + j*11 + 15*u + 1.15*sin(x*.31+j)
                peaks = (1.47+.75*j + .42*cos(.63*x+j)+.21*sin(1.34*x+j)
                         + .12*sin(x*2.9+j) + min(1,abs((x+2)/12))*(1.9+.68*sin(x*.85)))
                h = -.36 + peaks*sin(pi*u)**1.37
                base, tip = (("5e9886","9fbe9c"), ("8ab3ae","bdd4c5"))[j]
                row.append((x,d,h,blend(base,tip,.15+.7*sin(pi*u)+.1*sin(x*.82))))
            rows.append(row)
        surface(rows)


RACCORD = 8.7   # là où s'arrêtent les dalles de pelouse (LAND.chien.far de js/rooms.js)


def doux(a,b,t):
    t = min(1, max(0, (t-a)/(b-a)))
    return t*t*(3-2*t)


# Le relief part de la pelouse sans pli. Même formule dans js/lisieres.js, qui y pose les brins d'herbe.
def meadow_height(x,d):
    k = doux(RACCORD,RACCORD+4.5,d)
    return k*(.17+.27*sin(.39*x+d*.6)+.14*sin(x*.75-d*.6)
              +min(1,abs(x/6))*(.48+.38*cos(.83*x+d*.5)))


def trail(d):
    return 2.45*sin(.71*d-.8) + .64*cos(1.5*d)


# Le pré a la matière de la pelouse, dont la texture multiplie les couleurs (windMaterial de js/vegetation.js).
# Ces parts moyennes sont compensées ici, pour que la couleur écrite soit celle qu'on voit au loin.
HERBE = (.70, .73, .47)


def sous_herbe(color):
    out = []
    for v,k in zip(bytes.fromhex(color),HERBE):
        c = v/255
        c = c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
        c = min(1, c/k)
        out.append(round(255*(12.92*c if c <= .0031308 else 1.055*c**(1/2.4)-.055)))
    return bytes(out).hex()


def shade_ground(start, stop, roots):
    """Cuire la pénombre des feuillages directement sur les sommets du terrain."""
    for i in range(start,stop):
        x,d,_ = verts[i]
        shade = 0
        for u,v,r in roots:
            if abs(x-u)>r*2 or abs(d-v)>r*2:
                continue
            k = ((x-u)/r)**2 + ((d-v)/r)**2
            shade = max(shade, .77*exp(-k*1.35) + .21*exp(-k*5))
        if shade:
            palette[i] = blend(palette[i], "254f41", shade)


def pre_rows(rng):
    """Le pré du fond : au raccord, c'est la pelouse (même hauteur, même couleur) ; il prend ses teintes peu à peu."""
    rows = []
    # Le sentier est découpé dans le relief pour suivre chaque ondulation.
    for j in range(33):
        d = RACCORD+j*.55 if j else 8.3   # passe sous la pelouse : aucun jour au raccord
        x0 = trail(d)
        w = .14+.43*exp(-.15*(d-8.7))
        row = []
        for i in range(-36,37):
            sign = 1 if i>0 else -1
            r = abs(i)
            off = (0,w*.85,w+.1)[r] if r<3 else w+.1+.485*(r-2)+.78*max(0,r-21)**1.27
            x = x0+sign*off
            sol, herbe = pelouse(x+4, RACCORD-d)
            pres = 1-doux(RACCORD,RACCORD+4.5,d)
            h = meadow_height(x,d) + sol*pres - (0 if j else .05)
            # Le passage n'est pas une ligne : il ondule de plusieurs mètres selon l'endroit.
            flou = 2.1*sin(.47*x+1.3)+1.2*sin(1.13*x-.6*d)
            loin = doux(9.6,21,d+flou*doux(RACCORD,12,d))
            tint = .46 + .25*sin(.9*x-.87*d)+.18*cos(.73*x+d*.42)+.11*rng.random()
            color = blend("649755","c9cf66",tint)
            color = blend(herbe,sous_herbe(blend(color,"7ab098",(d-13)*.064)),loin)
            if r < 2:
                color = blend(color, sous_herbe("f3cc8e" if r==0 else "dfb776"), min(doux(RACCORD+.3,13,d), (32-j)/11))
            row.append((x,d,h,color))
        rows.append(row)
    return rows


def pre():
    """Exporté à part (pre.glb) : la prairie et le salon lui donnent la matière de la pelouse."""
    surface(PRE["rows"])
    shade_ground(0,len(verts),PRE["roots"])
    for i in range(len(palette)):   # l'ombre des feuillages reste à l'écart du raccord
        if -verts[i][1] <= RACCORD:
            palette[i] = PRE["bord"][i]


PRE = {}


def meadow():
    rng = Random(865)
    rows = pre_rows(rng)
    roots = []
    PRE.update(rows=rows, roots=roots, bord=[c for row in rows for *_,c in row])
    # Le trajet doit être lisible entre les bosquets du premier plan.
    for x,d,size in [(-4.65,11.8,3.48),(4.85,12.6,3.92),(3.5,15,2.53),
                     (-6.7,15.2,2.3),(-10,16,3),(10.9,11.55,3.2),
                     (13.7,14,2.55),(-13.1,13.2,3.2)]:
        tree(rng,x,d,size)
        roots.append((x,d,size*.53))
    for i in range(22):
        x,d = -22+i*2.02, rng.uniform(15.7,20.5)
        if abs(x)<3.15:
            continue
        taille = rng.uniform(1,2.35)
        sauf_maisons(lambda: tree(rng,x,d,taille,small=True),x,d,.5)
        if not degage(x,d,.5):
            roots.append((x,d,.87))
    for j in range(41):
        x,d = rng.uniform(-14,14), rng.uniform(9.4,16)
        if abs(x-trail(d)) < 1:
            continue
        scale = rng.uniform(.14,.41)
        roots.append((x,d,scale*1.84))
        tone = rng.choice(["acc480","a9c59e","c0d795"])
        for i in range(3):
            spray(x,d,meadow_height(x,d)-.04,scale*3.6,scale*2,i*1.05,scale*.86,1,tone)
    for j in range(240):
        # Les fleurs se font attendre : rares au bord de la pelouse, nombreuses plus loin
        x,d = rng.uniform(-14,14),RACCORD+.4+6.2*rng.random()**.62
        if abs(x-trail(d))<.64:
            continue
        h = meadow_height(x,d)-.02
        size = rng.uniform(.10,.31)
        spray(x,d,h,size*3.8,size*1.6,.48*cos(j*2.4),size*.55,3)
        if j%3==0:
            s = size*.28
            mound(x,d,h+size*.74,s,s,s,"ffb43d",rng.choice(["fffac8","ffc28e","fffefd"]),4)
    copse(rng,True)
    undergrowth()


def undergrowth():
    """Au bord du pré : grandes marguerites, trèfles et quelques champignons des bois."""
    rnd = Random(412)
    for i in range(17):
        x, d = -8.4+i*1.05+rnd.uniform(-.6,.6), rnd.uniform(9.1,13.2)
        if abs(x-trail(d)) < .8:
            continue
        h = meadow_height(x,d)-.02
        if i%4 == 1:
            for k in range(3):
                s = (.15,.105,.075)[k]*rnd.uniform(.9,1.15)
                u, v = x+(0,.2,-.16)[k], d-(0,.1,.12)[k]
                mound(u,v,h+s*.8,s*.36,s*.36,s*.95,"d8c7b0","fbf3e6",10)
                mound(u,v,h+s*1.85,s*1.05,s*1.05,s*.55,"b9695a","d98d76",14)
            continue
        for k in range(2):
            u, v, s = x+rnd.uniform(-.3,.3), d+rnd.uniform(-.2,.2), rnd.uniform(.075,.11)
            top = h+rnd.uniform(.26,.46)
            tuft(u,v,h,top-h)
            petal = ("fffdf8","ffe3dc","f4ecff")[(i+k)%3]
            marguerite(u,-v+.03,top,s*1.35,petal)


def tree(rng,x,d,size,small=False):
    h = meadow_height(x,d)-.12
    lean = rng.uniform(-.13,.13)*size
    trunk(x,d,h,size*.86,lean,.048*size)
    tone = rng.choice(["eaffce","ffef9f","d4ffed"])
    # Même séquence que les anciens houppiers. Un autre générateur pour les rameaux.
    twigs = Random(round(1000*d+x))
    for i in range(3 if small else 7):
        a = i*2.4 + x
        r = 0 if i==0 else size*.32
        w = size*(.32 if i==0 else rng.uniform(.18,.29))
        y = size*(.86 if i==0 else rng.uniform(.51,.81))
        bx, bd = x+lean+r*cos(a), d+r*sin(a)
        if i and not small:
            trunk(x+.28*lean,d,h+y*.50,y*.56,bx-x-.28*lean,size*.024,bd-d)
        for j in range(3 if small else 10):
            theta = j*2.4+a
            k = twigs.uniform(.44,1.0)
            shade = blend("719898",tone,.34+.64*k)
            spray(bx+w*.74*cos(theta),bd+w*.71*sin(theta),h+y+w*(k-1.42),
                  w*twigs.uniform(1.48,2.42),w*twigs.uniform(1.2,1.84),
                  theta,w*twigs.uniform(-1.35,1.35),i%2,shade,
                  (x+lean,-d,h+size*.52))


def sauf_maisons(plante, x, d, marge=0):
    """Plante, puis retire si une maison est là (tools/voisins_blender.py) : les tirages au sort suivants ne changent pas."""
    avant = len(verts), len(faces)
    plante()
    if degage(x,d,marge):
        for i in range(avant[0], len(verts)):
            foliage_uv.pop(i,None); foliage_normal.pop(i,None)
        del verts[avant[0]:], palette[avant[0]:], grains[avant[0]:], faces[avant[1]:]


def tuft(x,d,h,s):
    for i in range(-1,2):
        mesh([(x-.039,-d,h),(x+.042,-d,h),(x+s*i*.66,-d-.03,h+s*(1-.31*abs(i)))],
             [(0,1,2)], "c7d957" if i else "9fb843")


def copse(rng, hameau=False):
    for i in range(47):
        x = i*.95-22
        d = rng.uniform(21,24)
        w = rng.uniform(.58,1.15)
        h = .46+.37*sin(x*.66)+.22*cos(x*.3)+rng.uniform(-.21,.2)
        if hameau and degage(x,d,.2):
            continue
        spray(x,d,-.21,3.7*w,1.3+h,.29*sin(i),w,i%2,"96c8c0")


def palm(x,d,h,size,lean):
    trunk(x,d,h,size,lean,.042*size)
    for i in range(10):
        a = i*2.4
        reach = size*(.58-.016*i)
        rows = []
        for j in range(6):
            t = j/5
            w = reach*(.008+.148*sin(pi*t)**.64)
            z = h+size*(.94 + t*(.42+.04*i)-.85*t*t)
            row = []
            for side in (-1,0,1):
                row.append((x+lean+reach*t*cos(a)-side*w*sin(a),
                            d+reach*t*sin(a)+side*w*cos(a),
                            z+(.38*w if not side else 0),
                            blend("2f8f63","a8dc6c",.53*t+.036*i+.14*(1-abs(side)))))
            rows.append(row)
        surface(rows)


def lagoon():
    rng = Random(82)
    # La rive lointaine se soulève avant la fin de la surface de l'eau (d = 20).
    rows = []
    for j in range(11):
        row = []
        for i in range(-60,61):
            x = .7*i
            d = 18.5 + j*.86 + .53*sin(x*.85)
            h = -.23 + .66*sin(pi*j/10)**.65 * (1+.28*cos(.67*x))
            color = blend("efd9c6","7fb08a",j*.45)
            row.append((x,d,h,color))
        rows.append(row)
    surface(rows)
    copse(rng)
    for x,d,r in [(-6.9,13,3.54),(6.16,14.4,4.32),(-11,15,2.4),
                  (11.5,13,2.83),(-16,14,4),(16.4,16,3.5)]:
        start = len(verts)
        rows = []
        for radius,height,shade in [(1.13,-.23,"c7a997"),(1,.05,"ffe0bd"),
                                    (.9,.18,"dcd7a8"),(.71,.34,"a3c47c"),(.46,.51,"7fae6d"),
                                    (.02,.61,"74a568")]:
            row = []
            for j in range(28):
                a = tau*j/28
                scale = radius*r*(1+.07*sin(5*a+x)+.04*sin(8*a))
                row.append((x+scale*cos(a),d+.49*scale*sin(a),height,shade))
            rows.append(row)
        surface(rows,True)
        soil_end = len(verts)
        roots = [(x,d,r*.46)]
        for i in range(11):
            a = i*2.4
            w = r*rng.uniform(.09,.23)
            roots.append((x+r*.51*cos(a),d+r*.22*sin(a),w*1.46))
            tone = rng.choice(["d6f693","b3f3ba","c8f59a"])
            if i%3 == 0:
                # Bougainvilliers en fleur sur les îlots
                for m in range(6):
                    b = m*2.4
                    marguerite(x+r*.48*cos(a)+w*1.1*cos(b),-(d+r*.22*sin(a)-w*.9),.45+w*(1.1+.8*sin(b)),w*.42,("ff5fa2","ff86bd","f04c8c")[m%3],"fff0c4",5,.56)
            for j in range(4):
                spray(x+r*.48*cos(a),d+r*.22*sin(a),.33,w*3.4,w*2.1,
                      j*.81+.29*cos(a),w*1.2,2,tone)
        for i in range(8):
            a = pi*(1+rng.random())
            w = rng.uniform(.14,.46)
            roots.append((x+.94*r*cos(a),d+.45*r*sin(a),w*1.55))
            mound(x+.94*r*cos(a),d+.45*r*sin(a),.1,w,w*.84,w*.72,"a08d8a","ecdccf",12)
        for i in range(36):
            a = i*2.4
            tuft(x+.78*r*cos(a),d+.37*r*sin(a),.22,.13+.27*rng.random())
        inward = 1 if x<0 else -1
        shade_ground(start,soil_end,roots)
        palm(x+inward*r*.45,d,.38,r*.65,.6*inward)
        palm(x-inward*r*.19,d-.12,.51,r*.82,-.37*inward)
    for x in (-7.7,-8.7,3.2,5.6,9.2,-12,14):
        taille, penche = rng.uniform(1,2.15), rng.uniform(-.75,.75)
        if not degage(x,20.2,.5,True):   # jamais à travers une cabane
            palm(x,20.2,.23,taille,penche)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "paysages"
    out.mkdir(exist_ok=True)
    for species,draw,offset in [("chien",meadow,-47),("pre",pre,-47),("capybara",lagoon,47)]:
        collection = bpy.data.collections.new("COL_" + species)
        bpy.context.scene.collection.children.link(collection)
        draw()
        if species != "pre":
            hills()
        obj = finish("SM_Paysage_" + species, 0)
        uv = obj.data.uv_layers.new(name="Feuillage")
        for loop in obj.data.loops:
            uv.data[loop.index].uv = foliage_uv.get(loop.vertex_index, (0,0))
        foliage_uv.clear()
        collection.objects.link(obj)
        bpy.context.scene.collection.objects.unlink(obj)
        for face in obj.data.polygons:
            face.use_smooth = True
        obj.data.normals_split_custom_set_from_vertices(
            [foliage_normal.get(v.index, v.normal) for v in obj.data.vertices])
        foliage_normal.clear()
        count = len(obj.data.loop_triangles)
        assert 0 < count <= 25_000, (species, count)
        print(species, count, "triangles", flush=True)
        obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(out / (species + ".glb")),
                                  use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_materials="NONE",
                                  export_active_vertex_color_when_no_material=True,
                                  export_animations=False)
        obj.select_set(False)
        obj.location.x = offset
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 109
                view.region_3d.view_location = (0,25,0)
                view.region_3d.view_rotation = (cos(.56),sin(.56),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "paysages.blend"), compress=True)


if __name__ == "__main__":
    build()
