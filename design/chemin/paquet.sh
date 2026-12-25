#!/usr/bin/env bash
# La démo prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh [dossier des planches d'animaux, faites par ../maquettes-reussite/filmer-tous.py]
set -e; cd "$(dirname "$0")"; node donnees.mjs; r=../..; m=../maquettes-reussite; a=${1:-$m/img/animaux}; n=$r/node_modules; [ -d $n ] || n=$r/../../node_modules
mkdir -p paquet/son paquet/police paquet/img/animaux
cp index.html chemin.css chemin.js donnees.js $m/{animal,sons}.js $r/src/styles/palmes.svg paquet/
cp $r/public/audio/sfx/{tap,tile,good,lesson_win,lesson_fail,hello_chat,zip}.mp3 paquet/son/; cp "$a/chat-gris.json" paquet/img/animaux/
cp $n/@fontsource/gabarito/files/gabarito-latin-800-normal.woff2 paquet/police/gabarito.woff2
cp $n/@fontsource-variable/reddit-sans/files/reddit-sans-latin-wght-normal.woff2 paquet/police/reddit-sans.woff2
