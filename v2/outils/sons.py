"""Recréer les quatre sons originaux du prologue avec Python et FFmpeg.

Lancer python outils/sons.py depuis v2. Indiquer l'exécutable FFmpeg dans
la variable FFMPEG s'il est absent du PATH. Seuls marche et riviere bouclent.
"""

import os
import subprocess
import sys
from array import array
from math import cos, exp, pi, sin, tau
from pathlib import Path
from random import Random

HZ = 22050
SORTIE = Path(__file__).resolve().parents[1] / "jeu/audio/sons"


def onde(son, debut, frequence, niveau, declin, glissement=0):
    """Résonance avec courte attaque. Le glissement se mesure en Hz par seconde."""
    origine = round(debut * HZ)
    for i in range(min(len(son) - origine, round(7 * declin * HZ))):
        t = i / HZ
        phase = tau * t * (frequence + glissement * t / 2)
        enveloppe = min(1, t / min(0.004, declin / 4)) * exp(-t / declin)
        son[origine + i] += niveau * enveloppe * sin(phase)


def souffle(son, hasard, debut, duree, bas, haut, niveau):
    """Bouffée de bruit entre deux fréquences, avec fondu aux deux extrémités."""
    origine, taille = round(debut * HZ), round(duree * HZ)
    lent, rapide = 0.0, 0.0
    a, b = 1 - exp(-tau * bas / HZ), 1 - exp(-tau * haut / HZ)
    for i in range(max(0, -origine), min(len(son) - origine, taille)):
        bruit = hasard.uniform(-1, 1)
        lent += a * (bruit - lent)
        rapide += b * (bruit - rapide)
        son[origine + i] += niveau * (rapide - lent) * sin(pi * i / taille) ** 2


def echos(son, reflets):
    direct = son.copy()
    for retard, niveau in reflets:
        decalage = round(retard * HZ)
        for i in range(decalage, len(son)):
            son[i] += niveau * direct[i - decalage]


def cloche():
    hasard = Random(23)
    son = [0.0] * (8 * HZ)
    # Un seul coup. Le bronze donne deux fréquences proches pour chaque mode,
    # d'où les lents battements qui persistent pendant le recul de la caméra.
    for frequence, niveau, declin, ecart in [
        (138, 0.58, 2.45, 0.48), (277, 0.86, 2.15, 0.67),
        (330, 0.64, 1.64, 0.91), (416, 0.22, 1.38, 1.16),
        (554, 0.98, 1.28, 1.45), (814, 0.45, 0.87, 2.51),
        (1117, 0.33, 0.56, 3.17), (1452, 0.25, 0.41, 5.34),
        (1815, 0.27, 0.28, 3.91), (2301, 0.19, 0.18, 8.44),
        (2844, 0.15, 0.13, 6.87), (3408, 0.09, 0.09, 9.17),
    ]:
        onde(son, 0.01, frequence, niveau, declin)
        onde(son, 0.012, frequence + ecart, niveau * 0.39, declin * 0.9)
    souffle(son, hasard, 0, 0.031, 140, 5800, 1.3)
    onde(son, 0.008, 104, 0.9, 0.045)
    echos(son, [(0.019, 0.19), (0.047, 0.14), (0.137, 0.12), (0.312, 0.085), (0.57, 0.05)])
    # Une petite volée s'éloigne, sans chant qui puisse masquer la lettre.
    for _ in range(9):
        depart = hasard.uniform(0.32, 1.1)
        periode = hasard.uniform(0.13, 0.2)
        for battement in range(9):
            debut = depart + battement * periode
            gain = hasard.uniform(0.23, 0.44) * exp(-battement / 5)
            souffle(son, hasard, debut, 0.095, 180, 1550, gain)
            souffle(son, hasard, debut + 0.047, 0.052, 950, 4100, gain * 0.31)
    for i in range(HZ):
        son[-1 - i] *= i / HZ
    return son


