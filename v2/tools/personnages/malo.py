"""Malo, planche 01. Coordonnées de malo-face.png prolongées de 29 px à droite."""
from math import asin, atan2, cos, exp, pi, sin, tau
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import ART, Studio, WORK, hand_in_pocket, linear

FABRICS={
    'peau':('d9a071',None,1), 'cheveux':('30202a','fourrure',.16),
    'meche':('49322e','fourrure',.13), 'feutre':('593636','laine-feutree',.24),
    'dessous':('513027','laine-feutree',.22), 'ruban':('392022','tissu-lin',.24),
    'plume':('a5603f','fourrure',.1), 'hampe':('e4ac78','tissu-lin',.1),
    'manteau':('31538a','laine-feutree',.35), 'revers':('355573','laine-feutree',.32),
    'lin':('f4d6ae','tissu-lin',.31), 'echarpe':('d84427','laine-feutree',.24),
    'frange':('c12922','laine-feutree',.18), 'pantalon':('40434b','tissu-lin',.28),
    'ourlet':('837169','tissu-lin',.25), 'cuir':('5e3226','cuir',.33),
    'lacets':('814733','cuir',.24), 'semelle':('36201c','cuir',.38),
    'besace':('8e4721','cuir',.3), 'rabat':('82392c','cuir',.25),
    'laiton':('dfa758',None,1), 'verre':('202332',None,1)
}


