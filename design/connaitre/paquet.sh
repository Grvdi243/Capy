#!/usr/bin/env bash
# Les cinq maquettes prêtes pour la page privée, dans paquet/ (hors git) : bash paquet.sh
set -e; cd "$(dirname "$0")"; mkdir -p paquet/film paquet/img paquet/police; node donnees.mjs > /dev/null; N=../../node_modules
cp index.html style.css *.js ../maquettes-reussite/{sons,fx}.js paquet/; cp ../premiers-pas/premiers-pas.css paquet/base.css
cp ../premiers-pas/film/essai.{mp4,webp} film/rond.{mp4,webp} film/rencontre-debout.webp paquet/film/; cp ../animal-parle/film/rencontre.{mp4,webp} paquet/film/; cp img/*.webp paquet/img/
cp $N/@fontsource/gabarito/files/gabarito-latin-800-normal.woff2 paquet/police/gabarito.woff2; cp $N/@fontsource-variable/reddit-sans/files/reddit-sans-latin-wght-normal.woff2 paquet/police/reddit-sans.woff2
