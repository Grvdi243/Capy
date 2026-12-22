"""Fabrique les jouets, la déco et les plats : blender -b --factory-startup -P tools/garderobe/fabrique.py -- jouets|decos|plats [id...]  (voir tools/garderobe.sh)"""
import os, sys, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atelier as A
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
a = sys.argv[sys.argv.index("--") + 1:]; sorte, ids = a[0], a[1:]
if sorte == "jouets": from jouets import J as LOT; tris, taille = 7000, 512
elif sorte == "plats": from plats import J as LOT; tris, taille = 7000, 512
else: from decos import D as LOT; tris, taille = 14000, 1024
DOSSIER = "plats" if sorte == "plats" else "garde-robe"
rate = 0
for i in ids or LOT:
    t = time.time(); glb = f"{R}/public/models/{DOSSIER}/{i}.glb"
    try:
        fn, k = LOT[i]; A.neuf(); fn(); objs = []
        for direct, o in A.reunir():
            A.allege(o, 1500 if direct else k.get("tris", tris))
            if not direct: A.cuire(o, k.get("taille", taille), ombre=k.get("ombre", .6), **(dict(chaud=k.get("chaud", 1), fin=48) if sorte == "plats" else {}))
            objs.append(o)
        A.exporter(objs, glb); A.vignette(objs, f"{R}/public/shop/{DOSSIER}/{i}.webp", vue=k.get("vue", (.5, -1, .42)))
        print(f"FAIT {i} {sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)} tris {os.path.getsize(glb) // 1024} Ko {time.time() - t:.1f} s", flush=True)
    except Exception: rate += 1; print(f"RATE {i}", traceback.format_exc()[-600:], flush=True)
sys.exit(1 if rate else 0)
