#!/usr/bin/env bash
# Refait les voisins au loin : modèles, allègement, puis le pré et la lagune qui leur laissent la place. S'arrête à la première erreur.
set -euo pipefail
cd "$(dirname "$0")/.."
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
"$B" -b --factory-startup --python-exit-code 1 -P tools/voisins_blender.py | grep triangles
"$B" -b --factory-startup --python-exit-code 1 -P tools/paysages_blender.py | grep triangles
node tools/voisins_alleger.mjs | grep Ko
