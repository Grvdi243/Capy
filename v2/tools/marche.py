"""Étal de la vallée. Depuis la racine : blender -b --factory-startup -P v2/tools/marche.py"""
from math import cos, sin, tau, pi
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

# Un maillage par accessoire. x = droite, y = vers le joueur, z = hauteur.
verts, faces, palette = [], [], []
INK, WOOD, OAK, HONEY = "392524", "694132", "985939", "e5a645"
CREAM, LINEN, GLASS, TEAL = "ffe7b8", "fff2cf", "63989b", "27736e"
LEAF, MOSS, RED, CLAY = "487652", "90b451", "ce4c37", "ad4933"


def mesh(points, polygons, color):
    start = len(verts)
    verts.extend((x, -y, z) for x, y, z in points)
    faces.extend(tuple(start + i for i in f) for f in polygons)
    palette.extend([color] * len(points))


def finish(name, offset):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    assert not data.validate(), name
    if name in {"Pommier", "Maraicher"}:
        for polygon in data.polygons:
            polygon.use_smooth = True
    colors = data.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
    swatches = {c: [v / 255 for v in bytes.fromhex(c)] + [1] for c in set(palette)}
    for entry, color in zip(colors.data, palette):
        entry.color_srgb = swatches[color]
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location.x = offset
    verts.clear()
    faces.clear()
    palette.clear()


def panel(points, y, depth, color):
    """Profil de façade, contour antihoraire vu depuis la place."""
    n = len(points)
    sides = [(k, k+n, (k+1)%n+n, (k+1)%n) for k in range(n)]
    mesh([(x, y+d, z) for d in (depth/2, -depth/2) for x, z in points],
         [range(n), reversed(range(n, 2*n)), *sides], color)


def box(x, y, z, w, d, h, color):
    a, b = w/2, h/2
    panel([(x-a, z-b), (x+a, z-b), (x+a, z+b), (x-a, z+b)], y, d, color)


def beam(x1, z1, x2, z2, y, w, d, color):
    dx, dz = x2-x1, z2-z1
    r = .5*w/(dx*dx+dz*dz)**.5
    a, b = -dz*r, dx*r
    panel([(x1-a, z1-b), (x2-a, z2-b), (x2+a, z2+b), (x1+a, z1+b)], y, d, color)


def arch(x, y, base, top, w, d, color):
    r = w/2
    panel([(x-r, base), (x+r, base)] +
          [(x+r*cos(k*pi/12), top+r*sin(k*pi/12)) for k in range(13)], y, d, color)


def lathe(x, y, rings, color, n=16, depth=1):
    points = [(x+r*cos(tau*j/n), y-depth*r*sin(tau*j/n), z) for r, z in rings for j in range(n)]
    sides = [(i+j, i+(j+1)%n, i+(j+1)%n+n, i+j+n)
             for i in range(0, len(points)-n, n) for j in range(n)]
    mesh(points, [range(n-1, -1, -1), *sides, range(len(points)-n, len(points))], color)


def oval(x, y, z, w, d, h, color, n=8):
    lathe(x, y, [(r*w, z+a*h) for r, a in
                 ((.38,-.94),(.85,-.56),(1,0),(.85,.56),(.38,.94))], color, n, d/w)


BRASS, IRON, APPLE = "ffbc59", "50403d", "de4230"


def awning():
    # Chaque lé possède sa propre tranche et son revers ombré.
    profile = [(-1.04, 2.45), (-.75, 2.56), (-.48, 2.72), (-.24, 2.92),
               (-.08, 3.09), (0, 3.13), (.08, 3.09), (.24, 2.92),
               (.48, 2.72), (.75, 2.56), (.99, 2.47), (1.045, 2.43)]
    for j in range(-5, 6):
        x = j*.3
        color, shade = (RED, CLAY) if j%2 else (LINEN, "eec992")
        for (a, h), (b, k) in zip(profile, profile[1:]):
            # Avec le changement d'axe de mesh, la normale du dessus pointe vers +Z.
            mesh([(x+dx, y, z+t) for t in (0, -.048)
                  for y,z in ((a,h),(b,k)) for dx in (-.15,.15)],
                 [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)], color)
        for y in (-1.02,1.023):
            for dz, tint in ((-.019,shade),(0,color)):
                panel([(x-.148,2.426+dz)] +
                      [(x-.148*cos(i*pi/10),2.29+dz-.125*sin(i*pi/10)) for i in range(11)] +
                      [(x+.148,2.426+dz)], y, .046 if dz else .052, tint)
    box(0,0,3.04,3.34,.12,.12,WOOD)
    for s in (-1,1):
        for y in (-.78,.78):
            box(s*1.36,y,1.25,.115,.12,2.5,WOOD)
            beam(s*1.36,1.97,s*.88,2.42,y,.086,.093,OAK)
            for z in (.105,2.34):
                box(s*1.36,y,z,.143,.152,.113,OAK)
            for z in (2.31,2.35,2.39):
                box(s*1.36,y,z,.15,.16,.019,HONEY)
        box(0,s*.78,2.45,3.18,.12,.102,WOOD)
        box(s*1.36,0,2.42,.12,1.95,.11,WOOD)
        box(s*1.36,0,2.74,.107,.116,.61,WOOD)
        lantern(s*1.08,.75)


