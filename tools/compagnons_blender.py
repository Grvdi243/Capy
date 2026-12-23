"""Compagnons : 10 modèles BlenderKit d'Eliška Pantůčková (licence royalty free) -> GLB articulés, fidèles aux photos.
blender -b --factory-startup --python-exit-code 1 -P tools/compagnons_blender.py -- <id> <source.blend> <sortie.glb>
Face vers -Y dans Blender (+z dans three.js), G = +x. Tous les os sont parallèles aux axes : js/squelette.js
peut les tourner directement. Aucune animation ici : le mouvement vient de js/squelette.js, commandé par l'app.
La fourrure n'est pas exportée poil par poil : chaque point du corps reçoit _POIL (racine -> pointe, moyenne des
poils coiffés autour de lui) et js/pelage.js la fait pousser à l'affichage."""
import bpy, bmesh, sys, math
from mathutils import Vector as V, Matrix, Quaternion
ident, src, sortie = sys.argv[-3:]
FAMILLE = {'chat-blanc': 'chat', 'chat-gris': 'chat', 'renard-roux': 'renard', 'renard-vanille': 'renard',
           'alpaga-beige': 'alpaga', 'alpaga-noir': 'alpaga', 'lemur-cendre': 'lemur', 'lemur-roux': 'lemur',
           'caneton': 'canard', 'cygne': 'canard'}[ident]
bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
D = bpy.data

def lisse(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------- La coiffure d'origine, puis une scène neuve sans particules ni pose ----------
meches = []      # (racine, normale de départ, pointe) des poils
groupes = {}
for o in D.objects:
    if o.type == 'MESH' and o.name == 'Body':
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        for ps in ev.particle_systems:
            for q in ps.particles:
                k = [o.matrix_world @ c.co for c in q.hair_keys]
                if len(k) > 1: meches.append((k[0], k[-1] - k[0]))
for o in D.objects:
    for m in list(o.modifiers):
        if m.type == 'PARTICLE_SYSTEM': o.modifiers.remove(m)
    if o.type == 'ARMATURE':
        for b in o.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update()
S = D.scenes.new('compagnon'); bpy.context.window.scene = S
source = [o for o in D.objects if o.type in ('MESH', 'CURVE') and not o.name.startswith('WGT') and not o.hide_render]
arma = next((o for o in D.objects if o.type == 'ARMATURE'), None)
for o in source: S.collection.objects.link(o)
vl = bpy.context.view_layer; vl.update()
S.render.engine = 'CYCLES'; S.cycles.samples = 1; S.cycles.device = 'CPU'

def choisir(*os):
    for x in S.objects: x.select_set(False)
    for o in os: o.select_set(True)
    vl.objects.active = os[0]

def fige(o, tris=None):
    for m in o.modifiers:
        if m.type == 'ARMATURE': m.show_viewport = False
    vl.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = D.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    n = D.objects.new('x_' + o.name, me); S.collection.objects.link(n); me.transform(o.matrix_world)
    if o.type == 'MESH':
        for g in o.vertex_groups:
            if g.name not in n.vertex_groups: n.vertex_groups.new(name=g.name)
    if tris: allege(n, tris)
    me.shade_smooth(); return n

def allege(o, tris):
    o.data.calc_loop_triangles(); k = len(o.data.loop_triangles)
    if k > tris:
        choisir(o); o.modifiers.new('d', 'DECIMATE').ratio = tris / k; bpy.ops.object.modifier_apply(modifier='d')

# ---------- Matériaux : la couleur d'origine est cuite dans une image ----------
def brille(m):
    """Le matériau n'émet plus que sa couleur : cuisson fidèle, même pour le métal ou le verre."""
    if m.get('brille'): return
    m['brille'] = True; nt = m.node_tree
    p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output)
    e = nt.nodes.new('ShaderNodeEmission')
    if p:
        c = p.inputs['Base Color']
        if c.links: nt.links.new(c.links[0].from_socket, e.inputs[0])
        else: e.inputs[0].default_value = c.default_value
    else:   # velours, verre... : la couleur du premier shader coloré
        q = [n.inputs['Color'] for n in nt.nodes if n.type.startswith('BSDF_') and 'Color' in n.inputs]
        q += [i for n in nt.nodes if n.type == 'GROUP' for i in n.inputs if i.type == 'RGBA']
        q.sort(key=lambda c: not c.links)
        if not q: print('SANS COULEUR', m.name, [n.type for n in nt.nodes])
        elif q[0].links: nt.links.new(q[0].links[0].from_socket, e.inputs[0])
        else: e.inputs[0].default_value = q[0].default_value
    nt.links.new(e.outputs[0], out.inputs['Surface'])

def cuit(objets, taille, nom):
    im = D.images.new(nom, taille, taille); im.generated_color = (.5, .5, .5, 1)
    for m in {s.material for o in objets for s in o.material_slots if s.material}:
        if not m.use_nodes: m.use_nodes = True
        brille(m)
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
        for n in m.node_tree.nodes: n.select = False
        t.select = True; m.node_tree.nodes.active = t
    choisir(*objets); bpy.ops.object.bake(type='EMIT', margin=12, use_clear=True)
    im.pack(); return im

def mat(nom, couleur=None, image=None, rough=.75, emission=0):
    m = D.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    if image:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*couleur, 1)
    if emission: b.inputs['Emission Color'].default_value = (*couleur, 1); b.inputs['Emission Strength'].default_value = emission
    return m