class Malo(Studio):
    def __init__(self):
        super().__init__('malo',225,80,965,1.94)
        self.face_origin=(116,385)

    def reference(self):
        # La pointe droite du feutre dépasse le cadre d'origine. Le sac de
        # Yara entre à gauche sous la taille. Prélever le fond juste à côté.
        crop=super().reference()
        plate=bpy.data.images.load(str(ART/'concepts'/'01-voyageurs.jpg'))
        w,h=crop.size
        width,height=plate.size
        a,b=crop.pixels[:],plate.pixels[:]
        full=bpy.data.images.new('Malo • planche 01',470,h,alpha=False)
        pixels=[]
        for j in range(h):
            y=h-1-j
            i=4*((height-1-69-y)*width+1361)
            row=4*j*w
            left=49 if 340<y<810 else 31
            if left==49:
                # La bande libre entre les personnages est parfois plus
                # étroite que la marge. Ne dupliquer ni manche ni bottine.
                pixels.extend(b[i+4*51:i+4*75])
                pixels.extend(b[i+4*51:i+4*76])
            else:
                pixels.extend(b[i:i+4*left])
            pixels.extend(a[row+4*left:row+4*w])
            pixels.extend(b[i+4*w:i+4*470])
        full.pixels[:]=pixels
        full.update()
        full.filepath_raw=str(WORK/'malo-planche.png')
        full.file_format='PNG'
        full.save()
        bpy.data.images.remove(plate)
        return full

    def foreground(self,y,r,g,b):
        return y<self.sole and ((r<.79 or g<.72 or b<.67) if y<942 else g<.38)

    def projection(self):
        super().projection()
        # Reporter le grain de la frange sur les mèches de la nuque. Sous
        # le bras, la couture du pan gauche se prolonge derrière la besace.
        w,h=self.size
        for obj in self.objects:
            if not obj.name.startswith(('Dos • ondulations','Dos • pointe','Pan •','Visage','Plume')):
                continue
            mesh=obj.data
            uv=mesh.uv_layers['Photo']
            if not obj.name.startswith(('Visage','Plume')):
                for item in mesh.attributes['Portrait'].data:
                    item.value=.68 if obj.name.startswith('Dos') else 1
            for loop in mesh.loops:
                v=mesh.vertices[loop.vertex_index].co
                x,y=self.pixel(v)
                if obj.name=='Visage':
                    # Les bords de la mâchoire ne doivent pas prélever les
                    # cheveux ni le fond crème au-delà de la ligne du menton.
                    if y>290:
                        drop=max(0,y-307)
                        x=max(165+.010*drop**2,min(299-.015*drop**2,x))
                        y=min(369,y)
                elif obj.name.startswith('Plume'):
                    # Garder le duvet de part et d'autre du rachis. Le bord
                    # dentelé donne sa forme à la plume, sans halo de papier.
                    delta=(x+y-497)*.5
                    x-=.37*delta
                    y-=.37*delta
                    x=min(401,x)
                    y=max(111,y)
                elif obj.name.startswith('Pan •'):
                    offset=x-227-.035*(y-500) if obj['cuisse']=='thigh.L' else 174-.15*(y-500)-x
                    y=max(617,min(688,y))
                    x=234+.07*(y-617)+max(0,min(23,offset))
                else:
                    a=atan2(x-246,-v.y/self.scale+57)
                    t=sin(y*.042+3*a)
                    u=sin(6*a+.016*y)
                    x,y=278+18*t-4*u,209+8*t+7*u
                uv.data[loop.index].uv=(x/w,1-y/h)

    def simplify(self):
        for obj in self.objects:
            if obj.name.startswith(('Dos • pointe','Mèche satinée','Couture','Rachis')):
                obj['taux']=.55
            elif obj.name.startswith(('Frange balayée','Pan de laine','Poche','Jambe','Manche',
                                      'Chemise','Pantalon','Ceinture','Revers','Galon','Attache')):
                obj['taux']=min(obj.get('taux',1.),.66)
        super().simplify()

    def weights(self,obj,vert,x,y,factor):
        name=obj.name
        if name=='Visage':
            if y>290:
                factor*=max(0,min(1,(x-157)/25))
            return factor,float(vert.co.y<-.088 and 157<x<304 and 211<y<347 and (y<290 or x>181))
        if name.startswith(('Bord du chapeau','Dos','Cou •','Chemise','Pantalon',
                            'Ceinture','Revers','Pan •','Bord •','Poche','Couture','Ourlet',
                            'Bouton','Lacet','Semelle','Bandoulière','Attache','Passant')):
            return 0,0
        if obj['os'].startswith('hand.'):
            return 0,0
        if name.startswith('Oreille'):
            factor*=.68
        if name.startswith('Jambe'):
            factor*=max(0,min(.66,(y-702)/36,(813-y)/19,(-vert.normal.y-.33)*2.1))
        if name.startswith('Manche'):
            factor*=max(0,min(.63,(-vert.normal.y-.27)*2.1,(554-y)/28,(x-136)/36))
        if name.startswith(('Bottine','Besace','Rabat','Calotte')):
            factor*=max(0,min(1,(-vert.normal.y-.34)*2.4))
        if name.startswith('Écharpe'):
            factor*=max(0,min(1,(y-402)/16,(275-x)/27,(x-166)/23))
        if name.startswith(('Col de veste','Galon')):
            return 0,0
        if name.startswith(('Plume','Broche','Longue-vue')):
            return factor,factor
        return factor,0


