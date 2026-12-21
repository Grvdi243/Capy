"""Blender 4.5 — accessoires du Bazar. x à droite, y vers le joueur, z en hauteur."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import beam, box, finish, lathe, mesh, oval, panel

INK = "30212d"
CREAM = "fff4c9"
CORAL = "f05140"
GOLD = "ffbf24"


def loft(rows, color):
    """Relie des sections fermées orientées dans le sens de progression."""
    n = len(rows[0])
    last = (len(rows)-1)*n
    faces = [(i+j, i+(j+1)%n, i+(j+1)%n+n, i+j+n)
             for i in range(0, last, n) for j in range(n)]
    mesh([p for row in rows for p in row], [range(n-1,-1,-1), *faces, range(last,last+n)], color)


def fish():
    # Profil fuselé, tête à droite. Les deux flancs restent visibles dans les sauts.
    panel([(-.33,-.135), (-.15,-.03), (-.15,.03), (-.33,.135), (-.29,0)], 0, .04, CORAL)
    panel([(-.12,.08), (.115,.085), (-.025,.18), (-.14,.176)], 0, .036, CORAL)
    sections = [(-.205,.03), (-.07,.121), (.08,.16), (.195,.139), (.28,.094), (.32,.036)]
    loft([[(x, -.76*r*cos(i*tau/10), r*sin(i*tau/10)) for i in range(10)]
          for x,r in sections], "ff9219")
    for s in (-1, 1):
        oval(.045,s*.116,-.02,.079,.023,.064,CREAM)
        oval(-.035,s*.14,-.035,.069,.021,.04,CORAL)
        oval(.204,s*.094,.031,.064,.03,.067,CREAM,12)
        oval(.216,s*.12,.033,.039,.014,.044,INK)
        oval(.225,s*.134,.05,.014,.006,.014,"ffffff",6)
    oval(.309,0,-.027,.023,.047,.032,CORAL)


def dune():
    # Vent de travers, crête déportée et fin liseré de sable clair.
    def ring(r,z):
        return [(1.48*r*cos(a)+.46*z, -.9*r*sin(a)+.15*z,
                 z*(1+.18*r*sin(3*a+.4))) for a in (i*tau/24 for i in range(24))]
    loft([ring(1,0), ring(.86,.14), ring(.56,.44)], "e7aa59")
    loft([ring(.56,.44), ring(.29,.689), ring(.10,.795)], "ffda84")


def funnel():
    # Cœur sombre et bourrelets en hélice. L'axe ploie vers le sommet.
    def point(t, a, dr=0, dz=0):
        r = .175 + 1.02*t**1.45 + dr
        return (.18*sin(t*tau)+r*cos(a), .10*sin(9*t)+r*sin(a), t*4.2+dz)

    loft([[point(i/32, -j*tau/24) for j in range(24)] for i in range(33)], "526885")

    def spiral(start, end, phase, width, thick, color):
        rings = []
        steps = round(155*(end-start))
        for i in range(steps+1):
            t = start+(end-start)*i/steps
            a = -tau*5.2*t+phase
            fade = min(1, .06+min(i,steps-i)*.32)
            rings.append([point(t, a, (.5+t)*width*fade*cos(j*tau/8)+width*.6,
                                -thick*fade*sin(j*tau/8)) for j in range(8)])
        loft(rings, color)

    spiral(.065, .942, 0, .121, .299, "8eacca")
    spiral(.07, .943, 2.45, .092, .105, "bfdeea")
    for i in range(5):
        spiral(.052+.19*i, .145+.19*i, -.32, .195, .045, "e6f4f3")
    for i in range(9):
        a = i*tau/9
        oval(.97*cos(a),.97*sin(a),4.04+.125*cos(3*a),.56,.56,.464,
             ("96b6d2","7791b5","c1d9e8")[i%3],10)


def leaf():
    # Feuille incurvée sur l'eau et vue de chaque côté durant la tornade.
    stations = [(-.15,.016,.028),(-.076,.079,0),(.02,.097,.012),(.108,.065,.037),(.175,.004,.079)]
    loft([[(x,-w,z+.53*w),(x,0,z+.009),(x,w,z-.27*w),(x,0,z-.01)]
          for x,w,z in stations],"93bc42")
    beam(-.175,.041,-.06,.009,0,.015,.017,"547b34")
    beam(-.06,.009,.118,.053,0,.015,.017,"547b34")


def bead(x,y,z,w,d,h,color):
    """Petits détails fréquents de l'essaim et des bouquets."""
    lathe(x,y,[(w*.5,z-h*.88),(w,z),(w*.5,z+h*.88)],color,6,d/w)


