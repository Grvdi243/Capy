"""Décompresser les normales de la copie de Neo pour l'importeur de Godot 4.8."""
import json
import struct
from pathlib import Path

racine = Path(__file__).resolve().parents[1]
original = (racine / "archive/public/modeles/neo.glb").read_bytes()
taille = struct.unpack_from("<I", original, 12)[0]
scene = json.loads(original[20:20 + taille])
donnees = bytearray(original[28 + taille:])

# Seules les normales de ce GLB utilisent KHR_mesh_quantization.
for primitive in scene["meshes"][0]["primitives"]:
    acces = scene["accessors"][primitive["attributes"]["NORMAL"]]
    assert acces["componentType"] == 5122 and acces["normalized"]
    vue = scene["bufferViews"][acces["bufferView"]]
    debut = vue["byteOffset"] + acces["byteOffset"]
    sortie = len(donnees)
    for i in range(acces["count"]):
        xyz = struct.unpack_from("<3h", donnees, debut + i * vue["byteStride"])
        donnees.extend(struct.pack("<3f", *(max(-1, n / 32767) for n in xyz)))
    acces.update(componentType=5126, byteOffset=0, bufferView=len(scene["bufferViews"]))
    del acces["normalized"]
    scene["bufferViews"].append({
        "buffer": 0, "target": 34962, "byteOffset": sortie, "byteLength": len(donnees) - sortie
    })

for cle in ("extensionsUsed", "extensionsRequired"):
    scene[cle].remove("KHR_mesh_quantization")
scene["buffers"][0]["byteLength"] = len(donnees)
entete = json.dumps(scene, separators=(",", ":")).encode()
entete += b" " * (-len(entete) % 4)
with (racine / "jeu/neo.glb").open("wb") as fichier:
    fichier.write(struct.pack("<4sIII4s", b"glTF", 2, 28 + len(entete) + len(donnees), len(entete), b"JSON"))
    fichier.write(entete)
    fichier.write(struct.pack("<I4s", len(donnees), b"BIN\0"))
    fichier.write(donnees)
