#!/usr/bin/env bash
# La démo cinetic.html prête pour la page privée, dans paquet/cinetic/ (hors git) ; il faut img/animaux/ (python filmer-tous.py)
cd "$(dirname "$0")" && P=paquet/cinetic && mkdir -p $P/img/animaux $P/son $P/police && cp cinetic.html $P/index.html && cp cinetic.css cinetic.js cinetic-fleur.js lecon-donnees.js sons.js fx.js animal.js $P/ && cp ../../js/mouvement.js $P/ && cp son/lecon.json $P/son/ && cp police/gabarito.woff2 police/reddit-sans.woff2 $P/police/ && cp img/animaux/*.json $P/img/animaux/
