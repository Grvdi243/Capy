"""Néo — sections relevées sur neo-face.png (420 × 1048), vue orthographique."""
import sys
from pathlib import Path
from math import asin, sin, cos, tau, exp, pi
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import WORK, linear
from finition import Atelier

# Le troisième paramètre indique le grain de la matière, en mètres.
FABRICS = {
    'poche': ('e46b27','laine-feutree',.28), 'manchette': ('814632','cuir',.24),
    'peau': ('85412c',None,1), 'cheveux': ('503332','fourrure',.16),
    'manteau': ('e2662a','laine-feutree',.24), 'lin': ('edbc89','tissu-lin',.35),
    'echarpe': ('287e78','laine-feutree',.24), 'pantalon': ('282637','tissu-lin',.3),
    'revers': ('51515d','tissu-lin',.25), 'cuir': ('78402d','cuir',.38),
    'semelle': ('452920','cuir',.4), 'laiton': ('d39b51',None,1),
    'verre': ('714a2a',None,1), 'besace': ('85713c','cuir',.35),
}


class Neo(Atelier):
    def __init__(self):
        super().__init__('neo',225,118,959,1.94)

    def weights(self,obj,v,x,y,factor):
        # La découpe montre une légère rotation. Éviter les traces d'oreille,
        # de bandoulière ou de pantalon qui traverseraient les pièces mobiles.
        if obj.name=='Visage':
            width=88-.57*max(0,y-338)
            edge=min(1,max(0,(width-abs(x-225))/21),max(0,(394-y)/18),max(0,(y-244)/16))
            return 0,edge if v.co.y<-.08 else 0
        if obj['tissu']=='verre':
            return 0,1
        if obj.name.startswith(('Col haut','Tour de cou','Écharpe')):
            return factor*.72,0
        return 0,0

    def projection(self):
        super().projection()
        for obj in self.objects:
            uv=obj.data.uv_layers['Photo']
            for loop in obj.data.loops:
                x,y=self.pixel(obj.data.vertices[loop.vertex_index].co)
                if obj.name=='Visage':
                    # Recentrement des traits de la planche dans le repère du nez.
                    u=abs(x-225)
                    x=249-u+4*exp(-((y-341)/10)**2)-3*exp(-((y-366)/14)**2)
                    y-=.13*u*exp(-((y-365)/16)**2)
                elif obj['tissu']=='verre':
                    if x<225:
                        x,y=197+(x-172)*.92,219+(y-219)*.86
                    else:
                        x,y=306+(x-278)*.76,223+(y-219)*.82
                uv.data[loop.index].uv=(x/self.size[0],1-y/self.size[1])


