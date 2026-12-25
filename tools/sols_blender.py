"""Trois sols modulaires en relief. Les sommets de contact du bois et du sable sont à zéro."""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import finish, mesh, palette


def tint(hex_color, k):
    return "".join(f"{min(255, int(v*k)):02x}" for v in bytes.fromhex(hex_color))


def painted(vertices, faces, colors):
    mesh(vertices, faces, colors[0])
    palette[-len(vertices):] = colors


def terrain(n, sample):
    vertices, colors, faces = [], [], []
    for j in range(n+1):
        for i in range(n+1):
            x, y = 8*i/n, 8*j/n
            h, color = sample(x,y)
            vertices.append((x-4,y,h))
            colors.append(color)
            if i and j:
                k = len(vertices)-1
                faces.append((k-n-2,k-1,k,k-n-1))
    painted(vertices, faces, colors)


def sand():
    """Sable fin rosé : larges dunes très douces, quelques rides fines, galets polis à demi enfouis."""
    rnd = Random(879)
    def surface(x, y):
        u, v = x*tau/8, y*tau/8
        dune = .5+.5*sin(u+1.1*sin(v)+.4)*cos(v-.5*sin(u))
        ripple = .5+.5*cos(11*v+1.9*sin(u+.7*sin(2*v))+.8*sin(3*u+v))
        zone = max(0, sin(u-v+.8)*.7+.3*cos(2*u+v))
        level = -.045 + .040*dune + .005*zone*ripple
        return level, tint("ffd8c2", .945+.07*dune+.032*zone*(ripple-.5))
    terrain(96, surface)
    for i in range(46):
        x, y = rnd.uniform(.12,7.88), rnd.uniform(.12,7.88)
        r = rnd.uniform(.016,.04) * (1.5 if i%9 == 0 else 1)
        z, turn, flat = surface(x,y)[0], rnd.uniform(0,tau), rnd.uniform(.62,.9)
        color = rnd.choice(("f7ebe2","dcc0b2","c9b3ad","ead2c2"))
        pts, n = [], 12
        for k,h in ((1,-.15),(.93,.22),(.68,.44),(.3,.55)):
            for a in range(n):
                px, py = r*k*cos(a*tau/n), r*flat*k*sin(a*tau/n)
                pts.append((x-4+px*cos(turn)-py*sin(turn), y+px*sin(turn)+py*cos(turn), z+h*r))
        rings = [(m*n+a, m*n+(a+1)%n, m*n+n+(a+1)%n, m*n+n+a) for m in range(3) for a in range(n)]
        mesh(pts, rings+[range(3*n,4*n)], color)


def pelouse(x, y):
    """Hauteur et couleur de la pelouse. Le pré du fond (paysages_blender.py) la prolonge : même formule des deux côtés."""
    u, v = x*tau/8, y*tau/8
    k = sin(u-2*v)*cos(v+.64*sin(3*u)) + .3*sin(5*u+4*v)
    return -.018+.012*k, tint("95bb51", .95+.05*k)


def lawn():
    rnd = Random(257)
    terrain(28, pelouse)
    # Chaque pousse est courbée dans son propre plan, sombre à la racine.
    for i in range(620):
        x, y = rnd.uniform(.06,7.94), rnd.uniform(.06,7.94)
        h = rnd.uniform(.067,.162) * (1.42 if i%7 == 0 else 1) * (1+.25*sin(2*x-y))
        tone = rnd.choice(("8dba50","aacb62","83ad4c","93be54","b4d070"))
        for j in range(3+i%4):
            a = j*2.4 + i
            dx, dy = cos(a), sin(a)
            lean = rnd.uniform(.56,1.15)
            length = h*rnd.uniform(.56,1.18)
            w = rnd.uniform(.026,.052)
            verts = []
            for t, width in ((0,w*.8),(.5,w),(.86,w*.62),(1,0)):
                bend = .035 + lean*length*t*t
                for sign in ((-1,1) if width else (1,)):
                    verts.append((x-4+dx*bend+dy*width*sign+.062*t*t,
                                  y+dy*bend-dx*width*sign, length*t-.022))
            painted(verts, [(0,1,3,2),(2,3,5,4),(4,5,6)],
                    ["7da346"]*2+[tone]*2+[tint(tone,1.07)]*2+[tint(tone,1.12)])


def wood():
    """Larges lames de chêne clair, chants adoucis ; le fil du bois reste un simple souffle de teinte."""
    rnd = Random(859)
    count = 7
    step = 6.65/count
    for row in range(count):
        y = (row+.5)*step
        joint = rnd.uniform(-1.9,1.9)
        for start,end in ((-3.1,joint),(joint,3.1)):
            color = rnd.choice(("d39a62","dca66e","ca8f58","e0ae78","d69f68"))
            phase = rnd.uniform(0,tau)
            # Coupe : joint, chanfrein arrondi, puis un parement à peine nuancé.
            across = [(-1,-.042,.62),(-.988,-.014,.80),(-.972,-.002,.97),(-.955,0,1)]
            across += [(-.955+1.91*t/8,0,1) for t in range(1,8)]
            across += [(-u,z,k) for u,z,k in reversed(across[:4])]
            columns = 15
            ends = [(start,-.042,.62),(start+.006,-.014,.80),(start+.014,-.002,.97)]
            run = [(start+.022+(end-start-.044)*t/(columns-1),0,1) for t in range(columns)]
            stop = [(end-.014,-.002,.97),(end-.006,-.014,.80),(end,-.042,.62)]
            verts, colors, faces = [], [], []
            rows = ends+run+stop
            n = len(across)
            for a,(x,zx,kx) in enumerate(rows):
                # Bord extérieur du module : pas de joint, sauf sur les rangs de coupe.
                edge = (x < -2.99 or x > 2.99) and row%3
                if edge:
                    zx, kx = 0, 1
                for b,(u,zy,ky) in enumerate(across):
                    grain = .022*sin(3.1*u*2+phase+.55*sin(x*.9+phase)) + .012*sin(9*u+2*phase+.3*sin(x*1.7))
                    verts.append((x, y+u*step/2, min(zx,zy)))
                    colors.append(tint(color, min(kx,ky)*(1+grain)))
                    if a and b:
                        k = len(verts)-1
                        faces.append((k-n-1,k-1,k,k-n))
            painted(verts, faces, colors)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "sols"
    out.mkdir(exist_ok=True)
    for name, draw, offset in (("capybara",sand,-10),("chat",wood,0),("chien",lawn,10)):
        draw()
        obj = finish("SM_Sol_"+name,0)
        for face in obj.data.polygons:
            face.use_smooth = True
        obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(out / (name+".glb")), use_selection=True,
                                  export_format="GLB", export_vertex_color="ACTIVE",
                                  export_materials="NONE", export_active_vertex_color_when_no_material=True,
                                  export_animations=False)
        obj.select_set(False)
        obj.location = (offset,4,0)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 21
                view.region_3d.view_rotation = (cos(.38),sin(.38),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "sols.blend"), compress=True)


if __name__ == "__main__":
    build()
