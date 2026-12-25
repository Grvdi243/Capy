#!/usr/bin/env bash
# La démo prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh   (avant : phrases.mjs, voix.py, film.py, nuit.py)
set -e; cd "$(dirname "$0")"; mkdir -p paquet/film paquet/img paquet/police paquet/son; node donnees.mjs; N=../../node_modules; P=../../public
cp index.html rencontre.css rencontre.js donnees.js ../maquettes-reussite/{sons,fx}.js paquet/
cp film/rencontre.{mp4,webp} paquet/film/; cp img/nuit.webp $P/shop/chien-ballon-pagne.webp $P/shop/chien-coussin-pagne.webp $P/shop/plats/renard-baies.webp paquet/img/
cp $P/audio/musique/calm-exploration.mp3 paquet/son/musique.mp3
cp $N/@fontsource/gabarito/files/gabarito-latin-800-normal.woff2 paquet/police/gabarito.woff2; cp $N/@fontsource-variable/reddit-sans/files/reddit-sans-latin-wght-normal.woff2 paquet/police/reddit-sans.woff2