def portrait(s):
    # Le repère de la pose neutre passe par le milieu du visage.
    axis=[0,12,22,32,44,55,64,74,85,96,103,106]
    angles=[asin(k*x/106) for k,xx in [(-1,axis[:0:-1]),(1,axis)] for x in xx]
    angles.extend(pi/2+pi*i/10 for i in range(1,10))
    lids=[]
    def blink(x,y):
        dx=abs(x-225)-44
        coverage=min(1,max(0,(32-abs(dx))/10))
        if coverage<=0 or y<291 or y>336:
            return y,0
        arch=min(10,.019*dx*dx)
        lash=295+arch
        edge=317-.009*dx*dx
        opened={291:lash-2,294:lash+1.8,298:lash+3.4,306:306+.54*arch}
        closed={291:edge-5,294:edge-1.6,298:edge-.38,306:edge-.14,314:edge,
                322:edge+.1,332:edge+.2,336:edge+9}
        at=opened.get(y,y)
        return y+coverage*(at-y),coverage*(closed[y]-at)

    def features(a,x,y,d):
        delta=0
        if cos(a)>0:
            y,delta=blink(x,y)
            d += 16*exp(-((x-225)/18)**2-((y-341)/12)**2)
            d += 5*exp(-((x-225)/13)**2-((y-330)/24)**2)
            d += 2*exp(-((abs(x-225)-44)/23)**2-((y-314)/16)**2)
            d += 5*exp(-((abs(x-225)-49)/26)**2-((y-342)/17)**2)
        lids.append(delta)
        return x,y,d
    face=s.loft('Visage','head','peau',[
        (155,225,29,-5,30),(196,225,91,-6,87),(254,225,106,0,106),
        (284,225,107,0,109),(291,225,107,0,110),(294,225,107,0,110),
        (298,225,107,0,110),(306,225,106,0,111),(314,225,106,0,111),
        (322,225,105,1,111),(332,225,104,1,111),(336,225,103,2,110),(342,225,101,2,110),
        (351,225,100,2,109),(359,225,98,3,106),(365,225,96,4,103),
        (372,225,92,5,99),(382,225,84,6,92),(395,225,69,7,78),
        (404,225,51,9,60),(411,225,26,12,35),(412,225,11,15,15)
    ],len(angles),detail=features,angles=angles)
    top=face.vertex_groups.new(name='lid_top')
    bottom=face.vertex_groups.new(name='lid_bottom')
    for v,delta in zip(face.data.vertices,lids,strict=True):
        if delta:
            if delta>0:
                top.add([v.index],delta/(42*.58),'REPLACE')
            else:
                bottom.add([v.index],-delta/(42*.42),'REPLACE')
    s.loft('Cou','neck','peau',[(360,225,43,0,41),(458,225,41,0,40)])
    for k in (-1,1):
        # Anneaux retournés vers la conque, à l'intérieur du pavillon.
        verts,faces=[],[]
        for j,(r,d) in enumerate([(.24,-13),(.81,-10),(1,4),(.93,17),(.65,22),(.47,11),(.16,7)]):
            for i in range(12):
                a=tau*i/12
                verts.append(s.point(225+k*(107+24*r*cos(a)),340+33*r*sin(a),d+7*r*cos(a)))
                if not j:
                    continue
                p=j*12+i
                q=j*12+(i+1)%12
                faces.append((p-12,q-12,q,p))
        faces.extend([list(range(12)),list(range(72,84))])
        s.mesh('Oreille','head','peau',verts,faces)['taux']=1
    # Surface continue sur le pourtour du crâne. Des sillons décalés entre
    # les anneaux donnent le relief des boucles jusque dans la nuque.
    def hair(a,x,y,d):
        v=(y-126)*tau/44
        wave=cos(14*a+.89*sin(v*.52)+.23*sin(5*a))
        ridge=cos(v+.6*cos(9*a))
        tuft=6.4*wave+5.8*ridge-1.8*wave*ridge
        return x+tuft*sin(a),y+2*cos(6*a),d+tuft*cos(a)
    s.loft('Boucles de la nuque au front','head','cheveux',[
        (123,225,25,-10,34),(131,225,58,-8,68),(143,225,78,-7,88),
        (155,224,91,-7,103),(168,224,101,-8,114),(181,224,111,-9,122),
        (194,225,119,-10,127),(207,225,124,-12,129),(220,225,128,-13,130),
        (233,225,130,-14,128),(246,225,129,-17,119),(259,225,127,-30,112),
        (272,225,122,-40,103),(285,225,116,-48,94),(298,225,111,-54,87),
        (311,225,105,-58,78),(324,225,100,-62,70),(337,225,94,-64,63),
        (350,225,85,-70,55),(363,225,75,-72,42),(376,225,57,-72,32),
        (384,225,34,-65,23),(386,225,15,-58,13)
    ],48,detail=hair)['taux']=.56
    # Chaque mèche se retourne vers le crâne à son extrémité.
    for i,(x,y,d,r) in enumerate([
        (112,209,22,19),(126,182,23,21),(148,161,22,22),(169,141,27,19),
        (199,141,42,23),(251,141,42,23),(281,141,27,19),(302,161,22,22),
        (324,182,23,21),(338,209,22,19),(140,189,72,22),(169,169,85,24),
        (202,166,93,26),(248,166,93,26),(281,169,85,24),(310,189,72,22),
        (135,209,61,21),(315,209,61,21)
    ]):
        k = 1 if x>225 else -1
        s.loft('Mèche %02d'%i,'head','cheveux',[
            (y-r,x+4*k,r*.25,d-8,r*.27),(y-.5*r,x,r*.86,d,r*.84),
            (y+.12*r,x-3*k,r,d+4,r),(y+.76*r,x+2*k,.83*r,d,r*.87),
            (y+1.35*r,x+7*k,.34*r,d-12,r*.45)
        ],7,detail=lambda a,x,y,d:(x+2*sin(3*a+y*.1),y+1.7*cos(2*a),d))['taux']=.71
    for x,sign in [(132,-1),(318,1)]:
        s.loft('Tempe','head','cheveux',[(235,x,22,44,32),(270,x,20,45,28),
            (305,x-sign*3,13,44,20),(327,x-sign*6,4,44,8)],8)
    for obj in s.objects:
        if obj['tissu']!='cheveux':
            continue
        for v in obj.data.vertices:
            x,y=s.pixel(v.co)
            d=-v.co.y/s.scale+13
            u=x-225
            radius=((u/132)**2+(d/139)**2)**.5
            if radius:
                band=250-28*d/(139*radius)
                press=max(0,min(1,(36-abs(y-band))/14))
                ratio=1-press*max(0,1-.94/radius)
                v.co=s.point(225+u*ratio,y,d*ratio-13)
        obj.data.update()


