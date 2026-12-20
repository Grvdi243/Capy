"""Squelettes des voyageurs. Blender 4.5, mètres, Z vertical, regard vers −Y."""
from math import acos, atan2, cos, hypot, pi, sin, tau

import bpy
from mathutils import Euler, Vector


CLIPS = {"idle": 72, "walk": 24, "run": 16, "talk": 48, "wave": 48}
PARENT = {"spine": "hips", "neck": "spine", "head": "neck", "mouth": "head"}
for side in (".L", ".R"):
    for chain in (("spine", "shoulder", "upper_arm", "forearm", "hand"),
                  ("hips", "thigh", "shin", "foot")):
        parent = chain[0]
        for part in chain[1:]:
            PARENT[part + side] = parent
            parent = part + side


def _smooth(t):
    t = min(1., max(0., t))
    return t * t * (3 - 2 * t)


def _weights(obj, bones):
    """Projeter le tissu sur la bissectrice de l'articulation, sans
    accrocher la manche au corps ou déformer les accessoires rigides."""
    main = bones[obj["os"]]
    other = bones[obj["os2"]] if obj.get("os2") else None
    if main.name == "head":
        other = bones["mouth"]
        width = max(.065, .32 * main.length)

        def influence(p):
            x, y, z = (p - other.head_local) / width
            # Ne pas étirer le nez, ni faire bouger l'arrière de la tête.
            return _smooth(1 - x*x - (1.4*y)**2 - (1.55*z)**2)
    elif other:
        a, b = (other, main) if main.parent == other else (main, other)
        if b.parent != a:
            raise ValueError(f"{obj.name} : {a.name} et {b.name} ne sont pas articulés")
        axis = ((a.tail_local-a.head_local).normalized() +
                (b.tail_local-b.head_local).normalized()).normalized()
        width = min(a.length, b.length) * .52

        def influence(p):
            w = _smooth(.5 + (p - b.head_local).dot(axis) / width)
            return w if other == b else 1 - w

    principal = obj.vertex_groups.new(name=main.name)
    if not other:
        principal.add(list(range(len(obj.data.vertices))), 1., 'REPLACE')
        return
    secondary = obj.vertex_groups.new(name=other.name)
    for v in obj.data.vertices:
        t = influence(v.co)
        if t < 1:
            principal.add([v.index], 1 - t, 'REPLACE')
        if t > 0:
            secondary.add([v.index], t, 'REPLACE')


def _leg(bones, side, phase, running, drop, rotate):
    """Trajectoire de la cheville dans le plan sagittal. En appui, le pied
    reste horizontal. La flexion du genou est déduite des longueurs réelles."""
    thigh, shin = bones["thigh"+side], bones["shin"+side]
    a = thigh.tail_local - thigh.head_local
    b = shin.tail_local - shin.head_local
    u, v = hypot(a.y, a.z), hypot(b.y, b.z)
    reach = u + v
    lift = max(0., -sin(phase)) ** 2
    y = a.y + b.y - reach * (.45 if running else .31) * cos(phase)
    z = a.z + b.z + drop + reach * (.32 if running else .155) * lift
    d = min(reach, hypot(y, z))
    pitch = atan2(y, -z)

    def bend(l1, l2):
        return acos(min(1., max(-1., (d*d + l1*l1 - l2*l2) / (2*d*l1))))

    upper = pitch - bend(u, v) - atan2(a.y, -a.z)
    lower = pitch + bend(v, u) - atan2(b.y, -b.z)
    rotate("thigh"+side, upper)
    rotate("shin"+side, lower - upper)
    rotate("foot"+side, (.36 if running else .18)*lift - lower)


