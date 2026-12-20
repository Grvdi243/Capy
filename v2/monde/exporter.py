"""Exporter la scène ouverte dans Blender 4.5, sans reconstruire le décor."""
from pathlib import Path

import bpy

source = Path(bpy.data.filepath)
assert source.name == "essai.blend"
bpy.ops.export_scene.gltf(
    filepath=str(source.parents[1] / "jeu" / "essai.glb"),
    export_format="GLB",
    export_animations=False,
    check_existing=False,
)
