"""Décor du village. Depuis la racine : blender -b --factory-startup -P tools/village_blender.py"""
from math import cos, sin, tau, pi
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

# Un maillage par lieu, une palette par sommet. x = droite, y = vers le joueur, z = hauteur.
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


def disk(x, y, z, r, color):
    panel([(x+r*cos(i*tau/20), z+r*sin(i*tau/20)) for i in range(20)], y, .06, color)


def planter(x):
    box(x, 2.67, .82, 1.36, .44, .31, WOOD)
    box(x, 2.67, .93, 1.4, .46, .07, OAK)
    for k in range(-2, 3):
        a = x+k*.24
        oval(a, 2.73, 1.04, .2, .15, .16, LEAF if k%2 else MOSS, 5)
        oval(a, 2.85, 1.16+.1*(k%2), .096, .075, .1, RED if k%2 else LINEN, 5)


def window(x, trim):
    arch(x, 2.43, .76, 1.95, 1.33, .13, WOOD)
    arch(x, 2.51, .87, 1.95, 1.09, .07, GLASS)
    box(x, 2.56, 1.66, .067, .055, 1.55, CREAM)
    box(x, 2.56, 1.77, 1.09, .055, .065, CREAM)
    for side in (-1, 1):
        a = x+side*.82
        box(a, 2.47, 1.53, .28, .12, 1.45, trim)
        for k in (1, 2):
            box(a, 2.54, k+.04, .27, .05, .08, WOOD)


def roof(height, peak, color, accent):
    panel([(-3, height-.04), (3, height-.04), (0, peak)], 0, 4.8, CREAM)
    for s in (-1, 1):
        def z(x):
            return peak-(peak-height)*x/3
        beam(0, peak, 3.47*s, z(3.47), 0, .34, 5.86, INK)
        for j in range(7):
            a = j*.50
            # Rangs superposés de tuiles, rebord saillant et rive en bois.
            beam(s*a, z(a)+.21, s*(a+.52), z(a+.52)+.26, 0, .15, 5.88,
                 color if j%3 else accent)
        beam(0, peak+.055, 3.49*s, z(3.49)+.055, 2.96, .3, .15, WOOD)
        beam(0, peak+.11, 3.45*s, z(3.45)+.11, 3.046, .075, .04, OAK)
        beam(s*2.83, height-.58, s*2.22, height, 2.5, .15, .14, WOOD)
    box(0, 0, peak+.28, .34, 6, .24, accent)


