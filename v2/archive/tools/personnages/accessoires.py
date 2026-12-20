"""Panier et gourde de la planche 10. Cotes en mm depuis le point de prise."""
from math import cos, sin, tau, pi, radians
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import ART, ROOT, WORK, Studio, linear, lumiere, select


class Objets(Studio):
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.objects=[]
        self.center=self.sole=0
        self.scale=.001
        self.scene=bpy.context.scene
        lumiere.setup(self.scene)
        lumiere.world(self.scene)
        lumiere.lighting(self.scene,'studio')

    def profil(self,nom,teinte,sections,ratio=1,n=18,detail=None):
        return self.loft(nom,nom,teinte,[(y,0,r,0,r*ratio) for y,r in sections],n,detail=detail)


def panier(s):
    # Le fond se trouve à 32 cm de la prise, également sur les comptoirs.
    s.profil('Panier','osier',[(319,126),(313,149),(302,154),(171,194),(152,197)],.85,24)
    for i in range(18):
        a=tau*i/18
        s.cord('Montant','Panier','paille',[(r*sin(a),y,.85*r*cos(a),10)
               for y,r in [(308,151),(232,181),(153,196)]],5)
    # Les brins passent alternativement devant et derrière les montants.
    for j in range(5):
        y=293-28*j
        def weave(a,x,v,d):
            r=1+(-1)**j*.047*cos(9*a)
            return x*r,v+1.6*sin(3*a),d*r
        w=163+10*j
        s.profil('Panier','miel' if j%2 else 'paille',
                 [(y-14,w-1),(y-7,w+7),(y+8,w+5),(y+14,w-4)],.85,36,weave)
    # Deux brins enroulés autour du bord et de l'anse.
    for k in (-1,1):
        for kind,n in [('Bord',84),('Anse',51)]:
            verts,faces=[],[]
            for i in range(n):
                t=i/n
                a=t*tau
                u,v=6*k*cos(a*(21 if kind=='Bord' else 11)),6*k*sin(a*(21 if kind=='Bord' else 11))
                for q in range(5):
                    b=tau*q/5
                    dx,dy=u+12*cos(b),v+12*sin(b)
                    if kind=='Bord':
                        pt=((205+dx)*sin(a),153+dy,(174+dx)*cos(a))
                    else:
                        arc=pi*i/(n-1)
                        pt=((191+dx)*cos(arc),163-(163+dx)*sin(arc),dy)
                    verts.append(s.point(*pt))
                    if i or kind=='Bord':
                        p=i*5+q
                        m=i*5+(q+1)%5
                        faces.append((p,m,(m-5)%(n*5),(p-5)%(n*5)))
            s.mesh(kind,'Panier','paille' if k==1 else 'miel',verts,faces)
    # Le torchon à carreaux couvre la part de tarte dans le récit.
    s.profil('Panier','vichy',[(103,41),(107,101),(125,158),(155,189)],.84,24,
             lambda a,x,y,d:(x,y+5*sin(6*a)*y/150,d))


def gourde(s):
    s.profil('Gourde','gres',[(130,53),(125,66),(109,74),(-45,79),(-74,77),
             (-109,70),(-137,47),(-140,36),(-166,36)])
    s.profil('Gourde','email',[(-41,79),(-78,78),(-109,71),(-134,51),(-140,38)])
    s.profil('Gourde','cuir',[(-18,77),(-22,84),(-60,85),(-65,79)])
    s.profil('Gourde','cuir',[(-130,47),(-134,51),(-145,48),(-148,37)])
    s.profil('Gourde','email',[(-152,39),(-156,47),(-176,47),(-181,41)])
    s.profil('Gourde','liege',[(-178,32),(-215,36),(-222,32)])
    s.cord('Dragonne','Gourde','cuir',[(67,-53,43,9,13),(89,5,39,9,13),(111,64,32,9,13),
            (138,70,19,9,13),(143,52,7,9,13),(104,-9,4,9,13),(78,-35,6,9,13)],7)
    s.cord('Rivet','Gourde','metal',[(70,-49,55,7),(73,-36,53,7)],7)


