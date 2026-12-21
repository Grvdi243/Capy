"""Dix accessoires de boutique. Blender 4.5 : blender -b --factory-startup -P tools/objets_blender.py"""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import arch, beam, box, finish, lathe, mesh, oval, palette, verts

INK, BARK, OAK, PINE = "392c30", "754231", "b76639", "e69b53"
IVORY, GOLD, CORAL, ROSE = "fff4cc", "ffb428", "ec5039", "fa9385"
DEEP, JADE, LIME, MINT = "17534b", "318257", "9ebd40", "65a659"
BLUE, TEAL = "265467", "248d89"


def flower(x, y, z, r, color):
    for j in range(5):
        a = j*tau/5
        oval(x+r*.68*cos(a), y, z+r*.68*sin(a), r*.51, r*.33, r*.51, color, 5)
    oval(x, y+.22*r, z, .45*r, .31*r, .45*r, GOLD, 6)


def rug():
    # Anneaux jointifs plutôt que disques superposés pour éviter le scintillement à distance.
    rings = [(2.13, "923e32"), (2.07, CORAL), (1.96, IVORY), (1.9, BLUE),
             (1.64, IVORY), (1.59, TEAL), (1.49, "57a49a")]
    n = 72

    def circle(r):
        return [(r*cos(i*tau/n), -.79*r*sin(i*tau/n), 0) for i in range(n)]

    for (r, color), (inner, _) in zip(rings, rings[1:]):
        mesh(circle(r) + circle(inner),
             [(i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n)], color)
    mesh(circle(rings[-1][0]), [range(n)], rings[-1][1])
    for i in range(36):
        a = tau*i/36
        mesh([(r*cos(t), .79*r*sin(t), .004) for r, t in
              [(1.67, a), (1.768, a+.065), (1.86, a), (1.768, a-.065)]],
             [(0, 1, 2, 3)], IVORY if i%2 else GOLD)


def bookcase():
    box(0, -.22, .63, 2.1, .07, 1.09, BARK)
    for x in (-1, 0, 1):
        box(x, 0, .59, .096, .48, 1.18, OAK)
    for z in (.14, .65, 1.15):
        box(0, 0, z, 2.17, .52, .09, PINE)
        box(0, .254, z-.04, 2.16, .03, .048, BARK)
    for i, (start, z, n) in enumerate([(-.9, .185, 5), (.1, .695, 6)]):
        for j in range(n):
            x = start + j*.137
            h = .32+.088*sin(j*4+i)
            box(x, 0, z+h/2, .125, .34, h, (CORAL, TEAL, GOLD, IVORY, BLUE)[(j+i)%5])
            box(x, .176, z+.075, .114, .015, .029, IVORY)
            box(x, 0, z+h, .081, .3, .005, IVORY)
    for i, c in enumerate((BLUE, IVORY, CORAL)):
        box(-.49, 0, .74+.091*i, .58-.065*i, .36, .09, c)
        box(-.49, .18, .74+.091*i, .52-.065*i, .01, .05, "ffdeab")
    box(.48, 0, .35, .72, .4, .33, TEAL)
    box(.48, .21, .38, .22, .025, .048, GOLD)


def lamp():
    lathe(0, 0, [(.17, 0), (.19, .035), (.17, .07), (.066, .1), (.05, .39)], GOLD, 20)
    lathe(0, 0, [(.26, .31), (.32, .35), (.32, .385)], IVORY, 24)
    lathe(0, 0, [(.32, .38), (.302, .46), (.26, .52), (.19, .58),
                 (.11, .623), (.04, .64)], CORAL, 24)
    oval(0, 0, .644, .045, .045, .035, GOLD)
    lathe(.175, 0, [(.007, .196), (.007, .34)], BARK, 6)
    oval(.175, 0, .192, .032, .032, .043, GOLD)


def planter():
    lathe(0, 0, [(.233, 0), (.32, .4), (.35, .405), (.35, .48), (.29, .48)], CORAL)
    lathe(0, 0, [(.29, .236), (.303, .29)], IVORY)
    lathe(0, 0, [(.29, .481), (.29, .483)], BARK)
    for i in range(9):
        a = i*2.4
        reach, h = (.36, .49) if i%2 else (.57, .29)

        def leaf(t, width, height):
            return (t*reach*cos(a) - width*sin(a), t*reach*sin(a) + width*cos(a), .48+h*height)

        mesh([leaf(0, 0, 0), leaf(.55, -.135, .76), leaf(1, 0, 1),
              leaf(.55, .135, .76), leaf(.52, 0, .92), leaf(.55, 0, .65)],
             [((j+1)%4, j, 4) for j in range(4)] + [(j, (j+1)%4, 5) for j in range(4)],
             (JADE, MINT, DEEP, LIME)[i%4])
    for x, z, c in [(-.29, .98, IVORY), (.024, 1.18, ROSE), (.29, .94, CORAL)]:
        beam(0, .47, x, z, .084, .028, .028, JADE)
        flower(x, .118, z, .15, c)


