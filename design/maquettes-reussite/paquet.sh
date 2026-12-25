#!/usr/bin/env bash
# La démo lecon.html prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh ; il faut img/animaux/ (python filmer-tous.py)
cd "$(dirname "$0")" && mkdir -p paquet/img/animaux paquet/son paquet/police && cp lecon.html paquet/index.html && cp lecon.css lecon.js lecon-donnees.js style.css sons.js fx.js animal.js paquet/ && cp ../../js/mouvement.js paquet/ && cp son/lecon.json paquet/son/ && cp police/*.woff2 paquet/police/ && cp img/animaux/*.json paquet/img/animaux/