def goggles(s):
    # La sangle épouse l'ellipsoïde de la tête, y compris derrière les mèches.
    verts,faces=[],[]
    for j,(edge,r) in enumerate([(-13,-6),(-16,1),(-13,5),(13,5),(16,1),(13,-6)]):
        for i in range(32):
            a=tau*i/32
            verts.append(s.point(225+(132+r)*sin(a),250-28*cos(a)+edge,
                                 -13+(139+r)*cos(a)))
            p=j*32+i
            q=j*32+(i+1)%32
            if j:
                faces.append((p-32,p,q,q-32))
    s.mesh('Sangle en cuir','head','cuir',verts,faces)['taux']=1
    s.cord('Passant arrière','head','laiton',[(207,260,-157,3),(243,260,-157,3),
           (243,296,-157,3),(207,296,-157,3)],6,True)
    s.cord('Ardillon','head','laiton',[(225,260,-158,2.4),(225,282,-160,2.4)],5)
    for k in (-1,1):
        # Profils de révolution. Aucun fragment de la photo de la monture
        # ne traverse la surface du laiton, même vu à incidence rasante.
        def profile(name,mat,rings,n=24):
            verts,faces=[],[]
            for j,(r,z) in enumerate(rings):
                for i in range(n):
                    a=tau*i/n
                    u=r*cos(a)
                    verts.append(s.point(225+k*(53+u),219+r*.92*sin(a)+u*.14,
                                         119+z-.46*u))
                    p=j*n+i
                    q=j*n+(i+1)%n
                    if j:
                        faces.append((p-n,p,q,q-n))
            if mat=='verre':
                faces.append(list(range(len(verts)-n,len(verts))))
            return s.mesh(name,'head',mat,verts,faces)
        base=profile('Monture cuir','cuir',[(39,-26),(47,-12),(47,1),(43,7),(33,8)])
        base['taux']=1
        profile('Jonc de laiton','laiton',[(40,6),(40,15),(38,19),(32,19),(31,12)])
        lens=profile('Verre ambré','verre',[(32,12),(23,16),(10,18)])
        lens['cadre']=(134,177,724,470,1.42)
        s.cord('Boucle de réglage','head','laiton',[
            (225+k*102,211,89,3.8),(225+k*120,218,65,3.8),
            (225+k*120,253,65,3.8),(225+k*102,247,89,3.8)],6,True)
    s.cord('Pont des lunettes','head','cuir',[(202,216,126,10),(225,211,130,10),(248,216,126,10)])
    for k in (-1,1):
        s.cord('Rivet du pont','head','laiton',[(225+k*9,210,140,3.2),(225+k*9,215,140,3.2)],6)


