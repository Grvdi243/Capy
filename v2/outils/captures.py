"""Lancer deux fenêtres Godot et assembler leurs captures de T0 avec Pillow."""
import os
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

racine = Path(__file__).resolve().parents[1]
godot = os.getenv("GODOT_BIN", "C:/Users/Grvdi/Tools/Godot/Godot_v4.8-stable_win64_console.exe")
captures = racine / "dist/captures"
tailles = [(844, 390), (1280, 720)]
scenes = ["depart", "approche", "choix", "reprise", "ouverture", "course", "arche"]


def capturer(largeur, hauteur):
    resolution = f"{largeur}x{hauteur}"
    subprocess.run([
        godot, "--path", str(racine / "jeu"), "--audio-driver", "Dummy",
        "--windowed", "--resolution", resolution,
        "--script", "../outils/captures.gd", "--quit-after", "2400", "--", str(captures),
    ], check=True, timeout=100)
    for nom in scenes:
        fichier = captures / f"{resolution}-{nom}.png"
        with Image.open(fichier) as image:
            sombre, clair = image.convert("L").getextrema()
            if image.size != (largeur, hauteur) or clair - sombre < 60:
                raise SystemExit(f"Capture à vérifier dans {fichier}")


def planche():
    fond = Image.new("RGB", (1920, 1100), "#101936")
    dessin = ImageDraw.Draw(fond)
    blanc, jade, safran = "#f4f6ff", "#64e8dc", "#ffba4a"

    def texte(x, y, libelle, taille, couleur=blanc, gras=False):
        police = ImageFont.truetype("segoeuib.ttf" if gras else "segoeui.ttf", taille)
        dessin.text((x, y), libelle, fill=couleur, font=police)

    def ajouter(fichier, x, y, largeur):
        with Image.open(fichier) as image:
            hauteur = round(image.height * largeur / image.width)
            fond.paste(image.resize((largeur, hauteur), Image.Resampling.LANCZOS), (x, y))

    texte(48, 23, "T0    /    LE PONT", 24, jade, True)
    texte(48, 58, "Essai technique Godot 4.8", 45, blanc, True)
    texte(1405, 76, "PC   /   Rendu Mobile   /   Formes simples", 24)
    ajouter(racine / "ref/da/01-pont-crepuscule.jpg", 48, 147, 896)
    ajouter(captures / "1280x720-arche.png", 976, 147, 896)
    texte(48, 664, "Référence de direction artistique", 26, safran, True)
    texte(976, 664, "Le pont depuis la seconde rive   ·   1280 × 720", 26, jade, True)
    for x, nom, titre in [(48, "approche", "01    Parler à Ilario"),
                          (664, "reprise", "02    Ilario montre le sac"),
                          (1280, "course", "03    Traverser en courant")]:
        ajouter(captures / f"844x390-{nom}.png", x, 742, 592)
        texte(x, 1026, titre, 23, blanc, True)
        texte(x + 465, 1028, "844 × 390", 21, jade)
    fond.save(racine / "revues/00-essai.png")


if __name__ == "__main__":
    for taille in tailles:
        capturer(*taille)
    planche()
