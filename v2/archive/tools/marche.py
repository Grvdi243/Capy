"""Étal de la vallée. Depuis la racine : blender -b --factory-startup -P v2/tools/marche.py"""
from math import cos, sin, tau, pi
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

# Un maillage par accessoire. x = droite, y = vers le joueur, z = hauteur.
verts, faces, palette = [], [], []
smooth = []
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
    for i in smooth:
        data.polygons[i].use_smooth = True
    smooth.clear()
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
    if min(w,d,h)<.034:
        panel([(x-a, z-b), (x+a, z-b), (x+a, z+b), (x-a, z+b)], y, d, color)
        return
    # Chanfreins qui attrapent le soleil sur les lattes.
    r = min(.016,.16*min(w,d,h))
    points = [(x+u,y+v,z+t) for v,c in ((d/2,r),(d/2-r,0),(-d/2+r,0),(-d/2,r))
              for u,t in ((-a+c,-b+c),(a-c,-b+c),(a-c,b-c),(-a+c,b-c))]
    sides = [(k+i,k+i+4,k+(i+1)%4+4,k+(i+1)%4) for k in (0,4,8) for i in range(4)]
    mesh(points,[(0,1,2,3),(15,14,13,12),*sides],color)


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
    smooth.extend(range(len(faces)+1,len(faces)+1+len(sides)))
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
        # Toile tendue sur les coutures et creusée au milieu de chaque lé.
        n = len(profile)*3
        quads = [(k,k+3,k+4,k+1) for k in range(n-3) if k%3!=2]
        smooth.extend(range(len(faces),len(faces)+2*len(quads)))
        mesh([(x+dx,y,z+t-(.016 if dx==0 else 0)) for t in (0,-.048)
              for y,z in profile for dx in (-.15,0,.15)],
             [*quads,*[tuple(n+i for i in reversed(q)) for q in quads],
              *[(k,k+n,k+n+3,k+3) for k in range(0,n-3,3)],
              *[(k,k+3,k+n+3,k+n) for k in range(2,n-3,3)]],color)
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
    k=sin(x*60+y*15)
    lathe(x,y,[(.044,z-.082),(.084,z-.035),(.093,z+.029),(.071,z+.076),(.031,z+.074),(.015,z+.061)],c,10)
    beam(x,z+.053,x+.026*k,z+.12,y,.013,.012,INK)
    oval(x+.043*k,y,z+.098,.043,.018,.016,LEAF,6)
    oval(x-.036,y+.069,z+.048,.015,.008,.012,"ffcb73",5)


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
            for h in (.586,.824):
                oval(x+.518*t,.401*s,h,.015,.008,.015,IRON,5)
        beam(x+.36,.49,x+1.62,.24,.264*s,.073,.064,WOOD)
        beam(x+1.32,.30,x+1.63,.24,.264*s,.082,.075,OAK)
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
        lathe(x,y,[(.077,h-.149),(.147,h-.078),(.171,h+.038),(.146,h+.122),(.089,h+.151),(.038,h+.136)],APPLE,12)
        oval(x+.08*cos(b)+.103*cos(b+.56),y+.08*sin(b)+.103*sin(b+.56),h+.064,.019,.019,.023,"ffac6a",6)
        beam(x,h+.13,x+.037,h+.235,y,.025,.024,WOOD)
        oval(x+.106,y,h+.206,.102,.069,.043,MOSS)
oval(0,0,3.54,1.36,1.28,1.1,"94a63e",12)
finish("Pommier",6)

# Le maraîcher de la planche 11, mains libres et tablier noué.
SKIN, HAIR, VEST = "f5b27e", "482e29", "ad5e3b"
for s in (-1,1):
    x = s*.148
    oval(x,.054,.096,.116,.178,.098,WOOD,12)
    lathe(x,.055,[(.107,.006),(.114,.025),(.111,.046)],INK,12,1.56)
    lathe(x,0,[(.086,.096),(.094,.221),(.126,.268),(.135,.356),(.149,.518),(.131,.648)],"565b47",14)
    lathe(x,0,[(.098,.131),(.096,.19)],OAK,12)
    lathe(x,0,[(.118,.211),(.13,.221),(.135,.264),(.126,.28)],"757059",14)
    oval(s*.344,.012,.887,.111,.135,.176,LINEN,14)
    oval(s*.403,.03,.69,.078,.083,.162,SKIN,12)
    lathe(s*.385,.025,[(.096,.738),(.111,.754),(.111,.811),(.105,.831)],CREAM,14)
    oval(s*.411,.062,.547,.077,.082,.102,SKIN,12)
    oval(s*.365,.117,.558,.04,.034,.057,SKIN)
    for k in range(3):
        oval(s*(.384+.027*k),.095,.498,.021,.043,.042,SKIN)