def pergola():
    for s in (-1, 1):
        a = s*1.13
        box(a, 0, 1.13, .205, .28, 2.26, IVORY)
        box(a, 0, .24, .31, .36, .48, OAK)
        for h in (.48, 2.15):
            box(a, 0, h, .32, .38, .13, PINE)
        beam(a, 1.76, a-s*.46, 2.62, 0, .115, .15, OAK)

    def crown(a):
        return 1.13*cos(a), 2.18+.59*sin(a)

    for i in range(14):
        beam(*crown(pi*i/14), *crown(pi*(i+1)/14), 0, .17, .24, IVORY)
    for j in range(15):
        x, z = crown(pi*j/14)
        oval(x, .096, z, .25, .235, .22, (JADE, MINT, LIME)[j%3], 6)
        if j%3 != 1:
            flower(x, .314, z+.03*cos(j), .142, CORAL if j%2 else IVORY)


def mailbox():
    box(0, 0, .56, .16, .18, 1.12, OAK)
    box(0, 0, .17, .246, .246, .34, BARK)
    box(0, 0, 1.06, .82, .67, .1, PINE)
    arch(0, 0, 1.1, 1.45, .76, .64, "b8352a")
    arch(0, .34, 1.13, 1.45, .676, .05, CORAL)
    box(0, .368, 1.44, .49, .015, .094, INK)
    box(0, .383, 1.51, .55, .05, .054, IVORY)
    box(0, .383, 1.26, .4, .026, .21, IVORY)
    for s in (-1, 1):
        beam(0, 1.24, s*.2, 1.355, .4, .018, .012, OAK)
    box(.396, 0, 1.71, .053, .085, .59, BARK)
    box(.49, 0, 1.97, .234, .074, .148, GOLD)


def orchard():
    rng = Random(413)

    def branch(path, n=6):
        # Le sillon de l'écorce suit la courbe de chaque branche.
        points, colors = [], []
        for x, y, z, r in path:
            for j in range(n):
                a = tau*j/n + .24*z
                w = r*(1+.12*cos(5*a))
                points.append((x+w*cos(a), y-w*sin(a), z))
                colors.append(("794635", "955236", "bc7443", "82503b")[j%4])
        mesh(points, [(i+j, i+(j+1)%n, i+(j+1)%n+n, i+j+n)
                      for i in range(0, len(points)-n, n) for j in range(n)], BARK)
        palette[-len(colors):] = colors

    def leaf(x, y, z, a, slope, length, light):
        # Deux demi-feuilles le long de la nervure, plus claires vers la pointe.
        def point(t, across):
            w = across*length
            return (x+length*t*cos(a)-w*sin(a), y+length*t*sin(a)+w*cos(a),
                    z+length*t*(slope+.34*(1-t))-.47*abs(w))

        mesh([point(0, 0), point(.32, .26), point(.69, .2), point(1, 0),
              point(.69, -.2), point(.32, -.26)],
             [(0, 1, 3), (1, 2, 3), (0, 3, 5), (5, 3, 4)], DEEP)
        shades = ("23573e", "327548", "508e43", "79aa43", "a6c84c", "d2de69", "f5e98a")
        k = min(4, max(1, int(light)))
        palette[-6:] = [shades[i] for i in (k-1, k, k+1, k+2, k, k-1)]

    branch([(0, 0, 0, .34), (.03, 0, .2, .22), (.07, .01, .66, .16),
            (-.04, .02, 1.14, .16), (.08, 0, 1.65, .13),
            (-.1, 0, 2.25, .085), (.1, 0, 3.2, .038)], 12)
    # Fourches irrégulières. Les rameaux du dessous portent les pommes.
    for i, (x, y, z) in enumerate([
        (-1.12, .12, 2.02), (.94, .08, 1.88), (-.43, .32, 2.15),
        (.43, -.31, 2.17), (-.85, -.3, 2.46), (1.13, -.05, 2.42),
        (.49, .33, 2.53), (-.19, -.32, 2.81), (-.88, .16, 2.84),
        (.87, .1, 2.98), (-.38, .08, 3.2), (.24, -.1, 3.36),
    ]):
        branch([(0, 0, z-.96, .107), (.65*x, y*.7, z-.56, .068), (x, y, z, .04)])
        for j in range(5):
            a = j*2.4+i
            u, v, h = x+.31*cos(a), y+.28*sin(a), z+rng.uniform(-.13, .22)
            branch([(x, y, z-.08, .036), (u, v, h, .012)], 4)
            for k in range(12):
                light = (h-1.6)*1.76 + rng.uniform(-.5, 1.8)
                leaf(u, v, h, k*2.4+a, rng.uniform(-.92, .85), rng.uniform(.26, .49), light)
        if i < 10:
            u, v, h = x+.11*cos(i*4), y+(-.52 if i in (3, 4) else .63), z-.14
            branch([(x, y, z-.08, .023), (u, v, h+.21, .015)], 4)
            beam(u, h+.1, u+.018, h+.22, v, .028, .023, BARK)
            lathe(u, v, [(.067, h-.16), (.161, h-.058), (.18, h+.069),
                         (.115, h+.162), (.041, h+.132)], CORAL, 8)
            blush = ("aa2922", "d62821", "fa4527", "ff7c37", "e34a24")
            if i in (2, 5, 8):
                blush = ("c76315", "ed8715", "ffb82e", "ffe367", "f8b334")
            palette[-40:] = [color for color in blush for _ in range(8)]
            leaf(u, v, h+.192, .18 if i%2 else 3.04, .25, .208, 3)

    # Conserver la boîte de collision des pommiers déjà placés.
    for axis, extent in enumerate((3.285304, 1.678398, 3.73666)):
        coords = [p[axis] for p in verts]
        factor = extent/(max(coords)-min(coords))
        for i, p in enumerate(verts):
            verts[i] = (*p[:axis], p[axis]*factor, *p[axis+1:])