def bee():
    # Deux bandes noires et des ailes claires lisibles même en essaim.
    bands = [(-.133,.022),(-.109,.056),(-.074,.074),(-.034,.081),(.004,.078),(.053,.056)]
    for i,ends in enumerate(zip(bands,bands[1:])):
        loft([[(x,-r*cos(a*tau/8),r*sin(a*tau/8)) for a in range(8)]
              for x,r in ends], INK if i%2 else GOLD)
    oval(.081,0,.005,.064,.067,.067,INK,8)
    for s in (-1,1):
        bead(.099,s*.055,.022,.018,.014,.026,CREAM)
        wings = [(.022,.059,.022),(.071,.104,.052),(.103,.14,.044),(.118,.151,.02)]
        loft([[(-.59*z+r*cos(a*tau/6),s*y-.36*r*sin(a*tau/6),z)
               for a in range(6)] for y,z,r in wings],"d6faff")
    panel([(-.155,-.008),(-.11,-.028),(-.11,.009)],0,.025,INK)


def honey():
    lathe(0,0,[(.155,0),(.216,.048),(.24,.23),(.22,.31),(.173,.38)],"d6761b")
    lathe(0,0,[(.236,.165),(.245,.224),(.231,.286)],CREAM)
    lathe(0,0,[(.176,.352),(.217,.379),(.217,.44),(.186,.45),(.16,.44),(.16,.378)],"884127")
    lathe(0,0,[(.158,.346),(.158,.384)],GOLD)
    for i,h in enumerate([.088,.052,.109,.045,.089,.059,.073]):
        a = i*tau/7+.32
        oval(.216*cos(a),.216*sin(a),.43-h,.042,.042,h+.014,GOLD)
    for s in (-1,1):
        oval(0,s*.245,.223,.053,.012,.055,"bf5a20",6)


def flowers(color):
    lathe(0,0,[(.142,0),(.203,.284)],color)
    lathe(0,0,[(.168,.205),(.199,.211),(.203,.245)],"ffde98")
    lathe(0,0,[(.216,.267),(.224,.348),(.20,.363)],color)
    lathe(0,0,[(.173,.358),(.189,.366)],"613a34")
    for x,h in [(-.127,.541),(.119,.519),(.017,.655)]:
        beam(0,.35,x,h,-.025,.019,.018,"4a7e44")
        oval(x*1.35,0,.433,.102,.056,.043,"76ac40")
        for j in range(5):
            a = j*tau/5+.42
            bead(x+.071*cos(a),0,h+.071*sin(a),.055,.031,.053,
                 CREAM if x == .017 else "ff846f")
        bead(x,.029,h,.051,.035,.051,GOLD)


FUR, SHADE, MUZZLE = "985034", "653127", "ffc486"
# Les cinq pièces conservent le même plan de contact, donné par la base de l'ovale du pied.
FOOT_Z, FOOT_RADIUS = .185, .197
BEAR_FLOOR = FOOT_Z - .94*FOOT_RADIUS