def caban(s):
    # Une seule pièce ouverte à l'avant. Les deux côtés partagent les mêmes
    # sommets au milieu du dos. Le bas de la doublure se retourne sous l'ourlet.
    outer=[(432,68,49,10),(452,92,68,15),(480,99,76,19),(516,99,81,20),
          (567,100,83,22),(608,103,84,25),(648,108,87,28),(699,116,91,34),
          (727,118,92,36)]
    # Chaque boutonnière se raccorde à la même hauteur sur la doublure.
    # Des diagonales de plusieurs rangs créeraient des pointes en course.
    rows=outer+[(734,113,88,38)]+[(y,w-9,r-9,g+4) for y,w,r,g in reversed(outer)]
    verts,faces=[],[]
    n=23
    for j,(y,w,depth,gap) in enumerate(rows):
        limit=pi-asin((gap/w)**(1/.79))
        for i in range(n):
            t=(2*i/(n-1)-1)*limit
            u,v=sin(t),-cos(t)
            x=w*abs(u)**.79*(-1 if t<0 else 1)
            d=depth*abs(v)**.74*(-1 if v<0 else 1)
            drape=2.3*cos(8*t)*max(0,(y-566)/170)
            if j<len(outer) and i in (0,n-1):
                d+=3
            verts.append(s.point(225+x+drape*u,y+2.6*cos(4*t),d+drape*v))
            p=j*n+i
            if i and j:
                faces.append((p-n-1,p-n,p,p-1))
    pairs=len(outer)-1
    for j in range(pairs):
        a,b=j*n,(len(rows)-1-j)*n
        for edge in (0,n-1):
            faces.append((a+edge,a+n+edge,b-n+edge,b+edge))
    for edge in (0,n-1):
        faces.append(tuple(j*n+edge for j in (pairs,pairs+1,pairs+2)))
    last=(len(rows)-1)*n
    for i in range(n-1):
        faces.append((i,i+1,last+i+1,last+i))
    body=s.mesh('Caban • drap','spine+hips','manteau',verts,faces)
    body['pan']=True
    body['taux']=1
    # Coutures, empiècement dorsal et boutons en relief.
    def trim(name,material,points):
        obj=s.cord(name,'spine+hips',material,points,5)
        obj['pan']=True
        obj['taux']=1
    trim('Empiècement','manchette',[(225+x,513-.14*abs(x),d,3.7,4.7) for x,d in
         [(-89,-39),(-76,-65),(-48,-77),(0,-82),(48,-77),(76,-65),(89,-39)]])
    trim('Ourlet','manchette',[(225+x,718,d,7,6) for x,d in
         [(-108,-39),(-95,-68),(-68,-84),(-32,-92),(0,-95),(32,-92),(68,-84),(95,-68),(108,-39)]])
    for k in (-1,1):
        trim('Martingale','manchette',[(225+k*x,y,d,7,5) for x,y,d in
            [(85,584,-51),(67,585,-74),(44,585,-82)]])
        trim('Bouton laiton','laiton',[(225+k*47,582,-88,4),(225+k*47,589,-88,4)])
    for y in (515,567,617):
        trim('Brandebourg','cuir',[(257,y,81,6),(274,y,79,6)])
        trim('Bouton','laiton',[(266,y-3,85,5),(266,y+4,85,5)])


