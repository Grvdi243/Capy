"""Les éclaboussures de boue sur l'écran (fin du tir à la corde) : quatre taches épaisses et luisantes, en une planche.
blender -b --factory-startup --python-exit-code 1 -P tools/kermesse/boue.py -- <dossier> [numéro] ; puis python tools/kermesse/planche.py --boue <dossier>"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from atelier import *

OUT = Path(sys.argv[sys.argv.index("--")+1]); bpy.ops.wm.read_factory_settings(use_empty=True); s = studio(1, 20)
n = Noeuds("boue"); m = n.fin(n.rampe(n.grain(3.2, 6, None, 1.2), (.3, "5e3519"), (.55, "7d4a28"), (.75, "95603a")), .22, n.grain(6, 4, None, 1.5), .5, Coat_Weight=.5, Coat_Roughness=.08, Subsurface_Weight=.1, Subsurface_Scale=.05)
c = s.camera; c.data.type = "ORTHO"; c.data.ortho_scale = 2.9; c.location = (0, -6, 0); c.rotation_euler = (pi/2, 0, 0)
s.render.resolution_x, s.render.resolution_y = 360, 460; s.render.film_transparent = True; s.render.image_settings.color_mode = "RGBA"; OUT.mkdir(parents=True, exist_ok=True)
g = bmesh.new(); bmesh.ops.create_icosphere(g, subdivisions=3, radius=1); BASE = np.array([v.co[:] for v in g.verts]); FACES = np.array([[v.index for v in f.verts] for f in g.faces]); g.free()
CHOIX = [int(sys.argv[-1])] if sys.argv[-1].isdigit() else range(4)    # un numéro : cette tache seule (quatre en parallèle, bien plus vite)
for k in CHOIX:
    r = Random(40+k); b = [((0, 0, .45), (.52, .16, .46), "ffffff")]
    for i in range(15):                                 # le corps, éclaté en doigts de tailles inégales
        a = tau*i/15+r.uniform(-.12, .12); l = r.uniform(.42, .62) if i % 2 else r.uniform(.62, .98); t = r.uniform(.09, .17)
        for q in (.55, .8, 1): b.append(((l*q*cos(a)*.95, 0, .45+l*q*sin(a)*.85), (t*(1.25-.45*q), .09, t*(1.25-.45*q)), "ffffff"))
        if i % 2 == 0: b.append(((l*cos(a), 0, .45+l*sin(a)*.85), (t*1.05, .1, t*1.05), "ffffff"))
        if r.random() < .55: d = l+r.uniform(.2, .36); t = r.uniform(.035, .075); b.append(((d*cos(a), 0, .45+d*sin(a)*.85), (t, .05, t*1.1), "ffffff"))   # gouttes parties plus loin
    for x in (r.uniform(-.42, -.2), r.uniform(-.05, .12), r.uniform(.25, .45)):   # les coulures : fines, lourdes au bout
        l = r.uniform(.55, 1.35)
        for q in range(9): u = q/8; w = .085*(1-.62*u); b.append(((x+.02*sin(5*u+x*9), 0, .2-l*u), (w, .07, .12), "ffffff"))
        b.append(((x+.02*sin(5+x*9), 0, .2-l-.03), (.085, .085, .115), "ffffff"))
    # Une seule matière : les boules sont fondues d'un bloc (bete() colorerait chaque sommet, bien trop long ici)
    d = bpy.data.meshes.new("tache"); d.from_pydata(np.concatenate([BASE*np.array(r_)+np.array(c_) for c_, r_, _ in b]).tolist(), [], (FACES[None]+np.arange(len(b))[:, None, None]*len(BASE)).reshape(-1, 3).tolist())
    o = pose("tache", d); d.materials.append(m); x = o.modifiers.new("r", "REMESH"); x.mode = "VOXEL"; x.voxel_size = .02; x.use_smooth_shade = True; x = o.modifiers.new("s", "SMOOTH"); x.iterations = 5; x.factor = .5
    s.render.filepath = str(OUT/f"boue-{k}.png"); bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