def bear_arm(s):
    # Bras levés en décalé, gros coussinets et pattes en plein élan.
    reach = .26+.095*s
    oval(.585*s,.07,1.056,.228,.299,.26,FUR,12)
    oval(.66*s,reach,1.13+.095*s,.222,.241,.248,SHADE,12)
    oval(.66*s,reach+.222,1.092+.095*s,.103,.042,.093,"ed9464")
    for k in (-1,0,1):
        oval(.66*s+.105*k,reach+.198,1.23+.095*s-.034*abs(k),
             .037,.03,.045,MUZZLE,6)


def bear_leg(s):
    oval(.319*s,-s*.104,.41,.224,.254,.285,FUR,12)
    oval(.325*s,.102-s*.238,FOOT_Z,.238,.287,FOOT_RADIUS,SHADE,12)
    for k in (-1,0,1):
        oval(.325*s+.104*k,.362-s*.238-.035*abs(k),.178,.046,.04,.043,MUZZLE,6)


def bear():
    oval(0,0,.847,.618,.482,.68,FUR,16)
    oval(0,.354,.836,.418,.183,.517,"e79456",14)
    oval(0,-.48,.606,.142,.135,.149,SHADE)
    oval(0,.028,1.623,.642,.523,.555,FUR,20)
    for s in (-1,1):
        oval(.461*s,0,1.995,.213,.134,.211,SHADE,12)
        oval(.461*s,.105,1.995,.146,.069,.143,"e79161",12)
        # Les pupilles convergent vers le miel.
        oval(.253*s,.476,1.73,.102,.041,.124,CREAM,12)
        oval(.232*s,.509,1.723,.062,.032,.087,INK,12)
        oval(.232*s-.016,.535,1.762,.019,.01,.024,"ffffff")
        beam(.145*s,1.827,.343*s,1.918,.455,.049,.057,SHADE)
        oval(.379*s,.43,1.541,.074,.026,.043,"ec7b56")
    oval(0,.533,1.503,.298,.188,.23,MUZZLE,16)
    oval(0,.687,1.447,.146,.049,.093,INK,12)
    oval(.042,.721,1.395,.078,.037,.049,"ff7370",10)
    oval(0,.705,1.605,.147,.086,.092,INK,14)
    oval(-.046,.776,1.637,.039,.011,.013,"b77e74")


def tree():
    lathe(0,0,[(.31,0),(.204,.46),(.131,1.56),(.089,2.52)],"864a32",10)
    for s in (-1,1):
        beam(0,1.27+.13*s,.818*s,2.24,0,.176,.195,"9e5934")
        beam(.07*s,.07,.533*s,.09,0,.116,.14,"864a32")
    for i in range(7):
        a = tau*i/7
        oval(.74*cos(a),.68*sin(a),2.382+.21*cos(3*a),.68,.632,.598,
             ("548742","81a339","387751","8cb648")[i%4],10)
    for i in range(3):
        a = tau*i/3+.22
        oval(.41*cos(a),.46*sin(a),3.01+.117*sin(2*a),.793,.723,.735,
             ("719f40","a0c043","75a951")[i],12)
    for x,y,z in [(-.79,.891,2.42),(.18,1.151,2.31),(.975,.828,2.267),(-.23,1.077,2.948)]:
        oval(x,y,z,.117,.123,.119,CORAL)
        oval(x+.068,y,z+.118,.085,.043,.039,"e1d650")


def crack():
    # Brèches de largeur décroissante, flanc de terre et ramifications.
    def fracture(path, width, base):
        rows = []
        for i,(x,y) in enumerate(path):
            j = min(i+1,len(path)-1)
            k = max(0,i-1)
            dx,dy = path[j][0]-path[k][0],path[j][1]-path[k][1]
            r = width*(1-.98*i/(len(path)-1))/(dx*dx+dy*dy)**.5
            rows.append([(x-s*dy*r,y+s*dx*r,base+z)
                         for s,z in [(-1,0),(-1,.018),(1,.018),(1,0)]])
        loft(rows,"4a2b28")

    for i in range(8):
        a = tau*i/8
        dx,dy = cos(a),sin(a)

        def at(r,off):
            return 2*r*dx-off*dy, 1.5*r*dy+off*dx

        path = [at(j/6,.14*sin(j*4+i)*sin(j*pi/6)) for j in range(7)]
        fracture(path,.102,.001*i)
        fracture([path[2],at(.37,.28),at(.49,.245),at(.555,.465)],.049,.009)
        x,y = path[2]
        bead(x-.127*dy,y+.127*dx,.066,.136,.092,.07,"aa713f")


