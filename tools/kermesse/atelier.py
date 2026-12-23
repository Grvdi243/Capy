"""Outils de la kermesse (tir à la corde) : formes souples, matières, fourrure, rendu. Blender 4.5, moteur Cycles.
Repère : x = droite, y = vers le fond (= -z dans Three.js), z = hauteur."""
from math import atan, cos, pi, sin, tau
from random import Random
import bpy, bmesh
import numpy as np
from mathutils import Vector, noise

# La caméra du jeu, la même au degré près dans js/kermesse.js : les images y sont reprojetées
CAM, VISE, DEMI, FORMAT = (0, -13, 3.4), (0, 0, 2.0), .43, (2600, 2130)   # DEMI : tangente du demi-angle horizontal

rgb = lambda h: tuple((c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2], 16)/255 for i in (0, 2, 4)))
bruit = lambda *p: noise.noise(Vector(p))
groupe = ["fond"]                  # la couche des objets créés ensuite


def pose(nom, data):
    o = bpy.data.objects.new(nom, data)
    c = bpy.data.collections.get(groupe[0])
    if not c:
        c = bpy.data.collections.new(groupe[0]); bpy.context.scene.collection.children.link(c)
    c.objects.link(o)
    return o


# ---------- Matières ----------
class Noeuds:
    def __init__(self, nom):
        self.m = bpy.data.materials.new(nom); self.m.use_nodes = True
        self.t = self.m.node_tree; self.p = self.t.nodes["Principled BSDF"]
    def n(self, sorte, **k):
        x = self.t.nodes.new("ShaderNode"+sorte)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def lie(self, a, b): self.t.links.new(a, b)
    def grain(self, echelle, detail=4, etire=None, dist=0, coord="Object"):
        c = self.n("TexCoord"); x = self.n("TexNoise"); x.inputs["Scale"].default_value = echelle; x.inputs["Detail"].default_value = detail; x.inputs["Distortion"].default_value = dist
        s = c.outputs[coord]
        if etire:
            g = self.n("Mapping"); g.inputs["Scale"].default_value = etire; self.lie(s, g.inputs[0]); s = g.outputs[0]
        self.lie(s, x.inputs["Vector"])
        return x.outputs["Fac"] if "Fac" in x.outputs else x.outputs[0]
    def rampe(self, f, *arrets):
        r = self.n("ValToRGB"); e = r.color_ramp.elements
        while len(e) < len(arrets): e.new(.5)
        for x, (p, c) in zip(e, arrets): x.position = p; x.color = (*rgb(c), 1)
        self.lie(f, r.inputs[0]); return r.outputs[0]
    def melange(self, f, a, b, mode="MIX"):
        x = self.n("Mix", data_type="RGBA", blend_type=mode)
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            elif isinstance(v, str): x.inputs[i].default_value = (*rgb(v), 1)
            else: self.lie(v, x.inputs[i])
        return x.outputs[2]
    def attribut(self, nom, sortie="Color"): return self.n("Attribute", attribute_name=nom).outputs[sortie]
    def fin(self, couleur, rugueux=.7, bosse=None, force=.3, **k):
        if isinstance(couleur, str): self.p.inputs["Base Color"].default_value = (*rgb(couleur), 1)
        else: self.lie(couleur, self.p.inputs["Base Color"])
        self.p.inputs["Roughness"].default_value = rugueux
        if bosse is not None:
            b = self.n("Bump"); b.inputs["Strength"].default_value = force; b.inputs["Distance"].default_value = .02; self.lie(bosse, b.inputs["Height"]); self.lie(b.outputs[0], self.p.inputs["Normal"])
        for a, v in k.items(): self.p.inputs[a.replace("_", " ")].default_value = v
        return self.m


_m = {}
def une(nom, f):
    if nom not in _m: _m[nom] = f(Noeuds(nom))
    return _m[nom]


def peint(c, rugueux=.45, usure=.1):                 # bois peint, laque : un peu irrégulier, jamais plastique
    def f(n):
        g = n.grain(5, 6); return n.fin(n.melange(g, tuple_hex(c, 1-usure), tuple_hex(c, 1+usure*.6)), rugueux, n.grain(38, 5), .12, Coat_Weight=.15, Coat_Roughness=.35)
    return une(f"peint{c}{rugueux}", f)