def _pose(armature, clip, f):
    """Angles dans les axes de la pose de repos, indépendants du roulis des os."""
    pose, bones = armature.pose.bones, armature.data.bones
    t = tau * f / CLIPS[clip]

    def rotate(name, x=0., y=0., z=0.):
        basis = bones[name].matrix_local.to_quaternion()
        pose[name].rotation_quaternion = basis.inverted() @ Euler((x, y, z)).to_quaternion() @ basis
        pose[name].keyframe_insert("rotation_quaternion", frame=f)

    def move(name, x=0., y=0., z=0.):
        basis = bones[name].matrix_local.to_quaternion()
        pose[name].location = basis.inverted() @ Vector((x, y, z))
        pose[name].keyframe_insert("location", frame=f)

    s, c = sin(t), cos(t)
    if clip in ("walk", "run"):
        running = clip == "run"
        leg = bones["thigh.L"].length + bones["shin.L"].length
        drop = leg * ((.028 + .087*c*c) if running else (.006 + .048*c*c))
        move("hips", x=.019*s, z=-drop)
        rotate("spine", (.15 if running else .05) + .015*cos(2*t), .025*s, -.07*c)
        rotate("head", -.1 if running else -.035, -.025*s, .055*c)
        for side, sign in ((".L", 1), (".R", -1)):
            _leg(bones, side, t if sign == 1 else t+pi, running, drop, rotate)
            rotate("upper_arm"+side, sign*c*(.71 if running else .41), -.105*sign)
            rotate("forearm"+side, (-.58 if running else -.14) + .09*sign*c)
    elif clip == "talk":
        move("mouth", y=-.004*s*s, z=-.019*sin(2*t)**2 * (.82 + .18*c))
        rotate("head", .057*sin(2*t), .038*s, -.06*s)
        rotate("spine", .022*s, 0, .04*s)
        rotate("upper_arm.L", -.19*(1-c), -.14*(1-c))
        rotate("forearm.L", -.24*(1-c))
        rotate("upper_arm.R", -.09*s*s, .14*s*s)
        rotate("forearm.R", -.25*s*s)
    elif clip == "wave":
        # Élévation progressive, deux allers-retours du poignet, retour au repos.
        salute = _smooth(min(f, CLIPS[clip]-f) / 12)
        rotate("head", .045*s, -.09*salute)
        rotate("shoulder.L", 0, -.12*salute)
        rotate("upper_arm.L", -.19*salute, -1.18*salute)
        rotate("forearm.L", -.16*salute, -(1.65+.24*sin(3*t))*salute)
        rotate("hand.L", 0, .28*sin(3*t)*salute)
    else:
        move("spine", z=.009*s)
        rotate("spine", -.014*s)
        rotate("neck", .012*s)
        rotate("head", .009*s, .013*s)
        rotate("upper_arm.L", 0, -.024*s)
        rotate("upper_arm.R", 0, .024*s)


def _actions(armature):
    scene = bpy.context.scene
    scene.render.fps, scene.render.fps_base = 24, 1
    scene.frame_start, scene.frame_end = 0, CLIPS["idle"]
    animation = armature.animation_data_create()
    for name, duration in CLIPS.items():
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        slot = action.slots.new(armature.id_type, armature.name)
        animation.action, animation.action_slot = action, slot
        for frame in range(0, duration+1, 2):
            _pose(armature, name, frame)
        # Une piste muette par action pour que l'export ACTIONS les trouve
        # sans mélanger les gestes dans la pose de repos.
        animation.action = None
        # Blender conserve le dernier mouvement des os absents du clip suivant.
        for bone in armature.pose.bones:
            bone.matrix_basis.identity()
        track = animation.nla_tracks.new()
        track.name, track.mute = name, True
        strip = track.strips.new(name, 0, action)
        strip.action_slot = slot
    animation.action = bpy.data.actions["idle"]
    animation.action_slot = animation.action.slots[0]
    scene.frame_set(0)


def rig(objects, points):
    """Les pièces non fusionnées ont leurs coordonnées en mètres dans le monde.
    points associe à chaque os le couple (tête, extrémité), dans ce même repère.
    Les suffixes .L et .R correspondent respectivement à +X et −X en vue de face.
    """
    data = bpy.data.armatures.new("Voyageur")
    armature = bpy.data.objects.new("Voyageur", data)
    bpy.context.scene.collection.objects.link(armature)
    bpy.context.view_layer.objects.active = armature
    armature.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name in ("hips", *PARENT):
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = points[name]
        if name != "hips":
            bone.parent = data.edit_bones[PARENT[name]]
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in objects:
        _weights(obj, data.bones)
        obj.parent = armature
        obj.modifiers.new("Squelette", 'ARMATURE').object = armature
    _actions(armature)
    return armature