def robot():
    case = "173944"
    lathe(0,0,[(.394,0),(.502,.023),(.558,.075),(.577,.213),(.533,.25)],case,28)
    lathe(0,0,[(.552,.201),(.581,.213),(.563,.265),(.526,.287)],CORAL,28)
    lathe(0,0,[(.54,.254),(.52,.301),(.419,.322)],"ffeed2",28)
    lathe(0,-.165,[(.189,.317),(.172,.383)],case,18)
    lathe(0,-.165,[(.143,.38),(.126,.398)],"68e2d4")
    lathe(0,.224,[(.081,.32),(.061,.34)],CORAL)
    for s in (-1,1):
        beam(.066*s,.113,.202*s,.163,.561,.044,.039,"68fff6")
        for j in range(3):
            a = .05+.45*j
            # Brossettes avant en éventail.
            x,y = .446*s,.264
            brush = [(.0,-.025),(.0,.025),(.251,.038),(.236,-.038)]
            rows = [[(x+s*(u*cos(a)-v*sin(a)), y+u*sin(a)+v*cos(a), z)
                     for u,v in brush] for z in (.015,.046)]
            loft(rows[::s],"498b8a")


def roll():
    lathe(0,0,[(.165,0),(.181,.014),(.181,.385),(.17,.398),(.078,.398),
               (.078,.046)],"fffdf0",20)
    lathe(0,0,[(.079,.386),(.079,.4),(.065,.4),(.065,.045)],"ae7950")
    lathe(0,0,[(.065,.044),(.065,.055)],"634337")
    # Le dernier feuillet se recourbe vers l'avant.
    rows = []
    for y,z in [(.11,.38),(.176,.351),(.201,.261),(.223,.144),(.29,.089)]:
        rows.append([(x,y+d,z) for x,d in [(-.135,-.004),(.135,-.004),(.135,.004),(-.135,.004)]])
    loft(rows,"ece9d8")


def cushion():
    # Carré gonflé, coins pincés et galon doré.
    def ring(r,z):
        points = []
        for i in range(32):
            a = i*tau/32
            u,v = cos(a),-sin(a)
            scale = r/(max(abs(u),abs(v))+.067*sin(4*a)**2)
            points.append((.6*scale*u,.469*scale*v,z*(1-.46*r*abs(sin(2*a))**4)))
        return points

    for side in (-1,1):
        rows = [ring(1,.018*side),ring(.78,.117*side),ring(.49,.178*side),
                ring(.272,.174*side),ring(.067,.129*side)]
        loft(rows[::side],"e44959")
        oval(0,0,.142*side,.066,.066,.035,GOLD)
    loft([ring(1.026,-.022),ring(1.026,.022)],"ffda82")


def feather():
    panel([(-.175,-.039),(-.089,-.072),(.039,-.055),(.018,-.033),
           (.091,-.046),(.203,.066),(.04,.068),(-.037,.031),
           (-.024,.055),(-.11,.03)],0,.011,"fffef2")
    beam(-.211,-.066,.165,.047,0,.013,.019,"e4c09b")


