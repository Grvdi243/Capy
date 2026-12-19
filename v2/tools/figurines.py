"""Importer dans Blender les figurines et leurs pivots dans la pose de repos."""
from pathlib import Path
import sys
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.import_scene.gltf(filepath=str(Path(sys.argv[-1]).resolve()))
roots = [obj for obj in bpy.context.scene.objects if not obj.parent]
assert len(roots) == 17, [obj.name for obj in roots]
meshes = [obj.data for obj in bpy.context.scene.objects if obj.type == 'MESH']
assert all(mesh.color_attributes for mesh in meshes)
print(len(roots), "figurines et", len(meshes), "pièces en couleurs")
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.shading.color_type = 'VERTEX'
            view.overlay.show_overlays = False
            view.region_3d.view_location = (0, 0, 2.25)
            view.region_3d.view_rotation = (.70710678, .70710678, 0, 0)
            view.region_3d.view_perspective = 'ORTHO'
            view.region_3d.view_distance = 10
output = Path(__file__).resolve().parents[1] / "figurines.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
