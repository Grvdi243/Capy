"""Générer le doublage ElevenLabs après accord, dans un dossier de préécoute."""
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

racine = Path(__file__).resolve().parents[1]
contenu = json.loads((racine / "jeu/contenu/es/essai.json").read_text(encoding="utf-8"))
scene = json.loads((racine / "jeu/pont.json").read_text(encoding="utf-8"))
dossier = racine / "dist/elevenlabs"
dossier.mkdir(parents=True, exist_ok=True)
cle = os.getenv("ELEVENLABS_API_KEY")
if not cle:
    ligne = re.search(r"(?m)^ELEVENLABS_API_KEY\s*=\s*(.+)", (racine.parent / ".env").read_text(encoding="utf-8-sig"))
    cle = ligne[1].strip().strip("\"'")

# Bill, voix provisoire pour l’essai uniquement.
url = "https://api.elevenlabs.io/v1/text-to-speech/pqHfZKP75CvOlQylNhV4?output_format=mp3_44100_128"
for etape in ("demande", "reprise", "accord"):
    replique = contenu[scene[etape]]
    chemin = dossier / replique["voix"]
    if chemin.exists():
        continue
    corps = json.dumps({
        "text": replique["texte"],
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"speed": 0.71 if etape == "reprise" else 0.88},
    }).encode()
    requete = Request(url, data=corps, headers={"xi-api-key": cle, "Content-Type": "application/json"})
    try:
        with urlopen(requete, timeout=60) as reponse:
            mp3 = reponse.read()
    except HTTPError as erreur:
        raise SystemExit(f"ElevenLabs indisponible (HTTP {erreur.code})") from None
    ogg = subprocess.run([
        os.getenv("FFMPEG", "ffmpeg"), "-v", "error", "-i", "pipe:0",
        "-c:a", "libvorbis", "-q:a", "4", "-f", "ogg", "pipe:1"
    ], input=mp3, capture_output=True, check=True).stdout
    chemin.write_bytes(ogg)
    print(chemin.name, len(ogg))
