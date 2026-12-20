"""Blender 4.5 / Cycles. Fabrique le ciel HDR et les éclairages de Capy.

Avec --export, relit la scène ouverte pour conserver les retouches des lampes
et du monde. Sans argument, reconstruit lumiere.blend à partir des figurines.
"""
import json
from math import pi, radians, sin, cos, log2
from pathlib import Path
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
SKY = ROOT / "public" / "lumiere" / "vallee.hdr"
RIG = ROOT / "eclairage.json"


def attach(scene, data, position):
    obj = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(obj)
    obj.location = position
    return obj


def world(scene):
    """Ciel crème au couchant, zénith bleu et lumière réfléchie par le sol."""
    sky = scene.world = bpy.data.worlds.new("Vallée • ciel et rebond")
    sky.use_nodes = True
    nodes, links = sky.node_tree.nodes, sky.node_tree.links
    nodes.clear()

    def node(kind, x, y):
        n = nodes.new("ShaderNode" + kind)
        n.location = x, y
        return n

    coord = node("TexCoord", -1250, 100).outputs["Generated"]
    xyz = node("SeparateXYZ", -1000, 300)
    links.new(coord, xyz.inputs[0])
    height = node("MapRange", -800, 300)
    links.new(xyz.outputs["Z"], height.inputs["Value"])
    height.inputs["From Min"].default_value = -1
    gradient = node("ValToRGB", -560, 320)
    links.new(height.outputs[0], gradient.inputs[0])
    colors = gradient.color_ramp
    colors.interpolation = 'EASE'
    colors.elements.remove(colors.elements[1])
    for h, rgb in [
        (0, (.33, .244, .167)), (.445, (.42, .325, .206)),
        (.5, (1.38, .955, .48)), (.58, (.86, .73, .49)),
        (.69, (.31, .48, .57)), (1, (.18, .31, .48))
    ]:
        stop = colors.elements.new(h) if h else colors.elements[0]
        stop.color = (*rgb, 1)
    # Cirrus étirés, continus à la couture du panorama.
    scale = node("VectorMath", -1010, -70)
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = (1, 1, 6)
    links.new(coord, scale.inputs[0])
    noise = node("TexNoise", -810, -70)
    links.new(scale.outputs[0], noise.inputs["Vector"])
    noise.inputs["Scale"].default_value = 4
    noise.inputs["Detail"].default_value = 4
    cloud = node("MapRange", -560, -50)
    cloud.inputs["From Min"].default_value = .51
    cloud.inputs["From Max"].default_value = .69
    cloud.inputs["To Max"].default_value = .31
    links.new(noise.outputs["Fac"], cloud.inputs[0])
    mix = node("MixRGB", -240, 260)
    links.new(cloud.outputs[0], mix.inputs[0])
    links.new(gradient.outputs[0], mix.inputs[1])
    mix.inputs[2].default_value = (1.1, .95, .75, 1)
    bg = node("Background", 0, 260)
    links.new(mix.outputs[0], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    links.new(bg.outputs[0], node("OutputWorld", 230, 260).inputs["Surface"])


def setup(scene):
    scene.render.engine = 'CYCLES'
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = log2(1.15)
    scene.cycles.max_bounces = 4
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True


def lighting(scene, profile):
    """Les directions sont données dans le repère Blender, Z vertical."""
    def lamp(role, xyz, rgb, energy, size, shadow=False):
        data = bpy.data.lights.new(role, 'SUN')
        data.energy, data.color = energy, rgb
        data.angle, data.use_shadow = radians(size), shadow
        obj = attach(scene, data, xyz)
        obj.rotation_euler = Vector(xyz).to_track_quat('Z', 'Y').to_euler()
        obj["role"] = role
        return obj

    if profile == 'studio':
        lamp("soleil", (-2.2, -4.6, 7.8), (1, .86, .71), 1.42, 12, True)
        lamp("contour", (2.6, 4, 2.4), (1, .68, .39), 1.05, 18)
    elif profile == 'vallee':
        lamp("soleil", (21, -19, 24), (1, .796, .537), 1.55, 7, True)
        lamp("contour", (-2, 5, 2.9), (1, .744, .48), .82, 16)
        lamp("portrait", (6, -5, 4), (1, .89, .78), .62, 18).hide_render = True
    else:
        color = (1, .67, .46) if profile == 'cafe' else (1, .86, .65)
        lamp("soleil", (-6, -8, 18), color, 1.36, 11, True)
        lamp("contour", (5, 6, 3), (1, .7, .41), .8, 18)


def panorama(sky):
    # La sonde ne voit ni figurines ni lampes. Les soleils restent dynamiques.
    scene = bpy.data.scenes.new("Sonde • ciel seul")
    setup(scene)
    scene.world = sky
    cam = scene.camera = attach(scene, bpy.data.cameras.new("Panorama"), (0, 0, 0))
    cam.data.type = 'PANO'
    cam.data.panorama_type = 'EQUIRECTANGULAR'
    cam.rotation_euler = (pi/2, 0, -pi/2)
    scene.cycles.samples = 4
    scene.cycles.use_denoising = False
    scene.render.resolution_x, scene.render.resolution_y = 768, 384
    scene.render.image_settings.file_format = 'HDR'
    scene.render.filepath = str(SKY)
    SKY.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.render.render(scene=scene.name, write_still=True)
    bpy.data.scenes.remove(scene)
    # Intégrale d'éclairement sur les deux hémisphères pour le décor Lambert.
    image = bpy.data.images.load(str(SKY))
    w, h = image.size
    pixels = image.pixels[:]
    bpy.data.images.remove(image)
    totals = [Vector((0, 0, 0)), Vector((0, 0, 0))]
    for y in range(h):
        latitude = pi * ((y+.5)/h - .5)
        weight = 2*pi*pi/(w*h) * abs(sin(latitude))*cos(latitude)
        hemi = totals[y >= h//2]
        for x in range(w):
            i = (w*y+x)*4
            hemi += Vector(pixels[i:i+3]) * weight
    return [list(v) for v in totals]


def export():
    main = bpy.data.scenes['studio']
    ground, sky = panorama(main.world)
    assert sky[2] > ground[2] and ground[0] > ground[2], (ground, sky)
    rig = dict(sol=ground, ciel=sky, exposition=2**main.view_settings.exposure,
               reflets=main['reflets'], horizon=main['horizon'],
               brume=list(main['brume']), densite=main['densite'])
    for name in ('studio', 'vallee', 'interieur', 'cafe'):
        scene = bpy.data.scenes[name]
        lamps = {}
        for obj in scene.objects:
            if obj.type != 'LIGHT':
                continue
            x, y, z = obj.rotation_euler.to_matrix() @ Vector((0, 0, 1))
            lamps[obj["role"]] = dict(direction=[x, z, -y], couleur=list(obj.data.color),
                                      energie=obj.data.energy, ombre=obj.data.use_shadow)
        assert [k for k, v in lamps.items() if v["ombre"]] == ["soleil"]
        rig[name] = lamps
    RIG.write_text(json.dumps(rig, indent=2) + "\n", encoding="utf-8")


def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'studio'
    setup(scene)
    scene['reflets'] = .28
    scene['horizon'] = 1.65
    scene['brume'] = [1., .836, .6]
    scene['densite'] = .0145
    world(scene)
    lighting(scene, scene.name)
    for name in ('vallee', 'interieur', 'cafe'):
        other = bpy.data.scenes.new(name)
        setup(other)
        other.world = scene.world
        lighting(other, name)

    source = ROOT / 'figurines.blend'
    poses = {'Néo': .22, 'Iris': -.12, 'Yara': -.12, 'Malo': -.22}
    with bpy.data.libraries.load(str(source)) as (src, dst):
        dst.objects = src.objects
    for obj in dst.objects:
        if not obj:
            continue
        root = obj
        while root.parent:
            root = root.parent
        if root.name in poses:
            scene.collection.objects.link(obj)
            if obj == root:
                obj.location = ((list(poses).index(obj.name)-1.5)*1.19, 0, 0)
                obj.rotation_euler = (0, 0, poses[obj.name])
    assert all(name in scene.objects for name in poses)
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor = bpy.context.object
    floor.name = "Fond de studio"
    clay = bpy.data.materials.new("Papier crème")
    clay.use_nodes = True
    shader = clay.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.98, .83, .64, 1)
    shader.inputs['Emission Color'].default_value = (1, .77, .48, 1)
    shader.inputs['Emission Strength'].default_value = .39
    floor.data.materials.append(clay)
    cam = scene.camera = attach(scene, bpy.data.cameras.new("Voyageurs"), (0, -10, 2.36))
    cam.data.type, cam.data.ortho_scale = 'ORTHO', 5.2
    cam.rotation_euler = (Vector((0, 0, .96)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = 1200, 675
    scene.render.filepath = "//Desgin/glb-bruts/voyageurs-cycles.png"
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
            area.spaces.active.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "lumiere.blend"), compress=True)


if __name__ == "__main__":
    if "--export" not in sys.argv:
        create()
    export()
    if "--apercu" in sys.argv:
        bpy.ops.render.render(scene="studio", write_still=True)
