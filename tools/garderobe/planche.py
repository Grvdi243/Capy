"""Planche de contrôle : les vignettes 3D sous les images validées. python tools/garderobe/planche.py <sortie.jpg> <rubrique> [look…]"""
import re, sys
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parents[2]; sortie, rub, *looks = sys.argv[1:]
sys.path.insert(0, str(R / "tools")); src = (R / f"tools/garderobe/{'jouets' if rub == 'jouets' else 'decos' if rub == 'decos' else 'noms'}.py")
def ids(look):
    if rub in ("jouets", "decos"): return ["-".join(m) for m in re.findall(rf'^@{rub[:-1]}\("({look})", "([a-z-]+)"', src.read_text("utf-8"), re.M)]
    from garderobe.noms import TENUES; return [f"{look}-{n}" for n in TENUES[look][rub]]
looks = looks or "chat-blanc chat-gris renard-vanille renard-roux alpaga-beige alpaga-noir lemur-cendre lemur-roux cygne caneton".split()
C = 250; W = Image.new("RGB", (10 * C + 20, C * ((len(looks) + 1) // 2) * 2), (244, 236, 222)); d = ImageDraw.Draw(W)
for q, l in enumerate(looks):
    X, Y = (q % 2) * (5 * C + 20), (q // 2) * 2 * C; ref = Image.open(R / f"design/garde-robe/references/{l}/{rub}.webp").convert("RGB"); w, h = ref.size
    for k, i in enumerate(ids(l)):
        c = ref.crop((k * w // 5, (h - w // 5) // 2, (k + 1) * w // 5, (h + w // 5) // 2)).resize((C, C)); W.paste(c, (X + k * C, Y)); p = R / f"public/shop/garde-robe/{i}.webp"
        if p.exists(): v = Image.open(p).convert("RGBA").resize((C, C)); W.paste(v, (X + k * C, Y + C), v)
        d.text((X + k * C + 5, Y + C + 4), i[len(l) + 1:], fill=(170, 40, 30))
W.save(sortie, quality=88)
