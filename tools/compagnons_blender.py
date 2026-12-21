"""Compagnons : 16 modèles BlenderKit d'Eliška Pantůčková (licence royalty free) -> GLB légers et articulés.
blender -b --factory-startup --python-exit-code 1 -P tools/compagnons_blender.py -- <id> <source.blend> <sortie.glb>
Face vers -Y dans Blender (+z dans three.js), G = +x. Tous les os sont parallèles aux axes : js/squelette.js
peut les tourner directement. Aucune animation ici : le mouvement vient de js/squelette.js, commandé par l'app."""
import bpy, bmesh, sys, math
from mathutils import Vector as V, Matrix, Quaternion
ident, src, sortie = sys.argv[-3:]
FAMILLE = {'chat-blanc': 'chat', 'chat-gris': 'chat', 'lapin-blanc': 'lapin-blanc', 'lapin-brun': 'lapin-brun',
           'renard-roux': 'renard', 'renard-vanille': 'renard', 'alpaga-beige': 'alpaga', 'alpaga-noir': 'alpaga',
           'vache-blanche': 'vache', 'vache-rousse': 'vache', 'phoque-blanc': 'phoque', 'phoque-gris': 'phoque',
           'tortue-bleue': 'tortue', 'tortue-brune': 'tortue', 'caneton': 'canard', 'cygne': 'canard'}[ident]
bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
D = bpy.data