oval(0,0,.628,.341,.268,.185,"535642",16)
lathe(0,0,[(.314,.514),(.346,.578),(.36,.681),(.353,.819),(.315,.968),(.245,1.043),(.15,1.081)],VEST,24,.84)
lathe(0,0,[(.342,.547),(.359,.565),(.362,.617),(.356,.628)],WOOD,24,.854)
lathe(0,0,[(.129,1.011),(.146,1.139)],SKIN,16)
# Tablier cintré, liens et ourlet.
for i in range(-5,5):
    a,b=i*.044,(i+1)*.044
    def hem(u):
        return .298+.69*u*u
    def front(u):
        return .317-.95*u*u+.005*cos(58*u)
    mesh([(u,front(u)+d,h) for d in (0,-.021) for u in (a,b) for h in (hem(u),.574)],
         [(0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3)],"d39a67")
    beam(a,hem(a)+.025,b,hem(b)+.025,front((a+b)/2),.009,.024,"b2744b")
for s in (-1,1):
    beam(0,.919,s*.159,1.041,.219,.06,.061,LINEN)
    beam(0,.925,s*.061,.85,.286,.018,.02,CREAM)
    oval(s*.051,.279,.931,.042,.022,.027,CREAM)
    oval(s*.051,.296,.931,.023,.009,.014,VEST)
oval(0,.3,.923,.023,.022,.024,CREAM)
# Crâne, menton et mèches en éventail.
oval(0,-.016,1.352,.306,.287,.303,HAIR,22)
lathe(0,.061,[(.091,1.043),(.168,1.066),(.238,1.11),(.293,1.182),(.313,1.261),
              (.299,1.359),(.274,1.452),(.216,1.54),(.087,1.578)],SKIN,28,.954)
for s in (-1,1):
    oval(s*.29,.064,1.262,.061,.049,.075,SKIN,12)
    oval(s*.313,.099,1.263,.026,.014,.042,"dc805b")
    oval(s*.171,.303,1.226,.057,.022,.034,"ed9068",10)
    oval(s*.264,.112,1.391,.044,.063,.133,HAIR,10)
    for j in range(4):
        # Raie légèrement décentrée et pointes sur les tempes.
        strips=[]
        for i in range(10):
            t=i/9
            a=t*1.41
            r=.017+.05*sin(pi*t)**.66
            x=-.041*cos(a)+s*.267*sin(a)
            y=.228-.053*j-.127*t*t
            h=1.5+.033*j+.089*sin(a*2.9)-.117*t*t
            for k in range(8):
                angle=tau*k/8
                strips.append((x+s*r*sin(a)*cos(angle),y+s*r*sin(angle),h+r*cos(a)*cos(angle)))
        sides=[(i,i//8*8+(i+1)%8,i//8*8+(i+1)%8+8,i+8) for i in range(72)]
        smooth.extend(range(len(faces),len(faces)+len(sides)))
        mesh(strips,sides,("53332a","62392c","52302a","482e29")[j])
    for i in range(8):
        t=i/7
        r=.01+.006*sin(t*pi)
        oval(s*(.066+.093*t),.326-.042*t,1.409+.018*sin(t*pi)-.008*t,r,.013,r,HAIR,6)
        oval(s*(.087+.076*t),.342-.038*t,1.307+.021*sin(t*pi),.009,.012,.01,INK,6)
oval(0,.355,1.258,.066,.059,.054,"ec9365",14)
for i in range(17):
    t=i/8-1
    oval(.096*t,.334-.014*t*t,1.163+.036*t*t,.009,.013,.008,WOOD,6)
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
