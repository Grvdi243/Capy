"""Blender 4.5 : un fond de scène par animal, dans le repère de js/rooms.js."""
from math import cos, sin, tau, pi
from pathlib import Path
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import box, finish, mesh, oval


def rushes(x, y, height, bank=False):
    colors = ("63875a", "98af51", "aec465", "80994b", "c6cd74")
    for j in range(13):
        a = j * 2.4
        dx, dy = cos(a), sin(a)
        h = height * (.42 + .58 * (j % 5) / 4)
        width = .032 if bank else .045
        points = []
        for u in (0, .62, 1):
            r = .11 + .42*h*u*u
            for sign in (-1, 1):
                w = sign*width*(1-.98*u*u)
                points.append((x+r*dx-w*dy, y+r*dy+w*dx, h*u-.045))
        mesh(points, [(0,1,3,2), (2,3,5,4)], colors[j % 5])


def bank():
    # Deux petites avancées minérales, au-delà de la ligne d'eau.
    for sign in (-1, 1):
        for j in range(11):
            x = sign*(3.68 + j*.55 + .3*sin(j))
            y = -7.95 + .68*cos(j*2.7 + sign)
            size = .29 + .48*(.5+.5*sin(j*4+sign))
            oval(x,y,.015,size,.73*size,size*(.58+.22*cos(j)),
                 ("c59a79","e9c29b","aa8c79","d7b597")[j%4])
            rushes(x+.23,y-.27,.47+size*.83, True)


def drape(x, sign):
    # Chaque pan se resserre autour d'une embrasse avant de s'évaser vers le sol.
    cols, rows = 24, 12
    vertices, faces = [], []
    for i in range(rows+1):
        t = i/rows
        width = .23 + (abs(t-.42)*1.43)**1.35
        mid = x + sign*(1.39-.35*width)
        for j in range(cols+1):
            u = j/cols
            a = tau*(u*4+.08*sin(t*5))
            vertices.append((mid + (u-.5)*width,
                             -6.46 + .12*width*cos(a) + .038*sin(pi*u),
                             .07 + 4.31*t + .045*sin(a)*(1-t)**5))
            if i and j:
                k = len(vertices)-1
                faces.append((k-cols-2, k-cols-1, k, k-1))
    mesh(vertices, faces, "ec9870" if sign == 1 else "ffa678")
    box(x+sign*1.30,-6.41,1.88,.32,.16,.096,"eeb353")
    oval(x+sign*1.18,-6.32,1.86,.079,.062,.079,"ffdb86")


def lounge():
    box(0,-6.64,.065,18.4,.09,.13,"875437")
    for x in (-6.31, -2.12, 2.12, 6.31):
        box(x,-6.5,4.4,3.8,.075,.075,"945035")
        for sign in (-1, 1):
            oval(x+sign*1.9,-6.5,4.4,.106,.08,.08,"dfa34f")
            drape(x,sign)


def garden():
    for j in range(44):
        x = (j-21.5)*.44 + .1*sin(j)
        y = -7.06 + .37*cos(j*2.2)
        h = .32+.17*cos(j*.68) + .23*(x/9)**2
        rushes(x,y,h)
        if j%3:
            oval(x,y,h*.66,.073,.065,.063,("ffe7b0","f5aa5b","f79388")[j%3],6)
    for sign in (-1,1):
        for j in range(18):
            rushes(sign*(8.92+.19*cos(j)), j*.65-6, .48+.26*sin(j*1.8))


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "lieux"
    out.mkdir(exist_ok=True)
    for species, draw, offset in [("capybara",bank,-22), ("chat",lounge,0), ("chien",garden,22)]:
        draw()
        obj = finish("SM_Env_" + species, 0)
        if species == 'chat':
            for face in obj.data.polygons:
                if len(face.vertices) == 4:
                    face.use_smooth = True
        collection = bpy.data.collections.new("COL_" + species)
        bpy.context.scene.collection.children.link(collection)
        collection.objects.link(obj)
        bpy.context.scene.collection.objects.unlink(obj)
        obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(out / (species + ".glb")),
                                  use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_materials="NONE",
                                  export_active_vertex_color_when_no_material=True,
                                  export_animations=False)
        obj.select_set(False)
        obj.location.x = offset  # Séparer les maquettes dans Blender uniquement.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 44
                view.region_3d.view_rotation = (cos(.56),sin(.56),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "lieux.blend"), compress=True)


if __name__ == "__main__":
    build()