def face(s):
    # La joue fuyante et l'œil de droite n'ont pas la même largeur. Chaque
    # rangée traverse les deux yeux à hauteur des cils correspondants.
    angles=[asin((x-232)/81) for x in
            (151,154,158,164,172,181,190,196,202,210,218,227,235,244,255,265,275,285,296,306,313)]
    angles.extend(pi/2+pi*i/12 for i in range(1,12))
    travel=[]
    def sculpt(a,x,y,d):
        delta=0
        if cos(a)>0:
            if 244<=y<=280:
                far=x<215
                dx=(x-181)*1.21 if far else x-255
                w=max(0,min(1,(29-abs(dx))/9))
                rise=min(8,.022*dx*dx)
                lash=246+rise
                end=266-.33*rise
                opened={244:lash-2,247:lash+1.65,250:lash+3.1,257:257+.36*rise}
                closed={244:end-3,247:end-.32,250:end-.2,257:end-.1,264:end,
                        271:end+.14,277:end+.25,280:end+8}
                at=opened.get(y,y)
                delta=(closed[y]-at)*w
                y+=w*(at-y+(5 if far else 0))
            d+=18*exp(-((x-209)/16)**2-((y-300)/11)**2)
            d+=9*exp(-((x-209)/11)**2-((y-283)/23)**2)
            for eye in (181,255):
                d+=5*exp(-((x-eye)/23)**2-((y-294)/15)**2)
                d+=2*exp(-((x-eye)/22)**2-((y-265)/16)**2)
        travel.append(delta)
        return x,y,d
    head=s.loft('Visage','head','peau',[
        (155,245,40,0,49),(177,241,71,1,79),(195,237,79,3,93),
        (215,234,80,4,99),(233,232,81,6,101),
        *((y,232,81,7,103) for y in (244,247,250,257,264,271,277,280)),
        (287,232,81,8,103),(294,232,81,9,102),(301,232,80,10,102),
        (307,231,79,10,100),(314,230,78,11,99),(321,229,76,13,97),
        (329,227,73,14,95),(337,225,68,16,92),(346,222,62,18,87),
        (355,219,53,21,80),(363,216,42,26,69),(370,213,30,30,54),
        (375,211,12,35,32)
    ],len(angles),detail=sculpt,angles=angles)
    top=head.vertex_groups.new(name='lid_top')
    bottom=head.vertex_groups.new(name='lid_bottom')
    for v,delta in zip(head.data.vertices,travel,strict=True):
        if delta>0:
            top.add([v.index],delta/(40*.58),'REPLACE')
        elif delta<0:
            bottom.add([v.index],-delta/(40*.42),'REPLACE')
    s.loft('Cou • nuque','neck','peau',[(335,239,32,1,36),(421,240,31,1,34)])
    for k,x,r in ((-1,151,21),(1,328,28)):
        def tilt(a,x,y,d):
            return x,y-(7 if k>0 else 0),d
        s.loft('Oreille','head','peau',[
            (269,x-k*3,9,8,7),(274,x,r*.8,9,17),(288,x,r,10,20),
            (304,x-k*2,r,12,17),(319,x-k*5,.7*r,10,14),(327,x-k*9,8,6,8)
        ],14,detail=tilt)