def canopy(trim, market):
    for k in range(-6, 7):
        x = k*.45
        c = trim if k%2==0 else LINEN
        # Toile courbe et festons arrondis.
        coords = [(0, 2.73), (.48, 2.69), (.87, 2.58), (1.14, 2.38)]
        for (u, a), (v, b) in zip(coords, coords[1:]):
            mesh([(x-.225, 2.49+u, a), (x+.225, 2.49+u, a),
                  (x+.225, 2.49+v, b), (x-.225, 2.49+v, b)], [(0,3,2,1)], c)
        panel([(x+.224*cos(t), 2.4+.22*sin(t)) for t in (pi,1.25*pi,1.5*pi,1.75*pi,tau)],
              3.63, .065, c)
    for s in (-1, 1):
        box(2.69*s, 3.32, 1.23, .11, .13, 2.46, WOOD)
        if market:
            for j in range(3):
                box(1.71*s, 3.01, .19+j*.23, 1.58, .77, .2, OAK)
            box(1.71*s, 3, .77, 1.67, .84, .13, WOOD)
            for k in range(6):
                for row in range(2):
                    oval(1.71*s+(k-2.5)*.24, 3.18-row*.29, .94+.07*row,
                         .143, .14, .14, [RED,HONEY,MOSS][k//2], 6)

def house(i, name, wall, tint, tile, ridge):
    h = (3.65, 3.92, 3.70, 4.65, 4.23, 4.5)[i]
    peak = h+(1.94, 2.45, 1.1, 1.48, 1.9, 1.7)[i]
    box(0, 0, h/2, 6, 4.8, h, wall)
    box(0, 0, .22, 6.09, 4.88, .44, "b89169")
    for s in (-1, 1):
        for end in (-1, 1):
            box(s*2.88, end*2.36, h/2, .23, .26, h, WOOD)
        # Fenêtres latérales.
        for along in (-1.1, 1.1):
            box(3.03*s, along, 1.78, .09, 1.35, 1.56, WOOD)
            box(3.09*s, along, 1.78, .06, 1.12, 1.31, GLASS)
            box(3.13*s, along, 1.78, .04, .08, 1.3, CREAM)
            box(3.13*s, along, 1.8, .04, 1.12, .08, CREAM)
        window(s*1.78, tint)
        if i != 2:
            planter(s*1.78)
    arch(0, 2.48, .02, 1.75, 1.63, .18, INK)
    arch(0, 2.59, .04, 1.75, 1.39, .09, tint)
    for k in range(-2,3):
        box(k*.23, 2.642, .89, .017, .012, 1.63, WOOD)
    disk(0, 2.66, 1.88, .32, OAK)
    disk(0, 2.697, 1.88, .246, GLASS)
    oval(.47, 2.705, .97, .089, .09, .09, HONEY)
    box(0, 2.74, .087, 1.74, .73, .17, "c3a47e")
    box(0, 2.93, .052, 1.95, .88, .085, "dfc499")
    box(0, 0, h-.04, 6.35, 5.18, .24, WOOD)
    roof(h, peak, tile, ridge)
    if i in (0, 4):
        box(1.86, -.93, peak-.78, .73, .78, 2.35, CLAY)
        for level in (.15, .41):
            box(1.86, -.93, peak+level, .93, .98, .15, WOOD)
    if i in (2, 3, 4):
        canopy(tint, i==2)
    if i == 1:
        # Auvent du perron, treille et enseigne ronde en forme de soleil.
        for s in (-1,1):
            for x in (1.07, 2.77):
                box(s*x, 3.23, 1.35, .145, .145, 2.7, WOOD)
                box(s*x, 3.23, .26, .26, .26, .52, OAK)
            for x in range(6):
                box(s*(1.15+x*.29), 3.23, .47, .08, .08, .84, WOOD)
            box(s*1.92, 3.23, .94, 1.83, .17, .13, OAK)
            for j in range(8):
                oval(s*(1.13+j*.22), 3.31, 2.6-.11*cos(j), .22, .2, .19, LEAF if j%2 else MOSS, 6)
        box(0, 2.98, 2.68, 5.88, 1.14, .14, WOOD)
        for j in range(12):
            t = j*tau/12
            beam(.58*cos(t), 4.6+.58*sin(t), .78*cos(t), 4.6+.78*sin(t), 2.53, .09, .09, HONEY)
        disk(0, 2.49, 4.6, .52, WOOD)
        disk(0, 2.55, 4.6, .41, HONEY)
    elif i == 5:
        box(0, 0, 6, 1.96, 1.96, 2.32, CREAM)
        box(0, 0, 7.1, 2.3, 2.3, .18, WOOD)
        lathe(0, 0, [(1.74,7.19),(.1,8.88)], tile, 8)
        oval(0, 0, 8.93, .16, .16, .18, HONEY)
        disk(0, 2.48, 4.96, .83, WOOD)
        disk(0, 2.54, 4.96, .71, LINEN)
        beam(0,4.96,0,5.51,2.6,.08,.08,INK)
        beam(0,4.96,.29,4.78,2.6,.08,.08,INK)
    elif i == 2:
        # Trois fruits couronnent les halles.
        for j, c in enumerate((RED,HONEY,MOSS)):
            x = (j-1)*.92
            z = 4.53+.42*(j==1)
            oval(x, 2.15, z, .57, .51, .54, c)
            beam(x,z+.33,x+.08,z+.79,2.31,.1,.1,WOOD)
            oval(x+.26, 2.31, z+.62, .28,.18,.13,LEAF)
    else:
        z = h+.4
        disk(0, 2.52, z, .61, WOOD)
        disk(0, 2.58, z, .49, GLASS)
        for angle in (0,pi/2):
            beam(-.5*cos(angle),z-.5*sin(angle),.5*cos(angle),z+.5*sin(angle),2.64,.073,.06,LINEN)
        if i==4:
            # Une fourchette et une cuillère croisées sur le toit.
            beam(-.76,peak-.57,.76,peak+1,0,.19,.23,HONEY)
            oval(.81,0,peak+1.12,.41,.19,.54,HONEY)
            beam(.76,peak-.57,-.62,peak+.9,0,.19,.23,LINEN)
            for j in range(-1,2):
                beam(-.62+j*.15,peak+.89+j*.15,-1.08+j*.15,peak+1.36+j*.15,0,.1,.17,LINEN)
    finish(name, (i-2.5)*8)


house(0, "Home", "f9d99d", TEAL, CLAY, RED)
house(1, "Porch", "ffebc5", "99623a", "276759", "358770")
house(2, "Market", "f9d491", RED, "be6732", "d88339")
house(3, "Shop", "efc993", "a0475d", "713f57", "935566")
house(4, "Cafe", "edb98a", RED, "9e3929", "bc4e34")
house(5, "School", "fad4a2", "43677d", "385266", "507385")

# Fontaine de la place. Capybara en bronze patiné avec un oiseau sur la tête.
stone, bronze, light = "d1aa79", "346661", "49867a"
lathe(0,0,[(1.94,.04),(1.94,.19),(1.8,.22),(1.75,.46),(1.85,.49),(1.85,.6),(1.58,.6),(1.57,.52)],stone,32)
lathe(0,0,[(1.8,.24),(1.8,.39)],"b58a61",32)
lathe(0,0,[(1.59,.52),(1.59,.57)],"51c4c0",32)
lathe(0,0,[(.77,.55),(.78,.74),(.6,.81),(.45,1.22),(.73,1.36),(.76,1.48)],bronze,20)
lathe(0,0,[(.79,1.4),(.78,1.47)],HONEY,20)
oval(0,0,1.99,.61,.52,.71,light,12)
oval(.06,.16,2.56,.53,.49,.5,light,12)
oval(.14,.55,2.43,.44,.28,.29,bronze,12)
for s in (-1,1):
    oval(s*.42,0,1.65,.23,.41,.25,bronze)
    oval(s*.24,.41,1.75,.145,.16,.34,bronze)
    oval(.06+s*.36,.08,2.93,.117,.111,.16,bronze)
    oval(.09+s*.3,.56,2.66,.062,.048,.053,INK)
    oval(.14+s*.15,.8,2.53,.042,.032,.036,INK)
oval(.02,.13,3.16,.22,.21,.168,HONEY)
oval(.16,.18,3.31,.16,.16,.17,HONEY)
oval(.21,.32,3.33,.034,.022,.035,INK)
panel([(.26,3.27),(.51,3.3),(.26,3.36)],.22,.09,RED)
finish("Fountain",0)
bpy.data.objects["Fountain"].location.y = -7

# La scène Blender reste modifiable hors du site. Seul le GLB est livré par Vite.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.shading.color_type = 'VERTEX'
            area.spaces.active.region_3d.view_distance = 36
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "village.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT / "design" / "village.glb"),
                          export_format='GLB', export_vertex_color='ACTIVE',
                          export_active_vertex_color_when_no_material=True,
                          export_animations=False, export_materials='NONE')