def pas():
    hasard = Random(37)
    son = [0.0] * round(2.5 * HZ)
    # Un talon suivi de la semelle. Les impacts se rapprochent dans l'escalier.
    for i, t in enumerate([0.06, 0.47, 0.84, 1.26, 1.67, 2.11]):
        gain = (0.48 + 0.1 * i) * (1 if i % 2 else 0.89)
        souffle(son, hasard, t - 0.04, 0.09, 450, 4900, gain * 0.62)
        souffle(son, hasard, t, 0.11, 80, 1050, gain * 1.7)
        onde(son, t, hasard.uniform(92, 111), gain, 0.045, -170)
        onde(son, t, 236, gain * 0.47, 0.025)
        onde(son, t + 0.063, 127, gain * 0.49, 0.034, -92)
        souffle(son, hasard, t + 0.052, 0.082, 180, 2850, gain * 0.65)
    echos(son, [(0.024, 0.3), (0.051, 0.19), (0.082, 0.13), (0.141, 0.08)])
    return son


def ambiance(marche):
    hasard = Random(82 if marche else 56)
    duree = 13 if marche else 11
    son = [0.0] * ((duree + 1) * HZ)
    # Les nappes de bruit se chevauchent sans rythme régulier.
    for i in range(-2, duree + 1):
        souffle(son, hasard, i, 3, 95, 690 if marche else 1950, hasard.uniform(0.7, 1.2))
    if marche:
        # Brouhaha sans paroles, bruissement des auvents, chocs sur les étals.
        for _ in range(100):
            t = hasard.uniform(0, duree)
            souffle(son, hasard, t, hasard.uniform(0.25, 0.84), 290, 1040, 0.49)
        for _ in range(9):
            t = hasard.uniform(0, duree)
            souffle(son, hasard, t, 0.6, 800, 3900, 0.19)
            for dt in (0, hasard.uniform(0.12, 0.34)):
                f = hasard.uniform(180, 315)
                onde(son, t + dt, f, 0.92, 0.027)
                onde(son, t + dt, f * 2.4, 0.49, 0.013)
                souffle(son, hasard, t + dt, 0.041, 310, 3400, 1.2)
            if hasard.random() < 0.55:
                onde(son, t, hasard.uniform(1130, 1560), 0.54, 0.096)
                onde(son, t, hasard.uniform(2350, 2820), 0.31, 0.072)
    else:
        # Le courant sous l'arche et ses bulles de tailles inégales.
        for _ in range(220):
            t = hasard.uniform(0, duree + 1)
            souffle(son, hasard, t, hasard.uniform(0.08, 0.52), 700, 4500, 0.24)
            onde(son, t, hasard.uniform(430, 2210), hasard.uniform(0.12, 0.68),
                 hasard.uniform(0.006, 0.02), hasard.uniform(1100, 6300))
    # Raccorder la seconde de marge au début, à puissance constante.
    for i in range(HZ):
        angle = pi * i / (2 * HZ)
        son[i] = son[i] * sin(angle) + son[i - HZ] * cos(angle)
    return son[:-HZ]


def exporter(nom, son, crete):
    gain = 32767 * crete / max(map(abs, son))
    pcm = array("h", (round(v * gain) for v in son))
    if sys.byteorder != "little":
        pcm.byteswap()
    ogg = subprocess.run([
        os.getenv("FFMPEG", "ffmpeg"), "-v", "error", "-f", "s16le", "-ar", str(HZ),
        "-ac", "1", "-i", "pipe:0", "-bitexact", "-c:a", "libvorbis", "-q:a", "4",
        "-f", "ogg", "pipe:1",
    ], input=pcm.tobytes(), stdout=subprocess.PIPE, check=True).stdout
    chemin = SORTIE / f"{nom}.ogg"
    if not chemin.exists() or chemin.read_bytes() != ogg:
        chemin.write_bytes(ogg)
    print(nom, len(son) / HZ, "s", len(ogg), "octets")


if __name__ == "__main__":
    SORTIE.mkdir(parents=True, exist_ok=True)
    exporter("cloche", cloche(), 0.9)
    exporter("pas", pas(), 0.56)
    exporter("marche", ambiance(True), 0.19)
    exporter("riviere", ambiance(False), 0.105)