def hat(s):
    # Le feutre remonte sur le front et retombe derrière la nuque. Chaque
    # méridien relie le contour relevé sur la planche au tour de tête.
    edge=[(233,149,217),(284,165,208),(343,188,183),(398,216,139),
          (432,239,90),(447,259,41),(448,275,-5),(437,294,-54),
          (412,313,-99),(368,326,-148),(320,333,-182),(270,334,-204),
          (224,329,-211),(174,316,-207),(126,297,-185),(89,279,-148),
          (58,256,-105),(42,236,-56),(37,212,-9),(47,181,48),
          (70,158,99),(102,142,146),(144,135,184),(187,139,207)]
    contour=[]
    for i,b in enumerate(edge):
        a,c,d=edge[i-1],edge[(i+1)%24],edge[(i+2)%24]
        contour.extend((b,tuple((-u+9*v+9*w-z)/16 for u,v,w,z in zip(a,b,c,d))))
    verts,faces=[],[]
    n=len(contour)
    # Retourner le bord sur lui-même avec un bourrelet arrondi. Le maillage
    # annulaire reste fermé sous le chapeau en vue rasante.
    for j,(f,lip) in enumerate([(0,-3),(.46,-4),(.93,-4),(1,0),(1,5),(.95,9),(.46,7),(0,6)]):
        for i,(x,y,d) in enumerate(contour):
            a=tau*i/n
            u,v=242+99*sin(a),108*cos(a)
            h=222+.18*(u-242)-49*cos(a)
            verts.append(s.point(u+f*(x-u),h+f*(y-h)+lip-4*sin(f*pi),v+f*(d-v)))
            p,q=j*n+i,j*n+(i+1)%n
            prev=(j-1)%8
            faces.append((p,q,prev*n+(i+1)%n,prev*n+i))
    brim=s.mesh('Bord du chapeau','head','dessous',verts,faces)
    brim['taux']=.90
    def dent(a,x,y,d):
        f=max(0,min(1,(149-y)/60))
        back=max(0,-cos(a))
        y+=.178*(x-247)+f*(4+2*sin(3*a)+cos(5*a))+back*max(0,y-150)
        d-=f*12*cos(a)*sin(2*a)**2
        return x,y,d
    crown=s.loft('Calotte de feutre','head','feutre',[
        (101,256,12,-2,31),(94,257,39,0,66),(86,257,56,1,79),
        (91,258,67,0,88),(104,259,78,0,93),(125,256,87,0,101),
        (153,252,99,0,111),(190,246,112,0,115),(215,241,111,0,120)
    ],28,.85,detail=dent)
    crown['cadre']=(133,72,708,459,1.02)
    s.loft('Galon de soie','head','ruban',[(149,252,98,0,110),(151,252,101,0,113),
        (178,247,111,0,117),(185,246,111,0,116)],26,.85,detail=dent)
    # Le médaillon serre la base de la plume. L'ovale suit la pente du galon.
    def oval(a,x,y,d):
        return x+.36*(y-175),y,d-.43*(x-331)
    brooch=s.loft('Broche • laiton','head','laiton',[(159,331,3,111,3),
        (162,331,8,113,6),(170,331,11,114,7),(180,331,11,114,7),
        (188,331,8,114,5),(191,331,3,114,3)],12,detail=oval)
    brooch['cadre']=(315,154,965,468,1.48)
    s.cord('Attache • épingle','head','laiton',[(322,168,77,3),(332,176,112,4)],7)
    # Deux vexilles bombés avec des encoches, une nervure, une seule hampe.
    shaft=[(331,178,107,0,0),(338,166,110,8,6),(344,154,111,12,16),
           (348,148,110,15,19),(352,144,110,17,17),(354,142,110,14,20),
           (359,137,109,18,21),(363,133,109,19,17),(365,132,108,17,21),
           (370,128,106,17,21),(374,125,104,16,12),(376,123,103,17,19),
           (382,119,100,14,16),(391,114,96,10,12),(400,109,92,5,7),(406,107,89,.6,.6)]
    for k in (-1,1):
        verts,faces=[],[]
        for j,(x,y,d,l,r) in enumerate(shaft):
            width=k*(l if k<0 else r)
            for i,f in enumerate((0,.58,1)):
                verts.append(s.point(x+width*f*.66,y+width*f*.75,d-abs(width)*f*f*.38))
                if i and j:
                    p=j*3+i
                    faces.append((p-4,p-1,p,p-3))
        vane=s.mesh('Plume','feather','plume',verts,faces)
        vane['taux']=1.
        vane['cadre']=(325,100,707 if k<0 else 845,640,1.44)
    s.cord('Rachis','feather','hampe',[(x,y,d+1,1.6-.062*i)
        for i,(x,y,d,l,r) in enumerate(shaft)],6)


