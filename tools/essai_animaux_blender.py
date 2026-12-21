"""ESSAI (jetable) : deux animaux BlenderKit d'Eliška Pantůčková -> GLB légers, articulés et animés.
blender -b --factory-startup --python-exit-code 1 -P tools/essai_animaux_blender.py -- <chat|renard> <source.blend> <sortie.glb>
Face vers -Y dans Blender (= +z dans three.js). Les os des paupières sont ouverts au repos."""
import bpy, sys, math
from mathutils import Vector, Matrix, Quaternion
qui, src, sortie = sys.argv[-3:]
bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
D = bpy.data
FPS = 30

def lisse(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------- 1. Maillages propres, dans une scène neuve ----------
for a in [o for o in D.objects if o.type == 'ARMATURE']:
    for b in a.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update()
S = D.scenes.new('essai'); bpy.context.window.scene = S
S.render.fps = FPS
source = {o.name: o for o in D.objects if o.type == 'MESH' and not o.name.startswith('WGT')}
for o in source.values(): S.collection.objects.link(o)
vl = bpy.context.view_layer; vl.update()

def active(o):
    for x in S.objects: x.select_set(False)
    o.select_set(True); vl.objects.active = o

def fige(o, tris=None):
    """Copie avec modificateurs et transformation appliqués, allégée à `tris` triangles."""
    for m in o.modifiers:
        if m.type == 'ARMATURE': m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get()
    e = o.evaluated_get(dg)
    me = D.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
    n = D.objects.new('x_' + o.name, me); S.collection.objects.link(n)
    me.transform(o.matrix_world)
    for g in o.vertex_groups:
        if g.name not in n.vertex_groups: n.vertex_groups.new(name=g.name)
    if tris:
        me.calc_loop_triangles()
        if len(me.loop_triangles) > tris:
            active(n); m = n.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(me.loop_triangles)
            bpy.ops.object.modifier_apply(modifier='d')
    n.data.shade_smooth()
    return n

def mat(nom, couleur=None, image=None, rough=.7, emission=0):
    m = D.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    if image:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = image
        m.node_tree.links.new(t.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*couleur, 1)
    if emission:
        b.inputs['Emission Color'].default_value = (*couleur, 1); b.inputs['Emission Strength'].default_value = emission
    return m

def met(o, m): o.data.materials.clear(); o.data.materials.append(m); return o

def cuit(o, taille):
    """Couleur du matériau d'origine -> une seule image."""
    im = D.images.new('T_' + o.name, taille, taille)
    for m in {s.material for s in o.material_slots}:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t; t.select = True
    S.render.engine = 'CYCLES'; S.cycles.samples = 4; S.cycles.device = 'CPU'
    active(o)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=16, use_clear=True)
    im.pack(); return im

def calotte(nom, centre, r, direction, angle, m, seg=24, ann=8):
    """Morceau de sphère : paupières et reflets des yeux."""
    q = Vector((0, 0, 1)).rotation_difference(Vector(direction).normalized())
    vs = [q @ Vector((0, 0, r)) + centre]; fs = []
    for i in range(1, ann + 1):
        a = angle * i / ann
        for j in range(seg):
            b = 2 * math.pi * j / seg
            vs.append(q @ Vector((r * math.sin(a) * math.cos(b), r * math.sin(a) * math.sin(b), r * math.cos(a))) + centre)
    for j in range(seg):
        k = (j + 1) % seg
        fs.append((0, 1 + j, 1 + k))
        for i in range(ann - 1): fs.append((1 + i * seg + j, 1 + (i + 1) * seg + j, 1 + (i + 1) * seg + k, 1 + i * seg + k))
    me = D.meshes.new(nom); me.from_pydata(vs, [], fs); me.shade_smooth()
    o = D.objects.new(nom, me); S.collection.objects.link(o); return met(o, m)

def centre(o):
    ps = [v.co for v in o.data.vertices]
    lo, hi = Vector(map(min, zip(*ps))), Vector(map(max, zip(*ps)))
    return (lo + hi) / 2, max(hi - lo) / 2

