"""Iris, planche 01. Coordonnées relevées sur iris-face.png, 379 × 1048."""
from math import asin, atan2, cos, exp, pi, sin, tau
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import Studio, WORK, linear

# Les tons de base de characters.js se prolongent sur les parties hors champ.
FABRICS={
    'peau':('f2af82',None,1), 'cheveux':('a34224','fourrure',.15),
    'reflet':('c35e31','fourrure',.15), 'roux':('81311f','fourrure',.15),
    'manteau':('1b9991','laine-feutree',.35), 'revers':('346d72','laine-feutree',.31),
    'lin':('f6dcb5','tissu-lin',.28), 'echarpe':('fab738','laine-feutree',.23),
    'tricot':('ffc24a','tricot',.22), 'bleu':('368680','toile-salopette',.23),
    'pantalon':('443446','tissu-lin',.26), 'prune':('82445a','tissu-lin',.24),
    'cuir':('75412d','cuir',.33), 'lacets':('9f6448','cuir',.3),
    'semelle':('3c231c','cuir',.35), 'besace':('b1492e','cuir',.29),
    'rabat':('913024','cuir',.24), 'laiton':('d7a24f',None,1),
    'bois':('f2c487','bois-planches',.6), 'mine':('29202c',None,1)
}


class Iris(Studio):
    def __init__(self):
        super().__init__('iris',181,147,957,1.96)
        self.face_origin=(68,432)

    def foreground(self,y,r,g,b):
        # Conserver la peau claire et les mèches cuivrées, exclure l'ombre du sol.
        return y<self.sole and ((r<.79 or g<.72 or b<.67) if y<938 else g<.39)

    def weights(self,obj,vert,x,y,factor):
        name=obj.name
        if name=='Visage':
            # Conserver les deux reflets, les taches de rousseur et les dents.
            keep=vert.co.y<-.09 and 89<x<249 and 272<y<403
            return factor,float(keep)
        if name.startswith(('Oreille','Cou •')):
            return factor*.64,0
        if obj['os'].startswith('hand.') or name.startswith(('Crayon','Doublure','Dos •','Couture')):
            return 0,0
        if name.startswith(('Semelle','Ceinture','Passant','Pantalon •','Bouton','Bord •',
                            'Poche','Revers de manche','Col de laine','Élastique')):
            return 0,0
        if name.startswith('Jambe'):
            factor*=max(0,min(1,(y-714)/34))
        if name.startswith('Pan •'):
            factor*=max(0,min(1,(614-y)/35))*.7
        if name.startswith('Manche'):
            factor*=max(0,min(1,(578-y)/31))*max(0,min(1,(-vert.normal.y-.08)*1.6))
        if name.startswith('Besace'):
            factor*=max(0,min(1,(-vert.normal.y-.33)*2.1))
        if name.startswith('Écharpe'):
            factor*=max(0,min(1,(y-429)/16))
        if name.startswith('Bottine'):
            factor*=max(0,min(1,(-vert.normal.y-.24)*2.5))*max(0,min(1,(y-862)/14))
        if name.startswith('Chemise'):
            return factor,factor
        return factor,0