def lantern(x,y):
    lathe(x,y,[(.014,2.02),(.014,2.44)],INK,6)
    lathe(x,y,[(.099,1.68),(.127,1.94)],"ffdf75",8)
    lathe(x,y,[(.147,1.93),(.148,1.96),(.048,2.036),(.044,2.07)],INK,8)
    lathe(x,y,[(.041,1.613),(.137,1.67),(.136,1.705)],IRON,8)
    for s in (-1,1):
        for t in (-1,1):
            box(x+.078*s,y+.078*t,1.82,.024,.024,.26,IRON)
    oval(x,y,1.61,.034,.034,.044,BRASS)


def fruit(x,y,z,c):
    lathe(x,y,[(.044,z-.082),(.084,z-.035),(.093,z+.029),(.071,z+.076),(.031,z+.074),(.015,z+.061)],c,9)
    beam(x,z+.053,x+.026,z+.12,y,.013,.012,INK)
    oval(x+.043,y,z+.098,.043,.018,.016,LEAF,6)


def crate(x,y,z,c=None):
    box(x,y,z+.04,.754,.54,.08,WOOD)
    for s in (-1,1):
        for i in range(2):
            box(x,y+s*.265,z+.098+i*.124,.767,.037,.111,(OAK,"bc7947")[i])
            box(x+s*.36,y,z+.098+i*.124,.037,.526,.111,OAK)
        for t in (-1,1):
            box(x+s*.34,y+t*.238,z+.15,.057,.055,.299,WOOD)
            for h in (.1,.214):
                oval(x+s*.34,y+t*.284,z+h,.013,.007,.013,IRON,5)
    if c:
        box(x,y,z+.146,.665,.449,.047,WOOD)
        for i in range(3):
            for j in range(2):
                fruit(x+(i-1)*.201,y+(j-.5)*.198,z+.249,c)
        for i in (-1,1):
            fruit(x+i*.097,y,z+.383,c)
    else:
        beam(x-.31,z+.042,x+.31,z+.261,y+.295,.073,.028,"b87648")


def counter():
    box(0,.27,.39,2.48,1.03,.745,WOOD)
    for i in range(-7,8):
        box(i*.164,.789,.401,.158,.062,.741,(OAK,"ad6843","955335")[i%3])
    for h in (.088,.717):
        box(0,.824,h,2.54,.064,.091,WOOD)
    for j in range(5):
        box(0,-.213+.244*j,.815,2.674,.238,.084,"c68249")
    for j,c in enumerate((APPLE,MOSS,HONEY)):
        crate((j-1)*.831,.475,.861,c)
    crate(1.297,1.006,0)
    crate(1.282,1.006,.30,APPLE)
    crate(-1.226,1.006,0,APPLE)


def barrel(x,y):
    lathe(x,y,[(.298,0),(.344,.166),(.371,.447),(.34,.741),(.302,.881)],OAK,16)
    for h,r in ((.055,.327),(.257,.369),(.648,.36),(.837,.327)):
        lathe(x,y,[(r,h-.028),(r,h+.028)],IRON,16)
    lathe(x,y,[(.306,.865),(.306,.902),(.278,.902),(.278,.882)],WOOD,16)
    for i in range(-2,3):
        box(x+i*.099,y,.886,.094,2*(.277**2-(abs(i)*.099+.042)**2)**.5,.014,"bc7b47")


def wagon(x):
    box(x,0,.392,.11,1.03,.109,WOOD)
    box(x,0,.512,1.24,.704,.119,WOOD)
    for s in (-1,1):
        for i in range(3):
            box(x,.342*s,.592+i*.119,1.218,.059,.11,(OAK,"b77647",OAK)[i])
            box(x+.58*s,0,.592+i*.119,.056,.684,.11,OAK)
        for t in (-1,1):
            box(x+.518*t,.377*s,.705,.067,.042,.429,WOOD)
        y=.445*s
        for i in range(8):
            a=tau*i/8
            beam(x,.398,x+.37*cos(a),.398+.37*sin(a),y,.042,.042,OAK)
        for i in range(16):
            a=tau*i/16
            b=tau*(i+1)/16
            for r,w,d,c in ((.355,.068,.084,WOOD),(.391,.014,.091,IRON)):
                beam(x+r*cos(a),.398+r*sin(a),x+r*cos(b),.398+r*sin(b),y,w,d,c)
        oval(x,y,.398,.099,.098,.099,WOOD)
        oval(x,y+s*.082,.398,.051,.035,.051,IRON)
    for dx,h in ((-.298,.239),(.185,.343)):
        oval(x+dx,0,.856,.233,.237,h,"dca860")
        lathe(x+dx,0,[(.08,.8+h),(.052,.85+h),(.106,.926+h)],"c99654",8)
        lathe(x+dx,0,[(.074,.832+h),(.074,.86+h)],WOOD,8)


awning()
counter()
barrel(1.947,.45)
wagon(-2.506)
finish("Marche",0)

