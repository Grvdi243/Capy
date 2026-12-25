#!/usr/bin/env bash
# La démo prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh. Il faut ../maquettes-reussite/img/animaux/ (filmer-tous.py)
set -e; cd "$(dirname "$0")"; node donnees.mjs > /dev/null; m=../maquettes-reussite; mkdir -p paquet/img/animaux paquet/son paquet/police
cp index.html ecoute.css ecoute.js ../../js/dictee.js donnees.js $m/{style.css,lecon.css,sons.js,fx.js,animal.js} ../../js/mouvement.js paquet/
cp son/*.json paquet/son/; cp $m/police/{gabarito,reddit-sans,caveat}.woff2 paquet/police/; cp $m/img/animaux/{chat-gris,renard-roux-moque}.json paquet/img/animaux/
