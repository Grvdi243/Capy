"""Mur ajouré du salon. Les rideaux et les tringles restent dans lieux_blender.py."""
from math import cos, sin, pi
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import BOIS, BOIS_DEBOUT, ENDUIT, LAQUE, adoucir, beam, box, finish, matiere, mesh, palette, panel, penombre, verts

# Repère des outils Capy : x = droite, y = profondeur vers le joueur, z = hauteur.
WALL = -6.72
SILL, SPRING, HEAD = 1.27, 2.90, 4.85
RADIUS = 1.30
CENTRES = (-6.31, -2.12, 2.12, 6.31)
HALF_WIDTH = 9.25
FRONT = 6.60
THICKNESS = .24
OAK, HONEY, EDGE, SHADE = "d9b48c", "e6c7a2", "efd6b6", "c39c74"


def grid(rows):
    """Grille de sommets (x, y, z, pigment) pour le modelé des reliefs."""
    n = len(rows[0])
    points = [p for row in rows for p in row]
    faces = [(i, i+1, i+n+1, i+n) for i in range(len(points)-n) if (i+1) % n]
    mesh([p[:3] for p in points], faces, "")
    palette[-len(points):] = [p[3] for p in points]


def plaster(left, right, central_post=True):
    # La teinte change à proximité des moulures, sous la sablière et au ras du lambris.
    stops = [(1.17, "d9dcee"), (1.51, "e3e6f4"), (2.5, "e8ebf7"),
             (3.77, "e6e8f5"), (4.29, "e0e2f1"), (4.56, "d3d5e8"), (HEAD, "cdcfe4")]
    # La lumière frise le crépi en bordure des poteaux, sans ombre portée temps réel.
    mid = (left+right)/2
    columns = ((left, False), (mid-.26, False), (mid, True), (mid+.28, False), (right, False))
    if not central_post:
        columns = ((left, True), (left+.28, False), (right-.28, False), (right, True))
    grid([[(x, WALL, z, color if shade else color) for x, shade in columns]
          for z, color in stops])


def fanlight(x):
    # Le haut de la maçonnerie contourne la baie au lieu de passer derrière le verre.
    angles = [pi*(1-i/20) for i in range(21)]
    grid([[(x+RADIUS*cos(a), WALL, SPRING+RADIUS*sin(a), "dcdef0") for a in angles],
          [(x+RADIUS*cos(a), WALL, 4.29, "e0e2f1") for a in angles],
          [(x+RADIUS*cos(a), WALL, HEAD, "cdcfe4") for a in angles]])

    matiere(BOIS_DEBOUT)
    # Feuillure, chanfrein intérieur, doucine, filet lumineux puis retour vers le plâtre.
    # Un même profil suit les deux montants et le cintre.
    rings = []
    for r, y, color in [(1.165, -6.96, SHADE), (1.165, -6.73, OAK),
                        (1.19, -6.68, EDGE), (1.22, -6.68, HONEY),
                        (1.23, -6.635, OAK), (1.31, -6.635, HONEY),
                        (1.335, -6.596, EDGE), (1.38, -6.596, OAK),
                        (1.415, -6.64, SHADE), (1.415, -6.73, SHADE)]:
        ring = [(x-r, y, SILL, color)]
        ring.extend((x+r*cos(a), y, SPRING+r*sin(a), color) for a in angles)
        ring.append((x+r, y, SILL, color))
        rings.append(ring)
    grid(rings)
    matiere(BOIS)
    # Petits bois en éventail et traverse du bas. Les quatre carreaux restent ouverts.
    box(x, -6.84, 2.68, .082, .095, 2.78, HONEY)
    for z, h in ((SPRING, .093), (2.08, .069), (1.336, .132)):
        box(x, -6.816, z, 2.36, .116, h, OAK)
        box(x, -6.753, z+h*.33, 2.35, .015, .016, EDGE)
    for side in (-1, 1):
        beam(x, SPRING, x+side*.87, SPRING+.79, -6.83, .067, .092, HONEY)
    # Appui en bois, nez saillant et quart-de-rond.
    box(x, -6.73, 1.215, 2.93, .38, .11, OAK)
    box(x, -6.706, 1.271, 2.99, .395, .056, HONEY)
    box(x, -6.507, 1.29, 2.97, .024, .022, EDGE)
    matiere(ENDUIT)


def dado(width):
    """Lambris peint : larges lames, joints creusés et arrondis."""
    matiere(LAQUE)
    box(0, -6.85, SILL/2, width, .22, SILL, "c9c6c4")
    count = round(width*1.9)
    w = width/count
    profile = [(0, -6.712, "d6d2d0"), (.018, -6.69, "ebe8e5"), (.05, -6.673, "f8f5f1"),
               (w-.05, -6.673, "f8f5f1"), (w-.018, -6.69, "ebe8e5"), (w, -6.712, "d6d2d0")]
    for i in range(count):
        x = i*w - width/2
        grid([[(x+dx, y, z, color) for dx, y, color in profile] for z in (.09, .3, .7, 1.1)])
    box(0, -6.68, 1.128, width, .15, .11, "fbf8f4")
    box(0, -6.7, .11, width, .17, .22, "f3efea")
    matiere(ENDUIT)


def timber(x):
    matiere(BOIS)
    box(x, -6.645, 2.844, .228, .24, 3.35, OAK)
    box(x, -6.605, 3.43, .33, .28, .13, HONEY)
    for side in (-1, 1):
        # Aisseliers courbes à la jonction des poteaux et de la poutre.
        path = [(.09, 3.45), (.22, 3.46), (.26, 3.79), (.355, 4.085),
                (.51, 4.31), (.83, 4.53), (.56, 4.54), (.09, 4.09)]
        profile = [(x+side*u, z) for u, z in path]
        panel(profile if side > 0 else profile[::-1], -6.625, .16, HONEY)
    matiere(ENDUIT)


