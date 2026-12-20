"""Travail haute définition en coordonnées de planche, avant le rig de jeu."""
from math import cos, exp, sin, tau
import bpy
from mathutils.bvhtree import BVHTree
from commun import Studio, WORK, select


def bell(x):
    return exp(-x*x)


def relief(name, fabric, x, y, d):
    """Profondeur en pixels et teinte des creux sur le modèle de travail."""
    if fabric=='cheveux':
        # Les boucles se prolongent sur toute la tête. Une deuxième échelle
        # de sillons ramène le grain sans découper la silhouette des tempes.
        a=x*.224+1.6*sin(.08*y+.11*d)
        b=y*.235+.97*sin(.14*d-.12*x)
        c=d*.226+.67*cos(.09*y-.1*x)
        tuft=sin(a)*cos(b)+sin(b)*cos(c)+sin(c)*cos(a)
        groove=bell((tuft+.69)*2.5)
        return 2.45*tuft-1.6*groove, 1.32+.54*tuft-.56*groove
    if name.startswith('Oreille'):
        hollow=bell((x-112)/14)*bell((y-335)/20)*min(1,max(0,d/10))
        return -9*hollow,1-.49*hollow
    if name.startswith('Caban'):
        shoulder=y-505+.14*x
        seam=bell(shoulder/3)+bell((y-709)/3)
        fold=sin(.108*x+.011*y)*bell((y-685)/99)
        stitch=(bell((shoulder-4)/2)+bell((y-706)/2.3))*max(0,sin(.61*x))
        placket=bell((x-(21+.08*(y-565)))/4) if d>58 else 0
        return 2.7*fold-2*seam,1+.08*fold-.32*seam+.76*stitch-.26*placket
    if name.startswith('Manche'):
        crease=cos(.26*(y+.17*x)-.041*d)*bell((y-545)/26)
        return 2.2*crease,1+.085*crease
    if name.startswith(('Tour de cou','Col haut')):
        crease=sin(.33*y+.074*x+.056*d)
        return 1.3*crease,1+.09*crease
    if name.startswith('Jambe'):
        crease=cos(.23*(y-.21*x)+.07*d)*bell((y-801)/32)
        return 2.6*crease,1+.13*crease
    if name.startswith('Besace'):
        return 1.6*sin(y*.086+x*.17),1-.26*bell((y-705)/4)
    return 0,1


def transfer(low, high):
    tree=BVHTree.FromPolygons([v.co for v in high.vertices],[f.vertices[:] for f in high.polygons])
    normals=[]
    for v in low.vertices:
        _,normal,_,_=tree.find_nearest(v.co)
        # Ne pas prendre la normale du revers opposé d'une couture très fine.
        if normal is None or v.normal.dot(normal)<.42:
            normals.append(tuple(v.normal))
        else:
            normals.append(tuple(v.normal.lerp(normal,.62).normalized()))
    low.normals_split_custom_set_from_vertices(normals)


class Atelier(Studio):
    def pigment(self,node,links,color):
        tint=node('Attribute',100,-355)
        tint.attribute_name='Patine'
        dye=node('MixRGB',300,-250)
        dye.blend_type='MULTIPLY'
        dye.inputs[0].default_value=1
        links.new(color,dye.inputs[1])
        links.new(tint.outputs['Fac'],dye.inputs[2])
        return dye.outputs[0]

    def baking_copy(self):
        # Conserver les îlots et les coordonnées de la photo pendant la
        # subdivision. L'atlas résultant se pose directement sur le modèle léger.
        pieces=[]
        for low in self.objects:
            obj=low.copy()
            obj.data=low.data.copy()
            self.scene.collection.objects.link(obj)
            pieces.append(obj)
            name,fabric=low.name,low['tissu']
            if fabric in ('cheveux','manteau','pantalon','echarpe','besace') or name.startswith('Oreille'):
                select([obj])
                sub=obj.modifiers.new('Forme détaillée','SUBSURF')
                sub.uv_smooth='NONE'
                sub.levels=3 if name.startswith(('Boucles','Caban','Oreille')) else 2
                bpy.ops.object.modifier_apply(modifier=sub.name)
            mesh=obj.data
            tone=mesh.attributes.new('Patine','FLOAT','POINT')
            normals=[v.normal.copy() for v in mesh.vertices]
            for v,n in zip(mesh.vertices,normals):
                x,y=self.pixel(v.co)
                delta,shade=relief(name,fabric,abs(x-self.center),y,-v.co.y/self.scale)
                v.co+=n*(delta*self.scale)
                tone.data[v.index].value=shade
            mesh.update()
            if len(mesh.vertices)>len(low.data.vertices):
                transfer(low.data,mesh)
        print('DÉTAIL',sum(len(f.vertices)-2 for p in pieces for f in p.data.polygons),'triangles')
        select(pieces)
        for obj in self.objects:
            obj.hide_render=True
            obj.hide_set(True)
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(self.name+'-relief.blend')),compress=True,copy=True)
        for obj in self.objects:
            obj.hide_render=False
            obj.hide_set(False)
        # Éloigner les mains du manteau pour ne pas y figer leur ombre.
        for obj in pieces:
            if obj['os'].startswith(('hand','forearm','upper_arm','grip','tips')):
                obj.location.x+=2
        bpy.ops.object.join()
        return bpy.context.object

    def surface(self,obj,mat):
        # Même image, réponses différentes à la lumière du panorama Blender.
        layer,rough,metal={
            'laiton':('Laiton',.29,.70),
            'verre':('Verres',.16,.22),
            'peau':('Peau',.58,0),
            'cuir':('Cuir',.48,0),
            'manchette':('Cuir',.48,0),
            'semelle':('Cuir',.48,0),
            'besace':('Cuir',.48,0)
        }.get(obj['tissu'],('Textile',.84,0))
        key=self.name+' • '+layer
        if key not in self.materials:
            surface=mat.copy()
            surface.name=key
            bsdf=surface.node_tree.nodes.get('Principled BSDF')
            bsdf.inputs['Roughness'].default_value=rough
            bsdf.inputs['Metallic'].default_value=metal
            self.materials[key]=surface
        return self.materials[key]