def carton():
    kraft, tape = "cf8946", "ffe59e"
    box(0,0,.405,.996,.996,.79,kraft)
    box(0,0,.033,1,1,.066,"b87438")
    box(0,0,.8,.955,.955,.018,"804224")
    for s in (-1,1):
        # Rabats pliés sur le dessus, fente centrale.
        beam(.491*s,.801,.034*s,.851,0,.025,.995,"ebb168")
        box(0,.501*s,.412,.162,.017,.813,tape)
        box(s*.269,.501*s,.511,.315,.019,.214,CREAM)
        for k in range(5):
            box(s*(.19+.03*k),.513*s,.544,.009+.003*(k%3),.006,.095,INK)
        box(s*.28,.514*s,.45,.198,.006,.02,"ad6044")
        # Paire de flèches sur le coin opposé.
        for x in (.206,.339):
            box(-s*x,.508*s,.246,.048,.022,.171,"75412c")
            panel([(-s*x-.061,.308),(-s*x+.061,.308),(-s*x,.393)],.511*s,.022,"75412c")
        box(s*.501,0,.625,.019,.341,.094,"3c2829")
        box(s*.501,0,.164,.015,.984,.085,"e7a255")


# Pivots de l'ours dans le repère Blender, avec les épaules et hanches à profondeur nulle.
BEAR_PIVOTS = {
    "Bear": (0,0,0),
    "BearArmL": (-.53,0,1.1), "BearArmR": (.53,0,1.1),
    "BearLegL": (-.319,0,.51), "BearLegR": (.319,0,.51),
}

# Décalages horizontaux dans le fichier de travail uniquement.
MODELS = {
    "capybara": [("Fish",fish,-5), ("Dune",dune,-2.58), ("Funnel",funnel,1.66), ("Leaf",leaf,4.24)],
    "chien": [("Bee",bee,-5.5), ("Honey",honey,-4.75), ("Pot",lambda: flowers("d25f3e"),-3.85),
              ("Bear",bear,-2.28),
              ("BearArmL",lambda: bear_arm(-1),-2.28), ("BearArmR",lambda: bear_arm(1),-2.28),
              ("BearLegL",lambda: bear_leg(-1),-2.28), ("BearLegR",lambda: bear_leg(1),-2.28),
              ("Tree",tree,.5), ("Crack",crack,4.43)],
    "chat": [("Robot",robot,-4), ("Roll",roll,-2.59), ("Cushion",cushion,-1),
             ("Feather",feather,.35), ("Box",carton,1.71), ("Flower",lambda: flowers("329b93"),3)],
}


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "bazar"
    out.mkdir(exist_ok=True)
    for row,(species,items) in enumerate(MODELS.items()):
        group = bpy.data.collections.new("COL_" + species)
        bpy.context.scene.collection.children.link(group)
        triangles = 0
        for name,draw,_ in items:
            draw()
            obj = finish(name,0)
            group.objects.link(obj)
            bpy.context.scene.collection.objects.unlink(obj)
            if name in BEAR_PIVOTS:
                obj.location = BEAR_PIVOTS[name]
                for vertex in obj.data.vertices:
                    vertex.co -= obj.location
                    vertex.co.z -= BEAR_FLOOR
            else:
                center = obj.bound_box[0][2]
                if name in {"Fish","Bee","Feather","Cushion"}:
                    center = (center+obj.bound_box[6][2])/2
                for vertex in obj.data.vertices:
                    vertex.co.z -= center
            if name not in {"Crack","Box","Leaf","Feather"}:
                for face in obj.data.polygons:
                    face.use_smooth = True
                obj.data.set_sharp_from_angle(angle=pi*.385)
            obj.data.update()
            triangles += len(obj.data.loop_triangles)
            obj.select_set(True)
        print(species, triangles, "triangles")
        assert 0 < triangles < 10_000
        bpy.ops.export_scene.gltf(filepath=str(out / (species + ".glb")),
                                  use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_materials="NONE",
                                  export_active_vertex_color_when_no_material=True,
                                  export_animations=False)
        for name,_,offset in items:
            obj = group.objects[name]
            obj.select_set(False)
            obj.location.x += offset
            obj.location.y += 5-row*5
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 15
                view.region_3d.view_rotation = (cos(.44),sin(.44),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "bazar.blend"), compress=True)


if __name__ == "__main__":
    build()