def face(s):
    # Resserrement des méridiens aux yeux. L'œil de gauche sur la planche est
    # légèrement plus bas et plus étroit. Chaque courbe garde son propre reflet.
    angles=[asin((x-177)/94) for x in
            (83,87,94,100,109,117,127,136,144,153,161,170,181,192,204,215,226,236,249,262,271)]
    angles.extend(pi/2+pi*i/12 for i in range(1,12))
    travel=[]
    def sculpt(a,x,y,d):
        delta=0
        if cos(a)>0:
            if 310<=y<=351:
                far=x<158
                dx=(x-117)*1.21 if far else x-204
                w=max(0,min(1,(33-abs(dx))/10))
                rise=min(9,.02*dx*dx)
                lash=312+rise
                end=335-.35*rise
                opened={310:lash-2,313:lash+1.9,317:lash+3.1,324:324+.36*rise}
                closed={310:end-3,313:end-.32,317:end-.2,324:end-.1,332:end,
                        340:end+.14,347:end+.25,351:end+9}
                at=opened.get(y,y)
                delta=(closed[y]-at)*w
                y+=w*(at-y+(5 if far else 0))
            d+=15*exp(-((x-154)/14)**2-((y-361)/9)**2)
            d+=5*exp(-((x-154)/10)**2-((y-351)/16)**2)
            for eye in (117,204):
                d+=4*exp(-((x-eye)/23)**2-((y-359)/14)**2)
                d+=2*exp(-((x-eye)/23)**2-((y-333)/16)**2)
        travel.append(delta)
        return x,y,d
    head=s.loft('Visage','head','peau',[
        (204,181,36,0,45),(225,179,73,3,80),(257,178,89,3,94),
        (282,177,93,4,99),(301,177,94,6,100),
        *((y,177,94,7,101) for y in (310,313,317,324,332,340,347,351)),
        (358,176,93,8,101),(364,176,92,9,101),(371,175,91,9,99),
        (378,174,88,9,96),(385,173,85,11,94),(392,172,80,13,91),
        (400,170,72,16,84),(408,168,61,19,75),(415,167,47,22,63),
        (421,165,32,28,47),(424,163,14,32,27)
    ],len(angles),detail=sculpt,angles=angles)
    top=head.vertex_groups.new(name='lid_top')
    bottom=head.vertex_groups.new(name='lid_bottom')
    for v,delta in zip(head.data.vertices,travel,strict=True):
        if delta>0:
            top.add([v.index],delta/(46*.58),'REPLACE')
        elif delta<0:
            bottom.add([v.index],-delta/(46*.42),'REPLACE')
    s.loft('Cou • nuque','neck','peau',[(390,182,32,0,39),(463,182,32,0,36)])
    for k,x,r in ((-1,79,20),(1,277,29)):
        s.loft('Oreille','head','peau',[
            (320,x-k*3,8,8,7),(324,x,r*.8,9,17),(340,x,r,10,20),
            (360,x-k*2,r,12,17),(378,x-k*5,.7*r,10,14),(386,x-k*9,8,6,8)
        ],16)


