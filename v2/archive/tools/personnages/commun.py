"""Volumes en coordonnées de planche, projection et cuisson dans Blender 4.5."""
from math import cos, sin, tau, radians, copysign
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'Desgin'
WORK = ART / 'glb-bruts'
sys.path.insert(0, str(ROOT / 'tools'))
import lumiere


def select(items):
    bpy.ops.object.select_all(action='DESELECT')
    for item in items:
        item.select_set(True)
    bpy.context.view_layer.objects.active = items[0]


def linear(rgb):
    return tuple(((int(rgb[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0, 2, 4))


def curls(node,links,photo,uv,base):
    """Prolonger le grain des mèches du front sur les côtés et la nuque."""
    w,h=photo.image.size
    noise=node('TexNoise',-1540,-440)
    noise.inputs['Scale'].default_value=14
    sep=node('SeparateXYZ',-1540,-180)
    links.new(uv,sep.inputs[0])
    coords=node('CombineXYZ',-630,-350)
    def math(op,source,b,x,y):
        n=node('Math',x,y)
        n.operation=op
        links.new(source,n.inputs[0])
        if isinstance(b,float):
            n.inputs[1].default_value=b
        else:
            links.new(b,n.inputs[1])
        return n.outputs[0]
    # Rester dans la masse des boucles, à distance du fond et des lunettes.
    for i,origin,period,size in [(0,204,67,w),(1,h-175,24,h)]:
        y=-190-290*i
        wiggle=math('MULTIPLY',noise.outputs['Fac'],21/size,-1330,y)
        offset=math('ADD',sep.outputs[i],wiggle,-1160,y)
        folded=math('PINGPONG',offset,period/size,-990,y)
        sample=math('ADD',folded,origin/size,-820,y)
        links.new(sample,coords.inputs[i])
    tuft=node('TexImage',-410,-370)
    tuft.image=photo.image
    links.new(coords.outputs[0],tuft.inputs[0])
    blend=node('MixRGB',-130,-350)
    blend.inputs[0].default_value=.79
    links.new(base,blend.inputs[1])
    links.new(tuft.outputs[0],blend.inputs[2])
    return blend.outputs[0]


def paired_eyes(node,links,photo,uv):
    """Reprojeter l'œil proche sur l'œil fuyant avec le même axe de regard.

    Seul l'intérieur de l'orbite change. La paupière et le sourcil gardent
    leur angle. Conserver la direction de la lumière dans les deux reflets.
    """
    w,h=photo.image.size
    def vector(op,source,values,x,y):
        v=node('VectorMath',x,y)
        v.operation=op
        links.new(source,v.inputs[0])
        v.inputs[1].default_value=values
        return v.outputs[0]

    offset=vector('SUBTRACT',uv,(205/w,1-312/h,0),-1120,1410)
    local=vector('MULTIPLY',offset,(w/16,h/14,0),-900,1410)
    radius=node('VectorMath',-680,1410)
    radius.operation='LENGTH'
    links.new(local,radius.inputs[0])
    fade=node('MapRange',-460,1410)
    links.new(radius.outputs['Value'],fade.inputs[0])
    fade.inputs['From Min'].default_value=.92
    fade.inputs['From Max'].default_value=1.16
    fade.inputs['To Min'].default_value=1
    fade.inputs['To Max'].default_value=0
    flip=vector('MULTIPLY',offset,(-1,1,1),-900,1050)
    sample=vector('ADD',flip,(205/w,1-312/h,0),-680,1050)
    eye=node('TexImage',-450,1060)
    eye.image=photo.image
    links.new(sample,eye.inputs[0])
    split=node('SeparateXYZ',-680,1670)
    links.new(node('NewGeometry',-900,1670).outputs['Position'],split.inputs[0])
    side=node('Math',-460,1670)
    side.operation='GREATER_THAN'
    side.inputs[1].default_value=0
    links.new(split.outputs[0],side.inputs[0])
    iris=node('Math',-180,1460)
    iris.operation='MULTIPLY'
    links.new(side.outputs[0],iris.inputs[0])
    links.new(fade.outputs[0],iris.inputs[1])
    color=node('MixRGB',100,1220)
    links.new(iris.outputs[0],color.inputs[0])
    links.new(photo.outputs[0],color.inputs[1])
    links.new(eye.outputs[0],color.inputs[2])
    return color.outputs[0]


def hand_in_pocket(s,side,scale,depth,at,half):
    """Aligner la main articulée et l'ouverture avec le repère du poignet."""
    mx,my=at(0,0)
    k=1 if side=='.L' else -1
    def turn(a,x,y,d):
        return *at(y,x),d
    hand='hand'+side
    s.loft('Paume',hand,'peau',[
        (-40,0,21*scale,depth-14,21),(-20,0,24*scale,depth-6,23),
        (-4,0,24*scale,depth-5,21),(6,-1,22*scale,depth-9,17),(14,-3,14*scale,depth-12,9)
    ],12,detail=turn)
    s.cord('Pouce',hand,'peau',[(*at(t,u*scale),depth+z,7*scale) for t,u,z in
        [(-15,-12,-6),(-6,-19,-3),(3,-20,-2),(10,-16,-4)]],7)
    for u,end in [(-14,25),(-4,30),(6,28),(16,22)]:
        s.loft('Doigt',hand,'peau',[(2,u*scale,6.2*scale,depth-10,11),
            (12,(u-2)*scale,5.7*scale,depth-14,10),(end-5,(u-5)*scale,5*scale,depth-20,8),
            (end,(u-7)*scale,3*scale,depth-24,4)],6,detail=turn)
    # Tissu devant les doigts. L'ouverture se prolonge sur le côté.
    def rim(u):
        return depth+25-12*(u/half)**4
    rows=[(-2,1,0),(3,1,0),(24,.99,-2),(48,.92,-5),(60,.71,-10),(65,.45,-15)]
    verts,faces=[],[]
    cols=11
    for j,(t,width,z) in enumerate(rows):
        for i in range(cols):
            u=half*(i/5-1)
            x,y=at(0,u)
            q=max(0,t/65)
            verts.append(s.point(mx+(x-mx)*width-k*11*q,my+(y-my)*(1-q)+t,rim(u)+z))
            if i and j:
                p=j*cols+i
                faces.append((p-cols-1,p-1,p,p-cols))
    border=list(range(cols))+list(range(cols*2-1,len(verts),cols))
    border+=list(range(len(verts)-2,len(verts)-cols-1,-1))+list(range(len(verts)-2*cols,0,-cols))
    n=len(verts)
    for i,index in enumerate(border):
        x,y=s.pixel(verts[index])
        verts.append(s.point(x-k*5,y,36))
        nxt=(i+1)%len(border)
        faces.append((index,n+i,n+nxt,border[nxt]))
    faces.append(list(reversed(range(n,len(verts)))))
    pocket=s.mesh('Poche biais','spine+hips','revers',verts,faces)
    pocket['cuisse']='thigh'+side
    rim_mesh=s.cord('Bord • poche','spine+hips','revers',[
        (*at(0,u),rim(u),3.7,3) for u in [half*(i/5-1) for i in range(cols)]],5)
    rim_mesh['cuisse']='thigh'+side


class Studio:
    """x à droite, y vers le bas de la planche, profondeur vers l'objectif."""
    def __init__(self, name, center, top, sole, height):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name, self.center, self.sole = name, center, sole
        self.scale = height/(sole-top)
        WORK.mkdir(parents=True, exist_ok=True)
        self.photo = self.reference()
        w,h = self.photo.size
        self.size = w,h
        self.objects = []
        self.materials = {}
        scene = self.scene = bpy.context.scene
        lumiere.setup(scene)
        lumiere.world(scene)
        lumiere.lighting(scene,'studio')
        scene.render.fps = 24
        scene.render.resolution_x, scene.render.resolution_y = w,h
        scene.render.film_transparent = True
        cam = scene.camera = lumiere.attach(scene, bpy.data.cameras.new("Découpe de face"),
                                             self.point(w/2,h/2,1600))
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = h*self.scale
        cam.rotation_euler = (tau/4,0,0)
        cam.data.show_background_images = True
        bg = cam.data.background_images.new()
        bg.image = self.photo
        bg.alpha = .65
        self.camera = cam
        self.top = top
        self.face_origin = (113,416)

    def reference(self):
        return bpy.data.images.load(str(ART / 'decoupes' / (self.name+'-face.png')))

    def point(self,x,y,d=0):
        return Vector(((x-self.center)*self.scale,-d*self.scale,(self.sole-y)*self.scale))

    def pixel(self,v):
        return v.x/self.scale+self.center,self.sole-v.z/self.scale

    def mesh(self, name, bone, material, vertices, faces, smooth=0):
        data = bpy.data.meshes.new(name)
        data.from_pydata(vertices,[],faces)
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        obj = bpy.data.objects.new(name, data)
        self.scene.collection.objects.link(obj)
        if smooth:
            select([obj])
            mod = obj.modifiers.new('Lissage des volumes','SUBSURF')
            mod.levels = smooth
            bpy.ops.object.modifier_apply(modifier=mod.name)
        for f in obj.data.polygons:
            f.use_smooth = True
        obj['os'], *other = bone.split('+')
        if other:
            obj['os2'] = other[0]
        obj['tissu'] = material
        self.objects.append(obj)
        return obj

    def loft(self,name,bone,material,sections,n=12,power=1,smooth=0,detail=None,angles=None):
        """Sections (ligne, centre, demi-largeur, profondeur, demi-épaisseur)."""
        verts, faces = [],[]
        def curve(t):
            return copysign(abs(t)**power,t)
        for j,(y,x,w,d,r) in enumerate(sections):
            for i in range(n):
                a = angles[i] if angles else tau*i/n
                pos = (x+w*curve(sin(a)),y,d+r*curve(cos(a)))
                verts.append(self.point(*(detail(a,*pos) if detail else pos)))
                if j:
                    p,q = (j-1)*n+i,(j-1)*n+(i+1)%n
                    faces.append((p,p+n,q+n,q))
        faces += [list(range(n)), list(range(len(verts)-1,len(verts)-n-1,-1))]
        return self.mesh(name,bone,material,verts,faces,smooth)

    def cord(self,name,bone,material,path,n=8,loop=False):
        """Balayer une section ronde ou ovale le long d'une couture ou d'un bord."""
        verts,faces = [],[]
        points = [self.point(*p[:3]) for p in path]
        axis = Vector((0,-1,0))
        for j,point in enumerate(points):
            prev = points[j-1] if j or loop else point
            after = points[(j+1)%len(points)] if loop or j+1<len(points) else point
            tangent = (after-prev).normalized()
            u = tangent.cross(axis).normalized()
            v = u.cross(tangent)
            for i in range(n):
                a = tau*i/n
                verts.append(point+self.scale*(u*cos(a)*path[j][3]+v*sin(a)*path[j][-1]))
                if j or loop:
                    p,q = j*n+i,j*n+(i+1)%n
                    faces.append((p,q,(q-n)% (len(points)*n),(p-n)% (len(points)*n)))
        if not loop:
            faces += [list(range(n)),list(range(len(verts)-1,len(verts)-n-1,-1))]
        return self.mesh(name,bone,material,verts,faces)

    def simplify(self):
        # Conserver les lignes d'expression pour l'animation de la bouche.
        for obj in self.objects:
            if obj.name=='Visage' or obj.get('taux')==1 or len(obj.data.vertices)<24 or obj['tissu'] in (
                'poche','manchette','echarpe','laiton','verre'):
                continue
            select([obj])
            mod=obj.modifiers.new('Allègement avant dépliage','DECIMATE')
            default=.59 if obj.name.startswith(('Oreille','Pan du caban')) else .82
            mod.ratio=obj.get('taux',default)
            bpy.ops.object.modifier_apply(modifier=mod.name)

    def render(self, label, samples=8):
        scene = self.scene
        scene.render.filepath = str(WORK / (self.name+'-'+label+'.png'))
        scene.render.image_settings.file_format = 'PNG'
        scene.render.image_settings.color_mode = 'RGBA'
        scene.cycles.samples = samples
        scene.cycles.use_denoising = samples>1
        bpy.ops.render.render(write_still=True)
        return scene.render.filepath

    def foreground(self,y,r,g,b):
        return y<self.sole and ((r<.8 or g<.65 or b<.53) if y<941 else g<.38)

    def silhouette(self):
        image = bpy.data.images.load(self.render('masque',1))
        pix = image.pixels[:]
        original = self.photo.pixels[:]
        w,h = self.size
        union = overlap = 0
        bounds = {}
        for j in range(h):
            y = h-1-j
            for x in range(w):
                i = 4*(j*w+x)
                r,g,b = original[i:i+3]
                # Fond crème de la découpe, sans l'ombre sous les semelles.
                # Avec un PNG 8 bits, Image.pixels expose ici les octets sRGB
                # normalisés. Au ras du sol, isoler le cuir sombre des ombres.
                ref = self.foreground(y,r,g,b)
                if ref:
                    bounds.setdefault(y,[x,x])[1] = x
                rendered = pix[i+3]>.5
                union += ref or rendered
                overlap += ref and rendered
        bpy.data.images.remove(image)
        score = overlap/union
        self.scene['IoU'] = score
        print("SILHOUETTE", self.name, self.size, min(bounds), max(bounds),
              "IoU",round(score,5), "triangles",sum(len(p.vertices)-2 for o in self.objects for p in o.data.polygons))
        if score < .9:
            raise ValueError(f"Silhouette trop éloignée du modèle ({score:.3f}), export annulé")
        return score


    def weights(self,obj,vert,x,y,factor):
        pos=vert.co
        # Les mains cachées dans les poches au repos sortent pour le salut.
        protected=(obj.name=='Visage' and pos.y<-.075 and 156<x<326 and 251<y<381
                   or obj['tissu']=='verre' and vert.normal.y<-.35)
        hidden=obj['tissu'] in ('semelle','poche','manchette') or obj['os'].startswith('hand.')
        if obj['tissu']=='manteau' and y>550 and (x<185 or x>313):
            factor*=max(0,1-(y-550)/40)
        if obj.name.startswith(('Pantalon','Ceinture','Patte de manche')):
            hidden=True
        if obj.name.startswith('Bottine'):
            factor*=max(0,min(1,(-vert.normal.y-.24)*2.1))
        if obj.name.startswith('Jambe'):
            factor*=max(0,min(1,(y-702)/53))
        if obj.name.startswith('Oreille'):
            factor*=max(0,min(1,(-pos.y-.004)/.041))
        if obj.name.startswith('Pan du caban') and y>608:
            # Les deux pans s'écartent sur le pantalon. Ne jamais
            # peindre la toile bleue sur le bord orange qui se soulève.
            factor*=max(0,min(1,(abs(x-261)-38)/14))
        return (0 if hidden else factor),float(protected)

    def projection(self):
        """Écarter les faces cachées pour éviter une seconde paire d'yeux dans la nuque."""
        points,faces=[],[]
        for obj in self.objects:
            start=len(points)
            faces.extend([[i+start for i in f.vertices] for f in obj.data.polygons])
            points.extend(v.co.copy() for v in obj.data.vertices)
        tree=BVHTree.FromPolygons(points,faces)
        w,h=self.size
        for obj in self.objects:
            data=obj.data
            uv=data.uv_layers.new(name='Photo')
            strength=data.attributes.new('Projection','FLOAT','POINT')
            inside=data.attributes.new('Portrait','FLOAT','POINT')
            for vert in data.vertices:
                pos=vert.co
                origin=Vector((pos.x,-2,pos.z))
                front=tree.ray_cast(origin,(0,1,0))[0]
                depth=(pos.y-front.y)/self.scale if front else 0
                factor=max(0,min(1,1.42-depth/27,.2-3.1*vert.normal.y))
                amount,keep=self.weights(obj,vert,*self.pixel(pos),factor)
                strength.data[vert.index].value=amount
                inside.data[vert.index].value=keep
            for loop in data.loops:
                x,y=self.pixel(data.vertices[loop.vertex_index].co)
                uv.data[loop.index].uv=(x/w,1-y/h)
            data.uv_layers.new(name='Atlas')
            data.uv_layers.active_index=1
            data.uv_layers[1].active_render=True

    def cloth(self, fabrics, target):
        for name,mat in self.materials.items():
            color,grain,step=fabrics[name]
            mat.use_nodes=True
            nodes,links=mat.node_tree.nodes,mat.node_tree.links
            nodes.clear()
            def node(kind,x,y):
                n=nodes.new("ShaderNode"+kind)
                n.location=x,y
                return n
            base=node('MixRGB',-350,60)
            base.blend_type='MULTIPLY'
            base.inputs[0].default_value=.56 if grain else 0
            base.inputs[1].default_value=(*linear(color),1)
            if grain:
                tex=node('TexImage',-700,40)
                tex.image=bpy.data.images.load(str(ART/'textures'/(grain+'.jpg')),check_existing=True)
                tex.projection='BOX'
                tex.projection_blend=.2
                mapping=node('Mapping',-920,40)
                mapping.inputs['Scale'].default_value=(1/step,)*3
                links.new(node('TexCoord',-1120,40).outputs['Object'],mapping.inputs[0])
                links.new(mapping.outputs[0],tex.inputs[0])
                links.new(tex.outputs[0],base.inputs[2])
            photo=node('TexImage',-910,480)
            photo.image=self.photo
            photo.extension='EXTEND'
            uv=node('UVMap',-1120,480)
            uv.uv_map="Photo"
            links.new(uv.outputs[0],photo.inputs[0])
            mask=node('MapRange',-520,440)
            mask.inputs['From Min'].default_value=.16 if name=='pantalon' else .31
            mask.inputs['From Max'].default_value=.29 if name=='pantalon' else .54
            mask.inputs['To Min'].default_value=1
            mask.inputs['To Max'].default_value=0
            links.new(photo.outputs[0],mask.inputs[0])
            alpha=node('Math',-270,450)
            alpha.operation='MULTIPLY'
            opacity=node('Attribute',-525,730)
            opacity.attribute_name="Projection"
            links.new(opacity.outputs["Fac"],alpha.inputs[0])
            links.new(mask.outputs[0],alpha.inputs[1])
            dye=node('MixRGB',0,270)
            # Les reflets et le blanc des yeux ne sont pas du fond crème.
            portrait=node('Attribute',-525,940)
            portrait.attribute_name='Portrait'
            keep=node('Math',-100,490)
            keep.operation='MAXIMUM'
            links.new(alpha.outputs[0],keep.inputs[0])
            links.new(portrait.outputs['Fac'],keep.inputs[1])
            links.new(keep.outputs[0],dye.inputs[0])
            fabric=base.outputs[0]
            if name=='cheveux' and self.name=='neo':
                fabric=curls(node,links,photo,uv.outputs[0],fabric)
            if name=='cheveux' and self.name=='iris':
                # La même courbe commande le relief et la teinte des mèches.
                wave=node('Attribute',-650,-342)
                wave.attribute_name='Cuivre'
                copper=node('MixRGB',-360,-332)
                copper.inputs[1].default_value=(.68,.54,.5,1)
                copper.inputs[2].default_value=(1.32,1.49,1.47,1)
                links.new(wave.outputs['Fac'],copper.inputs[0])
                tint=node('MixRGB',-130,-350)
                tint.blend_type='MULTIPLY'
                tint.inputs[0].default_value=.84
                links.new(fabric,tint.inputs[1])
                links.new(copper.outputs[0],tint.inputs[2])
                fabric=tint.outputs[0]
            links.new(fabric,dye.inputs[1])
            # Compenser la lumière déjà dessinée dans les demi-teintes.
            pigment=node('Gamma',-290,750)
            pigment.inputs[1].default_value=.83 if name=='peau' else .94
            sample=photo.outputs[0]
            if name=='peau' and self.name=='neo':
                sample=paired_eyes(node,links,photo,uv.outputs[0])
            links.new(sample,pigment.inputs[0])
            links.new(pigment.outputs[0],dye.inputs[2])
            # Une occlusion très courte souligne les coutures et les plis.
            # Le soleil, le contre-jour et les ombres portées restent dynamiques.
            ao=node('AmbientOcclusion',0,-70)
            ao.only_local=True
            ao.samples=12
            ao.inputs['Distance'].default_value=.046
            relief=node('MixRGB',230,150)
            relief.blend_type='MULTIPLY'
            relief.inputs[0].default_value=.26 if name in ('peau','verre') else .58
            links.new(self.pigment(node,links,dye.outputs[0]),relief.inputs[1])
            links.new(ao.outputs['AO'],relief.inputs[2])
            emission=node('Emission',220,270)
            links.new(relief.outputs[0],emission.inputs[0])
            links.new(emission.outputs[0],node('OutputMaterial',440,270).inputs[0])
            atlas=node("TexImage",220,0)
            atlas.image=target
            nodes.active=atlas

    def pigment(self,node,links,color):
        return color

    def baking_copy(self):
        bpy.ops.object.duplicate()
        bpy.ops.object.join()
        return bpy.context.object

    def surface(self,obj,mat):
        return mat

    def bake(self, fabrics):
        self.projection()
        atlas=bpy.data.images.new(self.name+' • couleurs',1024,1024,alpha=False)
        self.cloth(fabrics,atlas)
        select(self.objects)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=radians(69),island_margin=.0027,margin_method='FRACTION')
        bpy.ops.object.mode_set(mode='OBJECT')
        # Réserver 320 px au visage dans l'atlas. La joue se prolonge sur le
        # profil avec le dépliage ordinaire des surfaces non visibles.
        for obj in self.objects:
            mesh=obj.data
            uv=mesh.uv_layers['Atlas']
            cadre=obj.get('cadre')
            for face in mesh.polygons:
                front=obj.name=='Visage' and face.normal.y<-.31
                for index in face.loop_indices:
                    p=uv.data[index].uv
                    if front:
                        x,y=self.pixel(mesh.vertices[mesh.loops[index].vertex_index].co)
                        p.x=.69+(x-self.face_origin[0])/750
                        p.y=.56+(self.face_origin[1]-y)/750
                    elif cadre and face.normal.y<-.32:
                        # Fenêtre réservée sous le visage dans le tiers droit.
                        sx,sy,tx,ty,scale=cadre
                        x,y=self.pixel(mesh.vertices[mesh.loops[index].vertex_index].co)
                        p.x=(tx+(x-sx)*scale)/1024
                        p.y=1-(ty+(y-sy)*scale)/1024
                    else:
                        p.x=.005+.67*p.x
                        p.y=.005+.99*p.y
        # Cuire une copie fusionnée pour ne lancer Cycles qu'une seule fois.
        temp=self.baking_copy()
        self.scene.cycles.samples=4
        bpy.ops.object.bake(type='EMIT',margin=5,margin_type='EXTEND',use_clear=True,uv_layer='Atlas')
        bpy.data.objects.remove(temp,do_unlink=True)
        atlas.filepath_raw=str(WORK/(self.name+'-1024.png'))
        atlas.file_format='PNG'
        atlas.save()
        atlas.pack()
        mat=bpy.data.materials.new(self.name+' • atlas')
        mat.use_nodes=True
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.83
        image=mat.node_tree.nodes.new('ShaderNodeTexImage')
        image.image=atlas
        image.location=(-400,300)
        mat.node_tree.links.new(image.outputs[0],shader.inputs['Base Color'])
        for obj in self.objects:
            obj.data.materials.clear()
            obj.data.materials.append(self.surface(obj,mat))
            obj.data.uv_layers.remove(obj.data.uv_layers['Photo'])
            obj.data.attributes.remove(obj.data.attributes['Projection'])
            obj.data.attributes.remove(obj.data.attributes['Portrait'])
            if 'Cuivre' in obj.data.attributes:
                obj.data.attributes.remove(obj.data.attributes['Cuivre'])
        self.photo.pack()
        select(self.objects)
        self.render('couleurs')
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(self.name+'-couleurs.blend')),compress=True)


    def export(self,points):
        from animation import rig
        arm=rig(self.objects,points,self.name)
        arm.show_in_front=True
        arm.data.display_type='STICK'
        select([arm])
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.region_3d.view_perspective='CAMERA'
                view.shading.color_type='TEXTURE'
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(self.name+'.blend')),compress=True)
        # Garder les pièces modifiables dans Blender. Fusion seulement pour le jeu.
        select(self.objects)
        bpy.ops.object.join()
        body=bpy.context.object
        body.name=self.name
        arm.rotation_euler.z=tau/2
        bpy.context.view_layer.update()
        select([body,arm])
        bpy.ops.export_scene.gltf(
            filepath=str(WORK/(self.name+'.glb')),export_format='GLB',use_selection=True,
            export_yup=True,export_animations=True,export_animation_mode='ACTIONS',
            export_anim_single_armature=False,export_force_sampling=True,export_frame_range=False,
            export_skins=True,export_lights=False,export_cameras=False)
        self.render('dos',5)
        arm.rotation_euler.z=-.85
        self.render('profil',5)
