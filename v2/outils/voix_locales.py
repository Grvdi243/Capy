"""Compléter les pistes espagnoles de travail hors ligne, sans écraser un doublage.

Préparation dans une fenêtre PowerShell dédiée depuis v2, une fois en ligne
    python -m pip install --target dist/voix/modules piper-tts==1.9.2
    $env:PYTHONPATH = (Resolve-Path dist/voix/modules).Path
    python -m piper_tts.download_voices --download-dir dist/voix es_MX-ald-medium es_MX-claude-high

Les modèles et leurs fichiers .onnx.json restent dans dist/voix, hors du jeu.
Sources des modèles mexicains et licences des données d'entraînement
    https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD
    https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/claude/high/MODEL_CARD

Avec FFmpeg dans PATH ou la variable FFMPEG, lancer depuis v2
    python outils/voix_locales.py
"""

import io
import json
import os
import re
import subprocess
import sys
import wave
from functools import cache
from pathlib import Path

RACINE = Path(__file__).resolve().parents[1]
MODELES = RACINE / "dist/voix"
DESTINATION = RACINE / "jeu/audio/voix/es"
FREQUENCE = 22050

# Modèle, durée relative des syllabes et hauteur relative.
ALD = "es_MX-ald-medium"
CLAUDE = "es_MX-claude-high"
PROFILS = {
    "Ilario": (ALD, 1.12, 1.00),
    "Junior": (ALD, 1.04, 1.08),
    "Merveille": (CLAUDE, 0.96, 1.03),
    "Pilar": (CLAUDE, 1.08, 0.89),
    "Rocío": (CLAUDE, 1.14, 1.10),
    "Inés": (CLAUDE, 1.13, 0.98),
}
LECTEURS = {
    "carnet.saluer": "Ilario",
    "carnet.prenom": "Merveille",
    "carnet.repeter": "Ilario",
    "carnet.ralentir": "Ilario",
    "carnet.ou": "Junior",
    "carnet.merci": "Junior",
}


@cache
def charger(modele):
    from piper_tts import PiperVoice
    return PiperVoice.load(MODELES / f"{modele}.onnx")


def segments(identifiant, texte, lent):
    # Le prénom reste à l'écran. Ne jamais le demander au joueur ici.
    texte = re.sub(r"^¡?\{prénom\}[!…]?\s*|,?\s*\{prénom\}", "", texte)
    if "{" in texte or "[À ÉCRIRE]" in texte:
        raise ValueError(f"Texte incomplet pour {identifiant}")
    if lent and identifiant == "marche.junior.cache":
        texte = texte.replace("debajo ", "debajo/").replace("barca ", "barca/")
    return [partie.strip() for partie in texte.split("/")]


def enregistrer(identifiant, replique, lent):
    from piper_tts import SynthesisConfig

    role = replique["personnage"]
    if role == "Carnet":
        role = LECTEURS[identifiant]
    elif role == "Affiche":
        role = "Ilario"
    modele, duree, hauteur = PROFILS[role]
    voix = charger(modele)
    config = SynthesisConfig(
        length_scale=duree * (1.25 if lent else 1.0),
        sentence_silence=0.46 if lent or identifiant == "marche.junior.ines" else 0.26,
        volume=0.85,
    )
    tampon = io.BytesIO()
    with wave.open(tampon, "wb") as wav:
        for numero, partie in enumerate(segments(identifiant, replique["texte"], lent)):
            if numero:
                wav.writeframes(bytes(2 * round(FREQUENCE * 0.4)))
            voix.synthesize_wav(partie, wav, syn_config=config, set_wav_format=numero == 0)
    return subprocess.run([
        os.getenv("FFMPEG", "ffmpeg"), "-v", "error", "-i", "pipe:0",
        "-af", f"asetrate={round(FREQUENCE * hauteur)},aresample={FREQUENCE}",
        "-c:a", "libvorbis", "-q:a", "4", "-f", "ogg", "pipe:1",
    ], input=tampon.getvalue(), stdout=subprocess.PIPE, check=True).stdout


def main():
    sys.path.insert(0, str(MODELES / "modules"))
    DESTINATION.mkdir(parents=True, exist_ok=True)
    nombre = 0
    for source in ("essai", "prologue"):
        chemin = RACINE / f"jeu/contenu/es/{source}.json"
        for identifiant, replique in json.loads(chemin.read_text("utf-8")).items():
            if replique["personnage"] == "joueur" or not replique.get("voix"):
                continue
            if not re.fullmatch(r"[a-z0-9_.]+", identifiant):
                raise ValueError(f"Identifiant invalide {identifiant}")
            for vitesse in ("normal", "lent"):
                piste = DESTINATION / f"{identifiant}.{vitesse}.ogg"
                if piste.exists():
                    continue
                ogg = enregistrer(identifiant, replique, vitesse == "lent")
                with piste.open("xb") as fichier:
                    fichier.write(ogg)
                nombre += 1
    print(f"{nombre} piste(s) ajoutée(s).")


if __name__ == "__main__":
    main()
