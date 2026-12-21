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
    rnd = Random(879)
    def surface(x, y):
        u, v = x*tau/8, y*tau/8
        phase = 9*v + 2.45*sin(u+.66*sin(2*v)) + .61*sin(3*u+v)
        crest = (.5+.5*cos(phase+.54*sin(phase)))**2
        swell = sin(2*u+v)*sin(2*v-u)
        level = -.049 + .045*crest + .004*swell
        k = .972 + .071*crest + .032*swell + .016*sin(3*u-4*v)
        return level, tint("f6cb90", k)
    terrain(88, surface)
    # Grains de quartz et petits éclats d'ocre à demi enfouis dans les rides.
    for i in range(340):
        x, y = rnd.uniform(.08,7.92), rnd.uniform(.08,7.92)
        z = surface(x,y)[0]
        r = rnd.uniform(.014,.054) * (2 if i%17 == 0 else 1)
        pts = [(x-4+r*cos(a), y+.74*r*sin(a), z-.008) for a in (0,1.52,3.3,4.7)]
        pts.append((x-4-.22*r,y,z+.48*r))
        color = rnd.choice(("fff0b8","f1b878","dda267","ffdea6"))
        mesh(pts, [(j,4,(j+1)%4) for j in range(4)], color)


def lawn():
    rnd = Random(257)
    def field(x, y):
        u, v = x*tau/8, y*tau/8
        k = sin(u-2*v)*cos(v+.64*sin(3*u)) + .3*sin(5*u+4*v)
        return -.018+.012*k, tint("95bb51", .95+.11*k)
    terrain(28, field)
    # Chaque pousse est courbée dans son propre plan, sombre à la racine.
    for i in range(780):
        x, y = rnd.uniform(.06,7.94), rnd.uniform(.06,7.94)
        h = rnd.uniform(.067,.162) * (1.42 if i%7 == 0 else 1) * (1+.25*sin(2*x-y))
        tone = rnd.choice(("8ab449","b3cb59","7ba343","8bb844","bacd61"))
        for j in range(3+i%4):
            a = j*2.4 + i
            dx, dy = cos(a), sin(a)
            lean = rnd.uniform(.56,1.15)
            length = h*rnd.uniform(.56,1.18)
            w = rnd.uniform(.019,.046)
            verts = []
            for t, width in ((0,w),(.56,w*.77),(1,0)):
                bend = .035 + lean*length*t*t
                for sign in ((-1,1) if width else (1,)):
                    verts.append((x-4+dx*bend+dy*width*sign+.062*t*t,
                                  y+dy*bend-dx*width*sign, length*t-.022))
            painted(verts, [(0,1,3,2),(2,3,4)],
                    ["74983a"]*2+[tone]*2+[tint(tone,1.12)])


def wood():
    rnd = Random(859)
    step = 6.65/9
    for row in range(9):
        y = (row+.5)*step
        joint = rnd.uniform(-1.92,1.92)
        for start,end in ((-3.1,joint),(joint,3.1)):
            # Raccord extérieur du module à plat, coupe des lames décalée dans chaque rang.
            color = rnd.choice(("de995a","e3a464","df9959","e9ae6e","d59152","dfa264"))
            x0, x1 = start, end
            verts, colors, faces = [], [], []
            for inset,z,k in ((0,-.045,.52),(.008,-.022,.76),(.026,-.004,1.07),(.045,0,1)):
                a = x0+(inset if x0>-3 or row%3 == 0 else inset*.065)
                b = x1-(inset if x1<3 or row%3 == 0 else inset*.065)
                d = step/2-inset
                verts.extend([(a,y-d,z),(a,y+d,z),(b,y+d,z),(b,y-d,z)])
                colors.extend([tint(color,k)]*4)
                n = len(verts)-4
                if n:
                    for j in range(4):
                        m = (j+1)%4
                        faces.append((n-4+j,n-4+m,n+m,n+j))
            faces.append((12,13,14,15))
            painted(verts, faces, colors)
            # Filets de bois plus clairs ou plus foncés, interrompus à chaque coupe.
            for j in range(14):
                a = rnd.uniform(x0+.09,x1-.3)
                b = rnd.uniform(a+.13,x1-.075)
                cy = y+rnd.uniform(-.27,.27)
                w = rnd.uniform(.004,.016)
                path = []
                for i in range(10):
                    t = i/9
                    v = cy+.012*sin(6*t+j)+.008*sin(12*t+i*.1)
                    path.extend([(a+(b-a)*t, v+sign*w*(.03+sin(pi*t)),.0008) for sign in (-1,1)])
                mesh(path,[(k,k+1,k+3,k+2) for k in range(0,18,2)],tint(color,rnd.choice((.87,.94,1.09))))
            if rnd.random() < .58:
                x = rnd.uniform(x0+.33,x1-.33)
                cy = y+rnd.uniform(-.13,.13)
                for r in (.045,.086,.117):
                    loop = [(x+2.25*rr*cos(a), cy+.59*rr*sin(a), .0015)
                            for a in [tau*i/20 for i in range(20)] for rr in (r,r-.011)]
                    mesh(loop,[(i,i+1,(i+3)%40,(i+2)%40) for i in range(0,40,2)],tint(color,.83))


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