def met(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0
    return o

def relief(objets, taille, nom):
    """Les reliefs (rainures des cornes, plis, cuir) dans une image de normales ; à cuire avant les couleurs."""
    ms = {s.material for o in objets for s in o.material_slots if s.material and s.material.use_nodes}
    if not any(n.type in ('NORMAL_MAP', 'BUMP') for m in ms for n in m.node_tree.nodes): return None
    im = D.images.new(nom, taille, taille); im.colorspace_settings.name = 'Non-Color'
    for m in ms:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
        for n in m.node_tree.nodes: n.select = False
        t.select = True; m.node_tree.nodes.active = t
    choisir(*objets); bpy.ops.object.bake(type='NORMAL', margin=12, use_clear=True)
    im.pack(); return im

def avec_relief(m, im, force=1):
    if im:
        nt = m.node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = force
        nt.links.new(t.outputs[0], n.inputs['Color']); nt.links.new(n.outputs[0], nt.nodes['Principled BSDF'].inputs['Normal'])
    return m

def uv_seule(o, garde=None):
    uv = o.data.uv_layers
    if not uv: uv.new(name='UVMap')
    nom = garde or next(l.name for l in uv if l.active_render)
    for l in [l.name for l in uv if l.name != nom]: uv.remove(uv[l])
    uv[0].name = 'UVMap'

LIN = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def couleur(o, im, garde, rang=.5):
    """Couleur médiane (linéaire) de la texture sur les points choisis."""
    w, h = im.size; px = im.pixels[:]; uv = o.data.uv_layers[0].data; s = ([], [], [])
    for l in o.data.loops:
        if garde(o.data.vertices[l.vertex_index].co):
            u, v = uv[l.index].uv; i = 4 * (min(h - 1, int(v % 1 * h)) * w + min(w - 1, int(u % 1 * w)))
            for k in range(3): s[k].append(px[i + k])
    assert s[0], 'aucun point pour la couleur'
    return tuple(LIN(sorted(c)[int(len(c) * rang)]) for c in s)

# ---------- Pièces ----------
estoeil = lambda o: o.name.lower() in ('left eye', 'right eye')
def iles(o):
    """Pour chaque point : (centre, taille) de son morceau."""
    pere = list(range(len(o.data.vertices)))
    def tete(i):
        while pere[i] != i: pere[i] = pere[pere[i]]; i = pere[i]
        return i
    for e in o.data.edges: pere[tete(e.vertices[0])] = tete(e.vertices[1])
    g = {}
    for v in o.data.vertices: g.setdefault(tete(v.index), []).append(v.co)
    info = {}
    for k, ps in g.items():
        lo, hi = V(map(min, zip(*ps))), V(map(max, zip(*ps))); info[k] = ((lo + hi) / 2, hi - lo)
    return [info[tete(i)] for i in range(len(pere))]

def deplie_oeil(o):
    """Un dépliage neuf, centré sur le regard (-Y) : certains yeux d'origine se replient sur eux-mêmes, l'iris y était coupé en deux."""
    me = o.data
    for l in list(me.uv_layers): me.uv_layers.remove(l)
    uv = me.uv_layers.new(name='UVMap'); ps_ = [v.co for v in me.vertices]; c = (V(map(min, zip(*ps_))) + V(map(max, zip(*ps_)))) / 2
    for l in me.loops:
        d_ = (me.vertices[l.vertex_index].co - c).normalized(); r_ = math.acos(max(-1, min(1, -d_.y))) / math.pi * .49; h_ = math.hypot(d_.x, d_.z) or 1
        uv.data[l.index].uv = (.5 + r_ * d_.x / h_, .5 + r_ * d_.z / h_)

corps = fige(next(o for o in source if o.name == 'Body'))
yeux = {}
acc = []
faits = {}
for o in source:
    if estoeil(o):
        k = o.name      # une image par œil : deux yeux d'un même matériau n'ont pas toujours le même dépliage (l'alpaga louchait)
        for md in o.modifiers: md.show_viewport = md.show_render = False
        deplie_oeil(o)
        if k not in faits: faits[k] = mat('Yeux' + str(len(faits) or ''), image=cuit([o], 512, 'T_oeil' + str(len(faits))), rough=.05)
        n = fige(o); bm = bmesh.new(); bm.from_mesh(n.data)      # globe parfois à l'envers (alpaga) : plus aucun reflet ; après la cuisson, qui lit ces normales
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(n.data); bm.free(); met(n, faits[k]); yeux['G' if 'left' in o.name.lower() else 'D'] = n
    elif o.name != 'Body':
        n = fige(o, 4000 if o.name in ('Necklace', 'Collar', 'Horns', 'Blanket') else 1200)
        if not n.material_slots: D.objects.remove(n); continue
        n['nom'] = o.name; acc.append(n)
allege(corps, 8000 if meches else 16000)
norm = relief([corps], 1024, 'N_corps')
tex = cuit([corps], 1024, 'T_corps'); uv_seule(corps); met(corps, avec_relief(mat('Corps', image=tex, rough=.6), norm))
if acc:   # tous les accessoires dans une seule petite image
    for o in acc:
        a = o.data.uv_layers.new(name='atlas') if len(o.data.uv_layers) else o.data.uv_layers.new(name='atlas')
        rendu = [l for l in o.data.uv_layers if l.name != 'atlas']
        if rendu: rendu[0].active_render = True
        o.data.uv_layers.active = o.data.uv_layers['atlas']
    choisir(*acc); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    na = relief(acc, 1024, 'N_accessoires'); ta = cuit(acc, 1024, 'T_accessoires'); ma = avec_relief(mat('Accessoires', image=ta, rough=.42), na)
    for o in acc: uv_seule(o, 'atlas'); met(o, ma)

def deplie_bruit(o, grand):
    """Un second dépliage, de densité égale partout, pour la grosseur des poils. 1 unité = la plus grande dimension du corps."""
    me = o.data; me.uv_layers.active = me.uv_layers.new(name='bruit'); choisir(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002)
    bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data; me.calc_loop_triangles(); n1 = me.uv_layers['bruit']; au = 0
    for t in me.loop_triangles:
        a, b, c = (n1.data[l].uv for l in t.loops); au += abs((b - a).cross(c - a)) / 2
    ech = math.sqrt(sum(p.area for p in me.polygons) / au) / grand
    for d_ in n1.data: d_.uv *= ech
    me.uv_layers.active = me.uv_layers[0]; me.uv_layers[0].active_render = True

# ---------- Coiffure : direction et longueur moyennes des poils autour de chaque point ----------
if meches:
    from mathutils.kdtree import KDTree
    longue = max(p.length for _, p in meches[:len(meches)]) ; seuil = .5 * sorted(p.length for _, p in meches)[int(.9 * len(meches))]
    paquets = [[m for m in meches if m[1].length >= seuil], [m for m in meches if m[1].length < seuil]]
    surface = sum(p.area for p in corps.data.polygons)
    arbres = []
    for paquet in paquets:
        if not paquet: continue
        t = KDTree(len(paquet))
        for i, (a, _) in enumerate(paquet): t.insert(a, i)
        t.balance(); arbres.append((paquet, t, 2.6 * math.sqrt(surface / 8000)))
    # Le poil s'arrête au bord des yeux, du nez, de la fleur et des sabots
    ronds = []
    for o in yeux.values():
        ps_ = [v.co for v in o.data.vertices]; lo, hi = V(map(min, zip(*ps_))), V(map(max, zip(*ps_))); ronds.append(((lo + hi) / 2, max(hi - lo) / 2))
    nets = [v.co for o in acc if o['nom'] in ('Flower pin', 'Muzzle', 'Nose', 'Beak', 'Hooves', 'Lashes') for v in o.data.vertices]
    bord = KDTree(len(nets) or 1)
    for i, c in enumerate(nets or [V((99, 99, 99))]): bord.insert(c, i)
    bord.balance(); grand = max(corps.dimensions)
    def degage(p):
        k = lisse(.004 * grand, .05 * grand, bord.find(p)[2])
        for c, r in ronds:
            if p.y < c.y + .2 * r: k = min(k, lisse(.02, .2 if FAMILLE == 'alpaga' else .3, (p - c).length / r - 1))
        return k
    att = corps.data.attributes.new('_POIL', 'FLOAT_VECTOR', 'POINT'); maxi = 0
    plafond = 1.6 * sorted(p.length for _, p in meches)[int(.9 * len(meches))]
    for v in corps.data.vertices:
        best = V((0, 0, 0))
        for paquet, t, ecart in arbres:
            tot = V((0, 0, 0)); w = 0; lg = 0; pres_ = [x for x in t.find_n(v.co, 7)]
            for co, i, d_ in pres_: k = 1 / (d_ + .15 * ecart); p = paquet[i][1]; tot += p * k; lg += p.length * k; w += k
            if not w or tot.length < 1e-9: continue
            f_ = lisse(1.6 * ecart, .6 * ecart, sum(x[2] for x in pres_[:4]) / 4)      # nu là où rien n'est planté (museau, sabots)
            p = tot.normalized() * min(plafond, lg / w) * f_
            if p.length > best.length: best = p
        best = best * degage(v.co); maxi = max(maxi, best.length); att.data[v.index].vector = (best.x, best.z, -best.y)    # repère de three.js
    deplie_bruit(corps, grand)
    print('COIFFURE', len(paquets[0]), 'longs', len(paquets[1]), 'courts, plus long', round(maxi, 4))

# ---------- Squelettes ----------
OS = {}      # nom : (parent, pivot)
pieces = []
def poids(o, f):
    I = iles(o); o.vertex_groups.clear(); gs = {}
    for v in o.data.vertices:
        w = {k: x for k, x in f(v.co, I[v.index]).items() if x > .004}
        w = dict(sorted(w.items(), key=lambda p: -p[1])[:4]); s = sum(w.values())
        for k, x in w.items():
            if k not in gs: gs[k] = o.vertex_groups.new(name=k)
            gs[k].add([v.index], x / s, 'REPLACE')
def piece(o, f): poids(o, f if callable(f) else lambda p, i: {f: 1}); pieces.append(o); return o
cote = lambda x: 'G' if x > 0 else 'D'
def paire(nom, parent, x, y, z):
    for c, s in (('G', 1), ('D', -1)): OS[f'{nom}_{c}'] = (parent, V((s * x, y, z)))

def partage(p, morceaux, reste):
    """morceaux : [(os, part)] pris dans l'ordre ; reste : {os: part} pour ce qui n'est pas pris."""
    w = {}; r = 1
    for k, x in morceaux: w[k] = w.get(k, 0) + r * x; r *= 1 - x
    for k, x in reste.items(): w[k] = w.get(k, 0) + r * x
    return w

def quadrupede(yf, yb, lx, hanche, bas, cou, n, dcou, oreille, queue, larg, genou=None):
    """yf, yb : pattes avant / arrière ; cou : point du plan tête / corps, n sa normale."""
    zc = hanche; m = (yf + yb) / 2; n = V((0, *n)).normalized(); q = V((0, *cou))
    OS.update(racine=(None, V((0, m, zc))), bassin=('racine', V((0, yb, zc))), poitrine=('racine', V((0, yf, zc))), tete=('poitrine', q))
    for nom, y, pere in (('av', yf, 'poitrine'), ('ar', yb, 'bassin')):
        paire('patte_' + nom, pere, lx, y, hanche)
        if genou:
            for c in 'GD': OS[f'genou_{nom}_{c}'] = (f'patte_{nom}_{c}', V((lx if c == 'G' else -lx, y, genou)))
    ox, oy, oz, fo = oreille; paire('oreille', 'tete', ox, oy, oz)
    qs, fq = queue
    for i, (y, z) in enumerate(qs): OS[f'queue{i + 1}'] = ('bassin' if not i else f'queue{i}', V((0, y, z)))
    def f(p, ile):
        t = lisse(*dcou, (p - q).dot(n)); o = fo(p) if t > 0 else 0
        w = [(k, x) for k, x in fq(p)]
        av = p.y < m; y = yf if av else yb; nom = ('av_' if av else 'ar_') + cote(p.x)
        j = lisse(hanche * 1.05, bas, p.z) * lisse(larg * 1.5, larg * .8, abs(p.y - y)) * lisse(0, lx * .55, abs(p.x))
        g = lisse(genou * 1.35, genou * .65, p.z) if genou else 0
        dos = lisse(yf, yb, p.y)
        return partage(p, w + [('oreille_' + cote(p.x), t * o), ('tete', t)] + ([('genou_' + nom, j * g)] if genou else []) + [('patte_' + nom, j)],
                       {'bassin': dos, 'poitrine': 1 - dos})
    return f

RIGIDE = lambda o: 'tete'
if FAMILLE == 'chat':
    # Le corps sculpté assis reste intact : c'est lui qu'on voit au repos. Pour marcher et se coucher, il lui faut un corps
    # debout : même tête et même plastron, avec des pattes modelées en dessous. js/squelette.js montre l'un ou l'autre.
    pelage = couleur(corps, tex, lambda p: p.z < .18 and p.y > 0)
    assis = corps.copy(); assis.data = corps.data.copy(); S.collection.objects.link(assis)
    met(assis, avec_relief(mat('Assis', image=tex, rough=.6), norm)); met(corps, avec_relief(mat('Debout', image=tex, rough=.6), norm))
    bm = bmesh.new(); bm.from_mesh(corps.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -.085, .128), plane_no=(0, -.42, .9), clear_inner=True)
    bm.to_mesh(corps.data); bm.free()
    boules = []
    def tube(a, b, ra, rb, n=14):
        for i in range(n + 1): k = i / n; boules.append((V(a).lerp(V(b), k), ra + (rb - ra) * k))
    tube((0, .0, .13), (0, .17, .128), .080, .078)          # corps
    tube((0, .004, .135), (0, .012, .215), .074, .060)       # poitrail et cou
    for s in (1, -1):
        tube((s * .043, -.012, .10), (s * .046, -.020, .028), .036, .031); tube((s * .046, -.032, .022), (s * .046, -.022, .022), .031, .031, 3)
        tube((s * .043, .180, .11), (s * .050, .190, .028), .046, .031); tube((s * .050, .176, .022), (s * .050, .188, .022), .031, .031, 3)
    qp = [(0, .225, .150), (0, .275, .165), (0, .305, .205), (0, .310, .255), (0, .298, .300)]
    for i in range(4): tube(qp[i], qp[i + 1], .021 + .004 * i, .025 + .004 * i, 8)
    bm = bmesh.new()
    for c, r in boules: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation(c))
    me = D.meshes.new('debout'); bm.to_mesh(me); bm.free()
    debout = D.objects.new('debout', me); S.collection.objects.link(debout); choisir(debout)
    r = debout.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .005; r.use_smooth_shade = True
    a = debout.modifiers.new('s', 'SMOOTH'); a.factor = .5; a.iterations = 14
    for x in ('r', 's'): bpy.ops.object.modifier_apply(modifier=x)
    sol = min(v.co.z for v in debout.data.vertices)
    for v in debout.data.vertices: v.co.z = max(0, v.co.z - max(0, sol)) if v.co.z < .05 else v.co.z
    allege(debout, 6500); debout.data.shade_smooth(); met(debout, mat('Pelage', pelage, rough=.6))
    fo = lambda p: lisse(.415, .455, p.z) * lisse(.055, .08, abs(p.x))
    def fq(p):
        t = lisse(.235, .262, p.y); return [('queue3', t * lisse(.225, .26, p.z)), ('queue2', t * lisse(.165, .205, p.z)), ('queue1', t)]
    f = quadrupede(-.02, .185, .047, .115, .055, (.0, .21), (0, 1), (-.012, .02), (.10, .01, .425, fo),
                   ([(.235, .155), (.30, .195), (.31, .25)], fq), .055, .06)
    piece(debout, f)
    # cou : la tête tourne, le plastron suit le corps
    piece(corps, lambda p, i: (lambda t, o: {'tete': t * (1 - o), 'oreille_' + cote(p.x): t * o, 'poitrine': 1 - t})(lisse(.198, .23, p.z), fo(p)))
    OS['queue_a1'] = ('racine', V((0, .12, .065))); OS['queue_a2'] = ('queue_a1', V((0, .195, .08)))
    def fa(p, i):
        q = lisse(.115, .15, p.y) * lisse(.06, .035, abs(p.x)); q2 = q * lisse(.09, .12, p.z); t = lisse(.198, .23, p.z); o = fo(p)
        sol = lisse(.12, .03, p.z)
        return partage(p, [('tete', t * (1 - o) if t < 1 else 1 - o), ('oreille_' + cote(p.x), 1 if t >= 1 else 0), ('queue_a2', q2), ('queue_a1', q), ('racine', sol)], {'poitrine': 1})
    piece(assis, fa)
    RIGIDE = lambda o: 'tete' if o['nom'] in ('Lashes', 'Muzzle', 'Tongue') else 'poitrine'