def tuple_hex(c, k): return "".join(f"{max(0, min(255, int(int(c[i:i+2], 16)*k))):02x}" for i in (0, 2, 4))


def bois(clair="c98d56", sombre="7d4d2c", axe=2):   # fil du bois, dans la longueur
    def f(n):
        e = [9, 9, 9]; e[axe] = .7
        g = n.grain(1.6, 9, e, 1.2); return n.fin(n.rampe(g, (.3, sombre), (.52, clair), (.72, tuple_hex(clair, 1.14))), .62, g, .55)
    return une(f"bois{clair}{sombre}{axe}", f)


def toile(a, b=None, bandes=1, translucide=.18):     # toile de fête : rayures nettes dans l'UV, trame fine, un peu de jour à travers
    def f(n):
        u = n.n("SeparateXYZ"); n.lie(n.n("UVMap").outputs[0], u.inputs[0])
        c = a
        if b:
            m = n.n("Math", operation="MULTIPLY"); m.inputs[1].default_value = bandes; n.lie(u.outputs[0], m.inputs[0])
            r = n.n("Math", operation="FRACT"); n.lie(m.outputs[0], r.inputs[0]); s = n.n("Math", operation="GREATER_THAN"); s.inputs[1].default_value = .5; n.lie(r.outputs[0], s.inputs[0])
            c = n.melange(s.outputs[0], a, b)
        c = n.melange(.35, c, n.rampe(n.grain(2.2, 6), (.3, "c9c4cf"), (.65, "ffffff")), "MULTIPLY")
        return n.fin(c, .86, n.grain(140, 2), .18, Sheen_Weight=.25, Subsurface_Weight=translucide, Subsurface_Scale=.12)
    return une(f"toile{a}{b}{bandes}", f)


def uni(c, rugueux=.6, **k): return une(f"uni{c}{rugueux}{sorted(k.items())}", lambda n: n.fin(c, rugueux, **k))
def teinte(rugueux=.7, **k): return une(f"teinte{rugueux}{sorted(k.items())}", lambda n: n.fin(n.attribut("teinte"), rugueux, **k))


# ---------- Formes ----------
def lisse(o):
    for f in o.data.polygons: f.use_smooth = True
    return o


def surf(nom, f, nu, nv, m, boucle=False, epais=0):
    """Surface décrite par f(u, v) ; UV = (u, v)."""
    b = bmesh.new(); uv = b.loops.layers.uv.new("UVMap")
    g = [[b.verts.new(f(i/nu, j/nv)) for i in range(nu if boucle else nu+1)] for j in range(nv+1)]
    for j in range(nv):
        for i in range(nu):
            k = (i+1) % nu if boucle else i+1
            q = [g[j][i], g[j][k], g[j+1][k], g[j+1][i]]
            try: x = b.faces.new(q)
            except ValueError: continue
            x.smooth = True
            for l, (a, c) in zip(x.loops, ((i, j), (i+1, j), (i+1, j+1), (i, j+1))): l[uv].uv = (a/nu, c/nv)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    d = bpy.data.meshes.new(nom); b.to_mesh(d); b.free(); d.materials.append(m); o = pose(nom, d)
    if epais: x = o.modifiers.new("e", "SOLIDIFY"); x.thickness = epais; x.offset = 0
    return o


def tour(nom, x, y, profil, m, n=32, bosse=0):
    """Solide tourné d'après son profil [(rayon, hauteur)], lissé."""
    def f(u, v):
        k = v*(len(profil)-1); i = min(len(profil)-2, int(k)); t = k-i
        r, z = (profil[i][a]+(profil[i+1][a]-profil[i][a])*t for a in (0, 1)); a = tau*u; r *= 1+bosse*sin(8*a)
        return x+r*cos(a), y+r*sin(a), z
    o = surf(nom, f, n, (len(profil)-1)*4, m, True); s = o.modifiers.new("s", "SMOOTH"); s.iterations = 2; s.factor = .4
    return o