def poids(o, f):
    """f(point) -> {os: poids}"""
    o.vertex_groups.clear(); gs = {}
    for v in o.data.vertices:
        w = {k: x for k, x in f(v.co).items() if x > .002}
        w = dict(sorted(w.items(), key=lambda p: -p[1])[:4]); s = sum(w.values())
        for k, x in w.items():
            if k not in gs: gs[k] = o.vertex_groups.new(name=k)
            gs[k].add([v.index], x / s, 'REPLACE')

FERME = 2.6   # angle entre paupière ouverte (cachée dans la tête) et fermée
def trait(nom, c, r, regard):
    """Yeux fermés : un trait de cils en sourire, collé à la paupière."""
    q0 = Vector((0, -1, 0)).rotation_difference(regard); vs = []; fs = []; n = 16
    for i in range(n + 1):
        u = 2 * i / n - 1; ep = .055 * (1 - .75 * u * u)
        for e in (ep, -ep):
            az, el = .75 * u, -.42 + .26 * u * u + e
            v = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
            vs.append(Quaternion((1, 0, 0), -FERME) @ (q0 @ v) * r + c)
        if i: k = 2 * i; fs.append((k - 2, k - 1, k + 1, k))
    me = D.meshes.new(nom); me.from_pydata(vs, [], fs); me.shade_smooth()
    o = D.objects.new(nom, me); S.collection.objects.link(o)
    m = D.materials.get('Trait') or mat('Trait', (.04, .025, .02)); m.use_backface_culling = False
    return met(o, m)

pieces = []
def piece(o, f): poids(o, f if callable(f) else lambda p: {f: 1}); pieces.append(o); return o

# ---------- 2. Chaque animal : pièces, os et poids ----------
blanc = mat('Reflet', (1, 1, 1), emission=1)
def yeux(gros, avance, haut):
    base = mat('Yeux', image=cuit(source['Left Eye'], 256), rough=.12)
    for cote, nom in (('G', 'Left Eye'), ('D', 'Right Eye')):
        o = met(fige(source[nom]), base)
        c, _ = centre(o)
        r = max((v.co - c).length for v in o.data.vertices)
        s = 1 if c.x > 0 else -1
        regard = Vector((s * .3, -.95, 0)).normalized()
        c2 = c - regard * r * (gros - 1) * avance
        o.data.transform(Matrix.Translation(c2) @ Matrix.Scale(gros, 4) @ Matrix.Translation(-c))
        r *= gros
        piece(o, 'tete')
        piece(calotte('reflet1_' + cote, c2, r * 1.004, (haut[0] + .0, -1, haut[1]), .17, blanc, 16, 2), 'tete')
        piece(calotte('reflet2_' + cote, c2, r * 1.004, (haut[0] - .52, -1, haut[1] - .75), .075, blanc, 12, 1), 'tete')
        ouvert = Quaternion((1, 0, 0), -FERME) @ regard
        piece(calotte('paupiere_' + cote, c2, r * 1.018, ouvert, 1.5, peau), 'paupiere_' + cote)
        piece(trait('cils_' + cote, c2, r * 1.026, regard), 'paupiere_' + cote)
        os_['paupiere_' + cote] = ('tete', c2, c2 + Vector((.05, 0, 0)))

