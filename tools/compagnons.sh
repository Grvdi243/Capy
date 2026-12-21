#!/usr/bin/env bash
# Fabrique les compagnons (4 Blender à la fois). Usage : bash tools/compagnons.sh [id...]
# Sources BlenderKit dans design/animaux/glb-originaux/ (hors git) ; sortie : public/models/compagnons/.
cd "$(dirname "$0")/.." || exit 1
export B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}" R="$(pwd -W 2>/dev/null || pwd)" J="${TMPDIR:-/tmp}/compagnons"
mkdir -p "$J" public/models/compagnons
un() {
  src=$1; case $1 in chat-blanc) src=angora;; renard-roux) src=renard;; vache-blanche) src=highland-blanc;; vache-rousse) src=highland-roux;; esac
  "$B" -b --factory-startup --python-exit-code 1 -P "$R/tools/compagnons_blender.py" -- "$1" "$R/design/animaux/glb-originaux/$src.blend" "$R/public/models/compagnons/$1.glb" > "$J/$1.log" 2>&1 \
    && grep -E '^(BILAN|YEUX|GOBELET|SANS)' "$J/$1.log" | cut -c1-600 || { echo "ÉCHEC $1"; grep -vE '^(Info|Fra|Read|Blender)' "$J/$1.log" | tail -8; }
}
export -f un
[ $# -gt 0 ] || set -- chat-blanc chat-gris lapin-blanc lapin-brun renard-roux renard-vanille alpaga-beige alpaga-noir vache-blanche vache-rousse phoque-blanc phoque-gris tortue-bleue tortue-brune caneton cygne
printf '%s\n' "$@" | xargs -P 4 -I{} bash -c 'un {}'
