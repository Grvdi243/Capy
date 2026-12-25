#!/usr/bin/env bash
# La maquette prête pour la page privée, dans paquet/ (hors git) : bash paquet.sh   (avant : film.py pour chaque animal)
set -e; cd "$(dirname "$0")"; mkdir -p paquet/film paquet/img paquet/police; node donnees.mjs; N=../../node_modules; C=../connaitre
cp index.html conversation.css *.js ../maquettes-reussite/{sons,fx}.js $C/niveau.js $C/style.css paquet/; cp ../premiers-pas/premiers-pas.css paquet/base.css; cp $C/img/gamelle.webp paquet/img/
for l in chat-gris renard-roux alpaga-noir lemur-roux caneton; do cp ../../public/compagnons/$l.webp paquet/img/; done
R=paquet/film/renard-roux; for x in mp4 webp; do cp ../premiers-pas/film/essai.$x $R-essai.$x; cp ../animal-parle/film/rencontre.$x $R-rencontre.$x; done; cp $C/film/rencontre-debout.webp $R-debout.webp
cp film/*-{essai,rencontre}.{mp4,webp} film/*-debout.webp paquet/film/ 2>/dev/null || echo 'il manque des films'
cp $N/@fontsource/gabarito/files/gabarito-latin-800-normal.woff2 paquet/police/gabarito.woff2; cp $N/@fontsource-variable/reddit-sans/files/reddit-sans-latin-wght-normal.woff2 paquet/police/reddit-sans.woff2