elif FAMILLE == 'alpaga':
    f = quadrupede(-.25, .32, .17, .28, .11, (-.22, .62), (-.6, .8), (-.12, .14),
                   (.28, -.27, 1.12, lambda p: lisse(1.10, 1.2, p.z) * lisse(.14, .22, abs(p.x))),
                   ([(.42, .47)], lambda p: [('queue1', lisse(.41, .46, p.y) * lisse(.28, .33, p.z) * lisse(.1, .08, abs(p.x)))]), .13, .14)
    piece(corps, f); haut_ = lambda p, i: f(V((p.x, p.y, max(p.z, .32))), i)      # tapis et collier suivent le dos, pas les pattes
    RIGIDE = lambda o: f if o['nom'] == 'Hooves' else haut_ if o['nom'] in ('Blanket', 'Necklace') else 'tete'
elif FAMILLE == 'renard':
    H = lambda n: arma.matrix_world @ arma.data.bones['DEF-' + n].head_local
    OS.update(racine=(None, V((0, .25, .30))), bassin=('racine', V((0, .42, .31))), poitrine=('racine', V((0, .08, .31))), tete=('poitrine', H('spine.009')),
              queue1=('bassin', H('spine.003')), queue2=('queue1', H('spine.002')), queue3=('queue2', H('spine.001')))
    paire('oreille', 'tete', .115, -.02, .575)
    vers = {'spine.003': 'queue1', 'spine.002': 'queue2', 'spine.001': 'queue3', 'spine': 'queue3', 'spine.004': 'bassin', 'spine.005': 'bassin',
            'spine.006': 'poitrine', 'spine.007': 'poitrine', 'spine.008': 'poitrine', 'spine.009': 'tete', 'spine.010': 'tete', 'spine.011': 'tete'}
    for c, l in (('G', 'L'), ('D', 'R')):
        vers[f'pelvis.{l}'] = 'bassin'; vers[f'shoulder.{l}'] = vers[f'breast.{l}'] = 'poitrine'
        for p, nom, pere in (('', 'ar', 'bassin'), ('front_', 'av', 'poitrine')):
            a, b = f'patte_{nom}_{c}', f'genou_{nom}_{c}'
            OS[a] = (pere, H(f'{p}thigh.{l}')); OS[b] = (a, H(f'{p}shin.{l}'))
            for k, x in (('thigh', a), ('shin', b), ('foot', b), ('toe', b)):
                vers[f'{p}{k}.{l}'] = x; vers[f'{p}{k}.{l}.001'] = x
    axes = {f'{nom}_{c}': [H(f'{p}{o}.{l}') for o in ('thigh', 'shin', 'foot', 'toe')] for c, l in (('G', 'L'), ('D', 'R')) for p, nom in (('', 'ar'), ('front_', 'av'))}
    print('PATTES', {k: [tuple(round(c, 3) for c in q) for q in v] for k, v in axes.items() if k[-1] == 'G'})
    noms = {g.index: g.name.replace('DEF-', '') for g in corps.vertex_groups}; table = []
    for v in corps.data.vertices:
        w = {}
        for g in v.groups:
            k = vers.get(noms.get(g.group))
            if k: w[k] = w.get(k, 0) + g.weight
        s = sum(w.values()) or 1; w = {k: x / s for k, x in w.items()} or {'poitrine': 1}
        for k in [k for k in w if k[:5] in ('patte', 'genou')]:      # le ventre suit le tronc, pas les pattes : couché, il pendait en pointe
            axe = min(math.hypot(v.co.x - q.x, v.co.y - q.y) for q in axes[k[6:]]); x = w[k] * (1 - lisse(.145, .07, axe)); w[k] -= x; t = 'poitrine' if '_av_' in k else 'bassin'; w[t] = w.get(t, 0) + x
        o = lisse(.56, .625, v.co.z) * lisse(.03, .06, abs(v.co.x)) if 'tete' in w else 0
        if o: x = w['tete']; w['tete'] = x * (1 - o); w['oreille_' + cote(v.co.x)] = x * o
        table.append(w)
    it = iter(table); piece(corps, lambda p, i: next(it))