def hair(s):
    # Longueurs irrégulières qui ondulent vers les épaules, à l'arrière.
    def strands(a,x,y,d):
        t=13*a+.041*(y-258)+.32*sin(4*a)
        r=(6*cos(t)+2*sin(t*2))*min(1,(y-156)/78)
        return x+r*sin(a),y+cos(5*a)*max(0,(y-271)*.07),d+r*cos(a)
    waves=s.loft('Dos • ondulations','head','cheveux',[
        (164,240,67,0,85),(185,240,99,-12,97),(207,242,108,-22,103),
        (232,243,111,-39,103),(258,245,112,-56,90),(279,246,112,-63,83),
        (300,248,117,-65,82),(324,249,121,-67,79),(344,250,114,-66,72),
        (358,251,94,-64,64),(368,251,69,-57,47),(373,252,50,-54,36)
    ],44,detail=strands)
    waves['taux']=.66
    for k,x in [(-1,146),(1,309)]:
        s.loft('Tempe','head','cheveux',[(204,x,18,39,25),(234,x,16,44,21),
            (258,x,13,39,17),(277,x,8,38,12),(294,x+2,4,36,7)],10)
    locks=[
        [(198,166,81,12),(165,185,91,21),(145,206,93,22),(135,229,83,17),(125,248,78,9),(119,250,74,2)],
        [(172,162,94,12),(181,187,111,17),(190,206,113,15),(207,219,113,9),(226,226,110,1)],
        [(217,169,94,15),(234,182,111,19),(258,197,108,18),(287,214,100,15),(310,227,88,10),(327,228,78,1)],
        [(259,187,65,21),(285,215,82,24),(316,239,74,23),(338,254,64,14),(357,259,56,1)],
        [(150,203,46,16),(136,228,52,15),(130,254,49,11),(121,268,44,6),(112,269,41,1)],
        [(331,226,14,13),(345,249,17,19),(356,275,14,16),(374,296,11,12),(390,300,9,1)]
    ]
    for i,path in enumerate(locks):
        s.cord('Frange balayée','head','cheveux',path,10)
        s.cord('Mèche satinée','head','meche',[(x,y-r*.41,d+.8*r,.17*r) for x,y,d,r in path],6)
    for k,x in [(-1,142),(1,352)]:
        for i in range(3):
            u=x-k*i*24
            s.cord('Dos • pointe','head','meche' if i==1 else 'cheveux',[
                (u-k*18,255,-45-35*i,10),(u,289,-34-35*i,19),
                (u+k*5,321,-27-35*i,21),(u-k*3,341+8*i,-23-35*i,17),
                (u-k*14,352+8*i,-31-35*i,10),(u-k*24,352+8*i,-38-35*i,2)
            ],10)
    # Rentrer chaque sommet des racines dans le tour de tête, y compris
    # l'extérieur des mèches. Relâcher le volume sous le bord incliné.
    for obj in s.objects:
        if not obj.name.startswith('Dos •'):
            continue
        for v in obj.data.vertices:
            x,y=s.pixel(v.co)
            d=-v.co.y/s.scale
            height=230+.18*(x-242)-.46*d
            radius=(((x-242)/91)**2+(d/94)**2)**.5
            weight=max(0,min(1,(height+33-y)/37))
            size=1-weight*max(0,1-1/max(radius,.01))
            v.co=s.point(242+(x-242)*size,y,d*size)
        obj.data.update()


