"""Néo — sections relevées sur neo-face.png (420 × 1048), vue orthographique."""
import sys
from pathlib import Path
from math import asin, sin, cos, tau, exp, pi
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import Studio, WORK, linear

# Le troisième paramètre indique le grain de la matière, en mètres.
FABRICS = {
    'poche': ('e46b27','laine-feutree',.28), 'manchette': ('814632','cuir',.24),
    'peau': ('88442d',None,1), 'cheveux': ('39242a','fourrure',.16),
    'manteau': ('e8742c','laine-feutree',.4), 'lin': ('edbc89','tissu-lin',.35),
    'echarpe': ('287e78','laine-feutree',.24), 'pantalon': ('282637','tissu-lin',.3),
    'revers': ('51515d','tissu-lin',.25), 'cuir': ('78402d','cuir',.38),
    'semelle': ('452920','cuir',.4), 'laiton': ('d39b51',None,1),
    'verre': ('714a2a',None,1), 'besace': ('85713c','cuir',.35),
}


def portrait(s):
    # Davantage de sommets à la hauteur des iris, à nombre de faces constant.
    angles=[asin((x-225)/106) for x in
            (119,122,133,152,172,183,192,204,216,225,236,247,258,268,277,286,297,306,315,324,331)]
    angles.extend(pi/2+pi*i/12 for i in range(1,12))
    lids=[]
    def blink(x,y):
        # Le bord sombre est à 295 px sur l'œil proche et 299 sur l'autre.
        # Les lignes du maillage épousent sa courbe. À la fermeture, conserver
        # la bande du cil à sa taille et replier le blanc de l'œil dessous.
        far=x>248
        dx=(x-291 if far else x-204)*(1.17 if far else 1)
        coverage=min(1,max(0,(33-abs(dx))/10))
        if coverage<=0 or y<291 or y>336:
            return y,0
        shift=4 if far else 0
        arch=min(10,.019*dx*dx)
        lash=295+arch
        edge=318-arch*.37
        opened={291:lash-2,294:lash+1.8,298:lash+3.4,306:306+.54*arch}
        closed={291:edge-3,294:edge-.3,298:edge-.22,306:edge-.14,314:edge,
                322:edge+.1,332:edge+.2,336:edge+9}
        at=opened.get(y,y)+shift
        delta=closed[y]+shift-at
        return y+coverage*(at-y),coverage*delta

    def features(a,x,y,d):
        # Relief sous la projection. Le sourire et les yeux viennent de la photo.
        delta=0
        if cos(a)>0:
            y,delta=blink(x,y)
            d += 19*exp(-((x-253)/17)**2-((y-341)/12)**2)
            d += 5*exp(-((x-253)/14)**2-((y-330)/24)**2)
            for eye in (204,293):
                d += 2*exp(-((x-eye)/23)**2-((y-314)/16)**2)
                d += 5*exp(-((x-eye)/26)**2-((y-342)/16)**2)
        lids.append(delta)
        return x,y,d
    face=s.loft('Visage','head','peau',[
        (155,224,29,-5,30),(180,225,77,-6,77),(220,225,99,-4,98),
        (254,225,106,0,106),(284,225,107,0,109),(291,225,107,0,110),
        (294,225,107,0,110),
        (298,225,107,0,110),(306,225,106,0,111),(314,225,106,0,111),
        (322,225,105,1,111),(332,225,104,1,111),(336,226,103,2,110),(342,226,101,2,110),
        (351,227,100,2,109),(359,228,98,3,106),(365,229,96,4,103),
        (372,230,92,5,99),(382,231,84,6,92),(395,232,69,7,78),
        (404,233,51,9,60),(411,235,26,12,35),(412,235,11,15,15)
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
    for x,dx in [(128,-1),(332,1)]:
        s.loft('Oreille','head','peau',[
            (304,x,6,0,9),(311,x,23,0,15),(332,x-dx,30 if dx<0 else 23,0,22),
            (352,x,26 if dx<0 else 20,0,20),(370,x,16,0,13),(375,x,6,0,4)
        ],9,smooth=1)
    # Surface continue sur le pourtour du crâne. Des sillons décalés entre
    # les anneaux donnent le relief des boucles jusque dans la nuque.
    def hair(a,x,y,d):
        v=(y-126)*tau/39
        wave=cos(17*a+1.6*sin(v*.46)+.45*sin(5*a))
        ridge=cos(v+.86*cos(9*a)+.24*sin(5*a))
        tuft=3.8*wave+3.9*ridge-1.6*wave*ridge
        return x+tuft*sin(a),y+3*cos(6*a),d+tuft*cos(a)
    s.loft('Boucles de la nuque au front','head','cheveux',[
        (123,238,25,-10,34),(131,228,58,-8,68),(143,225,78,-7,88),
        (155,224,91,-7,103),(168,224,101,-8,114),(181,224,111,-9,122),
        (194,225,119,-10,127),(207,225,124,-12,129),(220,225,128,-13,130),
        (233,225,130,-14,128),(246,225,129,-17,119),(259,225,127,-30,112),
        (272,225,122,-40,103),(285,225,116,-48,94),(298,225,111,-54,87),
        (311,225,105,-58,78),(324,225,100,-62,70),(337,225,94,-64,63),
        (350,225,85,-70,55),(363,225,75,-72,42),(376,225,57,-72,32),
        (384,225,34,-65,23),(386,225,15,-58,13)
    ],48,detail=hair)
    # Chaque mèche se retourne vers le crâne à son extrémité.
    for i,(x,y,d,r) in enumerate([
        (116,210,29,17),(133,184,39,18),(162,166,40,22),(183,157,49,20),
        (210,144,41,23),(251,141,42,23),(281,139,27,19),(302,161,22,22),
        (324,182,23,21),(344,209,22,17),(350,235,20,16),(340,260,18,17),
        (105,253,23,18),(114,278,21,17),(155,206,74,25),(181,185,88,23),
        (213,172,90,25),(248,166,93,26),(281,169,85,24),(310,189,72,22),
        (135,228,66,21),(106,234,25,17),(330,222,64,19)
    ]):
        k = 1 if i%2 else -1
        s.loft('Mèche %02d'%i,'head','cheveux',[
            (y-r,x+4*k,r*.25,d-8,r*.27),(y-.5*r,x,r*.86,d,r*.84),
            (y+.12*r,x-3*k,r,d+4,r),(y+.76*r,x+2*k,.83*r,d,r*.87),
            (y+1.35*r,x+7*k,.34*r,d-12,r*.45)
        ],7,detail=lambda a,x,y,d:(x+2*sin(3*a+y*.1),y+1.7*cos(2*a),d))
    for x,sign in [(139,-1),(329,1)]:
        s.loft('Tempe','head','cheveux',[(235,x,22,44,32),(270,x,20,45,28),
            (305,x-sign*3,13,44,20),(327,x-sign*6,4,44,8)],8)


def goggles(s):
    s.cord('Sangle en cuir','head','cuir',[
        (225+119*sin(a),256-36*cos(a),119*cos(a),13,6) for a in [tau*i/24 for i in range(24)]
    ],6,True)
    for x,y,d,rx,ry,shear in [(198,220,124,39,34,-.16),(306,224,102,33,34,.24)]:
        def rim(name,mat,f,z,w):
            path=[]
            for j in range(20):
                a=tau*j/20
                path.append((x+rx*f*cos(a),y+ry*f*sin(a)+shear*rx*f*cos(a),
                             d+z-((x-225)/106)*rx*f*cos(a),w))
            s.cord(name,'head',mat,path,5,True)
        rim('Monture cuir','cuir',1,0,10)
        rim('Jonc de laiton','laiton',.94,10,4)
        lens=s.loft('Verre ambré','head','verre',[
            (y+ry*t,x,rx*k,d+6,10*k) for t,k in [(-1,.08),(-.7,.76),(0,1),(.7,.76),(1,.08)]
        ],16,detail=lambda a,u,v,z:(u,v+shear*(u-x),z-(x-225)/106*(u-x)))
        lens['cadre']=(154,178,712,469,1.52)
    s.cord('Pont des lunettes','head','cuir',[(231,212,125,10),(250,208,129,9),(278,214,124,10)])
    s.cord('Boucle de réglage','head','laiton',[
        (132,230,77,3),(148,222,83,3),(154,247,83,3),(137,257,77,3)
    ],6,True)


def coat(s):
    s.loft('Chemise','spine+hips','lin',[(418,224,54,0,44),(464,225,79,0,60),
        (539,225,81,1,65),(589,225,86,0,65),(603,225,84,0,58)],12,.78)
    s.loft('Pantalon • bassin','hips','pantalon',[(594,224,86,0,64),
        (622,224,90,0,66),(656,224,93,0,63),(683,224,85,0,51),
        (695,224,68,0,35),(700,224,46,0,25),(702,224,27,0,14)],14,.85)
    s.loft('Ceinture','hips','cuir',[(590,225,89,0,68),(594,225,92,0,72),
        (612,225,92,0,72),(615,225,89,0,68)],16,.7)
    s.cord('Braguette','hips','pantalon',[(248,611,64,2),(247,647,61,2),
        (244,660,59,2),(234,667,57,2)],5)
    # Deux pans tombants raccordés dans le dos, ouverture plus large à l'ourlet.
    for k in (-1,1):
        def hem(a,x,y,d):
            return x,y+4*cos(2*a)+3*sin(a),d+3*cos(5*a)
        panel=s.loft('Pan du caban','spine+hips','manteau',[
            (438,225+k*49,28,0,50),(458,225+k*49,47,0,69),
            (497,225+k*54,46,0,82),(560,225+k*57,45,0,88),
            (625,225+k*62,46,0,90),(711,231+k*70,52,0,91),
            (727,231+k*70,52,0,90),(732,231+k*70,50,0,85)
        ],8,.6,1,hem)
        panel['cuisse']='thigh.L' if k>0 else 'thigh.R'
    s.loft('Dos du caban','spine+hips','manteau',[(432,225,51,-37,21),
        (480,225,87,-49,39),(621,225,97,-56,42),(722,225,94,-59,38)],12,.65)
    s.cord('Couture du dos','spine+hips','cuir',[
        (225,476,-87,2),(225,620,-97,2),(225,716,-96,2)],5)
    s.cord('Bordure en cuir','spine+hips','cuir',[
        (124,716,-44,7),(147,717,-84,7),(188,719,-96,7),(225,720,-98,7),
        (269,720,-96,7),(313,716,-83,7),(339,715,-37,7)],5)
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
    for i in range(10):
        x=186+i*5.2
        s.cord('Frange','spine','echarpe',[(x,569,98,2.4),(x+1,593-i%3,100,2.3)],5)
    for x,y in [(299,577),(306,637)]:
        s.loft('Bouton','spine+hips','cuir',[(y-9,x,4,80,6),(y,x,8,73,21),(y+9,x,4,80,6)],8)
    s.cord('Bandoulière','spine','besace',[(89,659,-3,13),(128,628,69,13),
        (183,585,95,13),(238,529,83,13),(288,473,84,13),(298,447,9,13),
        (280,453,-76,13),(223,513,-99,13),(176,556,-103,13),(103,635,-69,13)],6)
    s.cord('Passant en laiton','spine','laiton',[(209,508,-113,4),(227,525,-113,4),
        (239,513,-113,4),(221,496,-113,4)],5,True)
    s.loft('Besace','hips','besace',[(634,100,27,5,32),(646,95,43,5,41),(691,87,51,10,47),
        (744,88,53,8,42),(768,96,51,6,35),(777,102,33,7,26)],10,.6)
    s.loft('Rabat','hips','besace',[(638,88,19,25,18),(659,77,34,41,24),
        (694,65,29,47,21),(713,56,17,43,16)],8,.65)
    s.cord('Fermoir','hips','laiton',[(51,686,65,5),(45,704,65,6)],7)
    s.cord('Rabat de la besace','hips','besace',[(45,677,-22,5),(58,695,-35,5),
        (93,701,-41,5),(125,690,-30,5)],6)
    s.cord('Patte en cuir','hips','cuir',[(80,670,-40,8),(80,718,-41,8)],6)
    s.cord('Rivet','hips','laiton',[(80,697,-49,5),(80,704,-49,5)],6)


def sleeve(s,k,upper,arm,hand):
    """Le poignet plonge derrière le passepoil, le pouce suit la paume."""
    mx,my = (155,634) if k<0 else (335,629)
    slope = .59 if k<0 else .52
    across = (1-slope*slope)**.5

    def axis(t,u):
        # t s'enfonce dans la poche, u longe la bouche de la poche.
        arc=max(0,-t-10)**2*(.001 if k<0 else .007)
        return mx+k*(u*across-t*slope-arc), my+t*across+u*slope

    def turn(a,x,y,d):
        return *axis(y,x),d

    x=225+k*82
    elbow=104 if k<0 else 341
    wrist,_=axis(-49,0)
    def bend(a,x,y,d):
        # La dernière section de la manche pénètre dans le revers en biais.
        if y>=594:
            t,r=(-55,35) if y==594 else (-43,26)
            return *axis(t,k*r*sin(a)),d
        return x,y,d
    sleeve=s.loft('Manche',upper+'+'+arm,'manteau',[
        (448,x,12,0,20),(457,x,30,4,36),(478,x+k*8,39,7,43),
        (522,elbow-k*9,41,20,45),(550,elbow,45,36,47),
        (569,elbow,47,51,46),(594,wrist,35,65,38),(614,wrist,26,74,26)
    ],9,.97,1,bend)
    sleeve['cadre']=(53,442,711,855,.875)
    s.loft('Poignet',arm,'manchette',[
        (-66,0,32,61,36),(-63,0,39,63,41),(-56,0,43,67,43),
        (-33,0,40,75,44),(-27,0,37,77,42),(-25,0,31,78,36),
        (-28,0,28,79,31),(-35,0,26,79,28)
    ],18,detail=turn)
    # Patte de serrage cousue sur le cuir, du côté extérieur de la manche.
    s.loft('Patte de manche',arm,'cuir',[
        (-57,24,5,103,4),(-55,24,7,104,5),(-36,24,7,109,5),(-34,24,5,110,4)
    ],7,detail=turn)
    s.loft('Paume',hand,'peau',[
        (-44,0,20,78,19),(-26,0,24,84,24),(-8,0,24,84,21),
        (5,-1,22,78,18),(11,-3,19,74,12),(14,-4,12,72,8)
    ],12,detail=turn)
    s.cord('Pouce',hand,'peau',[(*axis(t,u),d,r) for t,u,d,r in
        [(-17,-13,82,8),(-7,-18,84,8),(1,-20,85,8),(8,-19,84,7),(12,-17,84,4)]],8)
    for u,end in [(-14,25),(-4,30),(6,28),(16,22)]:
        s.loft('Doigt',hand,'peau',[
            (2,u,6.4,79,12),(12,u-1,5.8,75,10),
            (end-5,u-4,5.2,68,8),(end,u-6,3,63,4)
        ],6,detail=turn)

    # Poche cousue au caban, ouverte en biais. Les côtés se rabattent vers
    # la hanche et le haut du tissu passe par-dessus les doigts au repos.
    half=43 if k<0 else 34
    def rim(u):
        return 116-21*(u/half)**4
    rows=[(-3,1,0),(2,1,1),(14,.98,0),(32,.96,-5),(48,.82,-13),(55,.57,-18)]
    verts,faces=[],[]
    cols=11
    for j,(t,width,drop) in enumerate(rows):
        for i in range(cols):
            f=2*i/(cols-1)-1
            u=f*half
            x,y=axis(0,u)
            x=mx+(x-mx)*width-k*(j/5)*3
            y=my+(y-my)*(1-j/5)+t
            verts.append(s.point(x,y,rim(u)+drop))
            if i and j:
                p=j*cols+i
                faces.append((p-cols-1,p-1,p,p-cols))
    # Retourner les bords vers la doublure afin que le profil reste fermé.
    border=list(range(cols))+list(range(cols*2-1,len(verts),cols))
    border+=list(range(len(verts)-2,len(verts)-cols-1,-1))+list(range(len(verts)-2*cols,0,-cols))
    start=len(verts)
    for i,index in enumerate(border):
        x,y=s.pixel(verts[index])
        verts.append(s.point(x-k*6,y,48))
        nxt=(i+1)%len(border)
        faces.append((index,start+i,start+nxt,border[nxt]))
    faces.append(list(reversed(range(start,len(verts)))))
    s.mesh('Poche en biais','spine+hips','poche',verts,faces)
    path=[(*axis(0,u),rim(u),8,3) for u in [half*(i/5-1) for i in range(cols)]]
    s.cord('Passepoil','spine+hips','manchette',path,5)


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
        toe = 77 if k<0 else 80
        s.loft('Bottine',foot,'cuir',[
            (854,x(60),33,0,37),(877,x(60),34,0,40),(898,x(60),35,0,42),
            (907,x(63),38,6,49),(917,x(toe-5),39 if k<0 else 54,17,61),
            (928,x(toe),42 if k<0 else 63,21,69),(947,x(toe),45 if k<0 else 65,21,69)
        ],12,.8)
        w=45 if k<0 else 65
        s.loft('Semelle',foot,'semelle',[(942,x(toe),w,21,70),(946,x(toe),w+1,21,71),
            (956,x(toe),w,21,70),(959,x(toe),w-4,21,68)],12,.76)


def build():
    s=Studio('neo',225,118,959,1.94)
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
        'mouth':(p(246,367,105),p(246,354,105)),
        'lid_top':(p(203,291,107),p(293,291,107)),
        'lid_bottom':(p(203,333,107),p(293,333,107))
    }
    for k,side in [(-1,'.R'),(1,'.L')]:
        for chain,xyz in [
            (('shoulder','upper_arm','forearm','hand'),
             [(0,453,0),(79,465,0),(118,554,22),
              (85 if k<0 else 121,610,83),(63 if k<0 else 106,645,80)]),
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
