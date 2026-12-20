"""Exporter la scène ouverte dans Blender 4.5, sans reconstruire le décor."""
from pathlib import Path

import bpy

source = Path(bpy.data.filepath)
assert source.name in {"essai.blend", "prologue.blend"}
bpy.ops.export_scene.gltf(
    filepath=str(source.parents[1] / "jeu" / source.with_suffix(".glb").name),
    export_format="GLB",
    export_animations=False,
    check_existing=False,
)