def clothing(s):
    s.loft('Chemise','spine+hips','lin',[(408,232,51,2,47),(459,229,68,6,56),
        (522,216,75,8,66),(585,211,79,6,70)],14,.84)
    s.loft('Ceinture','hips','cuir',[(561,217,79,5,69),(566,217,82,6,73),
        (594,217,83,6,73),(598,217,82,6,70)],13,.8)
    s.loft('Pantalon • taille','hips','pantalon',[(587,223,78,3,64),(609,222,84,3,65),
        (647,223,82,4,56),(664,224,69,2,42),(677,225,39,1,16)],14,.87)
    for k in (-1,1):
        cx=157 if k<0 else 282
        def folds(a,x,y,d):
            return x,y-.11*k*(x-cx)+2*cos(3*a),d+2.6*cos(5*a)
        if k<0:
            # Un seul lé du dos au revers pour éviter un chevauchement
            # devant la cuisse quand le genou se plie pendant la course.
            rows=[(409,190,20,-2,44),(442,180,28,1,64),(500,164,28,0,75),
                  (565,151,27,0,79),(629,142,24,0,83),(691,136,19,0,85),(700,136,16,0,82)]
        else:
            rows=[(408,270,24,0,49),(438,281,41,0,73),(483,275,45,1,78),
                  (539,271,47,4,83),(613,275,50,4,89),(695,283,51,5,94),(703,284,48,5,90)]
        panel=s.loft('Pan • veste','spine+hips','revers',rows,9,.61,1,folds)
        panel['taux']=.55
        panel['cuisse']='thigh.L' if k>0 else 'thigh.R'
    s.loft('Dos • veste','spine+hips','revers',[(408,242,48,-38,30),
        (442,242,83,-46,36),(513,240,92,-48,42),(612,231,96,-52,42),
        (683,224,99,-48,42),(690,223,98,-49,36)],16,.76)
    for k in (-1,1):
        s.cord('Couture du dos','spine+hips','manteau',[(240+k*52,434,-72,2),
            (238+k*44,513,-87,2),(231+k*44,612,-92,2),(224+k*52,689,-85,2)],5)
    s.cord('Col de veste','spine','revers',[(161,484,69,3),(165,441,66,14),
        (182,420,39,12),(227,404,-48,12),(279,416,-51,12),
        (314,420,-4,12),(292,436,51,22),(258,470,82,21),(234,522,85,2)],11)
    for x,y,z in [(255,471,102),(253,527,81),(146,618,97)]:
        stem=s.cord('Attache • bouton','spine+hips','cuir',[(x,y+2,z-16,4),(x,y,z,5)],6)
        edge=s.cord('Bouton laiton','spine+hips','laiton',[(x+5.5*cos(a),y+5.5*sin(a),z+1,1.9)
            for a in [tau*i/10 for i in range(10)]],5,True)
        dome=s.loft('Bouton bombé','spine+hips','laiton',[(y-5,x,2,z,2),(y,x,5,z,3),(y+5,x,2,z,2)],8)
        if y>600:
            for part in (stem,edge,dome):
                part['cuisse']='thigh.R'
    # Deux épaisseurs de laine croisées, prolongées d'un pan à franges.
    def fold(a,x,y,d):
        return x,y-.19*(x-235)-4*cos(2*a)+4*sin(3*a)+12*max(0,cos(a))**4,d
    s.loft('Écharpe • col','spine','frange',[(384,240,45,0,54),(375,240,62,1,73),
        (385,240,72,0,83),(398,240,75,0,91),(410,240,74,0,93),(424,240,62,1,89)
    ],20,.86,detail=fold)
    scarf=s.loft('Écharpe écarlate','spine','echarpe',[(412,245,68,1,88),(399,245,79,2,97),
        (405,245,88,2,106),(420,245,90,3,109),(435,244,85,5,101),
        (445,243,76,5,93),(451,242,59,5,81)],20,.8,detail=fold)
    scarf['cadre']=(149,369,710,771,1.)
    s.loft('Pan de laine','spine','frange',[(436,194,16,82,12),(459,186,20,87,12),
        (484,180,21,97,11),(508,175,20,98,10)],11,.6)
    for i in range(7):
        x=157+6*i
        s.cord('Frange de laine','spine','frange',[(x,504,101,3.8),(x-2,525+i*.7,102,2.8)],5)


def telescope(s):
    # Sections du tube de cuivre, dans l'axe incliné de la longue-vue.
    def tube(name,material,sections):
        path=[(166+.846*t,559+.533*t,100+.10*t,r) for t,r in sections]
        obj=s.cord('Longue-vue • '+name,'hips',material,path,11)
        obj['cadre']=(151,540,708,895,1.53)
    tube('fût en cuir','cuir',[(0,12),(12,13),(53,13),(69,11)])
    tube('oculaire','verre',[(-4,10),(4,11)])
    tube('virole','laiton',[(-3,12),(0,14),(6,13),(7,12)])
    tube('bague','laiton',[(11,13),(12,15),(16,15),(18,13)])
    tube('objectif','laiton',[(58,14),(61,15),(67,15),(69,13)])
    tube('verre','verre',[(68,12),(71,11)])
    s.cord('Attache • longue-vue','hips','cuir',[(204,559,71,4),(199,559,104,4),
        (185,587,119,4),(184,593,88,4)],6)