elif FAMILLE == 'lemur':
    # Sculpté assis, comme le chat. Trois morceaux : la tête (toujours visible), le corps assis d'origine (au repos),
    # et un corps à quatre pattes modelé ici, queue rayée dressée, pour marcher et se coucher.
    COU = .212; roux = ident == 'lemur-roux'
    def roussit(c):      # second lémur : même dessin, pelage roux et crème
        l = .3 * c[0] + .59 * c[1] + .11 * c[2]; pal = [(0, (.012, .007, .005)), (.05, (.045, .017, .009)), (.23, (.42, .145, .042)), (.45, (.72, .40, .19)), (.72, (1, .86, .66)), (1.01, (1, .95, .85))]
        for (x, a), (y, b_) in zip(pal, pal[1:]):
            if l < y: k = (l - x) / (y - x); return tuple(p_ + (q_ - p_) * k for p_, q_ in zip(a, b_))
        return pal[-1][1]
    import numpy as np
    if roux:
        px = np.array(tex.pixels[:], dtype=np.float32).reshape(-1, 4); v = px[:, :3]; lin = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
        l = lin @ np.array([.3, .59, .11]); xs = [0, .05, .23, .45, .72, 1]; ps = np.array([roussit((x, x, x)) for x in xs]); out = np.stack([np.interp(l, xs, ps[:, i]) for i in range(3)], 1)
        px[:, :3] = np.where(out <= .0031308, out * 12.92, 1.055 * out ** (1 / 2.4) - .055); tex.pixels = px.ravel().tolist(); tex.update(); tex.pack()
    else:                # la texture est claire : la photo est bien plus contrastée (dos presque noir, face claire)
        px = np.array(tex.pixels[:], dtype=np.float32).reshape(-1, 4); v = px[:, :3]; out = np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4) ** 1.85
        px[:, :3] = np.where(out <= .0031308, out * 12.92, 1.055 * out ** (1 / 2.4) - .055); tex.pixels = px.ravel().tolist(); tex.update(); tex.pack()
    # Couleur d'origine de chaque point du cou, pour que le corps debout s'y raccorde sans trait
    tw, th = tex.size; tp = np.array(tex.pixels[:], dtype=np.float32).reshape(th, tw, 4); vu = {}
    for l in corps.data.loops: vu.setdefault(l.vertex_index, corps.data.uv_layers[0].data[l.index].uv.copy())
    autour = KDTree(len(corps.data.vertices)); peinte = {}
    for v in corps.data.vertices:
        u = vu[v.index]; peinte[v.index] = tuple(LIN(float(x)) for x in tp[min(th - 1, int(u.y % 1 * th)), min(tw - 1, int(u.x % 1 * tw)), :3]); autour.insert(v.co, v.index)
    autour.balance()
    def voisine(p): return tuple(sum(peinte[i][k] for _, i, _ in autour.find_n(p, 6)) / 6 for k in range(3))
    dos = couleur(corps, tex, lambda p: .1 < p.z < .2 and p.y > .06 and abs(p.x) < .1)
    clair = couleur(corps, tex, lambda p: .12 < p.z < .2 and p.y < -.07 and abs(p.x) < .025)
    sombre = tuple(c * .22 for c in dos); anneau = tuple(min(1, c * 1.15) for c in clair)
    long_ = [p.length for a, p in meches if a.z < .2 and a.y > .05 and abs(a.x) < .1]; ras = sorted(long_)[len(long_) // 2]; touffu = sorted(p.length for _, p in meches)[int(.9 * len(meches))]
    print('LEMUR dos', dos, 'clair', clair, 'poil', round(ras, 4), round(touffu, 4))
    assis = corps.copy(); assis.data = corps.data.copy(); S.collection.objects.link(assis); met(assis, avec_relief(mat('Assis', image=tex, rough=.6), norm))
    for o, haut_ in ((corps, True), (assis, False)):
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, COU), plane_no=(0, 0, 1), clear_inner=haut_, clear_outer=not haut_)
        bm.to_mesh(o.data); bm.free()
    boules = []
    def tube(a, b, ra, rb, n=14):
        for i in range(n + 1): k = i / n; boules.append((V(a).lerp(V(b), k), ra + (rb - ra) * k))
    tube((0, -.005, .150), (0, .185, .152), .088, .088)       # corps
    tube((0, -.012, .150), (0, .002, .225), .092, .104)       # poitrail et cou
    for s in (1, -1):
        tube((s * .050, -.030, .125), (s * .054, -.036, .034), .042, .034); tube((s * .054, -.052, .026), (s * .054, -.038, .026), .031, .032, 3)
        tube((s * .050, .190, .130), (s * .060, .206, .034), .056, .035); tube((s * .060, .188, .026), (s * .060, .204, .026), .031, .032, 3)
    qp = [V(q) for q in ((0, .245, .175), (0, .305, .190), (0, .350, .235), (0, .368, .300), (0, .362, .370), (0, .335, .430), (0, .290, .462))]
    for i in range(6): tube(qp[i], qp[i + 1], .026 + .0015 * i, .0275 + .0015 * i if i < 5 else .024, 8)
    bm = bmesh.new()
    for c, r in boules: bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r, matrix=Matrix.Translation(c))
    me = D.meshes.new('debout'); bm.to_mesh(me); bm.free()
    debout = D.objects.new('debout', me); S.collection.objects.link(debout); choisir(debout)
    r = debout.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .005; r.use_smooth_shade = True
    a = debout.modifiers.new('s', 'SMOOTH'); a.factor = .5; a.iterations = 12
    for x in ('r', 's'): bpy.ops.object.modifier_apply(modifier=x)
    for v in debout.data.vertices: v.co.z = max(0, v.co.z)
    allege(debout, 9000); debout.data.shade_smooth()
    def le_long(p):      # abscisse le long de la queue
        best = (9, 0); s_ = 0
        for a, b_ in zip(qp, qp[1:]):
            d_ = b_ - a; k = min(1, max(0, (p - a).dot(d_) / d_.length_squared)); best = min(best, ((a + d_ * k - p).length, s_ + k * d_.length)); s_ += d_.length
        return best[1] / s_
    enqueue = lambda p: max(lisse(.262, .285, p.y), lisse(.25, .27, p.z) if p.y > .2 else 0)
    # Couleurs peintes point par point (dos, plastron clair, mains sombres, anneaux de la queue), puis cuites
    teint = debout.data.color_attributes.new('teint', 'FLOAT_COLOR', 'POINT'); poil = debout.data.attributes.new('_POIL', 'FLOAT_VECTOR', 'POINT')
    mix = lambda a, b_, k: tuple(x + (y - x) * k for x, y in zip(a, b_))
    for v in debout.data.vertices:
        p, n_ = v.co, v.normal; q = enqueue(p); c = mix(dos, clair, .9 * lisse(-.03, -.075, p.y) * lisse(.075, .045, abs(p.x)) * lisse(.085, .12, p.z))
        c = mix(c, clair, .55 * lisse(-.5, -.9, n_.z) * lisse(.05, .08, p.z)); c = mix(c, sombre, lisse(.06, .035, p.z))
        if q: u = le_long(p); c = mix(c, mix(anneau, sombre, lisse(-.35, .35, math.sin(2 * math.pi * 6.5 * u + .6))) if u < .95 else sombre, q)
        if p.z > .15 and not q: c = mix(c, voisine(p), lisse(.15, .195, p.z))
        teint.data[v.index].color = (*c, 1)
        sens = V((0, .15, .6)) if q else V((0, 1, 0))      # couché vers l'arrière, vers le bout sur la queue
        lg = ras * lisse(.012, .05, p.z) * (1 - q) + .62 * touffu * q; w = (n_ * .75 + sens * .55 + V((0, 0, -.35 * (1 - q)))).normalized() * lg
        poil.data[v.index].vector = (w.x, w.z, -w.y)
    choisir(debout); debout.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
    m = D.materials.new('peint'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeVertexColor'); t.layer_name = 'teint'; m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    met(debout, m); im = cuit([debout], 512, 'T_debout'); met(debout, mat('Debout', image=im, rough=.6)); debout.data.color_attributes.remove(debout.data.color_attributes['teint'])
    deplie_bruit(debout, grand)
    fo = lambda p: lisse(.185, .205, abs(p.x)) * lisse(.36, .39, p.z)
    def fq(p):
        t = enqueue(p); return [('queue3', t * lisse(.33, .40, p.z)), ('queue2', t * lisse(.20, .26, p.z)), ('queue1', t)]
    f = quadrupede(-.035, .2, .055, .125, .06, (.0, .215), (0, 1), (-.012, .03), (.185, .0, .42, fo),
                   ([(.255, .175), (.34, .22), (.365, .34)], fq), .06, .065)
    piece(debout, f)
    cou = lambda p: lisse(COU - .012, COU + .03, p.z)      # même fondu de part et d'autre de la coupe
    piece(corps, lambda p, i: (lambda t, o: {'tete': t * (1 - o), 'oreille_' + cote(p.x): t * o, 'poitrine': 1 - t})(cou(p), fo(p)))
    piece(assis, lambda p, i: (lambda t, b_: {'tete': t, 'racine': (1 - t) * b_, 'poitrine': (1 - t) * (1 - b_)})(cou(p), lisse(.13, .04, p.z)))
elif FAMILLE == 'canard':
    OS.update(racine=(None, V((0, .01, .05))), bassin=('racine', V((0, .04, .05))), poitrine=('racine', V((0, .0, .06))),
              tete=('poitrine', V((0, .0, .115))), queue1=('bassin', V((0, .08, .06))))
    paire('patte_av', 'poitrine', .05, -.015, .088); paire('patte_ar', 'racine', .034, .005, .02)
    def f(p, ile):
        c, t = ile
        if abs(c.x) > .035 and c.z < .1: return {'patte_av_' + cote(c.x): 1}
        h = 1 if c.z > .15 and t.z < .2 else lisse(.102, .125, p.z)
        q = lisse(.075, .115, p.y); a = lisse(-.02, .06, p.y)
        return partage(p, [('tete', h), ('queue1', q)], {'bassin': a, 'poitrine': 1 - a})
    piece(corps, f); RIGIDE = lambda o: (lambda p, i: {'patte_ar_' + cote(p.x): 1}) if o['nom'] == 'Feet' else 'tete'
for o in acc: piece(o, RIGIDE(o))

# ---------- Yeux : reflets, paupières cachées dans la tête, trait de cils ----------
FERME = 2.6
def nappe(nom, vs, fs, m):
    me = D.meshes.new(nom); me.from_pydata(vs, [], fs); me.shade_smooth(); o = D.objects.new(nom, me); S.collection.objects.link(o); me.uv_layers.new(name='UVMap'); return met(o, m)
def calotte(nom, c, r, direction, angle, m, seg=20, ann=7):
    q = V((0, 0, 1)).rotation_difference(V(direction).normalized()); vs = [q @ V((0, 0, r)) + c]; fs = []
    for i in range(1, ann + 1):
        a = angle * i / ann
        for j in range(seg): b = 2 * math.pi * j / seg; vs.append(q @ V((r * math.sin(a) * math.cos(b), r * math.sin(a) * math.sin(b), r * math.cos(a))) + c)
    for j in range(seg):
        k = (j + 1) % seg; fs.append((0, 1 + j, 1 + k))
        for i in range(ann - 1): fs.append((1 + i * seg + j, 1 + (i + 1) * seg + j, 1 + (i + 1) * seg + k, 1 + i * seg + k))
    return nappe(nom, vs, fs, m)
def trait(nom, c, r, regard, m):
    q0 = V((0, -1, 0)).rotation_difference(regard); vs = []; fs = []; n = 14
    for i in range(n + 1):
        u = 2 * i / n - 1; ep = .055 * (1 - .75 * u * u)
        for e in (ep, -ep):
            az, el = .75 * u, -.27 + .24 * u * u + e
            vs.append(Quaternion((1, 0, 0), -FERME) @ (q0 @ V((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))) * r + c)
        if i: k = 2 * i; fs.append((k - 2, k - 1, k + 1, k))
    return nappe(nom, vs, fs, m)
encre = mat('Trait', {'alpaga-noir': (.2, .15, .13), 'lemur-cendre': (.42, .34, .3), 'lemur-roux': (.6, .34, .17)}.get(ident, (.04, .025, .02)))
def sphere(o):
    """Globe réel d'après ses points : centre par moindres carrés (un œil peut être une calotte)."""
    import numpy as np
    p = np.array([v.co for v in o.data.vertices]); A = np.c_[2 * p, np.ones(len(p))]; x = np.linalg.lstsq(A, (p ** 2).sum(1), rcond=None)[0]
    r = math.sqrt(x[3] + x[:3] @ x[:3]); f = p[p[:, 1] < x[1] - .4 * r]     # œil aplati : la paupière doit passer devant tous ses points
    return V(x[:3]), max(r, float(np.linalg.norm(f - x[:3], axis=1).max()))
globes = {k: sphere(o) for k, o in yeux.items()}
print('PEAU'); print('YEUX', {k: ([round(x, 3) for x in c], round(r, 3)) for k, (c, r) in globes.items()})
def pres(p):
    c, r = globes[cote(p.x)]; e = (p - c).length / r; return (1.03 if FAMILLE == 'lemur' else 1.12) < e < {'renard': 2.4, 'lemur': 1.25}.get(FAMILLE, 1.7) and p.y < c.y - .1 * r
peau = mat('Paupiere', couleur(corps, tex, pres, .12 if FAMILLE == 'lemur' else .5), rough=.8)
for k, o in yeux.items():
    c, r = globes[k]; s = 1 if k == 'G' else -1; regard = V((s * .3, -.95, 0)).normalized()
    c2 = c; piece(o, 'tete')
    piece(calotte('p' + k, c2, r * 1.018, Quaternion((1, 0, 0), -FERME) @ regard, 1.8 if FAMILLE == 'lemur' else 1.5, peau), 'paupiere_' + k)
    piece(trait('t' + k, c2, r * 1.026, regard, encre), 'paupiere_' + k)
    OS['paupiere_' + k] = ('tete', c2)

# ---------- Assemblage, contrôles, export ----------
choisir(*pieces); bpy.ops.object.join(); M = vl.objects.active; M.name = 'corps'
zmin = min(v.co.z for v in M.data.vertices)
ar = D.objects.new('squelette', D.armatures.new('squelette')); S.collection.objects.link(ar); choisir(ar)
haut = max(M.dimensions) * .05
bpy.ops.object.mode_set(mode='EDIT')
for n, (pere, p) in OS.items():
    e = ar.data.edit_bones.new(n); e.head = p; e.tail = p + V((0, 0, haut)); e.roll = 0
    if pere: e.parent = ar.data.edit_bones[pere]
bpy.ops.object.mode_set(mode='OBJECT')
M.parent = ar; M.modifiers.new('a', 'ARMATURE').object = ar
vides = sum(not v.groups for v in M.data.vertices); inconnus = {g.name for g in M.vertex_groups} - set(OS)
assert not vides and not inconnus and max(len(v.groups) for v in M.data.vertices) <= 4, (vides, inconnus)
M.data.calc_loop_triangles()
print('BILAN', ident, 'triangles', len(M.data.loop_triangles), 'os', len(OS), 'sans points', sorted(set(OS) - {g.name for g in M.vertex_groups}), [m.name for m in M.data.materials], 'sol', round(zmin, 4), 'dim', tuple(round(x, 3) for x in M.dimensions))
choisir(ar, M)
bpy.ops.export_scene.gltf(filepath=sortie, export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True, export_animations=False, export_attributes=True, export_tangents=False, export_image_format='JPEG', export_jpeg_quality=88)
