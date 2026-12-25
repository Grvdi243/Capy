#!/usr/bin/env bash
# La démo prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh   (avant : film.py et captures.py)
set -e; cd "$(dirname "$0")"; mkdir -p paquet/film paquet/img paquet/police; node donnees.mjs > /dev/null; N=../../node_modules
cp index.html premiers-pas.css premiers-pas.js donnees.js ../maquettes-reussite/{sons,fx}.js paquet/
cp ../../public/film/connexion.{mp4,webp} film/essai.{mp4,webp} paquet/film/; cp img/*.webp paquet/img/
cp $N/@fontsource/gabarito/files/gabarito-latin-800-normal.woff2 paquet/police/gabarito.woff2; cp $N/@fontsource-variable/reddit-sans/files/reddit-sans-latin-wght-normal.woff2 paquet/police/reddit-sans.woff2
