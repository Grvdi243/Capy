"""Contrôle : un GLB sous quatre angles. blender -b --factory-startup -P tools/invites/vues.py -- entree.glb sortie.png [taille]"""
import sys, math, bpy
from mathutils import Vector as V
entree, sortie, *r = sys.argv[sys.argv.index("--") + 1:]; T = int(r[0]) if r else 420
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entree)
s = bpy.context.scene; M = [o for o in s.objects if o.type == "MESH" and not o.name.startswith("Icosphere")]
P = [o.matrix_world @ V(c) for o in M for c in o.bound_box]
lo, hi = [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]
c = V([(a + b) / 2 for a, b in zip(lo, hi)]); d = max(b - a for a, b in zip(lo, hi))
print("TRIS", sum(len(p.vertices) - 2 for o in M for p in o.data.polygons), "OBJ", len(M), "TAILLE", [round(b - a, 3) for a, b in zip(lo, hi)], "IMAGES", [(i.name, tuple(i.size)) for i in bpy.data.images if i.size[0]])
s.render.engine = "BLENDER_EEVEE_NEXT"; s.render.resolution_x, s.render.resolution_y = T * 4, T; s.view_settings.view_transform = "Standard"
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.9, .92, .95, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .75
L = bpy.data.objects.new("l", bpy.data.lights.new("l", "SUN")); L.data.energy = 2.2; L.rotation_euler = (.8, .1, .5); s.collection.objects.link(L)
base = [o for o in s.objects if o.parent is None and o.type != "LIGHT"]
pivots = []
for k, a in enumerate((0, -40, -90, 180)): # face, trois quarts, profil, dos
    e = bpy.data.objects.new(f"p{k}", None); s.collection.objects.link(e)
    col = bpy.data.collections.new(f"c{k}")
    for o in M:
        n = bpy.data.objects.new(o.name + str(k), o.data); s.collection.objects.link(n)
        n.matrix_world = __import__("mathutils").Matrix.Translation(V(((k - 1.5) * d * 1.08, 0, 0))) @ __import__("mathutils").Matrix.Rotation(math.radians(a), 4, "Z") @ __import__("mathutils").Matrix.Translation(-c) @ o.matrix_world
for o in M: o.hide_render = True
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); cam.data.type = "ORTHO"; cam.data.ortho_scale = d * 4.35; cam.location = (0, -d * 4, d * .35); cam.rotation_euler = (math.radians(85), 0, 0); s.collection.objects.link(cam); s.camera = cam
s.render.film_transparent = False; s.render.filepath = sortie; bpy.ops.render.render(write_still=True)
