"""Assemble les rendus de la kermesse en images pour l'app (public/duel/) : python tools/kermesse/planche.py <dossier décor> <dossier public>"""
import sys
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
D, P = Path(sys.argv[1]), Path(sys.argv[2]); OUT = Path(__file__).resolve().parents[2]/"public/duel"; OUT.mkdir(exist_ok=True)
ORDRE = ["lapin", "ours", "souris", "herisson", "grenouille", "hibou", "cochon", "mouton"]    # le même ordre dans js/kermesse.js
def deborde(im):
    """Sous les pixels transparents, la couleur du bord le plus proche : sans cela, un liseré noir apparaît une fois l'image réduite."""
    a = np.asarray(im, dtype=np.float32); k = a[..., 3:]/255; c = Image.fromarray(np.uint8(a[..., :3]*k)).filter(ImageFilter.GaussianBlur(6)); d = Image.fromarray(np.uint8(a[..., 3])).filter(ImageFilter.GaussianBlur(6))
    f = np.asarray(c, dtype=np.float32)/np.maximum(np.asarray(d, dtype=np.float32)[..., None]/255, 1/255); o = np.where(k > .02, a[..., :3], np.clip(f, 0, 255)); return Image.fromarray(np.uint8(np.concatenate([o, a[..., 3:]], 2)), "RGBA")


if sys.argv[1] == "--boue":     # seulement les éclaboussures (tools/kermesse/boue.py)
    im = [Image.open(P/f"boue-{k}.png").convert("RGBA") for k in range(4)]; w, h = im[0].size; o = Image.new("RGBA", (w*4, h))
    for k, x in enumerate(im): o.paste(x, (k*w, 0))
    deborde(o).save(OUT/"boue.webp", quality=84, alpha_quality=92, method=6, exact=True); print("boue.webp", o.size, (OUT/"boue.webp").stat().st_size//1024, "Ko"); sys.exit()
for n in ("fond", "barriere", "guirlandes"):
    im = Image.open(D/f"{n}.png"); (im.convert("RGB") if n == "fond" else deborde(im.convert("RGBA"))).save(OUT/f"kermesse-{n}.webp", quality=76 if n == "fond" else 82, alpha_quality=95, method=6, exact=True)
cases = [[Image.open(P/f"{b}-{k}.png").convert("RGBA") for b in ORDRE] for k in (0, 1)]; w, h = cases[0][0].size
o = Image.new("RGBA", (w*8, h*2))
for j, rang in enumerate(cases):
    for i, x in enumerate(rang): o.paste(x, (i*w, j*h))
deborde(o).save(OUT/"kermesse-public.webp", quality=86, alpha_quality=95, method=6, exact=True)
print({f.name: f"{f.stat().st_size//1024} Ko" for f in OUT.glob("kermesse-*")}, o.size)