def tige(nom, pts, r, m, cyclique=False):            # poteau, corde, branche : rayon fixe ou un par point
    d = bpy.data.curves.new(nom, "CURVE"); d.dimensions = "3D"; d.bevel_depth = 1; d.bevel_resolution = 5; d.resolution_u = 6; d.use_fill_caps = True
    s = d.splines.new("NURBS" if len(pts) > 3 else "POLY"); s.points.add(len(pts)-1); s.use_cyclic_u = cyclique; s.use_endpoint_u = True; s.use_smooth = True
    for p, q, i in zip(s.points, pts, range(99999)): p.co = (*q, 1); p.radius = r[i] if isinstance(r, (list, tuple)) else r
    d.materials.append(m); return pose(nom, d)


def bloc(nom, c, t, m, rot=(0, 0, 0), rond=.03, bosse=.006, graine=0):
    """Planche ou caisse taillée main : arêtes rondes, faces un peu gauchies."""
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for v in b.verts: v.co = Vector((v.co.x*t[0], v.co.y*t[1], v.co.z*t[2]))
    bmesh.ops.bevel(b, geom=b.edges[:], offset=min(rond, min(t)*.45), segments=3, profile=.5, affect="EDGES")
    bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if e.calc_length() > .25], cuts=3, use_grid_fill=True)
    for v in b.verts: v.co += Vector([bruit(v.co.x*2.3+graine, v.co.y*2.3+9*i, v.co.z*2.3)*bosse*2 for i in range(3)])
    d = bpy.data.meshes.new(nom); b.to_mesh(d); b.free(); d.materials.append(m); o = pose(nom, d); o.location = c; o.rotation_euler = rot
    return lisse(o)


def colore(o, f, nom="teinte"):
    """Couleur par sommet : f(point, normale) -> (r, v, b) linéaire. En octets : la seule forme que Cycles transmet aux poils."""
    d = o.data; a = d.color_attributes.new(nom, "BYTE_COLOR", "CORNER"); c = [(*f(v.co, v.normal), 1) for v in d.vertices]
    a.data.foreach_set("color", np.array([c[l.vertex_index] for l in d.loops], dtype=np.float32).ravel())


def bete(nom, boules, m, voxel=.022, lissage=6, flou=9):
    """Volume organique : des boules fondues ensemble (remaillage puis lissage), chacune avec sa couleur. boules = [(centre, rayons, couleur)]"""
    b = bmesh.new()
    for c, r, *_ in boules:
        g = bmesh.ops.create_uvsphere(b, u_segments=28, v_segments=18, radius=1)
        for v in g["verts"]: v.co = Vector((c[i]+v.co[i]*r[i] for i in range(3)))
    d = bpy.data.meshes.new(nom); b.to_mesh(d); b.free(); o = pose(nom, d)
    x = o.modifiers.new("r", "REMESH"); x.mode = "VOXEL"; x.voxel_size = voxel; x = o.modifiers.new("s", "SMOOTH"); x.iterations = lissage; x.factor = .5
    d2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = d2; d2.materials.clear(); d2.materials.append(m)
    cs = np.array([c for c, *_ in boules]); rs = np.array([r for _, r, *_ in boules]); col = np.array([rgb(k[0]) for _, _, *k in boules])
    def f(p, _n):
        w = np.exp(-flou*(np.linalg.norm((np.array(p)-cs)/rs, axis=1)-1)); w /= w.sum(); return w@col
    colore(o, f); return lisse(o)


def poils(o, m, n, longueur, enfants=0, racine=.004, pointe=.001, fouillis=.02, groupe_=None, vers=(0, 0, 0), frise=0, graine=1):
    """Brins (fourrure, herbe, paille) qui poussent sur o."""
    o.data.materials.append(m); o.modifiers.new("poils", "PARTICLE_SYSTEM"); ps = o.particle_systems[-1]; s = ps.settings; ps.seed = graine
    s.type = "HAIR"; s.count = n; s.use_advanced_hair = True; s.hair_length = longueur; s.hair_step = 4; s.render_step = 3; s.material = len(o.data.materials)
    s.brownian_factor = fouillis; s.object_align_factor = vers; s.root_radius = 1; s.tip_radius = pointe/racine; s.radius_scale = racine*2; s.use_close_tip = True
    if enfants: s.child_type = "INTERPOLATED"; s.rendered_child_count = enfants; s.child_length = 1; s.clump_factor = .25; s.roughness_2 = .012; s.roughness_endpoint = .02
    if frise: s.kink = "CURL"; s.kink_amplitude = frise
    if groupe_: ps.vertex_group_density = groupe_
    return s