def hair(s):
    tones=[]
    def tint(obj):
        shades=obj.data.attributes.new('Cuivre','FLOAT','POINT')
        for value,tone in zip(shades.data,tones,strict=True):
            value.value=tone
        tones.clear()

    def ridges(a,x,y,d):
        # Méridiens autour de l'axe oblique du chignon. Les mèches restent
        # jointives dans la nuque pendant les rotations de la tête.
        u=.67*(x-183)+.75*(d+30)
        v=-.54*(x-183)-.70*(y-304)+.47*(d+30)
        t=atan2(v,u)+.0027*(y-300)+.03*sin(.03*y+3*a)
        tones.append(.46+.39*cos(9*t-.6)+.13*sin(5*t+y*.01))
        wave=min(1,(u*u+v*v)/1300)*((5-2*cos(a))*cos(9*t)+1.5*sin(6*t))
        return x+wave*sin(a),y+1.7*cos(9*a),d+wave*cos(a)
    cap=s.loft('Chevelure tirée','head','cheveux',[
        (192,182,23,-6,32),(197,184,52,-7,57),(207,183,78,-9,82),
        (221,183,91,-8,103),(241,184,106,-7,111),(263,184,112,-17,110),
        (283,185,117,-34,96),(293,186,119,-39,94),(305,186,119,-43,91),
        (316,187,118,-48,89),(328,187,115,-53,86),
        (350,189,106,-64,74),(371,190,92,-67,63),(390,195,74,-64,49),
        (401,198,53,-57,37),(405,198,27,-53,21)
    ],44,detail=ridges)
    tint(cap)
    for x,k in [(85,-1),(266,1)]:
        s.loft('Tempe','head','cheveux',[(235,x-k*11,15,51,19),
            (263,x,22,55,26),(291,x,19,53,26),(320,x,12,43,20),
            (347,x,5,39,9)],9)
    # La raie sépare deux grandes mèches balayées vers les tempes.
    locks=[
        [(182,231,96,10),(164,224,109,21),(142,229,111,28),(118,241,108,31),
         (98,261,98,30),(82,284,83,27),(68,304,70,21),(52,316,62,12),(39,317,55,6),(31,311,49,1)],
        [(173,231,98,9),(194,231,114,19),(215,238,115,22),(232,253,110,24),
         (246,271,99,24),(261,290,88,22),(278,304,74,14),(292,308,65,6),(298,303,57,1.5)]
    ]
    for i,points in enumerate(locks):
        bang=s.cord('Frange balayée','head','cheveux',points,12)
        bang['cadre']=(27 if i==0 else 158,193,708 if i==0 else 868,478,.94)
        s.cord('Ruban de cuivre','head','reflet',[
            (x,y-r*.41,d+.8*r,r*.18,r*.16) for x,y,d,r in points],6)
    s.cord('Épi central','head','roux',[(174,230,115,4),(168,239,122,10),
        (159,257,121,9),(148,275,116,6),(136,289,110,1)],8)
    def curve(points):
        # Intercaler les demi-pas d'une spline de Catmull-Rom sur les
        # deux mèches qui longent le visage, jusqu'aux pointes effilées.
        dense=[]
        for i in range(len(points)-1):
            dense.append(points[i])
            dense.append(tuple((-a+9*b+9*c-d)/16 for a,b,c,d in zip(
                points[max(0,i-1)],points[i],points[i+1],points[min(len(points)-1,i+2)])))
        return dense+[points[-1]]
    for points in [
        [(82,281,55,14),(77,316,54,13),(80,346,45,9),(75,381,42,6),
         (68,401,42,5),(73,413,44,4),(85,424,45,3),(86,431,46,2),(78,437,43,.6)],
        [(246,286,75,14),(260,318,66,12),(270,352,54,10),(271,371,52,7),
         (264,391,51,6),(267,403,54,5),(281,416,58,4),(283,424,60,2),(278,431,57,.7)],
        [(150,206,80,5),(122,211,85,8),(98,229,75,7),(70,250,59,4),(53,270,49,2),(46,292,43,.6)],
        [(150,205,51,4),(100,220,57,3),(72,232,49,2),(56,230,46,.6)],
        [(265,228,-24,8),(284,256,-32,7),(303,273,-32,4),(315,279,-29,3),(326,273,-26,1)],
        [(266,192,-43,5),(288,178,-46,3),(298,167,-44,2),(294,157,-45,1.4),(286,151,-47,.6)]
    ]:
        s.cord('Mèche libre','head','cheveux',curve(points) if len(points)>7 else points,7)
    def twist(a,x,y,d):
        u=a+.014*(y-185)+.04*sin(3*a)
        tones.append(.48+.43*cos(9*u+.62)+.08*cos(4*a))
        r=6*cos(9*u)+1.2*sin(18*u)
        return x+r*sin(a),y+2*cos(6*a),d+r*cos(a)
    bun=s.loft('Chignon enroulé','head','cheveux',[
        (149,243,14,-63,22),(154,239,33,-65,38),(164,239,47,-69,50),
        (179,244,56,-72,59),(201,251,61,-76,61),(219,253,58,-76,57),
        (238,254,51,-72,54),(250,253,37,-68,41),(255,253,17,-66,23)
    ],36,detail=twist)
    tint(bun)
    s.cord('Élastique du chignon','head','cuir',[(194,202,-16,6),(225,194,-4,7),
        (249,202,-6,7),(269,215,-13,7),(281,239,-17,6)],7)
    # Les deux pointes et le corps du crayon traversent le chignon.
    for title,mat,path in [
        ('Mine gauche','mine',[(120,.5),(134,5)]),('Bois gauche','bois',[(133,5),(150,9)]),
        ('Fût','cuir',[(149,9),(321,8)]),('Bois droit','bois',[(320,8),(335,6)]),
        ('Mine droite','mine',[(334,6),(350,.6)])]:
        s.cord('Crayon • '+title,'head',mat,[(x,174+(x-120)*.273,-46,r) for x,r in path],8)


