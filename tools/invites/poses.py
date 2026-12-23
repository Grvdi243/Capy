"""Contrôle des os : face, trois quarts, dos au repos, puis deux attitudes. blender -b --factory-startup -P tools/invites/poses.py -- nom sortie.png"""
import sys, math, bpy
from mathutils import Vector as V, Matrix, Quaternion
nom, sortie = sys.argv[sys.argv.index("--") + 1:][:2]; T = int(sys.argv[-1]) if sys.argv[-1].isdigit() else 330
PLIS = {"jambe_g": ("x", -.6), "jambe_d": ("x", .6), "tete": ("y", .35), "cou": ("x", .3), "aile_g": ("z", .8), "aile_d": ("z", -.8), "bras_g": ("z", .5), "bras_d": ("z", -.4), "bouee": ("z", .25), "casserole": ("z", .25), "huppe": ("z", .3),
        "couverture": ("x", -.4), "queue": ("y", .5), "pilote": ("z", .2), "colis": ("z", .15), "feuilles": ("z", .4), "couronne": ("z", .2)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def charge(k, angle, plie):
    avant = set(sc.objects); bpy.ops.import_scene.gltf(filepath=f"public/models/invites/{nom}.glb"); neufs = [o for o in sc.objects if o not in avant]
    ar = next(o for o in neufs if o.type == "ARMATURE"); pere = bpy.data.objects.new("p", None); sc.collection.objects.link(pere)
    for o in neufs:
        if o.parent is None: o.parent = pere
        if o.type == "MESH" and o.name.startswith("Icosphere"): o.hide_render = True
    pere.location = ((k - 2) * 1.3, 0, 0); pere.rotation_euler = (0, 0, math.radians(angle))
    if plie:
        for b in ar.pose.bones: # rotation autour des axes du personnage (x : droite, y : haut, z : avant, comme dans l'app)
            ax, a = PLIS.get(b.name, (None, 0))
            if b.name.startswith("doigt"): u = b.bone.head_local; ax, a = V((-u.y, u.x, 0)).normalized(), -.5 * plie
            elif b.name.startswith("bout"): u = b.bone.head_local; ax, a = V((-u.y, u.x, 0)).normalized(), .5 * plie
            elif nom == "calinou" and b.name.startswith("bras"): ax, a = V((0, 0, 1)), .7 * (1 if b.name.endswith("_d") else -1) * plie
            elif nom == "calinou" and b.name.startswith("main"): ax, a = V((0, 0, 1)), .6 * (1 if b.name.endswith("_d") else -1) * plie
            elif ax: ax, a = {"x": V((1, 0, 0)), "y": V((0, 0, 1)), "z": V((0, -1, 0))}[ax], a * plie
            else: continue
            m = b.bone.matrix_local.to_3x3(); b.rotation_mode = "QUATERNION"; b.rotation_quaternion = (m.inverted() @ Quaternion(ax, a).to_matrix() @ m).to_quaternion()
for k, (a, p) in enumerate(((0, 0), (-38, 0), (180, 0), (0, 1), (-38, -1))): charge(k, a, p)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.92, .94, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
L = bpy.data.objects.new("l", bpy.data.lights.new("l", "SUN")); L.data.energy = 2.4; L.rotation_euler = (.8, -.3, .3); sc.collection.objects.link(L)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.type = "ORTHO"; cam.data.ortho_scale = 6.6; cam.location = (0, -8, 1.1); cam.rotation_euler = (math.radians(86), 0, 0); sc.collection.objects.link(cam); sc.camera = cam
sc.render.engine = "BLENDER_EEVEE_NEXT"; sc.view_settings.view_transform = "Standard"; sc.render.resolution_x, sc.render.resolution_y = T * 5, T; sc.render.filepath = sortie; bpy.ops.render.render(write_still=True)