os_ = {}
if qui == 'chat':
    peau = mat('Paupiere', (.93, .92, .91))
    img = D.images['CatBody']; img.scale(1024, 1024); img.pack()
    corps = met(fige(source['Body'], 11000), mat('Corps', image=img, rough=.8))
    V = Vector
    os_.update({
        'racine': (None, V((0, .05, 0)), V((0, .05, .06))),
        'bassin': ('racine', V((0, .09, .07)), V((0, .06, .14))),
        'poitrine': ('bassin', V((0, .06, .14)), V((0, .02, .225))),
        'souffle': ('poitrine', V((0, .02, .17)), V((0, -.05, .17))),
        'tete': ('poitrine', V((0, .02, .235)), V((0, .02, .42))),
        'oreille_G': ('tete', V((.10, .01, .425)), V((.12, 0, .52))),
        'oreille_D': ('tete', V((-.10, .01, .425)), V((-.12, 0, .52))),
        'queue1': ('bassin', V((0, .12, .065)), V((0, .195, .08))),
        'queue2': ('queue1', V((0, .195, .08)), V((0, .18, .15))),
    })
    def f(p):
        t = lisse(.215, .25, p.z); w = {}
        if t > 0:
            o = lisse(.415, .455, p.z) * lisse(.055, .08, abs(p.x))
            w['tete'] = t * (1 - o); w['oreille_G' if p.x > 0 else 'oreille_D'] = t * o
        r = 1 - t
        q = lisse(.115, .15, p.y) * lisse(.055, .035, abs(p.x)); q2 = q * lisse(.09, .12, p.z)
        w['queue2'] = r * q2; w['queue1'] = r * (q - q2); r *= 1 - q
        sol = lisse(.10, .02, p.z); w['racine'] = r * sol; r *= 1 - sol      # pattes posées
        h = lisse(.09, .19, p.z); s = .55 * h * lisse(.03, -.03, p.y)
        w['bassin'] = r * (1 - h); w['souffle'] = r * s; w['poitrine'] = r * (h - s)
        return w
    piece(corps, f)
    yeux(1, 0, (.33, .42))
    piece(met(fige(source['Lashes']), mat('Cils', (.04, .03, .026))), 'tete')
    piece(met(fige(source['Muzzle'], 500), mat('Nez', (.72, .16, .18), rough=.4)), 'tete')
    piece(met(fige(source['Tongue'], 300), mat('Langue', (.8, .245, .323), rough=.5)), 'tete')
    piece(met(fige(source['Collar'], 900), mat('Collier', (.52, .32, .2))), 'poitrine')
    piece(met(fige(source['Gem']), mat('Rubis', (.42, .015, .05), rough=.2)), 'poitrine')
else:
    peau = mat('Paupiere', (.80, .27, .035))
    im = cuit(source['Body'], 1024)
    corps = met(fige(source['Body'], 11000), mat('Corps', image=im, rough=.8))
    A = next(o for o in D.objects if o.type == 'ARMATURE')
    H = lambda n: A.matrix_world @ A.data.bones[n].head_local
    T = lambda n: A.matrix_world @ A.data.bones[n].tail_local
    os_.update({
        'racine': (None, Vector((0, .27, 0)), Vector((0, .27, .1))),
        'bassin': ('racine', H('DEF-spine.006'), H('DEF-spine.004')),
        'poitrine': ('racine', H('DEF-spine.006'), H('DEF-spine.009')),
        'tete': ('poitrine', H('DEF-spine.009'), T('DEF-spine.011')),
        'oreille_G': ('tete', Vector((.115, -.02, .575)), Vector((.115, -.02, .66))),
        'oreille_D': ('tete', Vector((-.115, -.02, .575)), Vector((-.115, -.02, .66))),
        'queue1': ('bassin', H('DEF-spine.003'), H('DEF-spine.002')),
        'queue2': ('queue1', H('DEF-spine.002'), H('DEF-spine.001')),
        'queue3': ('queue2', H('DEF-spine.001'), T('DEF-spine')),
    })
    vers = {'spine.003': 'queue1', 'spine.002': 'queue2', 'spine.001': 'queue3', 'spine': 'queue3',
            'spine.004': 'bassin', 'spine.005': 'bassin', 'spine.006': 'poitrine', 'spine.007': 'poitrine', 'spine.008': 'poitrine',
            'spine.009': 'tete', 'spine.010': 'tete', 'spine.011': 'tete'}
    for c, l in (('G', 'L'), ('D', 'R')):
        vers[f'pelvis.{l}'] = 'bassin'; vers[f'shoulder.{l}'] = vers[f'breast.{l}'] = 'poitrine'
        for p, nom, pere in (('', 'ar', 'bassin'), ('front_', 'av', 'poitrine')):
            a, b, d = f'cuisse_{nom}_{c}', f'jambe_{nom}_{c}', f'pied_{nom}_{c}'
            os_[a] = (pere, H(f'DEF-{p}thigh.{l}'), H(f'DEF-{p}shin.{l}'))
            os_[b] = (a, H(f'DEF-{p}shin.{l}'), H(f'DEF-{p}foot.{l}'))
            os_[d] = (b, H(f'DEF-{p}foot.{l}'), T(f'DEF-{p}foot.{l}.001'))
            for k, x in ((f'{p}thigh.{l}', a), (f'{p}thigh.{l}.001', a), (f'{p}shin.{l}', b), (f'{p}shin.{l}.001', b),
                         (f'{p}foot.{l}', d), (f'{p}foot.{l}.001', d), (f'{p}toe.{l}', d)): vers[k] = x
    noms = {g.index: g.name for g in corps.vertex_groups}
    table = []
    for v in corps.data.vertices:
        w = {}
        for g in v.groups:
            k = vers.get(noms.get(g.group, '').replace('DEF-', ''))
            if k: w[k] = w.get(k, 0) + g.weight
        s = sum(w.values()) or 1; w = {k: x / s for k, x in w.items()} or {'poitrine': 1}
        o = lisse(.56, .625, v.co.z) * lisse(.03, .06, abs(v.co.x)) if 'tete' in w else 0
        if o: x = w['tete']; w['tete'] = x * (1 - o); w['oreille_G' if v.co.x > 0 else 'oreille_D'] = x * o
        table.append(w)
    it = iter(table)
    piece(corps, lambda p: next(it))
    yeux(1.38, .75, (.3, .42))