def cornice(width):
    matiere(BOIS)
    box(0, -6.764, 4.658, width, .46, .28, OAK)
    box(0, -6.68, 4.53, width, .32, .044, SHADE)
    box(0, -6.548, 4.625, width, .055, .029, HONEY)
    # La vue Aménager découvre le chant horizontal du mur.
    box(0, -6.76, 4.822, width, .51, .056, HONEY)
    box(0, -6.545, 4.842, width, .047, .021, EDGE)
    matiere(ENDUIT)


def side_wall(side):
    start = len(verts)
    width = FRONT-WALL
    dado(width)
    # Le doublage extérieur ferme les faces que la caméra en plongée peut découvrir.
    box(0, WALL-.13, 2.86, width, .22, 3.40, "cfcedd")
    for i in range(-2, 2):
        plaster(i*width/4, (i+1)*width/4, central_post=False)
    for i in (-1, 0, 1):
        timber(i*width/4)
    matiere(BOIS)
    for end in (-1, 1):
        x = end*(width/2-.133)
        box(x, -6.75, 2.27, .266, .456, 4.54, OAK)
        box(x, -6.52, 2.27, .206, .032, 4.54, HONEY)
    cornice(width)
    # Les sommets de formes_blender ont déjà l'axe de profondeur inversé.
    for i in range(start, len(verts)):
        x, y, z = verts[i]
        verts[i] = (side*(HALF_WIDTH+y+WALL), -(WALL+FRONT)/2-side*x, z)


def salon():
    dado(2*HALF_WIDTH)
    left = -HALF_WIDTH-THICKNESS
    for x in CENTRES:
        plaster(left, x-RADIUS)
        box((left+x-RADIUS)/2, WALL-.13, 2.9, x-RADIUS-left, .22, 3.4, "cfcedd")
        fanlight(x)
        left = x+RADIUS
    plaster(left, HALF_WIDTH+THICKNESS)
    box((left+HALF_WIDTH+THICKNESS)/2, WALL-.13, 2.9,
        HALF_WIDTH+THICKNESS-left, .22, 3.4, "cfcedd")
    cornice(2*(HALF_WIDTH+THICKNESS))
    for i in range(-2, 3):
        timber(i*4.2)
    side_wall(-1)
    side_wall(1)


def charpente():
    # Deux travées supplémentaires vers la caméra. Retirées en vue de dessus.
    for side in (-1, 1):
        for j in (1, 2):
            start = len(verts)
            side_wall(side)
            for i in range(start,len(verts)):
                x,y,z = verts[i]
                verts[i] = (x,y-j*(FRONT-WALL),z)
        # Remplissage du pignon latéral jusqu'au faîtage.
        x = HALF_WIDTH*side
        grid([[(x,WALL,4.78,"cdcfe4"),(x,4,4.78,"cfcedd"),(x,33.25,4.78,"cfcedd")],
              [(x,WALL,4.89,"dcdef0"),(x,4,10.2,"dedee9"),(x,33.25,10.2,"dedee9")]])
    matiere(BOIS)
    # Volige en pente, faces inférieures et poutres en chêne.
    for i in range(24):
        y = WALL+i*(4-WALL)/24
        z = 4.77+i*.225
        d = (4-WALL)/24
        grid([[(-9.33,y+t*d,z+t*.225,col),(9.33,y+t*d,z+t*.225,col)]
              for t,col in ((0,"c3a184"),(.05,"d9bfa3"),(.95,"dfc7ac"),(1,"c3a184"))])
    for i in range(-2,3):
        x = 4.2*i
        grid([[(x+dx,y,z+h,col) for dx,h,col in
               ((-.13,.06,OAK),(-.13,-.19,SHADE),(.13,-.19,SHADE),(.13,.06,OAK))]
              for y,z in ((WALL,4.8),(4,10.2))])
    box(0,18.55,10.19,18.6,29.3,.14,OAK)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "paysages"
    out.mkdir(exist_ok=True)
    collection = bpy.data.collections.new("COL_Salon")
    bpy.context.scene.collection.children.link(collection)
    salon()
    obj = finish("SM_Env_Salon", 0)
    adoucir(obj, .018)
    penombre(obj, .6, .3)
    obj.data.calc_loop_triangles()
    print("salon", len(obj.data.loop_triangles), "triangles", flush=True)
    collection.objects.link(obj)
    bpy.context.scene.collection.objects.unlink(obj)
    assert len(obj.data.loop_triangles) <= 25_000
    obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out / "chat.glb"), use_selection=True,
                              export_format="GLB", export_vertex_color="ACTIVE",
                              export_active_vertex_color_when_no_material=True,
                              export_materials="NONE", export_animations=False)
    obj.select_set(False)
    charpente()
    frame = finish("SM_Charpente", 0)
    adoucir(frame, .018, 1)
    frame.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/"charpente.glb"), use_selection=True,
                              export_format="GLB", export_vertex_color="ACTIVE",
                              export_active_vertex_color_when_no_material=True,
                              export_materials="NONE", export_animations=False)
    frame.select_set(False)
    frame.hide_set(True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 13
                view.region_3d.view_location = (0, 6.7, 2.4)
                view.region_3d.view_rotation = (cos(.7), sin(.7), 0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "salon.blend"), compress=True)


if __name__ == "__main__":
    build()