def coat(s):
    s.loft('Chemise','spine+hips','lin',[(418,224,54,0,44),(464,225,79,0,60),
        (539,225,81,1,65),(589,225,86,0,65),(603,225,84,0,58)],12,.78)['taux']=.62
    s.loft('Pantalon • bassin','hips','pantalon',[(594,224,86,0,64),
        (622,224,90,0,66),(656,224,93,0,63),(683,224,85,0,51),
        (695,224,68,0,35),(700,224,46,0,25),(702,224,27,0,14)],14,.85)['taux']=.61
    s.loft('Ceinture','hips','cuir',[(590,225,89,0,68),(594,225,92,0,72),
        (612,225,92,0,72),(615,225,89,0,68)],16,.7)
    s.cord('Braguette','hips','pantalon',[(248,611,64,2),(247,647,61,2),
        (244,660,59,2),(234,667,57,2)],5)
    caban(s)
    def fold(a,x,y,d):
        return x,y+.145*(x-225)+5*cos(a)+2*sin(3*a),d
    collar=s.loft('Col haut','spine','echarpe',[(398,222,59,-4,68),(395,223,70,-3,76),
        (399,224,79,0,85),(409,226,84,0,92),(421,228,85,0,96),
        (437,229,83,0,97),(454,231,76,0,87),(461,231,70,0,81)
    ],20,.84,detail=fold)
    collar['cadre']=(124,379,710,740,1)
    scarf=s.loft('Tour de cou','spine','echarpe',[(432,221,81,5,84),(425,221,89,6,96),
        (431,221,95,6,105),(443,223,97,5,108),(456,224,95,5,106),
        (469,227,86,5,100),(476,230,75,5,95),(478,231,65,5,87)
    ],20,.83,detail=fold)
    scarf['cadre']=(124,408,710,618,1.07)
    tail=s.loft('Écharpe • pan','spine','echarpe',[(444,204,23,84,10),(484,207,24,95,11),
        (536,208,26,94,10),(574,210,27,98,11)],10,.5)
    tail['cadre']=(179,440,941,620,1.17)
    for i in range(8):
        x=187+i*6.4
        s.cord('Frange','spine','echarpe',[(x,569,101,2.9),(x+1,593-i%3,104,2.7)],5)
    # Bandoulière à section plate et boucle posée sur le dos.
    s.cord('Bandoulière','spine','besace',[(91,659,-3,13,5),(124,618,66,13,5),
        (169,580,89,13,5),(225,528,84,13,5),(278,474,80,13,5),(291,447,9,13,5),
        (277,458,-66,13,5),(250,488,-80,13,5),(223,513,-88,13,5),(174,560,-84,13,5),
        (137,600,-64,13,5),(101,648,-32,13,5)],8)['taux']=1
    s.cord('Passant en laiton','spine','laiton',[(199,517,-97,3),(219,539,-97,3),
        (235,523,-97,3),(215,501,-97,3)],5,True)
    s.loft('Besace','hips','besace',[(634,100,27,5,32),(646,95,43,5,41),(691,87,51,10,47),
        (744,88,53,8,42),(768,96,51,6,35),(777,102,33,7,26)],12,.66)['taux']=1
    s.loft('Rabat','hips','besace',[(638,88,19,25,18),(659,77,34,41,24),
        (694,65,29,47,21),(713,56,17,43,16)],8,.65)
    s.cord('Contour du rabat','hips','cuir',[(46,663,56,3),(39,687,58,3),
           (42,707,58,3),(59,713,60,3),(82,703,62,3),(100,669,55,3)],5)
    s.cord('Attache','hips','cuir',[(55,686,67,6),(44,712,57,6),(44,729,45,5)],6)
    s.cord('Fermoir','hips','laiton',[(54,687,72,5),(49,702,69,6)],7)
    s.cord('Rabat de la besace','hips','besace',[(45,677,-22,5),(58,695,-35,5),
        (93,701,-41,5),(125,690,-30,5)],6)
    s.cord('Patte en cuir','hips','cuir',[(80,670,-40,8),(80,718,-41,8)],6)
    s.cord('Rivet','hips','laiton',[(80,697,-49,5),(80,704,-49,5)],6)


