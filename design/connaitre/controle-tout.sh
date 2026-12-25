#!/usr/bin/env bash
# Les cinq maquettes et la maison, en même temps (~1 min) : bash controle-tout.sh <dossier> chromium|webkit 390x664 Espagnol juste|fautes|debut|calme|fort
cd "$(dirname "$0")"; O=$1; mkdir -p "$O"; L="conversation fleur chemin escalier journee maison"
for m in $L; do (timeout 110 python controle.py "$O" $m $2 $3 $4 $5 > "$O/$m.txt" 2>&1) & done; wait
for m in $L; do echo "== $m"; tail -c 900 "$O/$m.txt"; done