def arm(s,k,side):
    far=k<0
    mx,my=(133,601) if far else (300,601)
    slope=.63 if far else .60
    c=(1-slope*slope)**.5
    scale=.72 if far else 1.03
    depth=70 if far else 103
    def at(t,u):
        offset=-t*slope/(1+max(-t,0)*(.05 if far else .008))
        return mx+k*(u*c+offset),my+t*c+u*slope
    def turn(a,x,y,d):
        return *at(y,x),d
    elbow=134 if far else 345
    shoulder=175 if far else 298
    def bend(a,x,y,d):
        if y>=547:
            return *at(-54 if y==547 else -40,k*34*scale*sin(a)),d
        return x,y,d
    sleeve=s.loft('Manche','upper_arm'+side+'+forearm'+side,'revers',[
        (426,shoulder,15,0,23),(439,shoulder,30,3,35),
        (470,shoulder+k*18,35*scale,9,41),(508,elbow-k*8,42*scale,17,45),
        (527,elbow,45*scale,26,43),(543,elbow,42*scale,depth-38,41),
        (547,elbow,34*scale,depth-31,36),(570,elbow,34*scale,depth-16,28)
    ],9,1,1,bend)
    sleeve['taux']=.58
    s.loft('Revers de manche','forearm'+side,'revers',[
        (-61,0,32*scale,depth-31,32),(-57,0,41*scale,depth-27,41),
        (-45,0,44*scale,depth-23,44),(-25,0,43*scale,depth-16,42),
        (-21,0,38*scale,depth-13,37),(-23,0,30*scale,depth-13,30),
        (-31,0,27*scale,depth-11,28)
    ],13,detail=turn)
    s.loft('Bouton de manche','forearm'+side,'laiton',[
        (-47,28*scale,3,depth+13,3),(-40,28*scale,6,depth+16,4),
        (-33,28*scale,3,depth+17,3)],8,detail=turn)
    hand_in_pocket(s,side,scale,depth,at,29 if far else 38)


def leg(s,k,side):
    far=k<0
    thigh,shin,foot=[bone+side for bone in ('thigh','shin','foot')]
    hip,knee,ankle=(187,188,195) if far else (262,284,304)
    s.loft('Jambe',thigh+'+'+shin,'pantalon',[
        (598,hip,38,0,44),(642,hip,43,1,46),(689,hip,41,0,44),
        (742,knee,39,2,43),(788,ankle-k*4,43,1,42),(810,ankle,41,0,43),
        (832,ankle,39,0,41)
    ],14,.79,detail=lambda a,x,y,d:(x,y+3*sin(3*a),d+2*cos(4*a)))
    def roll(a,x,y,d):
        return x,y-.09*(x-ankle)+2*cos(3*a)+(4 if not far else 0),d
    s.loft('Ourlet de toile',shin,'ourlet',[(811,ankle,40,0,44),(815,ankle,46,0,47),
        (844,ankle,46,0,47),(851,ankle,43,0,44)],14,.7,detail=roll)
    s.loft('Chaussette',shin,'peau',[(844,ankle,31,0,34),(882,ankle,29,0,33)],11)
    toe=161 if far else 320
    r=71 if far else 45
    def crease(a,x,y,d):
        return x,y+(3*cos(3*a) if y<896 else 0)-(12 if far else 0),d
    s.loft('Bottine',foot,'cuir',[
        (865,ankle,33,1,34),(869,ankle,36,0,39),(895,ankle,34,2,39),
        (909,ankle+k*6,39,8,51),(917,toe-k*8,.89*r,15,62),
        (926,toe,.97*r,18,66),(949,toe,r,19,68),(954,toe,r,19,66)
    ],14,.79,detail=crease)
    s.loft('Semelle',foot,'semelle',[(950,toe,r-1,19,67),(954,toe,r+1,19,68),
        (962,toe,r,19,68),(965,toe,r-3,19,65)],14,.72,detail=crease)
    for i in range(4):
        x=ankle+(-16-i*3 if far else 2+i*2)
        y=880+8*i-(10 if far else 0)
        z=(36,39,43,51)[i]
        s.cord('Lacet',foot,'lacets',[(x-18,y+3,z-(19 if far else 6),2.5),
            (x-10,y+2,z-(7 if far else 1),2.5),(x,y,z+1,2.5),
            (x+18,y-3,z-(2 if far else 6),2.5)],5)