def bake(s):
    image=bpy.data.images.new('Objets • atlas',512,512,alpha=False)
    colors={'osier':'985632','paille':'e7ab65','miel':'cd8448','gres':'bb754a',
            'email':'ead0a1','cuir':'985236','liege':'b8774b','metal':'d1b798','vichy':'fff2d6'}
    for key,color in colors.items():
        mat=bpy.data.materials.new(key)
        mat.use_nodes=True
        nodes,links=mat.node_tree.nodes,mat.node_tree.links
        nodes.clear()
        uv=nodes.new('ShaderNodeTexCoord').outputs['Object']
        grain=nodes.new('ShaderNodeMixRGB')
        grain.blend_type='MULTIPLY'
        grain.inputs[1].default_value=(*linear(color),1)
        if key=='vichy':
            check=nodes.new('ShaderNodeTexChecker')
            check.inputs[1].default_value=(*linear('ca4941'),1)
            check.inputs[2].default_value=(*linear('ffe7bc'),1)
            check.inputs['Scale'].default_value=23
            links.new(uv,check.inputs[0])
            links.new(check.outputs[0],grain.inputs[1])
        if key in ('osier','paille','miel','cuir','vichy'):
            texture={'cuir':'cuir','vichy':'tissu-lin'}.get(key,'osier')
            photo=nodes.new('ShaderNodeTexImage')
            photo.image=bpy.data.images.load(str(ART/'textures'/(texture+'.jpg')),check_existing=True)
            photo.projection='BOX'
            photo.projection_blend=.28
            mapping=nodes.new('ShaderNodeMapping')
            mapping.inputs['Scale'].default_value=(1/.3,)*3
            links.new(uv,mapping.inputs[0])
            links.new(mapping.outputs[0],photo.inputs[0])
            links.new(photo.outputs[0],grain.inputs[2])
            grain.inputs[0].default_value=.38
        else:
            grain.inputs[0].default_value=0
        ao=nodes.new('ShaderNodeAmbientOcclusion')
        ao.inputs['Distance'].default_value=.03
        ao.samples=12
        links.new(grain.outputs[0],ao.inputs['Color'])
        emit=nodes.new('ShaderNodeEmission')
        links.new(ao.outputs['Color'],emit.inputs['Color'])
        links.new(emit.outputs[0],nodes.new('ShaderNodeOutputMaterial').inputs[0])
        target=nodes.new('ShaderNodeTexImage')
        target.image=image
        nodes.active=target
        for o in s.objects:
            if o['tissu']==key:
                o.data.materials.append(mat)
    objects=[]
    groups={name:[o for o in s.objects if o['os']==name] for name in ('Panier','Gourde')}
    for name,parts in groups.items():
        select(parts)
        bpy.ops.object.join()
        obj=bpy.context.object
        obj.name=name
        objects.append(obj)
    objects[1].location=(.42,0,-.19)
    select(objects)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(72),island_margin=.003,margin_method='FRACTION')
    bpy.ops.object.mode_set(mode='OBJECT')
    s.scene.cycles.samples=4
    bpy.ops.object.bake(type='EMIT',margin=3,margin_type='EXTEND',use_clear=True)
    image.pack()
    mat=bpy.data.materials.new('Osier et grès')
    mat.use_nodes=True
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image=image
    tex.location=(-360,260)
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.62
    mat.node_tree.links.new(tex.outputs[0],bsdf.inputs['Base Color'])
    for obj in objects:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    return objects


if __name__=='__main__':
    s=Objets()
    panier(s)
    gourde(s)
    objects=bake(s)
    WORK.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'accessoires.blend'),compress=True)
    objects[1].location=(0,0,0)
    select(objects)
    dest=ROOT/'public'/'modeles'
    dest.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(dest/'accessoires.glb'),export_format='GLB',use_selection=True,
                              export_image_format='WEBP',export_animations=False,export_yup=True)