# Clôture de la berge. Petites irrégularités des planches et chevilles de bois.
for j in range(4):
    x = (j-1.5)*1.32
    h = .95+.065*sin(5*j)
    box(x,0,h*.5,.165,.161,h,WOOD)
    box(x,0,h,.19,.19,.085,OAK)
    for z in (.305,.69):
        for side in (-1,1):
            oval(x,.112*side,z,.027,.02,.027,IRON)
        if j<3:
            beam(x,z,x+1.32,z+.025*cos(j),0,.136,.11,"b37649")
            beam(x,z+.06,x+1.32,z+.06+.025*cos(j),0,.019,.113,"d69a60")
    if j!=2:
        for k in range(6):
            a = k*2.4
            oval(x+.28*cos(a),.25*sin(a),.084,.228,.18,.16+.064*cos(a),("65833a","90a538")[k%2])
finish("Cloture",-6)

# Couronne en bouquets, avec des pommes sur la périphérie pour lire leur silhouette.
lathe(0,0,[(.42,0),(.29,.27),(.177,1.34),(.12,2.4)],WOOD,10)
for s in (-1,1):
    beam(0,1.35,s*.81,2.49,0,.18,.18,WOOD)
for i in range(7):
    a = i*tau/7
    x,y = .92*cos(a),.92*sin(a)
    z = 2.73+.25*cos(a*3)
    oval(x,y,z,.99,.97,.94,("608337","829837","52773b")[i%3],12)
    for j in range(13):
        b = a+.86*sin(j*2.4)
        r = 1.64+.16*cos(j*2.4)
        h = z+.68*sin(j*1.3)
        oval(r*cos(b),r*sin(b),h,.37,.34,.32,("75943b","9aaa38","557a36")[j%3])
    for j in range(3):
        b = a+(j-1)*.31
        x,y,h = 2.03*cos(b),2.03*sin(b),z+.34*cos(4*i+j*2)
        oval(x,y,h,.164,.164,.171,APPLE,10)
        beam(x,h+.13,x+.037,h+.235,y,.025,.024,WOOD)
        oval(x+.106,y,h+.206,.102,.069,.043,MOSS)
oval(0,0,3.54,1.36,1.28,1.1,"94a63e",12)
finish("Pommier",6)

# Le maraîcher de la planche 11, mains libres et tablier noué.
SKIN, HAIR, VEST = "f1aa78", "462929", "9f5131"
for s in (-1,1):
    x = s*.148
    oval(x,.054,.096,.116,.178,.098,WOOD,12)
    lathe(x,0,[(.076,.125),(.083,.264),(.132,.34),(.145,.625)],"535642",12)
    lathe(x,0,[(.087,.177),(.09,.236)],"ac8459",12)
    oval(s*.383,.012,.887,.117,.141,.182,LINEN,12)
    oval(s*.432,.03,.687,.078,.083,.162,SKIN,12)
    lathe(s*.419,.031,[(.102,.743),(.11,.831)],CREAM,12)
    oval(s*.444,.062,.541,.077,.082,.105,SKIN,12)
    oval(s*.39,.117,.558,.04,.034,.057,SKIN)
oval(0,0,.659,.389,.286,.232,"535642",16)
lathe(0,0,[(.38,.522),(.391,.691),(.398,.819),(.344,.997),(.251,1.091),(.15,1.121)],VEST,24,.77)
lathe(0,0,[(.396,.554),(.404,.626)],WOOD,24,.78)
panel([(-.238,.346),(.238,.346),(.212,.578),(-.212,.578)],.297,.036,"c98d5d")
for s in (-1,1):
    beam(0,.944,s*.172,1.088,.228,.052,.059,LINEN)
    beam(0,.944,s*.057,.885,.281,.014,.021,CREAM)
    oval(s*.046,.284,.952,.036,.023,.024,CREAM)
oval(0,0,1.317,.33,.31,.351,HAIR,20)
oval(0,.081,1.307,.321,.29,.315,SKIN,24)
for s in (-1,1):
    oval(s*.31,.076,1.284,.062,.052,.077,SKIN)
    oval(s*.167,.321,1.251,.063,.021,.036,"ea8664")
    oval(s*.135,.069,1.558,.174,.241,.124,HAIR,14)
    beam(s*.062,1.424,s*.151,1.455,.341,.021,.019,HAIR)
    for i in range(6):
        x = i/5
        oval(s*(.087+.076*x),.35-.039*x,1.326+.019*sin(x*pi),.012,.013,.012,INK)
oval(0,.375,1.279,.068,.064,.055,"f19367",12)
for i in range(13):
    x = i/6-1
    oval(.101*x,.352-.017*x*x,1.18+.037*x*x,.013,.013,.01,WOOD)
finish("Maraicher",3.23)
# La scène Blender reste modifiable hors du site. Seul le GLB est livré par Vite.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.shading.color_type = 'VERTEX'
            area.spaces.active.region_3d.view_distance = 8
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "marche.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT / "marche.glb"),
                          export_format='GLB', export_vertex_color='ACTIVE',
                          export_active_vertex_color_when_no_material=True,
                          export_animations=False, export_materials='NONE')