def satchel(s):
    s.cord('Bandoulière','spine+hips','besace',[(320,648,97,10,5),(311,630,137,10,5),
        (285,598,138,10,5),(253,556,115,10,5),(207,497,91,10,5),
        (176,443,77,10,6),(181,417,0,11,6),(189,431,-67,10,6),
        (237,480,-95,10,6),(266,510,-99,10,6),(302,545,-99,10,6),
        (318,564,-96,10,6),(331,578,-84,10,6),(336,598,-55,10,6),
        (338,611,-24,10,6),(343,627,16,10,6)],8)
    def tilt(a,x,y,d):
        return x,y-.23*(x-351),d
    bag=s.loft('Besace','hips','besace',[(612,341,39,57,38),(616,343,51,57,46),
        (636,345,53,57,56),(703,356,53,61,55),(718,357,47,62,49),
        (724,356,33,64,33)],15,.56,detail=tilt)
    bag['cadre']=(286,590,856,868,1.04)
    flap=s.loft('Rabat','hips','rabat',[(611,347,39,80,23),(619,354,46,99,23),
        (653,364,39,116,12),(664,366,33,118,10),(667,366,26,118,7)],14,.6,detail=tilt)
    flap['cadre']=(300,590,909,765,.91)
    s.cord('Attache • patte','hips','cuir',[(380,648,128,7,4),(387,677,128,6,4),(387,681,126,3,3)],7)
    s.cord('Fermoir doré','hips','laiton',[(380,647,134,4),(384,660,134,5)],7)
    s.cord('Passant en cuir','hips','besace',[(310,630,136,9,5),(316,646,131,10,5),
        (320,653,115,9,6),(322,658,97,8,6)],7)
    s.cord('Dos • attache','hips','rabat',[(356,617,9,10),(360,654,0,9),(367,705,8,8)],7)
    s.cord('Dos • rivet','hips','laiton',[(360,648,-4,4),(361,655,-4,4)],6)


def joints(s):
    p=s.point
    bones={
        'hips':(p(224,629),p(224,578)), 'spine':(p(224,578),p(239,416)),
        'neck':(p(239,416),p(240,342)), 'head':(p(240,342),p(241,162)),
        'mouth':(p(216,326,109),p(216,312,109)),
        'lid_top':(p(181,244,104),p(255,244,104)),
        'lid_bottom':(p(181,284,104),p(255,284,104)),
        'feather':(p(331,178,107),p(406,107,89))
    }
    for side,arm,leg in [
        ('.R',[(239,416,0),(162,431,0),(134,527,26),(123,593,66),(139,615,60)],
               [(187,629,0),(188,739,5),(195,881,0),(161,923,61)]),
        ('.L',[(239,416,0),(298,443,0),(345,527,26),(315,585,97),(290,613,93)],
               [(262,629,0),(284,739,5),(304,891,0),(320,930,61)])]:
        for names,path in [(('shoulder','upper_arm','forearm','hand'),arm),(('thigh','shin','foot'),leg)]:
            for name,a,b in zip(names,path,path[1:]):
                bones[name+side]=(p(*a),p(*b))
    return bones


def build():
    s=Malo()
    face(s)
    hair(s)
    clothing(s)
    hat(s)
    telescope(s)
    for k,side in [(-1,'.R'),(1,'.L')]:
        arm(s,k,side)
        leg(s,k,side)
    satchel(s)
    s.simplify()
    for name,(color,_,_) in FABRICS.items():
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=(*linear(color),1)
        s.materials[name]=mat
    for obj in s.objects:
        obj.data.materials.append(s.materials[obj['tissu']])
    s.silhouette()
    if '--volumes' in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'malo-volumes.blend'),compress=True)
        return
    s.bake(FABRICS)
    if '--couleurs' not in sys.argv:
        s.export(joints(s))


if __name__=='__main__':
    build()