# ---------- 3. Un seul maillage, un seul squelette ----------
for o in S.objects: o.select_set(False)
for o in pieces: o.select_set(True)
vl.objects.active = pieces[0]; bpy.ops.object.join()
M = vl.objects.active; M.name = 'SK_' + qui
while len(M.data.uv_layers) > 1: M.data.uv_layers.remove(M.data.uv_layers[-1])
arm = D.objects.new('ARM_' + qui, D.armatures.new('ARM_' + qui)); S.collection.objects.link(arm)
active(arm); bpy.ops.object.mode_set(mode='EDIT')
for n, (pere, a, b) in os_.items():
    e = arm.data.edit_bones.new(n); e.head, e.tail = a, b
    if pere: e.parent = arm.data.edit_bones[pere]
bpy.ops.object.mode_set(mode='OBJECT')
M.parent = arm; M.modifiers.new('a', 'ARMATURE').object = arm
for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'
arm.animation_data_create()

# ---------- 4. Animations ----------
REPOS = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
def pose(p, f):
    """p : {os: (rx, ry, rz)} en axes du monde ; 'haut' = hauteur de la racine ; 'souffle' = ampleur."""
    for b in arm.pose.bones:
        x, y, z = p.get(b.name, (0, 0, 0)) if b.name != 'souffle' else (0, 0, 0)
        q = Quaternion((0, 0, 1), z) @ Quaternion((0, 1, 0), y) @ Quaternion((1, 0, 0), x)
        r = REPOS[b.name]; b.rotation_quaternion = r.inverted() @ q @ r
        b.keyframe_insert('rotation_quaternion', frame=f)
    R = arm.pose.bones['racine']; R.location = (0, p.get('haut', 0), 0); R.keyframe_insert('location', frame=f)
    if 'souffle' in arm.pose.bones:
        s = arm.pose.bones['souffle']; k = 1 + p.get('souffle', 0); s.scale = (k, k, k); s.keyframe_insert('scale', frame=f)

def bas():
    dg = bpy.context.evaluated_depsgraph_get(); e = M.evaluated_get(dg); me = e.to_mesh()
    z = min(v.co.z for v in me.vertices); e.to_mesh_clear(); return z

def action(nom, duree, f, sol=False):
    a = D.actions.new(nom); arm.animation_data.action = a; a.use_fake_user = True
    n = round(duree * FPS); hauts = {}
    pas = 2
    if sol:   # hauteur du corps : la patte la plus basse touche toujours le sol
        for i in range(0, n, pas):
            pose(f(i / n), i); vl.update(); hauts[i] = -bas()
        h = [hauts[i] for i in range(0, n, pas)]; m = len(h)
        hauts = {i * pas: (h[i - 1] + 2 * h[i] + h[(i + 1) % m]) / 4 for i in range(m)}
    for i in range(0, n + 1, pas):
        p = dict(f((i % n) / n)); 
        if sol: p['haut'] = hauts[i % n]
        pose(p, i)
    print('ANIM', nom, n, 'images')

