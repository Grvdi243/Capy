#!/usr/bin/env bash
# La démo prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh. Il faut ../maquettes-reussite/img/animaux/ (filmer-tous.py)
set -e; cd "$(dirname "$0")"; node donnees.mjs > /dev/null; m=../maquettes-reussite; mkdir -p paquet/img/animaux paquet/son paquet/police
cp index.html duree.css duree.js fleur.js donnees.js ../ecouter-ecrire/dictee.js $m/{cinetic.css,sons.js,fx.js,animal.js} ../../js/mouvement.js paquet/
cp son/duree.json paquet/son/; cp $m/police/{gabarito,reddit-sans}.woff2 paquet/police/; cp $m/img/animaux/{chat-gris,renard-roux-moque}.json paquet/img/animaux/
