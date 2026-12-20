"""Prendre les vues de T1 à T6, assembler les planches et filmer le parcours."""
import argparse
import os
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RACINE = Path(__file__).resolve().parents[1]
GODOT = os.getenv("GODOT_BIN", "C:/Users/Grvdi/Tools/Godot/Godot_v4.8-stable_win64_console.exe")
DOSSIER = RACINE / "dist/recit"
TAILLES = ("844x390", "1280x720")
PLANCHES = {
    "01-socle": ("Les aides au pont", "Essai avec une seconde tentative",
                 ("socle", "Approcher et parler"), ("reprise", "Montrer le mauvais objet"),
                 ("gloses", "Toucher un mot puis traduire"), ("passage", "Reprendre la route")),
    "02-script": ("Le script en jeu", "Textes en relecture",
                  ("aides", "Les deux demandes dans le carnet"), ("salut", "Répondre au salut"),
                  ("objets", "Montrer un objet"), ("mystere", "Les questions de fin")),
    "03-prologue": ("Du pont au beffroi", "Parcours en formes simples",
                    ("pont", "Le pont du Sud au crépuscule"), ("treille", "La terrasse de Merveille"),
                    ("arche", "Quatre barques sur la berge"), ("vallee", "La lettre après la cloche")),
    "03-balcon": ("Écouter sous le balcon", "Les aides au toucher",
                  ("balcon", "Passer ou écouter"), ("balcon-lecture", "Lire après la réécoute et le ralenti"),
                  ("balcon-glose", "Toucher un mot"), ("balcon-traduction", "Demander la traduction")),
    "03-scenes": ("La soupe et la cloche", "Deux décisions chez Merveille",
                  ("soupe", "Le bol servi"), ("soupe", "Le bol réservé"),
                  ("cloche", "La cloche pivote sur sa poutre"), ("village", "Les volets s’ouvrent au son de la cloche")),
    "03-lettre": ("La lettre d’Inés", "Du beffroi au carnet",
                  ("enveloppe", "L’enveloppe dans la poutre"), ("retour", "Ilario revient avec sa lanterne"),
                  ("ilario", "La dernière conversation"), ("rebord", "Avant d’ouvrir le carnet")),
    "04-revue": ("Essai de jeu", "Avis de Glady à recueillir",
                 ("route", "Descendre vers le pont"), ("place", "Se repérer depuis la fontaine"),
                 ("marche", "Écouter Junior"), ("chambre", "Tirer la corde")),
    "05-ambiance": ("La lumière du prologue", "Étude de lumière sur les volumes de jeu",
                    ("ref1", "Référence du pont"), ("pont", "Le pont en jeu"),
                    ("ref2", "Référence du beffroi"), ("panorama", "La vallée en jeu")),
    "06-carnet": ("Les deux pages du carnet", "Journal de test local",
                  ("accueil", "Le prénom reste en mémoire vive"), ("carnet", "Six tournures à réécouter"),
                  ("mystere", "La piste du lendemain"), ("fin", "L’export se fait à la demande")),
}


def parcours(taille, mode=""):
    commande = [GODOT, "--path", str(RACINE / "jeu"), "--audio-driver", "Dummy",
                "--windowed", "--resolution", taille,
                "--disable-vsync", "--fixed-fps", "24" if mode == "film" else "30"]
    if mode == "film":
        commande.extend(["--write-movie", str(RACINE / "dist/partie.avi"), "--quit-after", "14000"])
    commande.extend(["--script", str(RACINE / "outils/parcours.gd"), "--", str(DOSSIER)])
    if mode:
        commande.append(mode)
    subprocess.run(commande, check=True, timeout=600)


def assembler(nom, titre, statut, *vues):
    fond = Image.new("RGB", (1920, 1300), "#0b1533")
    dessin = ImageDraw.Draw(fond)

    def ecrire(x, y, ligne, taille, couleur="#f2f6ff", gras=False):
        police = ImageFont.truetype("segoeuib.ttf" if gras else "segoeui.ttf", taille)
        dessin.text((x, y), ligne, font=police, fill=couleur)

    ecrire(48, 23, "CAPY    /    T" + nom[1], 23, "#64e8dc", True)
    ecrire(48, 55, titre, 49, gras=True)
    ecrire(1290, 75, statut, 23, "#ffba4a")
    for i, (scene, legende) in enumerate(vues):
        x, y = 48 + 928 * (i % 2), 145 + 575 * (i // 2)
        taille = TAILLES[0] if scene.startswith("balcon-") else TAILLES[(i + 1) % 2]
        fichier = DOSSIER / f"{taille}-{scene}.png"
        etiquette = taille.replace("x", " × ")
        if scene.startswith("ref"):
            fichier = next((RACINE / "ref/da").glob(f"0{scene[-1]}-*.jpg"))
            etiquette = "Direction artistique"
        with Image.open(fichier) as image:
            sombre, clair = image.convert("L").getextrema()
            if clair - sombre < 60 or (fichier.suffix == ".png" and image.size != tuple(map(int, taille.split("x")))):
                raise ValueError(f"Image à contrôler dans {fichier}")
            largeur = min(896, round(504 * image.width / image.height))
            hauteur = round(largeur * image.height / image.width)
            fond.paste(image.resize((largeur, hauteur), Image.Resampling.LANCZOS),
                       (x + (896 - largeur) // 2, y + (504 - hauteur) // 2))
        ecrire(x, y + 511, legende, 24, gras=True)
        ecrire(x + 650, y + 513, etiquette, 21, "#64e8dc")
    fond.save(RACINE / "revues" / f"{nom}.png")


if __name__ == "__main__":
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--planches", action="store_true", help="Réutiliser les captures existantes")
    options.add_argument("--film", action="store_true", help="Enregistrer aussi le trajet sans erreur")
    args = options.parse_args()
    DOSSIER.mkdir(exist_ok=True, parents=True)
    if not args.planches:
        for taille in TAILLES:
            parcours(taille, "socle")
            parcours(taille, "erreurs" if taille == TAILLES[0] else "")
    for nom, planche in PLANCHES.items():
        assembler(nom, *planche)
    if args.film:
        parcours(TAILLES[0], "film")
        subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-y", "-i", str(RACINE / "dist/partie.avi"),
                        "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                        str(RACINE / "revues/03-prologue.mp4")], check=True)