def jetty():
    # Dans l'app, les pattes reposent à 30 % de la hauteur d'un couchage.
    for s in (-1, 1):
        box(s*.56, 0, .041, .128, 1.56, .082, BARK)
    for i in range(8):
        y = .7-i*.2
        box(0, y, .146, 1.73+.04*cos(i), .193, .128, (PINE, "d18b51", "cf7946")[i%3])
        for s in (-1, 1):
            box(s*.58, y, .21, .042, .042, .006, BARK)
    for s in (-1, 1):
        x = s*.82
        for y in (-.66, .66):
            lathe(x, y, [(.127, 0), (.12, .66), (.099, .69)], BARK, 10)
            lathe(x, y, [(.092, .69), (.09, .7)], PINE, 10)
            for i in range(2):
                lathe(x, y, [(.144, .48+i*.082), (.144, .55+i*.082)], IVORY, 10)
        # Cordages fléchis entre les deux poteaux de chaque côté.
        n = 12
        points = [(x+dx, -.66+1.32*i/n, .535-.201*sin(pi*i/n)+dz)
                  for i in range(n+1) for dx, dz in [(-.023, 0), (0, .031), (.023, 0), (0, -.031)]]
        mesh(points, [(j, j+4, k+4, k) for i in range(n) for t in range(4)
                      for j, k in [(4*i+t, 4*i+(t+1)%4)]], "ebc281")


def pool():
    # L'eau et les feuilles restent sous les ombres des pattes. Seules les fleurs dépassent.
    lathe(0, 0, [(.672, 0), (.62, .003)], "a88968", 32, .8)
    lathe(0, 0, [(.613, .003), (.613, .006)], "429ca8", 32, .8)
    for x, y, r in [(-.27, .096, .177), (.223, -.117, .217),
                    (.282, .206, .122), (-.18, -.187, .1)]:
        edge = [x*14+i*(tau-.45)/16 for i in range(17)]
        mesh([(x, y, .011)] + [(x+r*cos(a), y-r*sin(a), .011) for a in edge],
             [(0, i+1, i+2) for i in range(16)], JADE if r > .17 else MINT)
        if r < .17:
            continue
        ripple = [(x+size*cos(a), y-size*sin(a), .009)
                  for a in edge[2:10] for size in (r+.021, r+.034)]
        mesh(ripple, [(i, i+1, i+3, i+2) for i in range(0, 14, 2)], "92d7ca")
        for j in range(6):
            a = j*tau/6
            oval(x+.074*cos(a), y+.074*sin(a), .046, .058, .058, .038, ROSE if j%2 else IVORY, 6)
        oval(x, y, .065, .059, .059, .029, GOLD, 6)


