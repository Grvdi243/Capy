"""Vérifier le contenu, puis exécuter gdUnit4 dans une copie temporaire du projet."""
import hashlib
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from urllib.request import urlretrieve

from verifier_contenu import verifier

racine = Path(__file__).resolve().parents[1]
verifier()
tests = unittest.defaultTestLoader.discover(str(racine / "outils"), pattern="test_*.py")
if not unittest.TextTestRunner(stream=sys.stdout).run(tests).wasSuccessful():
    raise SystemExit(1)

godot = os.getenv("GODOT_BIN", "C:/Users/Grvdi/Tools/Godot/Godot_v4.8-stable_win64_console.exe")
revision = "0cd4eb79228fb36f61200905fa4c02afc8cfee10"
archive = racine / "dist/gdunit.zip"
archive.parent.mkdir(exist_ok=True)
if not archive.exists():
    urlretrieve(f"https://codeload.github.com/godot-gdunit-labs/gdUnit4/zip/{revision}", archive)
if hashlib.sha256(archive.read_bytes()).hexdigest() != "5fc11cf0c3ad07e387cf0a000b221c05998cbc20097a38914fcf2aa651100c26":
    raise SystemExit("Vérifier la révision de gdUnit4.")

with tempfile.TemporaryDirectory(dir=archive.parent) as dossier:
    projet = Path(dossier) / "jeu"
    shutil.copytree(racine / "jeu", projet, ignore=shutil.ignore_patterns(".godot", "export", ".gdignore"))
    with zipfile.ZipFile(archive) as source:
        for fichier in source.namelist():
            chemin = Path(fichier).relative_to(f"gdUnit4-{revision}")
            if chemin.parts[:2] == ("addons", "gdUnit4") and not fichier.endswith("/"):
                cible = projet / chemin
                cible.parent.mkdir(parents=True, exist_ok=True)
                cible.write_bytes(source.read(fichier))
    commande = [godot, "--headless", "--path", str(projet)]
    subprocess.run(commande + ["--import"], check=True, stdout=subprocess.DEVNULL)
    resultat = subprocess.run(commande + [
        "--script", "res://addons/gdUnit4/bin/GdUnitCmdTool.gd", "-a", "res://tests"
    ], cwd=projet, timeout=100)
    raise SystemExit(resultat.returncode)
