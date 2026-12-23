#!/usr/bin/env bash
# Fabrique les invités légendaires (tools/invites/fabrique.py), six Blender à la fois. Usage : bash tools/invites.sh [nom…]
cd "$(dirname "$0")/.." || exit 1
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
[ $# -gt 0 ] || set -- racine ananard plume casserole bouee dodo bottes touffe trompinou crochet calinou
for n in "$@"; do while [ "$(jobs -rp | wc -l)" -ge 6 ]; do wait -n; done; ("$B" -b --factory-startup --python-exit-code 1 -P tools/invites/fabrique.py -- "$n" 2>&1 | grep -E -A9 "^(FAIT|touffes|Traceback|Error)|Error:" | grep -vE "^(--|Blender quit|$)|INFO" | sed "s/^/[$n] /") & done; wait
