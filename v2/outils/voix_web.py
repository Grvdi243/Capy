"""Assembler les voix par lieu dans l'export Web. Le pont et le carnet restent embarqués."""
import base64
import json
from pathlib import Path

JEU = Path(__file__).resolve().parents[1] / "jeu"


def preparer():
    noms = []
    for zone in ("intro", "treille", "balcon", "marche", "beffroi"):
        pistes = sorted((JEU / "audio/voix/es").glob(f"{zone}.*.ogg"))
        if not pistes:
            raise ValueError(f"Voix absentes pour {zone}")
        nom = f"voix-es-{zone}.json"
        paquet = {p.name: base64.b64encode(p.read_bytes()).decode("ascii") for p in pistes}
        (JEU / "export" / nom).write_text(json.dumps(paquet, separators=(",", ":")), encoding="utf-8")
        noms.append(nom)
    return noms


if __name__ == "__main__":
    for fichier in preparer():
        print(fichier)