def clothing(s):
    s.loft('Chemise','spine+hips','lin',[(442,170,44,2,47),(483,166,68,6,58),
        (540,163,72,8,62),(589,160,79,6,67),(604,159,79,6,61)],14,.83)
    s.loft('Ceinture','hips','cuir',[(584,161,80,5,68),(588,161,83,6,71),
        (608,161,85,6,71),(612,161,82,6,67)],14,.82)
    s.loft('Pantalon • taille','hips','pantalon',[(601,163,78,3,64),(626,164,85,3,65),
        (658,165,83,4,56),(677,167,69,2,42),(690,169,33,1,18)],14,.87)
    for k in (-1,1):
        cx=100 if k<0 else 218
        def folds(a,x,y,d):
            return x,y-.17*k*(x-cx)+3*cos(3*a),d+2.6*cos(5*a)
        if k<0:
            rows=[(442,132,19,-2,44),(478,116,24,1,64),(522,102,24,0,73),
                  (581,90,25,0,79),(650,78,25,0,83),(721,66,23,0,81),(735,65,21,0,78)]
        else:
            rows=[(442,216,25,0,49),(477,220,43,0,70),(514,218,49,1,78),
                  (576,213,53,4,83),(644,215,56,4,88),(728,221,56,5,91),(741,221,54,4,86)]
        panel=s.loft('Pan • redingote','spine+hips','revers',rows,9,.62,1,folds)
        panel['taux']=.68
        panel['cuisse']='thigh.L' if k>0 else 'thigh.R'
    s.loft('Dos • pli creux','spine+hips','revers',[(442,177,49,-38,30),
        (477,178,78,-46,36),(549,175,88,-48,42),(627,168,95,-52,42),
        (716,164,109,-50,43),(730,163,108,-49,39)],16,.78)
    for k in (-1,1):
        s.cord('Couture princesse','spine+hips','manteau',[
            (178+k*52,476,-73,2),(174+k*46,555,-87,2),(167+k*44,634,-92,2),
            (164+k*59,728,-87,2)],5)
    for x,y,z in [(109,527,77),(100,568,81),(86,636,85),(175,609,89)]:
        s.loft('Bouton laiton','spine+hips','laiton',[
            (y-7,x+2,3,z,3),(y,x,6,z,5),(y+7,x-2,3,z,3)],8)
    # Le pli extérieur croise le col, avec un pan lesté de sept franges.
    def fold(a,x,y,d):
        return x,y-.17*(x-181)-5*cos(2*a)+3*sin(3*a),d
    s.loft('Col de laine','spine','echarpe',[(424,180,49,3,60),(416,180,65,1,74),
        (421,181,74,0,83),(434,181,78,0,89),(450,181,79,0,93),(468,180,71,1,87)
    ],20,.87,detail=fold)
    scarf=s.loft('Écharpe croisée','spine','echarpe',[(447,180,72,5,83),(439,182,82,6,95),
        (446,183,91,5,102),(460,184,94,5,108),(476,184,90,4,102),
        (488,181,77,5,96),(493,181,66,7,87)],22,.87,detail=fold)
    scarf['cadre']=(86,412,710,625,1.04)
    tail=s.loft('Pan de laine','spine','echarpe',[(460,202,18,85,14),(490,193,25,97,13),
        (524,189,25,99,10),(546,188,25,98,10)],12,.61)
    tail['cadre']=(160,452,943,622,1.12)
    for i in range(7):
        x=164+8*i
        s.cord('Frange de laine','spine','echarpe',[(x,542,102,3.8),(x+i-3,567+3*sin(i/2),103,3)],6)
    s.cord('Chaînette','spine','cuir',[(131,482,78,2),(149,520,82,2),(172,476,87,2)],5)
    s.loft('Médaillon','spine','laiton',[(511,149,3,84,5),(519,149,7,85,6),(526,149,3,85,4)],8)


