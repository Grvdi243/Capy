#!/usr/bin/env bash
# Fabrique la garde-robe (plusieurs Blender à la fois). Usage : bash tools/garderobe.sh jouets|decos|tenues [id…]
cd "$(dirname "$0")/.." || exit 1
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"; sorte=$1; shift; N=${LOTS:-5}; export FILS=${FILS:-3}
script=fabrique.py; [ "$sorte" = tenues ] && script=tenues.py
[ $# -gt 0 ] || set -- $(python - "$sorte" <<'P'
import re, sys
from pathlib import Path
s = sys.argv[1]
if s == "tenues": print(*"chat-blanc chat-gris renard-vanille renard-roux alpaga-beige alpaga-noir lemur-cendre lemur-roux cygne caneton".split())
else: print(*["-".join(m) for m in re.findall(rf'^@{s[:-1]}\("([a-z-]+)", "([a-z-]+)"', Path(f"tools/garderobe/{s}.py").read_text("utf-8"), re.M)])
P
)
J=$(mktemp -d); k=0; lots=()
for i in "$@"; do lots[$((k % N))]+=" $i"; k=$((k + 1)); done
for n in "${!lots[@]}"; do "$B" -b --factory-startup --python-exit-code 1 -P "tools/garderobe/$script" -- "$sorte" ${lots[$n]} > "$J/$n.log" 2>&1 & done; wait
grep -hE -A7 "^(FAIT|RATE|Traceback)" "$J"/*.log | grep -vE "^(--|Saved|Info|[0-9:]+ \| INFO|Fra:|INFO| Time|$)" | cut -c1-240
