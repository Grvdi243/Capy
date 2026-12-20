"""Yara, voyageuse à la boussole. Mesures de la planche 01 dans le repère de la découpe."""
from math import asin, atan2, cos, exp, pi, sin, tau
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import ART, Studio, WORK, linear, hand_in_pocket

FABRICS={
    'peau':('c97948',None,1), 'cheveux':('492426','fourrure',.15),
    'reflet':('60352d','fourrure',.16), 'natte':('361d21','fourrure',.15),
    'revers':('733047','laine-feutree',.31), 'lin':('deb68b','tissu-lin',.28),
    'orange':('e65f26','laine-feutree',.23), 'lagon':('497478','toile-salopette',.22),
    'miel':('db9957','tissu-lin',.25), 'brique':('cb5733','laine-feutree',.21),
    'sienne':('935237','tissu-lin',.23),
    'pantalon':('263e48','tissu-lin',.26), 'cuir':('75412d','cuir',.33),
    'semelle':('3c231c','cuir',.35), 'besace':('b85428','cuir',.29),
    'rabat':('913c23','cuir',.24), 'laiton':('dfa348',None,1)
}


class Yara(Studio):
    def __init__(self):
        super().__init__('yara',185,194,959,1.85)
        self.face_origin=(74,438)

    def reference(self):
        # La découpe se termine au milieu de la besace. Compléter les lignes
        # depuis la planche de départ sans toucher à la découpe ni inclure Malo.
        crop=super().reference()
        plate=bpy.data.images.load(str(ART/'concepts'/'01-voyageurs.jpg'))
        w,h=crop.size
        width,height=plate.size
        a,b=crop.pixels[:],plate.pixels[:]
        full=bpy.data.images.new('Yara • planche 01',390,h,alpha=False)
        pixels=[]
        for j in range(h):
            y=h-1-j
            i=4*((height-1-69-y)*width+1024+w)
            pixels.extend(a[4*j*w:4*(j+1)*w])
            if y<=340:
                i-=4*w
            pixels.extend(b[i:i+4*(390-w)])
        full.pixels[:]=pixels
        full.update()
        full.filepath_raw=str(WORK/'yara-planche.png')
        full.file_format='PNG'
        full.save()
        bpy.data.images.remove(plate)
        return full

    def projection(self):
        super().projection()
        w,h=self.size
        # Les bandes sont recadrées dans le tissu, hors du fond et des tresses.
        # Continuer le motif sur l'envers sans y projeter la peau des bras.
        for obj in self.objects:
            if not obj.name.startswith(('Cape • épaule','Chevelure tirée','Arrière • couronne','Pan •')):
                continue
            mesh=obj.data
            uv=mesh.uv_layers['Photo']
            for item in mesh.attributes['Portrait'].data:
                item.value=1
            for loop in mesh.loops:
                v=mesh.vertices[loop.vertex_index].co
                x,y=self.pixel(v)
                if obj.name.startswith('Pan •'):
                    # Ramener la couture du bord intérieur sur le pan complet,
                    # y compris sous le coude et sous la bandoulière.
                    left=obj['cuisse']=='thigh.R'
                    inner=128-.13*(y-650) if left else 190+.12*(y-650)
                    offset=inner-x if left else (x-inner)*.86
                    y=max(610,min(748,y))
                    x=125-.14*(y-650)-min(19,max(0,offset))
                elif obj.name.startswith('Cape'):
                    d=-v.y/self.scale
                    if obj['os'].endswith('.R'):
                        t=max(0,min(1,(y-488-.3*(x-85))/87))
                        a=atan2((x-113+43*t)*2,d)
                        u=.5+.308*asin(sin(2*a))
                        x=113-58*t+u*(21+34*t)
                        y=503+56*t+.35*(x-113+58*t)
                    else:
                        t=max(0,min(1,(y-485+.3*(x-260))/91))
                        a=atan2((x-245-41*t)*1.5,d)
                        u=.5+.308*asin(sin(2*a))
                        x=197+25*t+u*(62+48*t)
                        y=501+83*t-.34*(x-197-25*t)
                else:
                    # Les sillons partent du sommet et se resserrent dans la nuque.
                    d=-v.y/self.scale
                    a=atan2(x-187,d+max(8,min(66,.45*(y-225))))
                    t=sin(y*.036+a*2)
                    u=sin(7*a+.014*y)
                    x,y=138+25*t+10*u,253-21*t+10*u
                uv.data[loop.index].uv=(x/w,1-y/h)
        # Reprendre les pièces et les points de surjet visibles sur l'épaule,
        # sans projeter le manteau, les jambes ou la besace dans leur dos.
        mesh=bpy.data.objects['Dos • patchwork'].data
        swatches=[
            [(196,503),(231,489),(250,530),(207,543)],
            [(229,490),(269,475),(294,516),(250,531)],
            [(225,537),(264,525),(282,568),(242,582)],
            [(263,526),(304,512),(329,551),(282,569)]
        ]
        uv=mesh.uv_layers['Photo']
        for item in mesh.attributes['Portrait'].data:
            item.value=1
        for face in mesh.polygons:
            col=min(i%25 for i in face.vertices)//3
            row=min(i//25 for i in face.vertices)//2
            a,b,c,d=swatches[(col+2*row+row//2)%4]
            for index in face.loop_indices:
                v=mesh.loops[index].vertex_index
                u,t=v%25/3-col,v//25/2-row
                x,y=[(1-t)*((1-u)*a[i]+u*b[i])+t*((1-u)*d[i]+u*c[i]) for i in (0,1)]
                uv.data[index].uv=(x/w,1-y/h)

    def weights(self,obj,vert,x,y,factor):
        name=obj.name
        if name=='Visage':
            return factor,float(vert.co.y<-.09 and 100<x<263 and 276<y<405)
        if name.startswith('Boussole'):
            return factor,float(vert.normal.y<-.66)
        if obj['os'].startswith('hand.') or name.startswith((
            'Poche','Bord','Semelle','Revers','Dos','Passant','Ceinture',
            'Pantalon','Couture','Ourlet','Frange','Arrière',
            'Chemise','Patte de cuir','Bandoulière','Pan •')):
            return 0,0
        if name.startswith(('Oreille','Cou •')):
            factor*=.68
        if name.startswith('Jambe'):
            factor*=max(0,min(1,(y-720)/52))
        if name.startswith('Pinceau de tresse'):
            return 0,0
        if name.startswith(('Natte libre','Couronne tressée')):
            factor*=max(0,min(1,(-vert.normal.y-.33)*2.1))
        if name.startswith('Manche'):
            factor*=.26*max(0,min(1,(y-554)/32))*max(0,min(1,(-vert.normal.y-.08)*1.6))
        if name.startswith(('Besace','Rabat','Bottine')):
            factor*=max(0,min(1,(-vert.normal.y-.28)*2.5))
        if name.startswith('Écharpe'):
            factor*=max(0,min(1,(y-448)/16,(276-x)/18))
        if name.startswith(('Bille','Bague')):
            return factor,factor
        return factor,0


def face(s):
    # Le maillage suit les lignes de cils asymétriques. Deux groupes de poids
    # referment le portrait sur une fine ligne, sans déplacer les sourcils.
    angles=[asin((x-184)/91) for x in
            (93,98,105,113,120,131,141,148,157,164,172,182,193,201,209,219,229,239,247,258,268,275)]
    angles.extend(pi/2+pi*i/12 for i in range(1,12))
    travel=[]
    def sculpt(a,x,y,d):
        delta=0
        if cos(a)>0:
            if 315<=y<=357:
                far=x<171
                dx=(x-131)*1.13 if far else x-219
                w=max(0,min(1,(33-abs(dx))/10))
                rise=min(9,.02*dx*dx)
                lash=317+rise
                end=340-.35*rise
                opened={315:lash-2,318:lash+1.9,322:lash+3.1,330:330+.36*rise}
                closed={315:end-3,318:end-.32,322:end-.2,330:end-.1,338:end,
                        346:end+.14,353:end+.25,357:end+9}
                at=opened.get(y,y)
                delta=(closed[y]-at)*w
                y+=w*(at-y+(5 if far else 0))
            d+=15*exp(-((x-171)/14)**2-((y-367)/9)**2)
            d+=5*exp(-((x-171)/10)**2-((y-357)/16)**2)
            for eye in (131,219):
                d+=4*exp(-((x-eye)/23)**2-((y-365)/14)**2)
                d+=2*exp(-((x-eye)/23)**2-((y-338)/16)**2)
        travel.append(delta)
        return x,y,d
    head=s.loft('Visage','head','peau',[
        (213,190,34,0,45),(231,187,69,3,80),(257,186,87,3,94),
        (282,185,90,4,99),(302,184,91,6,100),
        *((y,184,91,7,101) for y in (315,318,322,330,338,346,353,357)),
        (363,184,89,8,101),(369,184,88,9,101),(376,184,87,9,99),
        (382,184,85,9,96),(389,183,82,11,94),(396,182,78,13,91),
        (403,181,72,16,84),(411,180,62,19,75),(419,179,46,22,63),
        (425,178,32,28,47),(429,177,14,32,27)
    ],len(angles),detail=sculpt,angles=angles)
    top=head.vertex_groups.new(name='lid_top')
    bottom=head.vertex_groups.new(name='lid_bottom')
    for v,delta in zip(head.data.vertices,travel,strict=True):
        if delta>0:
            top.add([v.index],delta/(46*.58),'REPLACE')
        elif delta<0:
            bottom.add([v.index],-delta/(46*.42),'REPLACE')
    s.loft('Cou • nuque','neck','peau',[(385,187,41,0,43),(477,187,40,0,43)])
    for k,x,r in ((-1,91,21),(1,283,29)):
        s.loft('Oreille','head','peau',[
            (327,x-k*3,9,8,7),(333,x,r*.8,9,17),(348,x,r,10,20),
            (365,x-k*2,r,12,17),(380,x-k*5,.7*r,10,14),(388,x-k*9,8,6,8)
        ],14)
        s.loft('Puce en or','head','laiton',[(374,x-k*4,2,24,2),
            (378,x-k*4,4,25,4),(382,x-k*4,2,24,2)],7)


def hair(s):
    def ridges(a,x,y,d):
        t=14*a+.028*y
        w=6.5*cos(t)+2*cos(7*a+.017*y)
        return x+w*sin(a),y+cos(t),d+w*cos(a)
    cap=s.loft('Chevelure tirée','head','cheveux',[
        (199,179,24,-10,29),(204,178,52,-10,61),(215,181,78,-10,85),
        (235,186,100,-13,108),(259,188,113,-20,110),(281,188,121,-32,102),
        (307,189,123,-46,91),(333,188,121,-52,85),(361,187,114,-63,71),
        (385,187,105,-68,58),(400,187,84,-68,47),(410,187,54,-66,32)
    ],44,detail=ridges)
    cap['taux']=.76
    # Des sections rainurées tournent sur l'axe de chaque tresse. Le volume
    # reste continu de la raie au ruban, même quand la tête tourne.
    def twist(name,bone,points,material='cheveux',steps=2):
        dense=[]
        for i in range(len(points)-1):
            a,b=points[i:i+2]
            for j in range(steps):
                f=j/steps
                dense.append(tuple(u+(v-u)*f for u,v in zip(a,b)))
        dense.append(points[-1])
        braid=s.cord(name,bone,material,dense,9)
        for v in braid.data.vertices:
            j,i=divmod(v.index,9)
            center=s.point(*dense[j][:3])
            offset=v.co-center
            angle=3*tau*i/9+j*1.65
            v.co=center+offset*(.98+.16*cos(angle))
        braid['taux']=.51
    for k in (-1,1):
        cx=94 if k<0 else 273
        s.loft('Tempe','head','natte',[(250,cx-k*11,15,51,19),(277,cx,22,55,26),
            (304,cx,17,53,26),(329,cx,10,43,20),(355,cx,5,39,9)],9)
    for i,points in enumerate([
        [(194,238,93,9),(170,236,107,17),(145,250,109,18),(120,272,98,18),
         (97,295,87,17),(74,316,68,16),(70,332,44,13),(88,345,8,10)],
        [(194,238,94,10),(215,240,107,18),(239,263,104,19),(258,285,96,19),
         (278,303,82,18),(300,315,63,18),(306,331,40,15),(289,346,10,10)],
        [(202,225,65,11),(162,220,89,16),(129,231,86,17),(103,253,79,16),
         (77,279,65,17),(67,296,49,15),(85,320,26,13)],
        [(197,229,68,10),(223,225,88,18),(251,235,88,18),(271,252,82,18),
         (292,278,70,19),(304,295,49,16),(290,320,24,14)]
    ]):
        twist('Couronne tressée','head',points,'cheveux' if i<2 else 'reflet')
    bead=s.loft('Bille dorée','head','laiton',[(194,216,4,60,4),(197,216,10,60,10),
        (204,216,15,60,15),(214,216,16,60,16),(222,216,9,60,9)],11)
    bead['cadre']=(196,191,935,895,1.9)
    for bone,points,shade in [
        ('braid.R',[(100,362,0,21),(88,398,-8,18),(73,428,-2,15),(61,467,4,10)],'natte'),
        ('braid.L',[(283,347,-2,22),(304,389,-9,18),(321,424,-3,15),(331,463,5,10)],'natte'),
        ('braid.R',[(116,374,6,18),(108,403,28,20),(100,437,59,18),
                    (91,468,75,17),(86,496,89,11)],'cheveux'),
        ('braid.L',[(278,369,8,18),(286,399,28,21),(295,431,61,19),
                    (305,464,76,16),(315,495,87,11)],'cheveux')
    ]:
        twist('Natte libre',bone,points,shade,4)
        x,y,d,r=points[-1]
        k=-1 if x<185 else 1
        s.loft('Bague de tresse',bone,'laiton',[(y-6,x,10,d,11),(y-3,x,12,d,12),
            (y+4,x,12,d,12),(y+6,x,10,d,10)],8)
        s.loft('Pinceau de tresse',bone,shade,[(y+2,x,9,d,9),(y+13,x+k*3,14,d+2,14),
            (y+26,x+k*3,15,d+5,15),(y+35,x+k,10,d+7,10),(y+39,x,4,d+8,4)],9)
    # Deux tresses rejoignent les tempes à l'arrière du crâne.
    for k in (-1,1):
        twist('Arrière • couronne','head',[(188,225,-88,15),(187+k*44,237,-107,19),
            (188+k*79,265,-99,20),(188+k*101,305,-86,20),(188+k*109,336,-62,19),
            (187+k*102,363,-40,20),(188+k*93,387,-15,17)],'reflet')


def clothing(s):
    s.loft('Chemise','spine+hips','lin',[(442,182,45,2,47),(488,178,70,6,56),
        (548,168,75,8,66),(612,168,81,6,69),(623,168,76,6,61)],14,.83)
    s.loft('Ceinture','hips','cuir',[(604,170,82,5,69),(609,170,85,6,72),
        (627,170,86,6,72),(631,170,82,6,69)],14,.82)
    s.loft('Pantalon • taille','hips','pantalon',[(618,172,78,3,64),(644,172,85,3,65),
        (672,174,84,4,56),(689,176,68,2,44),(705,178,33,1,18)],14,.87)
    for k in (-1,1):
        cx=93 if k<0 else 243
        def folds(a,x,y,d):
            return x,y-.17*k*(x-cx)+3*cos(3*a),d+2.6*cos(5*a)
        if k<0:
            rows=[(442,137,19,-2,44),(478,121,26,1,66),(522,114,29,0,76),
                  (581,106,32,0,81),(650,95,34,0,87),(763,81,33,0,89),(779,80,31,0,86)]
        else:
            rows=[(442,229,25,0,49),(477,235,44,0,71),(514,235,51,1,81),
                  (576,237,53,4,85),(644,243,54,4,91),(767,255,52,5,96),(780,255,49,5,91)]
        panel=s.loft('Pan • redingote','spine+hips','revers',rows,9,.62,1,folds)
        panel['taux']=.59
        panel['cuisse']='thigh.L' if k>0 else 'thigh.R'
    s.loft('Dos • manteau','spine+hips','revers',[(442,183,49,-38,30),
        (477,184,78,-46,36),(549,180,89,-48,42),(633,175,96,-52,42),
        (753,171,105,-50,39),(761,171,98,-49,35)],16,.78)
    def fold(a,x,y,d):
        return x,y-.18*(x-181)-6*cos(2*a)+4*sin(3*a)+13*max(0,cos(a))**5,d
    s.loft('Écharpe • col','spine','orange',[(433,186,48,3,52),(425,187,65,1,74),
        (430,187,77,0,83),(444,187,79,0,92),(462,187,81,0,95),(482,187,73,1,87)
    ],20,.87,detail=fold)
    scarf=s.loft('Écharpe croisée','spine','orange',[(458,186,72,5,83),(448,188,82,6,95),
        (452,191,90,5,102),(464,193,94,5,108),(478,193,90,4,102),
        (487,190,77,5,96),(493,187,62,7,87)],22,.87,detail=fold)
    scarf['cadre']=(91,424,711,632,1.02)
    # Le cordon passe au-dessus du tissu. Le boîtier pend à son anneau.
    s.cord('Cordon','spine','miel',[(134,487,96,3),(146,511,98,3),
        (162,534,103,3),(180,524,99,3),(207,482,90,3)],6)
    s.cord('Anneau','compass','laiton',[(163+6*cos(i*tau/10),534+6*sin(i*tau/10),104,2)
            for i in range(10)],5,True)
    s.cord('Bélière','compass','laiton',[(163,538,104,4),(162,548,104,4)],7)
    verts,faces=[],[]
    # Les cercles concentriques donnent au verre un léger bombé.
    for j,(r,d) in enumerate([(22,95),(26,98),(27,108),(23,113),(21,111),(13,113)]):
        for i in range(20):
            a=tau*i/20
            verts.append(s.point(161+r*cos(a),571+r*sin(a),d))
            if j:
                p,q=j*20+i,j*20+(i+1)%20
                faces.append((p,q,q-20,p-20))
    faces.extend([list(range(20)),list(range(119,99,-1))])
    dial=s.mesh('Boussole','compass','laiton',verts,faces)
    dial['cadre']=(132,542,711,765,2.4)


def cape(s):
    # La pèlerine forme une cloche qui revient sur les manches. Les deux
    # pans se soulèvent avec les épaules. Le bas reste libre dans le dos.
    for k,side in [(-1,'.R'),(1,'.L')]:
        def slant(a,x,y,d):
            return x,y+9-.25*k*(x-(260 if k>0 else 85)),d
        if k<0:
            rows=[(457,136,18,-22,35),(467,115,37,-12,64),(489,104,43,-5,83),
                  (530,87,55,-1,96),(565,70,51,0,98),(570,70,47,0,94)]
        else:
            rows=[(456,226,25,-22,35),(468,241,42,-12,65),(487,252,58,-4,88),
                  (528,272,66,-1,98),(568,286,71,0,107),(573,286,68,0,103)]
        shoulder=s.loft('Cape • épaule','upper_arm'+side+'+shoulder'+side,
                        'lagon',rows,18,.74,detail=slant)
        shoulder['cadre']=(14,431,709,463,.94) if k<0 else (189,431,855,463,.94)
        shoulder['epaulette']=True
    # Une surface continue de lés cousus. Les deux faces partagent le même
    # motif de pièces de la planche, reporté suivant les plis dans le dos.
    def back(u,t):
        x=185+u*(74+85*sin(t*pi*.76))
        y=455+355*t-29*u*u*t+7*sin(pi*u*t)
        d=-91-63*t+52*u*u+6*sin(4*pi*u+.48*t)*(1+t)
        return x,y,d
    verts,faces=[],[]
    cols=24
    for j in range(13):
        for i in range(cols+1):
            verts.append(s.point(*back(i*2/cols-1,j/12)))
            if i and j:
                p=j*(cols+1)+i
                faces.append((p-cols-2,p-cols-1,p,p-1))
    shawl=s.mesh('Dos • patchwork','cape','lagon',verts,faces)
    shawl['taux']=1.
    # Les bords décrivent la courbe réelle du drapé, jusque sous le sac.
    for k in [-1,1]:
        s.cord('Ourlet de cape','cape','sienne',[(*back(k,j/12),4) for j in range(13)],6)
        x,y,d=back(k,1)
        for i in range(-2,3):
            s.cord('Frange • pompon','cape','brique',[(x,y-3,d,3),(x+3*i,y+9,d,3),
                (x+5*i,y+26-abs(i)*2,d,2)],5)
    s.cord('Ourlet du bas','cape','sienne',[(*back(i*2/cols-1,1),4) for i in range(cols+1)],5)
    # Extrémité de l'étole qui ressort à droite de Yara.
    s.loft('Dos • étole','cape','brique',[(479,138,33,-75,16),(530,101,39,-92,21),
        (580,76,37,-105,21),(704,47,37,-128,13)],9,.66,
        detail=lambda a,x,y,d:(x,y+.32*(x-47),d))
    for i in range(9):
        x=14+8*i
        y=700+.32*(x-47)
        s.cord('Frange • étole','cape','miel',[(x,y,-128,3),(x-7,y+24,-127,2)],5)


def arm(s,k,side):
    far=k<0
    mx,my=(74,653) if far else (270,654)
    slope=.63 if far else .58
    c=(1-slope*slope)**.5
    scale=.79 if far else .98
    depth=75 if far else 100
    def at(t,u):
        offset=-t*slope/(1+max(-t,0)*(.038 if far else .015))
        return mx+k*(u*c+offset),my+t*c+u*slope
    def turn(a,x,y,d):
        return *at(y,x),d
    elbow=68 if far else 309
    shoulder=121 if far else 252
    def bend(a,x,y,d):
        if y>=605:
            return *at(-54 if y==605 else -40,k*34*scale*sin(a)),d
        return x,y,d
    sleeve=s.loft('Manche','upper_arm'+side+'+forearm'+side,'revers',[
        (469,shoulder,15,0,23),(487,shoulder,29,2,35),
        (522,shoulder+k*18,30*scale,9,36),(560,elbow-k*22,33*scale,17,39),
        (580,elbow,43*scale,27,42),(595,elbow,44*scale,depth-38,41),
        (605,elbow,34*scale,depth-31,36),(632,elbow,34*scale,depth-16,28)
    ],9,1,1,bend)
    sleeve['taux']=.50
    s.loft('Revers de manche','forearm'+side,'revers',[
        (-69,0,34*scale,depth-25,35),(-65,0,42*scale,depth-21,42),
        (-48,0,45*scale,depth-18,45),(-30,0,43*scale,depth-15,44),
        (-28,0,38*scale,depth-12,37),(-29,0,30*scale,depth-12,30),
        (-38,0,27*scale,depth-13,28)
    ],13,detail=turn)
    hand_in_pocket(s,side,scale,depth,at,29 if far else 38)


def leg(s,k,side):
    far=k<0
    thigh,shin,foot=[bone+side for bone in ('thigh','shin','foot')]
    hip,knee,ankle=(134,132,135) if far else (209,229,245)
    s.loft('Jambe',thigh+'+'+shin,'pantalon',[
        (633,hip,39,0,44),(664,hip,46,1,46),(710,hip+k*3,45,0,47),
        (763,knee,43,1,42),(809,ankle-k*5,42,1,42),(828,ankle,46,-1,44),
        (840,ankle,42,1,42),(850,ankle,32,0,33),(874,ankle,27,0,29)
    ],13,.87,detail=lambda a,x,y,d:(x,y+3*sin(3*a),d+2*cos(4*a)))
    toe=114 if far else 262
    r=56 if far else 43
    dy=-6 if far else 0
    def crease(a,x,y,d):
        return x,y+dy+(4*cos(3*a) if y<893 else 0),d
    s.loft('Bottine',foot,'cuir',[
        (868,ankle,31,1,32),(852,ankle,38,0,39),(858,ankle,40,0,41),
        (893,ankle,35,2,39),(906,ankle+k*4,37,7,48),
        (914,toe-k*6,.87*r,15,61),(926,toe,.97*r,18,66),
        (943,toe,r,19,68),(950,toe,r,19,65)
    ],15,.83,detail=crease)
    s.loft('Semelle',foot,'semelle',[(945,toe,r-1,19,67),(948,toe,r+1,19,68),
        (956,toe,r,19,68),(959,toe,r-3,19,65)],14,.72,detail=crease)
    s.cord('Couture de botte',foot,'sienne',[(ankle+34*k,858+dy,-20,2),
        (ankle+32*k,898+dy,-18,2),(ankle+34*k,946+dy,-20,2)],5)


def satchel(s):
    s.cord('Bandoulière','spine+hips','cuir',[(297,699,99,10,5),(288,684,133,10,5),
        (260,651,141,10,5),(219,607,114,10,5),(181,563,91,10,5),
        (120,485,80,10,6),(123,460,0,11,6),(128,464,-59,10,6),
        (223,580,-95,10,6),(309,630,-48,10,6),(337,666,6,10,6)],7)
    def tilt(a,x,y,d):
        return x,y-.25*(x-328),d
    bag=s.loft('Besace','hips','besace',[(665,320,41,58,34),(669,322,52,58,45),
        (692,324,54,58,54),(758,332,54,62,55),(774,333,49,63,49),
        (782,332,36,65,33)],15,.56,detail=tilt)
    bag['cadre']=(264,644,873,762,1.05)
    flap=s.loft('Rabat','hips','rabat',[(664,328,40,81,23),(673,334,47,100,23),
        (710,344,39,117,12),(719,347,34,119,10),(722,347,26,119,7)],14,.6,detail=tilt)
    flap['cadre']=(283,644,710,920,1.04)
    s.cord('Patte de cuir','hips','cuir',[(360,702,129,7,4),(367,730,129,6,4),(367,734,127,3,3)],7)
    s.cord('Fermoir doré','hips','laiton',[(360,701,135,4),(364,714,135,5)],7)
    s.cord('Passant en laiton','hips','laiton',[(272,687,138,3),(292,674,138,3),
        (300,687,138,3),(281,700,138,3)],6,True)
    s.cord('Passant en cuir','hips','besace',[(290,692,138,8,4),(294,702,133,9,5),
        (298,712,116,9,6),(301,714,99,8,6)],7)
    s.cord('Dos • attache','hips','rabat',[(329,670,10,10),(333,708,1,9),(342,758,9,8)],7)
    s.cord('Dos • rivet','hips','laiton',[(334,701,-3,4),(335,708,-3,4)],6)


def joints(s):
    p=s.point
    bones={
        'hips':(p(174,662),p(174,612)), 'spine':(p(174,612),p(186,468)),
        'neck':(p(186,468),p(187,400)), 'head':(p(187,400),p(189,224)),
        'mouth':(p(174,393,103),p(175,378,103)),
        'lid_top':(p(131,315,104),p(219,315,104)),
        'lid_bottom':(p(131,361,104),p(219,361,104)),
        'braid.R':(p(103,373,6),p(86,507,89)), 'braid.L':(p(283,370,8),p(315,505,87)),
        'cape':(p(185,462,-85),p(185,808,-147)),
        'compass':(p(163,534,103),p(161,596,103))
    }
    for side,arm,leg in [
        ('.R',[(186,468,0),(121,489,0),(69,576,31),(61,637,68),(80,665,65)],
               [(134,662,0),(132,770,5),(135,893,0),(114,929,61)]),
        ('.L',[(186,468,0),(252,489,0),(309,576,31),(285,638,94),(260,666,90)],
               [(209,662,0),(229,770,5),(245,893,0),(262,930,61)])]:
        for names,path in [(('shoulder','upper_arm','forearm','hand'),arm),(('thigh','shin','foot'),leg)]:
            for name,a,b in zip(names,path,path[1:]):
                bones[name+side]=(p(*a),p(*b))
    return bones


def build():
    s=Yara()
    face(s)
    hair(s)
    clothing(s)
    cape(s)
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
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'yara-volumes.blend'),compress=True)
        return
    s.bake(FABRICS)
    if '--couleurs' not in sys.argv:
        s.export(joints(s))


if __name__=='__main__':
    build()