def satchel(s):
    # La sangle contourne l'épaule droite et rejoint la hanche gauche.
    s.cord('Bandoulière','spine+hips','besace',[(255,684,91,9,4),(249,673,136,9,4),
        (226,646,138,10,5),(191,604,114,10,5),
        (144,548,89,10,5),(109,490,79,10,6),(112,470,55,10,6),(119,455,0,11,6),
        (125,461,-60,11,7),(157,498,-89,10,6),(217,559,-94,10,6),
        (272,609,-76,10,6),(302,628,-34,10,6),(311,659,8,10,6)],7)
    def tilt(a,x,y,d):
        return x,y-.22*(x-290),d
    bag=s.loft('Besace','hips','besace',[(642,282,41,38,34),(646,284,53,38,45),
        (669,286,56,38,54),(731,298,55,42,55),(749,299,49,43,49),
        (760,297,36,45,33)],15,.56,detail=tilt)
    bag['cadre']=(222,617,713,767,1)
    flap=s.loft('Rabat','hips','rabat',[(642,284,41,61,23),(655,286,52,80,23),
        (690,296,49,97,12),(701,298,43,99,10),(705,297,30,99,7)],14,.6,detail=tilt)
    flap['cadre']=(222,616,865,769,1)
    s.cord('Patte de cuir','hips','cuir',[(318,682,109,7,4),(326,714,109,6,4),(326,718,108,3,3)],7)
    s.cord('Fermoir doré','hips','laiton',[(318,684,114,4),(320,694,115,5)],7)
    s.cord('Passant en laiton','hips','laiton',[(226,663,142,3),(244,651,142,3),
        (251,662,142,3),(234,674,142,3)],6,True)
    s.cord('Dos • attache','hips','rabat',[(299,652,-9,10),(305,690,-18,9),(311,737,-12,8)],7)
    s.cord('Dos • rivet','hips','laiton',[(305,681,-22,4),(306,688,-22,4)],6)


def arm(s,k,side):
    # Repère local du poignet. Les valeurs positives de t entrent dans la poche.
    far=k<0
    mx,my=(67,627) if far else (231,626)
    slope=.63 if far else .61
    c=(1-slope*slope)**.5
    scale=.76 if far else 1
    depth=67 if far else 105
    def at(t,u):
        offset=-t*slope/(1+max(-t,0)*(.042 if far else .004))
        return mx+k*(u*c+offset),my+t*c+u*slope
    def turn(a,x,y,d):
        return *at(y,x),d
    upper,fore,hand=(bone+side for bone in ('upper_arm','forearm','hand'))
    elbow=71 if far else 279
    shoulder=121 if far else 237
    def bend(a,x,y,d):
        if y>=585:
            return *at(-54 if y==585 else -40,k*wrist*sin(a)),d
        return x,y,d
    wrist=34*scale
    sleeve=s.loft('Manche',upper+'+'+fore,'revers',[
        (462,shoulder,15,0,23),(473,shoulder,29,2,35),
        (501,shoulder+k*18,35*scale,9,41),(540,elbow-k*10,41*scale,17,45),
        (559,elbow,42*scale,25,42),(577,elbow,43*scale,depth-38,41),
        (585,elbow,wrist,depth-31,36),(605,elbow,wrist,depth-16,28)
    ],9,1,1,bend)
    sleeve['taux']=.69
    s.loft('Revers de manche',fore,'revers',[
        (-61,0,32*scale,depth-31,32),(-57,0,41*scale,depth-27,41),
        (-45,0,44*scale,depth-23,44),(-25,0,43*scale,depth-16,42),
        (-20,0,38*scale,depth-13,37),(-22,0,30*scale,depth-13,30),
        (-31,0,27*scale,depth-11,28)
    ],14,detail=turn)
    s.loft('Bouton de manche',fore,'laiton',[
        (-45,26*scale,3,depth+13,3),(-38,26*scale,6,depth+16,4),
        (-32,26*scale,3,depth+17,3)],8,detail=turn)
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
    half=29 if far else 38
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


