#!/usr/bin/env bash
# Planches de contrôle (tools/invites/poses.py), trois rendus à la fois : bash tools/invites/controle.sh dossier nom…
cd "$(dirname "$0")/../.." || exit 1; D=$1; shift
for n in "$@"; do while [ "$(jobs -rp | wc -l)" -ge 3 ]; do wait -n; done; ("${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}" -b --factory-startup -P tools/invites/poses.py -- "$n" "$D/po-$n.png" 400 2>&1 | grep -E "Error|Trace") & done; wait
