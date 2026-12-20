"""Isoler les animations utiles du mannequin CC0 de Quaternius sans toucher au maillage.

Déposer la version Standard 1.0 dans dist/ual.zip depuis le catalogue de Godot
https://store.godotengine.org/asset/quaternius/universal-animation-library/download/44/
"""
import hashlib
import json
import struct
import zipfile
from pathlib import Path

racine = Path(__file__).resolve().parents[1]
archive = racine / "dist/ual.zip"
if hashlib.sha256(archive.read_bytes()).hexdigest() != "18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2":
    raise SystemExit("Vérifier la version de Universal Animation Library.")

with zipfile.ZipFile(archive) as source:
    glb = source.read("Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb")
    licence = source.read("Animation Library[Standard]/License.txt")
    lignes = [ligne.rstrip() for ligne in licence.splitlines()]
    (racine / "monde/LICENCE-Quaternius.txt").write_bytes(b"\n".join(lignes) + b"\n")

taille = struct.unpack_from("<I", glb, 12)[0]
scene = json.loads(glb[20:20 + taille])
donnees = glb[28 + taille:]
noms = {"Idle_Loop": "idle", "Walk_Loop": "walk", "Sprint_Loop": "run",
        "Idle_Torch_Loop": "tenir", "Sitting_Enter": "asseoir", "Sitting_Idle_Loop": "assis"}
scene["animations"] = [a for a in scene["animations"] if a["name"] in noms]

# Ne conserver que les accès utilisés, avec leurs blocs binaires alignés.
acces = {}
vues = {}
sortie = bytearray()


def conserver(objet, champ):
    indice = objet[champ]
    if indice not in acces:
        ligne = scene["accessors"][indice]
        ancien = ligne["bufferView"]
        if ancien not in vues:
            bloc = scene["bufferViews"][ancien]
            debut = bloc.get("byteOffset", 0)
            bloc["byteOffset"] = len(sortie)
            sortie.extend(donnees[debut:debut + bloc["byteLength"]])
            sortie.extend(bytes(-len(sortie) % 4))
            vues[ancien] = len(vues)
        ligne["bufferView"] = vues[ancien]
        acces[indice] = len(acces)
    objet[champ] = acces[indice]


for partie in scene["meshes"][0]["primitives"]:
    conserver(partie, "indices")
    for attribut in partie["attributes"]:
        conserver(partie["attributes"], attribut)
conserver(scene["skins"][0], "inverseBindMatrices")
for action in scene["animations"]:
    action["name"] = noms[action["name"]]
    for piste in action["samplers"]:
        conserver(piste, "input")
        conserver(piste, "output")
scene["accessors"] = [scene["accessors"][i] for i in acces]
scene["bufferViews"] = [scene["bufferViews"][i] for i in vues]
scene["buffers"][0]["byteLength"] = len(sortie)
texte = json.dumps(scene, separators=(",", ":")).encode()
texte += b" " * (-len(texte) % 4)
entete = struct.pack("<4sIII4s", b"glTF", 2, 28 + len(texte) + len(sortie), len(texte), b"JSON")
bloc_binaire = struct.pack("<I4s", len(sortie), b"BIN\0")
(racine / "jeu/mannequin.glb").write_bytes(entete + texte + bloc_binaire + sortie)