def sleeve(s,k,upper,arm,hand):
    """Le poignet plonge derrière le passepoil, le pouce suit la paume."""
    mx,my = 225+83*k,634
    slope,across = .56,.8285

    def axis(t,u):
        return mx+k*(u*across-t*slope), my+t*across+u*slope

    def turn(a,x,y,d):
        return *axis(y,x),d

    # Les anneaux tournent de l'épaule au coude. Le poignet et la paume
    # repartent de la même section oblique. Les deux bras sont en miroir.
    path=[(79,444,1,13,-.24),(83,451,1,26,-.31),(88,466,3,35,-.34),
          (96,487,7,39,-.37),(108,514,14,40,-.26),(118,535,25,42,-.15),
          (121,548,32,44,.06),(122,558,42,44,.20),(121,566,51,43,.35),
          (116,581,62,40,.51),(111,594,72,35,.56)]
    verts,faces=[],[]
    for j,(cx,cy,d,r,h) in enumerate(path):
        for i in range(12):
            angle=tau*i/12
            u=r*sin(angle)
            verts.append(s.point(225+k*(cx+u*(1-h*h)**.5),cy+u*h,d+r*cos(angle)))
            p=j*12+i
            q=j*12+(i+1)%12
            if j:
                faces.append((p-12,p,q,q-12))
    faces.append(list(range(12)))
    sleeve=s.mesh('Manche',upper+'+'+arm,'manteau',verts,faces)
    sleeve['taux']=1
    sleeve['coude']=True
    sleeve['cadre']=(53,442,711,855,.875)
    s.cord('Écusson',upper,'cuir',[(225+k*101,470,37,14,4),
           (225+k*109,480,40,17,5),(225+k*116,491,42,17,5),(225+k*120,499,43,14,4)],6)
    s.loft('Poignet',arm,'manchette',[
        (-61,0,35,64,37),(-57,0,43,66,42),(-50,0,44,69,44),
        (-30,0,42,76,43),(-26,0,38,77,41),(-26,0,29,77,30),(-37,0,26,75,27)
    ],14,detail=turn)
    s.loft('Patte de manche',arm,'cuir',[
        (-55,24,7,103,4),(-39,24,7,109,5),(-35,24,4,110,4)
    ],6,detail=turn)
    s.cord('Pression',arm,'laiton',[(*axis(t,24),114,3.8) for t in (-45,-39)],6)
    s.loft('Paume',hand,'peau',[
        (-48,0,16,73,18),(-27,0,22,78,21),(-11,0,23,80,18),
        (2,0,24,79,16),(10,0,21,75,12),(15,0,15,73,9)
    ],12,detail=turn)['taux']=1
    s.cord('Pouce',hand,'peau',[(*axis(t,u),d,r) for t,u,d,r in
        [(-18,-12,81,8),(-7,-22,82,9),(2,-28,84,8),(10,-30,85,6),(13,-29,85,3)]],8)
    for u,end in [(-16,32),(-5,37),(6,34),(17,28)]:
        s.loft('Doigt','grip'+hand[-2:]+'+tips'+hand[-2:],'peau',[
            (2,u,6.6,79,12),(14,u*1.05,5.9,76,9),
            (end-6,u*1.25,5,73,6),(end,u*1.25,2.7,70,3.3)
        ],6,detail=turn)['taux']=1

    # Poche plaquée dont le fond et les coins reviennent dans le drap.
    half=39
    def rim(u):
        return 106-19*(u/half)**2-13*(u/half)
    rows=[(-3,1,0),(6,1,0),(29,.96,-5),(48,.87,-12),(56,.62,-20)]
    verts,faces=[],[]
    cols=9
    for j,(t,width,drop) in enumerate(rows):
        for i in range(cols):
            u=(2*i/(cols-1)-1)*half
            x,y=axis(0,u)
            x=mx+(x-mx)*width-k*(j/4)*9
            y=my+(y-my)*(1-j/4)+t
            verts.append(s.point(x,y,rim(u)+drop))
            if i and j:
                p=j*cols+i
                faces.append((p-cols-1,p-1,p,p-cols))
    border=list(range(cols))+list(range(cols*2-1,len(verts),cols))
    border+=list(range(len(verts)-2,len(verts)-cols-1,-1))+list(range(len(verts)-2*cols,0,-cols))
    start=len(verts)
    for i,index in enumerate(border):
        x,y=s.pixel(verts[index])
        verts.append(s.point(x-k*9,y,36))
        nxt=(i+1)%len(border)
        faces.append((index,start+i,start+nxt,border[nxt]))
    pocket=s.mesh('Poche en biais','spine+hips','poche',verts,faces)
    pocket['pan']=True
    path=[(*axis(0,u),rim(u),8,3.8) for u in [half*(i/4-1) for i in range(cols)]]
    s.cord('Passepoil','spine+hips','manchette',path,6)['pan']=True


