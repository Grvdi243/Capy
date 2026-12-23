#!/usr/bin/env bash
# Les modèles bruts (hors git) : bash design/invites/telecharge.sh nom horodatage_id …
cd "$(dirname "$0")/glb-originaux" || exit 1
while [ $# -gt 1 ]; do curl -sf -o "$1.glb" "https://d8j0ntlcm91z4.cloudfront.net/user_3LyEe84SCdEsIUNfWdMvFXZajV3/hf_20261223_$2.glb" & shift 2; done; wait; ls -la