def lisse(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

# ---------- Scène neuve, sans poils ni pose ----------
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

def uv_seule(o, garde=None):
    uv = o.data.uv_layers
    if not uv: uv.new(name='UVMap')
    nom = garde or next(l.name for l in uv if l.active_render)
    for l in [l.name for l in uv if l.name != nom]: uv.remove(uv[l])
    uv[0].name = 'UVMap'

LIN = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def couleur(o, im, garde):
    """Couleur médiane (linéaire) de la texture sur les points choisis."""
    w, h = im.size; px = im.pixels[:]; uv = o.data.uv_layers[0].data; s = ([], [], [])
    for l in o.data.loops:
        if garde(o.data.vertices[l.vertex_index].co):
            u, v = uv[l.index].uv; i = 4 * (min(h - 1, int(v % 1 * h)) * w + min(w - 1, int(u % 1 * w)))
            for k in range(3): s[k].append(px[i + k])
    assert s[0], 'aucun point pour la couleur'
    return tuple(LIN(sorted(c)[len(c) // 2]) for c in s)

# ---------- Pièces ----------
estoeil = lambda o: o.name.lower() in ('left eye', 'right eye')
def separe(o, noms):
    """Détache les faces dont le matériau est dans `noms`."""
    n = o.copy(); n.data = o.data.copy(); S.collection.objects.link(n)
    for x, garder in ((n, True), (o, False)):
        bm = bmesh.new(); bm.from_mesh(x.data); ms = [s.material.name for s in x.material_slots]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (ms[f.material_index] in noms) != garder], context='FACES')
        bm.to_mesh(x.data); bm.free()
    return n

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

corps = fige(next(o for o in source if o.name == 'Body'))
yeux = {}
acc = []
if FAMILLE == 'lapin-blanc':
    choisir(corps); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT')
    globes = separe(corps, ['bunny_eyes']); plus = separe(corps, ['bunny_plus'])
    # Le gobelet le gênerait pour manger et porter ses jouets
    for x in (plus, corps):
        I = iles(x); bm = bmesh.new(); bm.from_mesh(x.data); bm.verts.ensure_lookup_table()
        gobelet = [bm.verts[i] for i, (c, t) in enumerate(I) if c.y < -.06 and c.z + t.z / 2 < .15 and abs(c.x) < .02 and max(t) < .12]
        print('GOBELET', x.name, len(gobelet), sorted({(tuple(round(y, 3) for y in c), tuple(round(y, 3) for y in t)) for c, t in I}))
        bmesh.ops.delete(bm, geom=gobelet, context='VERTS'); bm.to_mesh(x.data); bm.free()
    allege(plus, 1600)
    acc.append(plus)
    for cote, s in (('G', 1), ('D', -1)):
        n = globes.copy(); n.data = globes.data.copy(); S.collection.objects.link(n)
        bm = bmesh.new(); bm.from_mesh(n.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x * s < 0], context='VERTS'); bm.to_mesh(n.data); bm.free()
        yeux[cote] = n
    im_oeil = cuit([globes], 512, 'T_yeux')
    m = mat('Yeux', image=im_oeil, rough=.15)
    for n in yeux.values(): uv_seule(n); met(n, m); allege(n, 900)
    D.objects.remove(globes)
else:
    faits = {}
    for o in source:
        if estoeil(o):
            k = o.material_slots[0].material
            for md in o.modifiers: md.show_viewport = md.show_render = False
            if k not in faits: faits[k] = mat('Yeux' + str(len(faits) or ''), image=cuit([o], 256, 'T_oeil' + str(len(faits))), rough=.15)
            n = fige(o); uv_seule(n); met(n, faits[k]); yeux['G' if 'left' in o.name.lower() else 'D'] = n
        elif o.name != 'Body':
            n = fige(o, 2400 if o.name in ('Necklace', 'Collar', 'Whiskers') else 700)
            if not n.material_slots: D.objects.remove(n); continue
            n['nom'] = o.name; acc.append(n)
allege(corps, 9500)
tex = cuit([corps], 1024, 'T_corps'); uv_seule(corps); met(corps, mat('Corps', image=tex, rough=.8))
if acc:   # tous les accessoires dans une seule petite image
    for o in acc:
        a = o.data.uv_layers.new(name='atlas') if len(o.data.uv_layers) else o.data.uv_layers.new(name='atlas')
        rendu = [l for l in o.data.uv_layers if l.name != 'atlas']
        if rendu: rendu[0].active_render = True
        o.data.uv_layers.active = o.data.uv_layers['atlas']
    choisir(*acc); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    ta = cuit(acc, 512, 'T_accessoires'); ma = mat('Accessoires', image=ta, rough=.5)
    for o in acc: uv_seule(o, 'atlas'); met(o, ma)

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
    # Sculpté assis : on garde la tête, et on lui modèle un corps debout, caché sous le collier.
    pelage = couleur(corps, tex, lambda p: p.z < .18 and p.y > 0)
    bm = bmesh.new(); bm.from_mesh(corps.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .203), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(corps.data); bm.free()
    boules = []
    def tube(a, b, ra, rb, n=14):
        for i in range(n + 1): k = i / n; boules.append((V(a).lerp(V(b), k), ra + (rb - ra) * k))
    tube((0, .0, .13), (0, .17, .128), .080, .078)          # corps
    tube((0, -.012, .135), (0, .0, .222), .076, .061)       # poitrail et cou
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
    allege(debout, 6500); debout.data.shade_smooth(); met(debout, mat('Pelage', pelage, rough=.8))
    fo = lambda p: lisse(.415, .455, p.z) * lisse(.055, .08, abs(p.x))
    def fq(p):
        t = lisse(.235, .262, p.y); return [('queue3', t * lisse(.225, .26, p.z)), ('queue2', t * lisse(.165, .205, p.z)), ('queue1', t)]
    f = quadrupede(-.02, .185, .047, .115, .055, (.0, .21), (0, 1), (-.012, .02), (.10, .01, .425, fo),
                   ([(.235, .155), (.30, .195), (.31, .25)], fq), .055, .06)
    piece(debout, f); piece(corps, f)
    RIGIDE = lambda o: 'tete' if o['nom'] in ('Lashes', 'Muzzle', 'Tongue') else 'poitrine'
elif FAMILLE == 'alpaga':
    f = quadrupede(-.25, .32, .17, .28, .11, (-.22, .62), (-.6, .8), (-.12, .14),
                   (.28, -.27, 1.12, lambda p: lisse(1.10, 1.2, p.z) * lisse(.14, .22, abs(p.x))),
                   ([(.42, .47)], lambda p: [('queue1', lisse(.41, .46, p.y) * lisse(.28, .33, p.z) * lisse(.1, .08, abs(p.x)))]), .13)
    piece(corps, f); RIGIDE = lambda o: f if o['nom'] in ('Blanket', 'Hooves', 'Necklace') else 'tete'
elif FAMILLE == 'vache':
    def fq(p):
        t = lisse(.64, .73, p.y) * lisse(.1, .05, abs(p.x)); return [('queue2', t * lisse(.78, .88, p.y)), ('queue1', t)]
    f = quadrupede(-.22, .52, .23, .36, .13, (-.12, .62), (-.73, .68), (-.12, .1),
                   (.42, -.3, .85, lambda p: lisse(.41, .52, abs(p.x)) * lisse(1.1, 1.0, p.z)), ([(.64, .64), (.82, .5)], fq), .17)
    piece(corps, f); RIGIDE = lambda o: f if o['nom'] == 'Collar' else 'tete'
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
    noms = {g.index: g.name.replace('DEF-', '') for g in corps.vertex_groups}; table = []
    for v in corps.data.vertices:
        w = {}
        for g in v.groups:
            k = vers.get(noms.get(g.group))
            if k: w[k] = w.get(k, 0) + g.weight
        s = sum(w.values()) or 1; w = {k: x / s for k, x in w.items()} or {'poitrine': 1}
        o = lisse(.56, .625, v.co.z) * lisse(.03, .06, abs(v.co.x)) if 'tete' in w else 0
        if o: x = w['tete']; w['tete'] = x * (1 - o); w['oreille_' + cote(v.co.x)] = x * o
        table.append(w)
    it = iter(table); piece(corps, lambda p, i: next(it))
elif FAMILLE in ('lapin-blanc', 'lapin-brun'):
    b = FAMILLE == 'lapin-blanc'; zc, yo, zo, xo = (.10, .005, .262, .05) if b else (.168, .04, .355, .05)
    OS.update(racine=(None, V((0, .02, .03))), bassin=('racine', V((0, .02, .035))), poitrine=('racine', V((0, .02, .06))),
              tete=('poitrine', V((0, .0, zc))), queue1=('bassin', V((0, .095, .045 if b else .03))))
    paire('oreille', 'tete', xo, yo, zo); paire('patte_av', 'poitrine', .055, -.04, .075 if b else .15); paire('patte_ar', 'racine', .055, -.04, .012)
    def f(p, ile):
        c, t = ile; petit = max(t) < .12
        if petit and c.z < .02 and b: return {'patte_ar_' + cote(c.x): 1}
        if petit and c.y < -.02 and c.z < .14 and abs(c.x) > .02: return {'patte_av_' + cote(c.x): 1}
        h = lisse(zc - .015, zc + .02, p.z); o = lisse(zo, zo + .035, p.z) * (1 if b else lisse(.0, .02, abs(p.x)))
        if b and t.z > .08 and c.z > .28: h, o = 1, 1
        q = lisse(.085, .1, p.y) * lisse(.095, .08, p.z) if b else 0
        hb = lisse(.03, .07, p.z)
        return partage(p, [('oreille_' + cote(p.x), h * o), ('tete', h), ('queue1', q)], {'bassin': 1 - hb, 'poitrine': hb})
    piece(corps, f); RIGIDE = lambda o: f if b else 'queue1' if o['nom'] == 'Tail' else 'tete'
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
elif FAMILLE == 'phoque':
    OS.update(racine=(None, V((0, .15, .06))), bassin=('racine', V((0, .25, .08))), poitrine=('racine', V((0, .15, .08))), tete=('poitrine', V((0, .07, .13))),
              queue1=('bassin', V((0, .36, .06))), queue2=('queue1', V((0, .53, .06))))
    paire('patte_av', 'poitrine', .14, .03, .085)
    def f(p, ile):
        n = lisse(.12, .175, abs(p.x)) * lisse(.15, .09, p.z) * lisse(.16, .10, p.y)
        q = lisse(.27, .43, p.y); a = lisse(.12, .3, p.y)
        return partage(p, [('patte_av_' + cote(p.x), n), ('tete', lisse(.12, -.03, p.y) * lisse(.03, .09, p.z)), ('queue2', q * lisse(.49, .58, p.y)), ('queue1', q)], {'bassin': a, 'poitrine': 1 - a})
    piece(corps, f)
elif FAMILLE == 'tortue':
    d = .045 if ident == 'tortue-brune' else 0; n = V((0, -.6, .8)); q0 = V((0, -.12 + d, .31))
    OS.update(racine=(None, V((0, .08 + d, .12))), bassin=('racine', V((0, .2 + d, .14))), poitrine=('racine', V((0, .0 + d, .14))), tete=('poitrine', V((0, -.11 + d, .30))))
    paire('patte_av', 'poitrine', .16, -.15 + d, .19); paire('patte_ar', 'bassin', .17, .29 + d, .09)
    def f(p, ile):
        y = p.y - d; h = lisse(-.02, .09, (p - q0).dot(n)); a = lisse(-.05, .2, y)
        av = lisse(.13, .22, abs(p.x)) * lisse(.08, -.02, y) * lisse(.29, .22, p.z)
        ar = lisse(.16, .23, abs(p.x)) * lisse(.2, .27, y) * lisse(.17, .11, p.z)
        return partage(p, [('tete', h), ('patte_av_' + cote(p.x), av), ('patte_ar_' + cote(p.x), ar)], {'bassin': a, 'poitrine': 1 - a})
    piece(corps, f)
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
blanc = mat('Reflet', (1, 1, 1), emission=1); encre = mat('Trait', (.04, .025, .02))
def sphere(o):
    """Globe réel d'après ses points : centre par moindres carrés (un œil peut être une calotte)."""
    import numpy as np
    p = np.array([v.co for v in o.data.vertices]); A = np.c_[2 * p, np.ones(len(p))]; x = np.linalg.lstsq(A, (p ** 2).sum(1), rcond=None)[0]
    r = math.sqrt(x[3] + x[:3] @ x[:3]); f = p[p[:, 1] < x[1] - .4 * r]     # œil aplati : la paupière doit passer devant tous ses points
    return V(x[:3]), max(r, float(np.linalg.norm(f - x[:3], axis=1).max()))
globes = {k: sphere(o) for k, o in yeux.items()}
print('PEAU'); print('YEUX', {k: ([round(x, 3) for x in c], round(r, 3)) for k, (c, r) in globes.items()})
gros = 1.38 if FAMILLE == 'renard' else 1
def pres(p):
    c, r = globes[cote(p.x)]; e = (p - c).length / r; return 1.12 < e < (2.4 if FAMILLE == 'renard' else 1.7) and p.y < c.y - .1 * r
peau = mat('Paupiere', couleur(corps, tex, pres), rough=.8)
for k, o in yeux.items():
    c, r = globes[k]; s = 1 if k == 'G' else -1; regard = V((s * .3, -.95, 0)).normalized()
    c2 = c - regard * r * (gros - 1) * .75
    o.data.transform(Matrix.Translation(c2) @ Matrix.Scale(gros, 4) @ Matrix.Translation(-c)); r *= gros
    piece(o, 'tete')
    piece(calotte('r1' + k, c2, r * 1.004, (s * .3 + .17, -1, .36), .17, blanc, 14, 2), 'tete')
    piece(calotte('r2' + k, c2, r * 1.004, (s * .3 - .17, -1, -.2), .075, blanc, 10, 1), 'tete')
    piece(calotte('p' + k, c2, r * 1.018, Quaternion((1, 0, 0), -FERME) @ regard, 1.5, peau), 'paupiere_' + k)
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
bpy.ops.export_scene.gltf(filepath=sortie, export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=86)
