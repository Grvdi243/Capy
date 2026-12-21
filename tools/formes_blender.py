from math import cos, sin, tau, pi, radians
import bpy
from mathutils.bvhtree import BVHTree

# Un maillage par lieu, une palette par sommet. x = droite, y = vers le joueur, z = hauteur.
verts, faces, palette = [], [], []

# De quoi l'objet est fait, écrit dans l'alpha de ses sommets et lu par js/matieres.js.
ENDUIT, BOIS, BOIS_DEBOUT, TISSU, LAQUE, LUEUR = 1, .8, .6, .4, .2, .05
grains = []
courante = [ENDUIT]


def matiere(sorte):
    """Les formes suivantes sont faites de cette matière."""
    courante[0] = sorte


def mesh(points, polygons, color):
    start = len(verts)
    verts.extend((x, -y, z) for x, y, z in points)
    faces.extend(tuple(start + i for i in f) for f in polygons)
    palette.extend([color] * len(points))
    grains.extend([courante[0]] * len(points))


def finish(name, offset):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    assert not data.validate(), name
    colors = data.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
    swatches = {c: [v / 255 for v in bytes.fromhex(c)] for c in set(palette)}
    for entry, color, grain in zip(colors.data, palette, grains):
        entry.color_srgb = swatches[color] + [grain]
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location.x = offset
    verts.clear()
    faces.clear()
    palette.clear()
    grains.clear()
    matiere(ENDUIT)
    return obj


def panel(points, y, depth, color):
    """Profil de façade, contour antihoraire vu depuis la place."""
    n = len(points)
    sides = [(k, k+n, (k+1)%n+n, (k+1)%n) for k in range(n)]
    mesh([(x, y+d, z) for d in (depth/2, -depth/2) for x, z in points],
         [range(n), reversed(range(n, 2*n)), *sides], color)


def box(x, y, z, w, d, h, color):
    a, b = w/2, h/2
    sorte = courante[0]
    if sorte == BOIS and h > w:
        matiere(BOIS_DEBOUT)   # le fil suit la longueur de la pièce
    panel([(x-a, z-b), (x+a, z-b), (x+a, z+b), (x-a, z+b)], y, d, color)
    matiere(sorte)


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


def adoucir(obj, rayon=.02, segments=2, angle=40):
    """Arêtes arrondies puis normales lissées : la matière prend la lumière sans angle vif."""
    if rayon:
        mod = obj.modifiers.new("Adouci", "BEVEL")
        mod.width, mod.segments = rayon, segments
        mod.limit_method, mod.angle_limit = "ANGLE", radians(angle)
        mod.use_clamp_overlap = True
        ready = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        data = bpy.data.meshes.new_from_object(ready)
        obj.modifiers.clear()
        obj.data = data
        # Le biseau peut renommer la couleur active : l'export lit celle-ci.
        data.color_attributes.active_color = data.color_attributes["Pigment"]
    obj.data.shade_smooth()
    obj.data.set_sharp_from_angle(angle=radians(52))


def penombre(obj, portee=.9, force=.45, sol=True, rayons=28, teinte=(.62, .55, .66)):
    """Pénombre douce cuite dans les couleurs : les creux et le ras du sol s'assombrissent."""
    data = obj.data
    tree = BVHTree.FromPolygons([v.co[:] for v in data.vertices], [p.vertices[:] for p in data.polygons])
    colors = data.color_attributes["Pigment"].data
    for i, v in enumerate(data.vertices):
        n = v.normal
        side = n.orthogonal().normalized()
        other = n.cross(side)
        hidden = 0
        for k in range(rayons):
            r = ((k+.5)/rayons)**.5
            a = k*2.39996
            ray = side*(r*cos(a)) + other*(r*sin(a)) + n*(1-r*r)**.5
            start = v.co + n*.012
            hit = tree.ray_cast(start, ray, portee)[3]
            if sol and ray.z < 0 < start.z:
                ground = -start.z/ray.z
                hit = min(hit or 9, ground) if ground < portee else hit
            if hit:
                hidden += 1-hit/portee
        k = force*hidden/rayons*1.6
        c = colors[i].color
        colors[i].color = [c[j]*(1-min(.8, k)*(1-teinte[j])*1.6) for j in range(3)] + [c[3]]


def marguerite(x, y, z, s, petal, heart="f0bd58", n=9, large=.27):
    """Fleur tournée vers le joueur et un peu vers le ciel : pétales arrondis, cœur bombé."""
    def at(r, a, out):
        u, v = r*cos(a), r*sin(a)
        return (x+u*s, y+(out-.45*v)*s, z+(v*.9+.2*out)*s)
    for k in range(n):
        a = k*tau/n
        pts = [at(.2,a,.05), at(.62,a-large,.16), at(.92,a-large*.74,.1), at(1,a,.06), at(.92,a+large*.74,.1), at(.62,a+large,.16)]
        mesh(pts, [(0,1,5),(1,2,4,5),(2,3,4)], petal)
        palette[-6:] = [tint(petal,.84)]+[petal]*5
    rim = [at(.3,j*tau/8,.14) for j in range(8)]
    mesh(rim+[at(0,0,.34)], [(j,(j+1)%8,8) for j in range(8)], heart)


def tint(color, k):
    return "".join(f"{min(255, int(v*k)):02x}" for v in bytes.fromhex(color))


def grande_feuille(x, y, z, angle, length, width, rise, dark, light):
    """Feuille large qui s'arque : pli le long de la nervure, pointe retombante."""
    dx, dy = cos(angle), sin(angle)
    pts, colors, n = [], [], 9
    for i in range(n):
        t = i/(n-1)
        w = width*max(.03, sin(pi*min(1,.06+.94*t))**.7)
        up = z + rise*(1.5*t-.95*t*t*t)
        for side in (-1,-.5,0,.5,1):
            pts.append((x+dx*length*t-dy*w*side, y+dy*length*t+dx*w*side, up+.24*w*abs(side)))
            colors.append(light if side == 0 else tint(dark, 1+.22*t+(.1 if side < 0 else 0)))
    faces = [(5*i+j,5*i+j+1,5*i+j+6,5*i+j+5) for i in range(n-1) for j in range(4)]
    mesh(pts, faces, dark)
    palette[-len(pts):] = colors