def feuillage(nom, boules, n, taille, m, graine=1, vert=("3f8f45", "8fcf5a")):
    """Un houppier : des milliers de vraies feuilles bombées, posées sur des boules, plus claires vers le ciel."""
    r = np.random.default_rng(graine); poids = np.array([b[1]**2 for b in boules]); k = r.choice(len(boules), n, p=poids/poids.sum())
    d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; C = np.array([b[0] for b in boules])[k]; R = np.array([b[1] for b in boules])[k][:, None]
    p = C+d*R*(.84+.2*r.random((n, 1)))*np.array([1, 1, .86]); no = d+r.normal(size=(n, 3))*.42; no /= np.linalg.norm(no, axis=1)[:, None]
    a = np.cross(no, r.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; c = np.cross(no, a); t = taille*(.65+.7*r.random((n, 1)))
    forme = [(-1, 0, 0), (-.35, .46, .1), (.45, .42, .1), (1, 0, -.12), (.45, -.42, .1), (-.35, -.46, .1)]
    V = np.stack([p+a*t*x+c*t*y+no*t*z for x, y, z in forme], 1).reshape(-1, 3); F = (np.arange(n)[:, None]*6+np.arange(6)).tolist()
    g = bpy.data.meshes.new(nom); g.from_pydata(V.tolist(), [], F); lo, hi = np.array(rgb(vert[0])), np.array(rgb(vert[1]))
    z = p[:, 2]; h = (z-z.min())/np.ptp(z); q = np.clip(.62*h+.3*(d[:, 2]*.5+.5)+r.normal(size=n)*.13, 0, 1)[:, None]; col = np.repeat(np.c_[lo+(hi-lo)*q, np.ones(n)], 6, 0)
    g.color_attributes.new("teinte", "FLOAT_COLOR", "CORNER").data.foreach_set("color", col.astype(np.float32).ravel()); g.materials.append(m); o = pose(nom, g)
    return o


def copie(o, c, e=1, tourne=0, incline=(0, 0)):      # même maillage, autre place
    x = o.copy(); bpy.data.collections[groupe[0]].objects.link(x); x.location = c; x.scale = (e, e, e) if isinstance(e, (int, float)) else e; x.rotation_euler = (*incline, tourne); return x


# ---------- Lumière et rendu ----------
def studio(echelle=1, echantillons=48):
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = echantillons; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03; s.cycles.use_denoising = True
    s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 6; s.cycles.sample_clamp_indirect = 4; s.cycles_curves.shape = "RIBBONS"
    s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"; s.render.threads_mode = "FIXED"; s.render.threads = 12
    s.render.resolution_x, s.render.resolution_y = (round(v*echelle) for v in FORMAT)
    c = bpy.data.objects.new("CAM_Jeu", bpy.data.cameras.new("Jeu")); s.collection.objects.link(c); s.camera = c; c.location = CAM; c.data.clip_end = 300
    c.rotation_euler = (Vector(VISE)-Vector(CAM)).to_track_quat("-Z", "Y").to_euler(); c.data.sensor_fit = "HORIZONTAL"; c.data.angle_x = 2*atan(DEMI)
    l = bpy.data.objects.new("LGT_Soleil", bpy.data.lights.new("Soleil", "SUN")); s.collection.objects.link(l); l.data.energy = 3.3; l.data.angle = .06; l.data.color = (1, .985, .96); l.rotation_euler = Vector((.52, .75, -1)).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("Ciel"); s.world = w; w.use_nodes = True; t = w.node_tree; f = t.nodes["Background"]; f.inputs[0].default_value = (*rgb("cfe6ff"), 1); f.inputs[1].default_value = .85
    return s


def rendre(chemin, couche, transparent):
    """Une couche seule ; les autres restent là pour leurs ombres (sauf si transparent)."""
    s = bpy.context.scene; s.render.film_transparent = transparent; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    for c in s.collection.children:
        ici = c.name == couche; c.hide_render = transparent and not ici
        for o in c.objects: o.visible_camera = ici
    s.render.filepath = str(chemin); bpy.ops.render.render(write_still=True)