def limbs(s):
    for k,side in [(-1,'.R'),(1,'.L')]:
        def x(offset):
            return 225+k*offset
        upper,arm,hand = [part+side for part in ('upper_arm','forearm','hand')]
        thigh,shin,foot = [part+side for part in ('thigh','shin','foot')]
        sleeve(s,k,upper,arm,hand)
        s.loft('Jambe',thigh+'+'+shin,'pantalon',[
            (620,x(43),42,0,48),(681,x(47),51,0,54),(739,x(51),49,0,49),
            (785,x(55),45,2,46),(809,x(56),47,0,49),(842,x(60),42,0,42),(866,x(60),39,0,40)
        ],12,.86)
        s.loft('Revers',shin,'revers',[(834,x(60),43,0,44),(840,x(60),49,0,48),
            (868,x(61),48,0,47),(877,x(61),41,0,42)],12,.78,
            detail=lambda a,u,v,d:(u,v-k*.08*(u-x(60)),d))
        toe=69
        s.loft('Bottine',foot,'cuir',[
            (854,x(60),33,0,37),(877,x(60),34,0,40),(898,x(60),35,0,42),
            (907,x(63),38,6,49),(917,x(toe-5),44,17,61),
            (928,x(toe),47,21,69),(947,x(toe),49,21,69)
        ],14,.8)['taux']=1
        for y in (888,900):
            d=45 if y==888 else 51
            s.cord('Lacet',foot,'semelle',[(x(40),y+3,d-8,2.6),(x(59),y,d,2.7),(x(82),y+2,d-8,2.6)],5)
        w=49
        s.loft('Semelle',foot,'semelle',[(941,x(toe),w+1,21,72),(946,x(toe),w+3,21,73),
            (956,x(toe),w+2,21,72),(959,x(toe),w-3,21,68)],14,.76)['taux']=1


def build():
    s=Neo()
    portrait(s)
    goggles(s)
    coat(s)
    limbs(s)
    s.simplify()
    s.scene.cycles.preview_samples=6
    s.scene.render.film_transparent=False
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_camera_zoom=14
    for name,(color,_,_) in FABRICS.items():
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=(*linear(color),1)
        s.materials[name]=mat
    for obj in s.objects:
        obj.data.materials.append(s.materials[obj['tissu']])
    if '--volumes' in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=str(WORK/'neo-volumes.blend'),compress=True)
    s.scene.render.film_transparent=True
    s.silhouette()
    return s


def skeleton(s):
    p=s.point
    points={
        'hips':(p(225,658),p(225,603)),
        'spine':(p(225,603),p(225,453)),
        'neck':(p(225,453),p(225,386)),
        'head':(p(225,386),p(225,187)),
        'mouth':(p(225,367,105),p(225,354,105)),
        'lid_top':(p(181,291,107),p(269,291,107)),
        'lid_bottom':(p(181,333,107),p(269,333,107))
    }
    for k,side in [(-1,'.R'),(1,'.L')]:
        points['coat'+side]=(p(225+k*65,555,75),p(225+k*65,726,89))
        # L'axe de flexion traverse les quatre doigts dans la largeur de
        # la paume. Le crochet de la seconde phalange retient la poignée.
        for bone,t,d in [('grip',8,78),('tips',22,74)]:
            points[bone+side]=tuple(p(225+k*(83-t*.56)+u*.8285,
                                     634+t*.8285+k*u*.56,d) for u in (0,22))
        for chain,xyz in [
            (('shoulder','upper_arm','forearm','hand'),
             [(0,453,0),(79,465,0),(122,554,32),(99,611,78),(77,643,77)]),
            (('thigh','shin','foot'),
             [(45,652,0),(55,779,6),(60,888,0),(73,931,68)])
        ]:
            joints=[p(225+k*x,y,d) for x,y,d in xyz]
            for name,a,b in zip(chain,joints,joints[1:]):
                points[name+side]=(a,b)
    return points


if __name__ == '__main__':
    studio = build()
    if '--volumes' not in sys.argv:
        studio.bake(FABRICS)
        if '--couleurs' not in sys.argv:
            studio.export(skeleton(studio))