sin = lambda x: math.sin(2 * math.pi * x)
def clin(t, *quand):   # paupières : 1 = fermées (~0,25 s)
    return max(max(0, 1 - abs(t - q) / .022) for q in quand) ** .5 if quand else 0
def base(t, ferme):
    return {'paupiere_G': (FERME * ferme, 0, 0), 'paupiere_D': (FERME * ferme, 0, 0)}
chat = qui == 'chat'
def queue(a, t, vite=1):
    d = {'queue1': (0, 0, a * sin(vite * t)), 'queue2': (0, 0, a * sin(vite * t - .12))}
    if not chat: d['queue3'] = (0, 0, a * sin(vite * t - .24))
    return d
def repos(t):
    c = lisse(.42, .50, t) - lisse(.68, .76, t)         # il penche la tête un moment
    tic = max(0, 1 - abs(t - .30) / .02) + max(0, 1 - abs(t - .35) / .02)
    return {**base(t, clin(t, .18, .55, .60)), **queue(.2, t, 2),
            'poitrine': (.015 * sin(3 * t), 0, 0), 'souffle': .035 * sin(3 * t),
            'tete': (.03 * sin(3 * t - .1), .16 * c, .10 * sin(t)),
            'oreille_G': (.05 * sin(2 * t), .28 * tic, 0), 'oreille_D': (.05 * sin(2 * t), .10 * c, 0)}
def calin(t):
    v = sin(t); ferme = .93
    return {**base(t, ferme), **queue(.4, t, 2),
            'poitrine': (-.05, .06 * v, 0), 'souffle': .04 * sin(2 * t),
            'tete': (-.13 + .05 * sin(2 * t), .20 * v, .12 * v),
            'oreille_G': (.25, .16, 0), 'oreille_D': (.25, -.16, 0)}
action('repos', 6, repos); action('calin', 2, calin)
if not chat:
    AMP = .42
    def marche(t):
        p = {**base(t, 0), **queue(.22, t)}
        for nom, d in (('ar_G', 0), ('av_G', .25), ('ar_D', .5), ('av_D', .75)):
            u = (t + d) % 1
            if u < .6: a, pli = -AMP + 2 * AMP * u / .6, 0            # posée : elle pousse vers l'arrière
            else:
                k = (u - .6) / .4; a, pli = AMP - 2 * AMP * lisse(0, 1, k), math.sin(math.pi * k)
            p['cuisse_' + nom] = (a - .25 * pli, 0, 0); p['jambe_' + nom] = (.75 * pli, 0, 0)
            p['pied_' + nom] = (-.6 * a * (1 - pli) + .35 * pli, 0, 0)
        p['bassin'] = (0, .035 * sin(t), .05 * sin(t)); p['poitrine'] = (0, -.03 * sin(t), -.05 * sin(t))
        p['tete'] = (.045 * sin(2 * t), .03 * sin(t), .03 * sin(t))
        p['oreille_G'] = p['oreille_D'] = (.09 * sin(2 * t - .15), 0, 0)
        return p
    action('marche', 28 / 30, marche, sol=True)

# ---------- 5. Contrôles et export ----------
arm.animation_data.action = None
for b in arm.pose.bones: b.matrix_basis.identity()
vl.update()
M.data.calc_loop_triangles()
vide = sum(1 for v in M.data.vertices if not v.groups); trop = sum(1 for v in M.data.vertices if len(v.groups) > 4)
assert not vide and not trop, (vide, trop)
print('BILAN', qui, 'triangles', len(M.data.loop_triangles), 'os', len(arm.data.bones), 'matériaux', [m.name for m in M.data.materials], 'sol', round(bas(), 4), 'dim', tuple(round(x, 3) for x in M.dimensions))
active(arm); M.select_set(True)
bpy.ops.export_scene.gltf(filepath=sortie, export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True,
    export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_image_format='JPEG', export_jpeg_quality=85)