def buoy():
    # La bouée est posée à plat sur le sable. Alterner quatre bandes rouges et quatre blanches.
    n = 12
    for i in range(8):
        points = []
        for j in range(7):
            a = tau*(i*6+j)/48
            for k in range(n):
                b = tau*k/n
                r = .27+.09*cos(b)
                points.append((r*cos(a), -r*sin(a), .09+.09*sin(b)))
        mesh(points, [(i, i+n, j+n, j) for t in range(6) for k in range(n)
                      for i, j in [(t*n+k, t*n+(k+1)%n)]], CORAL if i%2 else IVORY)


ARTICLES = {
    "chat-tapis-tisse": rug, "chat-bibliotheque": bookcase,
    "chat-lampe": lamp, "chat-pot-fleuri": planter,
    "chien-arche-fleurie": pergola, "chien-boite-lettres": mailbox, "chien-pommier": orchard,
    "capybara-ponton": jetty, "capybara-nenuphars": pool, "capybara-bouee": buoy,
}


def pigment():
    mat = bpy.data.materials.new("MAT_Pigment")
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = 0
    shader.inputs["Roughness"].default_value = .83
    color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Pigment"
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    return mat


def setup_studio(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 3
    scene.render.resolution_x = scene.render.resolution_y = 256
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 92
    scene.view_settings.view_transform = "Standard"
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (.5, .47, .44)
    studio = bpy.data.collections.new("COL_Studio")
    scene.collection.children.link(studio)
    for label, pos, energy, color in [
        ("Douce", (-4, -5, 7), 340, (1, .84, .71)),
        ("Reflet", (3, 4, 6), 460, (1, .93, .8)),
    ]:
        light = bpy.data.lights.new(label, "AREA")
        light.shape = "DISK"
        light.size = 5
        light.energy = energy
        light.color = color
        obj = bpy.data.objects.new("LGT_" + label, light)
        obj.location = pos
        obj.rotation_euler = (-obj.location).to_track_quat("-Z", "Y").to_euler()
        studio.objects.link(obj)
    camera = bpy.data.objects.new("CAM_Boutique", bpy.data.cameras.new("Boutique"))
    camera.data.type = "ORTHO"
    studio.objects.link(camera)
    scene.camera = camera
    studio.hide_viewport = True


def thumbnail(scene, obj, article):
    # Cadrer la silhouette projetée, même pour les objets plats ou asymétriques.
    direction = Vector((.45, -1, 1.16 if article in (rug, pool, buoy, jetty) else .44))
    angle = (-direction).to_track_quat("-Z", "Y")
    inverse = angle.inverted()
    view = [inverse @ v.co for v in obj.data.vertices]
    left, right = min(v.x for v in view), max(v.x for v in view)
    bottom, top = min(v.y for v in view), max(v.y for v in view)
    scene.camera.location = angle @ Vector(((left+right)/2, (top+bottom)/2, 10))
    scene.camera.rotation_euler = angle.to_euler()
    scene.camera.data.ortho_scale = max(right-left, top-bottom) * 256/220
    scene.render.filepath = str(ROOT / "public" / "shop" / (obj.name + ".webp"))
    bpy.ops.render.render(write_still=True)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    items = bpy.data.collections.new("COL_Boutique")
    scene.collection.children.link(items)
    material = pigment()
    setup_studio(scene)
    for name, draw in ARTICLES.items():
        draw()
        obj = finish(name, 0)
        obj.data.materials.append(material)
        items.objects.link(obj)
        scene.collection.objects.unlink(obj)
        bpy.context.view_layer.update()
        # L'origine reste au centre de l'empreinte, sur le sol, après chaque export.
        center = (Vector(obj.bound_box[0]) + Vector(obj.bound_box[6])) / 2
        center.z = obj.bound_box[0][2]
        for vertex in obj.data.vertices:
            vertex.co -= center
        obj.data.update()
        # Lissage des pétales et des volumes tournés. Les chants du bois restent francs.
        for face in obj.data.polygons:
            face.use_smooth = True
        obj.data.set_sharp_from_angle(angle=pi*.41)
        assert 0 < len(obj.data.loop_triangles) < 5000, name
        obj.select_set(True)
        target = ROOT / "public" / "models" / "deco" / (name + ".glb")
        bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_animations=False)
        obj.select_set(False)
        thumbnail(scene, obj, draw)
        obj.hide_render = True
    # Les présenter côte à côte dans le fichier de travail uniquement.
    for i, obj in enumerate(items.objects):
        obj.hide_render = False
        obj.location = ((i%5-2)*4.3, (i//5-.5)*5, 0)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 15
                view.region_3d.view_rotation = (cos(.44), sin(.44), 0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "objets.blend"), compress=True)


if __name__ == "__main__":
    build()