def leg(s,k,side):
    far=k<0
    thigh,shin,foot=[bone+side for bone in ('thigh','shin','foot')]
    hip,knee,ankle=(126,135,141) if far else (203,230,239)
    s.loft('Jambe',thigh+'+'+shin,'pantalon',[
        (617,hip,38,0,44),(656,hip,45,1,46),(702,hip,43,0,46),
        (757,knee-6,40,1,41),(788,knee-1,36,1,39),(812,knee,35,0,35)
    ],14,.88)
    s.loft('Ourlet de velours',shin,'prune',[(795,knee,35,0,36),(799,knee,42,0,42),
        (821,knee+1,41,0,42),(827,knee+1,36,0,36)],14,.8,
        detail=lambda a,x,y,d:(x,y-.13*(x-knee)+2*cos(3*a),d))
    sock=s.loft('Chaussette',shin,'tricot' if far else 'bleu',[
        (813,knee,30,0,32),(832,knee+1,29,0,31),
        (852,ankle-2,28,0,30),(881,ankle,27,0,29)
    ],12)
    sock['cadre']=(94,804,712,927,1) if far else (196,803,804,925,1)
    if far:
        s.loft('Rayure de laine',shin,'cuir',[(842,138,29,0,31),(849,138,29,0,31)],12)
    else:
        s.cord('Jacquard',shin,'revers',[
            (235+29*sin(tau*i/16),848+4*cos(i*pi/2),31*cos(tau*i/16),2)
            for i in range(16)],5,True)
    toe=114 if far else 254
    r=62 if far else 39
    def crease(a,x,y,d):
        return x,y+(3*cos(3*a) if y<895 else 0),d
    s.loft('Bottine',foot,'cuir',[
        (861,ankle,32,1,34),(866,ankle,35,0,37),(894,ankle,32,2,38),
        (903,ankle-4 if far else ankle+4,36,7,48),
        (912,toe+8 if far else toe-5,.84*r,15,59),
        (922,toe,.97*r,18,65),(939,toe,r,19,68),(946,toe,r,19,65)
    ],14,.83,detail=crease)
    s.loft('Semelle',foot,'semelle',[(939,toe,r-1,19,67),(944,toe,r+1,19,68),
        (953,toe,r,19,68),(957,toe,r-3,19,65)],14,.72)
    for i in range(4):
        x=ankle+(-13-i*4 if far else 5+i*1.7)
        y=879+8*i
        z=33+8*i
        s.cord('Lacet',foot,'lacets',[(x-18,y+3,z-6,2.2),(x,y,z+1,2.3),(x+18,y-4,z-6,2.2)],6)
    if far:
        s.cord('Boucle du lacet',foot,'lacets',[(117,887,34,2),(109,875,36,2),
            (102,873,35,2),(98,877,35,2),(101,882,35,2),(116,885,37,2)],6)


def joints(s):
    p=s.point
    bones={
        'hips':(p(165,650),p(165,600)), 'spine':(p(165,600),p(178,458)),
        'neck':(p(178,458),p(181,393)), 'head':(p(181,393),p(183,218)),
        'mouth':(p(159,389,102),p(160,374,102)),
        'lid_top':(p(117,309,104),p(204,309,104)),
        'lid_bottom':(p(117,355,104),p(204,355,104))
    }
    for side,arm,leg in [
        ('.R',[(178,458,0),(118,480,0),(72,557,25),(54,611,61),(73,639,57)],
               [(127,649,0),(133,762,5),(141,887,0),(110,928,61)]),
        ('.L',[(178,458,0),(241,478,0),(280,562,27),(244,610,89),(221,638,85)],
               [(204,649,0),(222,762,5),(239,887,0),(254,930,61)])]:
        for names,path in [(('shoulder','upper_arm','forearm','hand'),arm),(('thigh','shin','foot'),leg)]:
            for name,a,b in zip(names,path,path[1:]):
                bones[name+side]=(p(*a),p(*b))
    return bones


def build():
    s=Iris()
    face(s)
    hair(s)
    clothing(s)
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
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'iris-volumes.blend'),compress=True)
        return
    s.bake(FABRICS)
    if '--couleurs' not in sys.argv:
        s.export(joints(s))


if __name__=='__main__':
    build()
