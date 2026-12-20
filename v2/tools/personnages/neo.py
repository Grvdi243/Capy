"""Néo — sections relevées sur neo-face.png (420 × 1048), vue orthographique."""
import sys
from pathlib import Path
from math import sin, cos, tau, exp
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from commun import Studio, WORK, linear

# Le troisième paramètre indique le grain de la matière, en mètres.
FABRICS = {
    'peau': ('88442d',None,1), 'cheveux': ('39242a','fourrure',.16),
    'manteau': ('e8742c','laine-feutree',.4), 'lin': ('edbc89','tissu-lin',.35),
    'echarpe': ('287e78','laine-feutree',.24), 'pantalon': ('39404a','tissu-lin',.3),
    'revers': ('51515d','tissu-lin',.25), 'cuir': ('78402d','cuir',.38),
    'semelle': ('452920','cuir',.4), 'laiton': ('d39b51',None,1),
    'verre': ('714a2a',None,1), 'besace': ('85713c','cuir',.35),
}


def portrait(s):
    def features(a,x,y,d):
        # Relief sous la projection. Le sourire et les yeux viennent de la photo.
        if cos(a)>0:
            d += 19*exp(-((x-253)/17)**2-((y-341)/12)**2)
            d += 5*exp(-((x-253)/14)**2-((y-330)/24)**2)
            for eye in (204,293):
                d -= 5*exp(-((x-eye)/23)**2-((y-314)/16)**2)
                d += 5*exp(-((x-eye)/26)**2-((y-342)/16)**2)
        return x,y,d
    s.loft('Visage','head','peau',[
        (155,224,29,-5,30),(180,225,77,-6,77),(220,225,99,-4,98),
        (254,225,106,0,106),(285,225,107,0,109),(310,225,106,0,111),
        (325,225,104,1,111),(336,226,103,2,110),(342,226,101,2,110),
        (351,227,100,2,109),(359,228,98,3,106),(365,229,96,4,103),
        (372,230,92,5,99),(382,231,84,6,92),(395,232,69,7,78),
        (404,233,51,9,60),(411,235,26,12,35),(412,235,11,15,15)
    ],32,detail=features)
    s.loft('Cou','neck','peau',[(360,225,43,0,41),(458,225,41,0,40)])
    for x,dx in [(128,-1),(332,1)]:
        s.loft('Oreille','head','peau',[
            (304,x,6,0,9),(311,x,23,0,15),(332,x-dx,30 if dx<0 else 23,0,22),
            (352,x,26 if dx<0 else 20,0,20),(370,x,16,0,13),(375,x,6,0,4)
        ],10,smooth=1)
    # Chevelure continue lobée et mèches qui suivent la ligne du front.
    def hair(a,x,y,d):
        wave = 4*cos(15*a+y*.07)+3*sin(7*a-y*.06)
        return x+wave*sin(a),y+3*cos(9*a),d+wave*cos(a)
    s.loft('Boucles de la nuque au front','head','cheveux',[
        (135,240,30,-5,32),(143,228,63,-5,73),(155,224,83,-5,96),
        (177,224,104,-8,116),(201,225,117,-11,126),(224,225,123,-13,127),
        (246,225,130,-14,110),(264,224,125,-32,102),(287,224,118,-48,78),
        (310,224,108,-55,74),(336,224,98,-61,63),(352,224,84,-68,48),
        (365,224,72,-72,37),(376,224,55,-71,25),(381,224,29,-67,13)
    ],32,detail=hair)
    # Mèches en quinconce dans la nuque. Chaque rang suit la courbure du crâne.
    for row,(y,r,d,radius,count) in enumerate([
        (165,80,89,22,5),(190,101,110,24,7),(229,114,120,25,8),
        (264,110,118,25,8),(301,102,118,24,7),(335,91,110,21,6),(357,61,97,17,5)
    ]):
        for i in range(count):
            a=(i/(count-1)-.5)*2.56+.11*sin(4*i+row*2)
            x=225+r*sin(a)
            z=-d*cos(a)-10
            u=y-6*sin(a)**2+8*cos(9*i+row*2)
            w=radius+4*sin(11*i-row)
            twist=sin(i*row+4*i+1)*8
            s.loft('Boucle de nuque','head','cheveux',[
                (u-w,x-twist,w*.36,z+6,w*.34),(u-w*.2,x,w,z-2,w*.93),
                (u+w*.45,x+twist,w*.89,z-5,w*.82),(u+w,x+twist*.45,w*.35,z+7,w*.3)
            ],6,detail=lambda a,x,y,d:(x+2*cos(3*a),y+cos(a)*twist,d+2*sin(3*a)))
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
            (y-r,x+4*k,r*.38,d-8,r*.35),(y-.5*r,x,r*.9,d,r*.84),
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
        s.loft('Verre ambré','head','verre',[
            (y+ry*t,x,rx*k,d+6,10*k) for t,k in [(-1,.08),(-.7,.76),(0,1),(.7,.76),(1,.08)]
        ],12,detail=lambda a,u,v,z:(u,v+shear*(u-x),z-(x-225)/106*(u-x)))
    s.cord('Pont des lunettes','head','cuir',[(231,212,125,10),(250,208,129,9),(278,214,124,10)])
    s.cord('Boucle de réglage','head','laiton',[
        (132,230,77,3),(148,222,83,3),(154,247,83,3),(137,257,77,3)
    ],6,True)


