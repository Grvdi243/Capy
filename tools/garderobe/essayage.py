"""Planche d'essayage : chaque tenue portée, de trois quarts (assis s'il a ce corps) et de côté. python tools/garderobe/essayage.py <dossier> <sortie.jpg> id…"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
d, sortie, *ids = sys.argv[1:]; C = 300; n = min(len(ids), 5); W = Image.new("RGB", (n * 2 * C, C * ((len(ids) + n - 1) // n)), (214, 222, 226)); t = ImageDraw.Draw(W)
for k, i in enumerate(ids):
    for j, v in enumerate("ab"):
        p = Path(d) / f"{i}-{v}.webp"
        if p.exists(): im = Image.open(p).convert("RGBA").resize((C, C)); W.paste(im, ((k % n) * 2 * C + j * C, k // n * C), im)
    t.text(((k % n) * 2 * C + 5, k // n * C + 4), i, fill=(150, 20, 20))
W.save(sortie, quality=88)
