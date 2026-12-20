"""Squelettes des voyageurs. Blender 4.5, mètres, Z vertical, regard vers −Y."""
from math import acos, atan2, cos, hypot, pi, sin, tau

import bpy
from mathutils import Euler, Vector


CLIPS = {"idle": 144, "walk": 24, "run": 16, "talk": 48, "wave": 48}
PARENT = {"spine": "hips", "neck": "spine", "head": "neck", "mouth": "head",
          "lid_top": "head", "lid_bottom": "head"}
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
    if main.name.startswith('grip'):
        def influence(p):
            return _smooth(.5+(p-other.head_local).dot(
                (other.head_local-main.head_local).normalized())/.022)
    elif main.name == "head":
        other = bones["mouth"]
        width = max(.065, .32 * main.length)

        def influence(p):
            x, y, z = (p - other.head_local) / width
            # Ne pas étirer le nez, ni faire bouger l'arrière de la tête.
            return _smooth(1 - x*x - (1.4*y)**2 - (1.55*z)**2)
    elif obj.get('epaulette'):
        # Le haut reste cousu à l'épaule, le bord glisse sur la manche.
        side=1 if main.name.endswith('.L') else -1
        def influence(p):
            distance=side*(p.x-main.head_local.x)
            return 1-_smooth((main.head_local.z-p.z+.04+.45*distance)/.23)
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
        if obj.get('coude'):
            # Une influence par anneau, sans replier le bord extérieur du
            # coude par-dessus la manche lorsque l'avant-bras se redresse.
            t=(0,0,0,0,.02,.09,.33,.62,.86,1,1)[v.index//12]
        else:
            t = influence(v.co)
        # Le portrait réserve une partie du poids aux deux paupières.
        remaining=1-sum(g.weight for g in v.groups)
        if t < 1:
            principal.add([v.index], remaining*(1-t), 'REPLACE')
        if t > 0:
            secondary.add([v.index], remaining*t, 'REPLACE')
    if obj.get('pan'):
        # Le genou soulève le devant du manteau. La poche cousue, son bord
        # et le drap restent solidaires, même en pleine flexion.
        groups={s:obj.vertex_groups.new(name='coat'+s) for s in ('.L','.R')}
        for v in obj.data.vertices:
            x,y,z=v.co
            w=_smooth((.99-z)/.29)*_smooth((.05-y)/.18)
            if w:
                t=influence(v.co)
                principal.add([v.index],(1-w)*(1-t),'REPLACE')
                secondary.add([v.index],(1-w)*t,'REPLACE')
                groups['.L' if x>0 else '.R'].add([v.index],w,'REPLACE')
    if obj.get('cuisse'):
        # Le devant du pan remonte avec le genou sans tirer la couture du dos.
        thigh = obj.vertex_groups.new(name=obj['cuisse'])
        for v in obj.data.vertices:
            w = .91*_smooth((.82-v.co.z)/.28)*_smooth((.05-v.co.y)/.18)
            if w>0:
                t = influence(v.co)
                principal.add([v.index], (1-w)*(1-t), 'REPLACE')
                secondary.add([v.index], (1-w)*t, 'REPLACE')
                thigh.add([v.index], w, 'REPLACE')


def _leg(bones, side, phase, running, drop, rotate):
    """Trajectoire de la cheville dans le plan sagittal. En appui, le pied
    reste horizontal. La flexion du genou est déduite des longueurs réelles."""
    thigh, shin = bones["thigh"+side], bones["shin"+side]
    a = thigh.tail_local - thigh.head_local
    b = shin.tail_local - shin.head_local
    u, v = hypot(a.y, a.z), hypot(b.y, b.z)
    reach = u + v
    # Distance d'une foulée complète, comme dans advanceCycle du jeu.
    # Pendant l'appui, la cheville recule à la vitesse exacte du sol.
    stride = tau * (2.75 if running else 2) / 7
    p = (phase / tau + .25) % 1 - .5
    half = 1/12 if running else 3/24
    swing = max(0., (abs(p) - half) / (.5 - half))
    offset = p
    if swing:
        # Raccord tangent au décollage et à la réception. Le talon se
        # relève à l'arrière et la pointe se redresse à l'avant.
        arc = half * cos(.5*pi*swing) + (.5-half)*swing*(1-swing)**4
        offset = arc if p > 0 else -arc
    roll = (.37 if running else .21) * sin(pi*swing)
    if p < 0:
        roll *= -.55
    lift = reach * (.27 if running else .13) * sin(.5*pi*swing)**2
    y = a.y + b.y + stride * offset
    z = a.z + b.z + drop + lift + (.22 if roll > 0 else -.13)*roll
    # Préserver une légère flexion même à l'extension maximale.
    z = max(z, -((reach-.002)**2 - y*y)**.5)
    d = hypot(y, z)
    pitch = atan2(y, -z)

    def bend(l1, l2):
        return acos(min(1., max(-1., (d*d + l1*l1 - l2*l2) / (2*d*l1))))

    upper = pitch - bend(u, v) - atan2(a.y, -a.z)
    lower = pitch + bend(v, u) - atan2(b.y, -b.z)
    rotate("thigh"+side, upper)
    rotate("shin"+side, lower - upper)
    rotate("foot"+side, roll - lower)


def _pose(armature, clip, f, traveler):
    """Angles dans les axes de la pose de repos, indépendants du roulis des os."""
    pose, bones = armature.pose.bones, armature.data.bones
    t = tau * f / CLIPS[clip]
    iris=traveler=='iris'
    yara=traveler=='yara'
    malo=traveler=='malo'

    def rotate(name, x=0., y=0., z=0.):
        basis = bones[name].matrix_local.to_quaternion()
        pose[name].rotation_quaternion = basis.inverted() @ Euler((x, y, z)).to_quaternion() @ basis
        pose[name].keyframe_insert("rotation_quaternion", frame=f)
        if traveler=='neo' and name.startswith('thigh'):
            rotate('coat'+name[-2:],min(0,x)*.57)

    def move(name, x=0., y=0., z=0.):
        basis = bones[name].matrix_local.to_quaternion()
        pose[name].location = basis.inverted() @ Vector((x, y, z))
        pose[name].keyframe_insert("location", frame=f)

    s, c = sin(t), cos(t)
    if malo:
        # La tige pivote dans la broche. Le feutre suit la tête sans flexion.
        pitch={'run':.24,'walk':.13,'wave':.07}.get(clip,.047)
        rotate('feather',pitch*(sin(2*t)-.55*(1-c)),pitch*.45*s,pitch*.36*sin(3*t))
    if yara:
        # Le bord du tissu traîne derrière la foulée, les deux mèches
        # répondent avec un léger décalage. Le cadran pivote sur sa bélière.
        moving=clip in ('walk','run')
        speed=1 if clip=='run' else .58 if moving else .14
        lift=(.30 if clip=='run' else .14) if moving else 0
        rotate('cape',lift+.082*speed*sin(2*t),.067*speed*s,-.056*speed*s)
        rotate('compass',-.115*speed*(1-cos(2*t)),.16*speed*s)
        for side,sign in (('.L',1),('.R',-1)):
            rotate('braid'+side, -.105*speed*(1-cos(2*t)),
                   speed*(.103*s-.038*sign*(1-c)),.042*speed*s)
    if clip in ('idle','talk','wave'):
        # Fermeture rapide, réouverture plus lente, cinq images à 24 i/s.
        if clip=='idle':
            peaks={'iris':(38,98),'yara':(24,110),'malo':(32,106)}.get(traveler,(28,116))
        else:
            peaks=(16,) if clip=='talk' else (34,)
        blink=max(_smooth(1-abs(f-p)/(2 if f<p else 4)) for p in peaks)
        height=bones['lid_top'].head_local.z-bones['lid_bottom'].head_local.z
        move('lid_top',z=-.58*height*blink)
        move('lid_bottom',z=.42*height*blink)
    if clip in ("walk", "run"):
        running = clip == "run"
        leg = bones["thigh.L"].length + bones["shin.L"].length
        # La pose de référence décale la botte droite de Yara et de Malo
        # en hauteur. Compenser ce décalage lors du transfert du poids.
        rise = .0145 if yara else .0263 if malo else 0
        drop = leg * ((.113 - .075*c*c) if running else (.036 + .126*c*c))
        drop += rise * (1-s) * .5
        move("hips", x=.019*s, z=-drop)
        rotate("spine", (.15 if running else .05) + .015*cos(2*t), .025*s, -.07*c)
        rotate("head", -.1 if running else -.035, -.025*s, .055*c)
        for side, sign in ((".L", 1), (".R", -1)):
            if sign == 1:
                _leg(bones, side, t, running, drop, rotate)
            else:
                _leg(bones, side, t+pi, running, drop-rise, rotate)
            if (iris or yara or malo) and side=='.L':
                # La main accompagne la bandoulière au-dessus de la besace.
                # Compenser l'inclinaison du buste et amortir le pas au coude.
                pull={'iris':.29,'yara':.40,'malo':.34}[traveler]
                rotate("upper_arm.L", -.61+.027*c, pull-.026*s)
                rotate("forearm.L", .56-.045*c, -.14)
                rotate("hand.L", .14, -.04, -.12)
                continue
            if traveler=='neo':
                if side=='.R':
                    # Les doigts de la main droite se posent sur la sangle.
                    rotate("upper_arm.R",-.32+.017*c,.16)
                    rotate("forearm.R",.34-.022*c,-.66)
                    rotate("hand.R",.02,-.94)
                    rotate("grip.R",.30*.8285,0,-.30*.56)
                    rotate("tips.R",.42*.8285,0,-.42*.56)
                    continue
                # La main sort latéralement de la poche, puis longe le caban.
                rotate("upper_arm"+side, .12+sign*c*(.62 if running else .38), -.21*sign)
                rotate("forearm"+side, (-.44 if running else .02)+.08*sign*c, -.19*sign)
                rotate("hand"+side,-.11,-.16*sign)
                continue
            rotate("upper_arm"+side, sign*c*(.65 if running else .38), -.31*sign)
            rotate("forearm"+side, (-.58 if running else -.14) + .09*sign*c, -.06*sign)
    elif clip == "talk":
        move("mouth", y=-.004*s*s, z=-.019*sin(2*t)**2 * (.82 + .18*c))
        rotate("head", .057*sin(2*t), .038*s, -.06*s)
        rotate("spine", .022*s, 0, .04*s)
        rotate("upper_arm.L", .14*(1-c), -.24*(1-c))
        rotate("forearm.L", .16*(1-c))
        rotate("upper_arm.R", -.09*s*s, .14*s*s)
        rotate("forearm.R", -.25*s*s)
    elif clip == "wave":
        # Élévation progressive, deux allers-retours du poignet, retour au repos.
        salute = _smooth(min(f, CLIPS[clip]-f) / 12)
        rotate("head", .045*s, (.095 if iris else -.09)*salute)
        rotate("shoulder.L", 0, -.12*salute)
        swing=sin(4*t if iris else 3*t)
        # Sous le large bord du chapeau, Malo avance légèrement le poignet.
        lift={'iris':1.32,'malo':1.06}.get(traveler,1.18)
        if traveler=='neo':
            rotate('upper_arm.L',-.15*salute,-.96*salute)
            rotate('forearm.L',-.24*salute,-(1.95+.13*swing)*salute)
            rotate('hand.L',.13*salute,(-.53+.31*swing)*salute)
        else:
            rotate("upper_arm.L", (-.29 if malo else -.19)*salute, -lift*salute)
            rotate("forearm.L", -.16*salute, -((1.51 if malo else 1.65)+.24*swing)*salute)
            rotate("hand.L", -.24*salute, (.28*swing-.46)*salute)
    else:
        # Deux respirations et un regard latéral. Les semelles restent posées.
        breath=sin(2*t+(.54 if iris else .11)*sin(t))
        if malo:
            glance=-_smooth((f-43)/14)*_smooth((99-f)/23)
        elif yara:
            glance=_smooth((f-37)/16)*_smooth((97-f)/24)
        elif iris:
            glance=-_smooth((f-53)/18)*_smooth((104-f)/16)
        else:
            glance=_smooth((f-31)/12)*_smooth((82-f)/18)
        nod=sin(t*3)*glance
        move("spine", x=.008*s, z=.016*breath)
        rotate("spine", -.022*breath, .034*s, -.032*glance)
        rotate("neck", .023*breath, -.018*s)
        rotate("head", .034*breath+.055*nod, .036*s+.055*glance, -.19*glance+.06*s)
        for side,sign in (('.L',1),('.R',-1)):
            rotate('shoulder'+side,0,-.013*breath*sign)
            rotate('upper_arm'+side, -.012*breath, .018*breath*sign)
            rotate('forearm'+side,-.04*breath)


def _actions(armature,traveler):
    scene = bpy.context.scene
    scene.render.fps, scene.render.fps_base = 24, 1
    scene.frame_start, scene.frame_end = 0, CLIPS["idle"]
    animation = armature.animation_data_create()
    for name, duration in CLIPS.items():
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        slot = action.slots.new(armature.id_type, armature.name)
        animation.action, animation.action_slot = action, slot
        for frame in range(0, duration+1, 1 if name in ("walk", "run") else 2):
            _pose(armature, name, frame, traveler)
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


def rig(objects, points, traveler):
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
    parents=PARENT.copy()
    if traveler=='neo':
        parents.update({'coat.L':'hips','coat.R':'hips'})
        for side in ('.L','.R'):
            parents['grip'+side]='hand'+side
            parents['tips'+side]='grip'+side
    if traveler=='yara':
        parents.update({'cape':'spine','compass':'spine','braid.L':'head','braid.R':'head'})
    if traveler=='malo':
        parents['feather']='head'
    for name in ("hips", *parents):
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = points[name]
        if name != "hips":
            bone.parent = data.edit_bones[parents[name]]
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in objects:
        _weights(obj, data.bones)
        obj.parent = armature
        obj.modifiers.new("Squelette", 'ARMATURE').object = armature
    _actions(armature,traveler)
    return armature