def coat(s):
    s.loft('Chemise','spine','lin',[(418,224,54,0,44),(464,225,79,0,60),
        (539,225,81,1,65),(611,225,89,2,67),(639,225,89,1,65)],12,.78)
    s.loft('Pantalon • bassin','hips','pantalon',[(594,224,86,0,65),
        (622,224,90,0,66),(681,224,92,0,65),(710,224,73,0,52)],12,.71)
    s.loft('Ceinture','hips','cuir',[(590,225,92,0,70),(615,225,92,0,70)],16,.7)
    # Deux pans tombants raccordés dans le dos, ouverture plus large à l'ourlet.
    for k in (-1,1):
        def hem(a,x,y,d):
            return x,y+4*cos(2*a)+3*sin(a),d+3*cos(5*a)
        s.loft('Pan du caban','spine+hips','manteau',[
            (438,225+k*49,28,0,50),(458,225+k*49,47,0,69),
            (497,225+k*54,46,0,82),(560,225+k*57,45,0,88),
            (625,225+k*62,46,0,90),(711,231+k*70,52,0,91),
            (727,231+k*70,52,0,90),(732,231+k*70,50,0,85)
        ],8,.6,1,hem)
    s.loft('Dos du caban','spine+hips','manteau',[(432,225,51,-37,21),
        (480,225,87,-49,39),(621,225,97,-56,42),(722,225,94,-59,38)],12,.65)
    s.cord('Couture du dos','spine+hips','cuir',[
        (225,476,-87,2),(225,620,-97,2),(225,716,-96,2)],5)
    s.cord('Bordure en cuir','spine+hips','cuir',[
        (124,716,-44,7),(147,717,-84,7),(188,719,-96,7),(225,720,-98,7),
        (269,720,-96,7),(313,716,-83,7),(339,715,-37,7)],5)
    s.loft('Col haut','spine','echarpe',[(396,222,62,-4,65),(403,223,80,-3,81),
        (421,227,86,0,95),(456,229,83,0,91),(471,234,70,0,81)
    ],14,.77,detail=lambda a,x,y,d:(x,y+.16*(x-212)+10*cos(a),d))
    s.loft('Tour de cou','spine','echarpe',[(426,221,90,5,85),(438,221,100,5,97),
        (463,223,93,5,99),(477,227,82,5,94),(482,231,65,5,90)
    ],16,.76,detail=lambda a,x,y,d:(x,y+.14*(x-225)+5*cos(a),d))
    s.loft('Écharpe • pan','spine','echarpe',[(444,204,23,84,10),(484,207,24,95,11),
        (536,208,26,94,10),(574,210,27,98,11)],10,.5)
    for i in range(10):
        x=186+i*5.2
        s.cord('Frange','spine','echarpe',[(x,569,98,2.4),(x+1,593-i%3,100,2.3)],5)
    for x,y in [(157,659),(335,655)]:
        s.loft('Poche appliquée','spine+hips','manteau',[(y-41,x,22,67,26),(y-17,x,31,66,29),
            (y+23,x,28,60,27),(y+32,x,17,59,23)],8,.6)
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


def limbs(s):
    for k,side in [(-1,'.R'),(1,'.L')]:
        def x(offset):
            return 225+k*offset
        upper,arm,hand = [part+side for part in ('upper_arm','forearm','hand')]
        thigh,shin,foot = [part+side for part in ('thigh','shin','foot')]
        s.loft('Manche',upper+'+'+arm,'manteau',[
            (448,x(76),14,0,20),(462,x(83),30,2,37),(485,x(91),41,4,43),
            (535,x(114),42,11,45),(553,x(119),43,26,47),(570,x(118),44,34,48),
            (600,x(115),41,52,43),(624,x(110),36,64,36)
        ],8,.97,1)
        s.loft('Poignet',arm,'cuir',[(574,x(119),33,51,38),(585,x(119),39,58,43),
            (605,x(114),40,66,44),(631,x(108),37,75,37),(641,x(108),31,77,32)
        ],12,detail=lambda a,u,v,d:(u,v+.63*k*(u-x(116)),d))
        s.loft('Paume',hand,'peau',[(603,x(106),20,75,22),
            (622,x(102),27,83,27),(641,x(93),26,84,21),
            (656,x(86),21,77,18),(665,x(84),11,73,11)],10)
        s.cord('Pouce',hand,'peau',[(x(85),613,85,9),(x(78),626,93,11),
            (x(73),639,91,8),(x(73),643,89,4)],7)
        s.cord('Bord de poche','spine+hips','cuir',[(x(60),648,79,6),(x(79),631,101,8),
            (x(102),614,103,8),(x(115),611,59,5)],7)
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
        'mouth':(p(246,367,105),p(246,354,105))
    }
    for k,side in [(-1,'.R'),(1,'.L')]:
        for chain,xyz in [
            (('shoulder','upper_arm','forearm','hand'),
             [(0,453,0),(79,465,0),(118,554,22),(108,612,72),(92,653,87)]),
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
