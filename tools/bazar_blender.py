"""Blender 4.5 — accessoires du Bazar. x à droite, y vers le joueur, z en hauteur."""
from math import cos, sin, tau, pi, exp
from pathlib import Path
from random import Random
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from formes_blender import beam, box, faces, finish, lathe, mesh, oval, palette, panel, verts
# Les surfaces peintes des paysages utilisent la profondeur d = -y, vers le fond.
from paysages_blender import blend, foliage_uv, spray, surface

INK = "30212d"
CREAM = "fff4c9"
CORAL = "f05140"
GOLD = "ffbf24"


def loft(rows, color):
    """Relie des sections fermées orientées dans le sens de progression."""
    n = len(rows[0])
    last = (len(rows)-1)*n
    faces = [(i+j, i+(j+1)%n, i+(j+1)%n+n, i+j+n)
             for i in range(0, last, n) for j in range(n)]
    mesh([p for row in rows for p in row], [range(n-1,-1,-1), *faces, range(last,last+n)], color)


def fish():
    # Voile plissé de la nageoire caudale et ventre doré.
    for sign in (-1,1):
        rows = []
        for i in range(6):
            t = i/5
            row = []
            for j in range(10):
                u = j/9
                x = -.137-t*(.159+.034*sin(3.43*u))
                z = sign*(.018*u+t*(.004+.134*u**1.55))
                y = .019*sin(j*2.7)*t+.041*t*t
                row.append((x,y,z,blend("d33121","ff9d38",.48*t+.22*cos(j*2.7))))
            rows.append(row)
        surface(rows[::sign])
    panel([(-.123,.082), (.109,.086), (.062,.15), (-.017,.187),
           (-.097,.190), (-.145,.162), (-.112,.139)], 0, .026, CORAL)
    rows = []
    for x,r in [(-.205,.03),(-.132,.069),(-.07,.121),(.028,.153),(.08,.16),
                (.143,.156),(.195,.139),(.247,.114),(.28,.094),(.32,.036)]:
        row = []
        for i in range(18):
            a = tau*i/18
            tone = .64-.52*sin(a)+.045*sin(x*35+i)
            color = blend("ee4021","ffad19",tone)
            row.append((x,.76*r*cos(a),r*sin(a),blend(color,"fff3bd",max(0,-sin(a))**4)))
        rows.append(row)
    surface(rows, True)
    faces.append(range(len(verts)-18,len(verts)))
    for s in (-1, 1):
        oval(.045,s*.116,-.02,.079,.023,.064,CREAM)
        oval(-.035,s*.14,-.035,.069,.021,.04,CORAL)
        oval(.204,s*.094,.031,.064,.03,.067,CREAM,12)
        oval(.216,s*.12,.033,.039,.014,.044,INK)
        oval(.225,s*.134,.05,.014,.006,.014,"ffffff",6)
    oval(.309,0,-.027,.023,.047,.032,CORAL)


def dune():
    # Crête sinueuse, face au vent étirée et pente d'avalanche plus courte.
    rows = []
    for j in range(-8,9):
        v = j/8
        row = []
        for i in range(-12,13):
            u = i/12
            crest = .205*sin(5*u+.8) - .21*u - .086
            d = crest + (1.11-abs(crest)*.42)*v*(1-.96*u**4)
            x = 1.49*u + .14*v*(1-u*u)
            height = .84*(1-u*u)**1.39*(.91+.14*sin(4*u-.3)+.052*sin(9*u+.91))
            slope = (1-abs(v))**(1.63 if v > 0 else .92)
            ripple = sin(27*v+3*u+.63*sin(7*u))
            tone = .18+.33*slope+.19*(v >= 0)+.05*ripple+.055*sin(7*u+v)
            color = blend("b86b3d","ffd180",tone)
            color = blend(color,"fff2b0",.64*exp(-abs(v*13)))
            row.append((x,d,height*slope*(1+.013*ripple),color))
        rows.append(row)
    surface(rows)


def funnel():
    # Un seul tourbillon continu. La section vrille et la crête s'enroule
    # sur elle-même autour de l'œil, sans jonction visible avec la colonne.
    rows = []
    n = 40
    profile = []
    for i in range(80):
        t = i/79
        # Resserrer les sections près du sol pour dessiner la vrille sans
        # augmenter le nombre de triangles. La lèvre suit le plan de contact.
        t *= 1-.7*exp(-28*t)
        width = .155 + .318*t + .46*t*t + .495*t**7
        width += .185*exp(-72*t) - .09*exp(-((t-.05)/.045)**2)
        profile.append((t,width,4.03*t))
    profile.extend([(1.016,1.486,4.134),(1.034,1.496,4.223),(1.05,1.46,4.32),
                    (1.07,1.36,4.407),(1.089,1.208,4.461),(1.11,1.024,4.482),
                    (1.13,.822,4.46),(1.154,.658,4.388),(1.18,.54,4.271),
                    (1.21,.43,4.065),(1.24,.316,3.8),(1.27,.15,3.26)])
    for t,width,z in profile:
        row = []
        x = .255*sin(6.27*t-.2)*sin(min(t,1)*pi)**.72
        d = .104*sin(7*t)
        crown = min(1,max(0,(t-.73)*3.2))
        foot = exp(-26*t)
        for j in range(n):
            a = tau*j/n
            phase = a-tau*(2.85*t-.85*t*t)+.145*sin(9*t+2*a)+.98*foot
            fold = sin(3*phase+.61*sin(8*t+a))
            curl = sin(7*phase+1.6*sin(11*t+3*a))
            eddy = sin(4*a+16*t)+.49*cos(9*a-21*t)
            radius = width*(1+(.073+.095*foot)*fold+.032*curl+.047*crown*eddy)
            h = z + crown*width*.097*eddy
            light = .44+.283*fold+.149*curl+.135*sin(13*phase)+.12*sin(a+7*t)
            color = blend("32435e","aac9de",light)
            color = blend(color,"d7eef8",min(1,.17*t+.38*crown+.32*foot+.28*max(fold,0)**5))
            color = blend(color,"233651",max(0,(t-1.11)*6.25))
            row.append((x+radius*cos(a),d+radius*sin(a),h,color))
        rows.append(row)
    start = len(verts)
    surface(rows, True)
    faces.extend((range(start+n-1,start-1,-1), range(len(verts)-n,len(verts))))


def leaf():
    # Feuille incurvée sur l'eau et vue de chaque côté durant la tornade.
    stations = [(-.15,.016,.028),(-.076,.079,0),(.02,.097,.012),(.108,.065,.037),(.175,.004,.079)]
    loft([[(x,-w,z+.53*w),(x,0,z+.009),(x,w,z-.27*w),(x,0,z-.01)]
          for x,w,z in stations],"93bc42")
    beam(-.175,.041,-.06,.009,0,.015,.017,"547b34")
    beam(-.06,.009,.118,.053,0,.015,.017,"547b34")


def bead(x,y,z,w,d,h,color):
    """Petits détails fréquents de l'essaim et des bouquets."""
    lathe(x,y,[(w*.5,z-h*.88),(w,z),(w*.5,z+h*.88)],color,6,d/w)


def bee():
    # Deux bandes noires et des ailes claires lisibles même en essaim.
    bands = [(-.133,.022),(-.109,.056),(-.074,.074),(-.034,.081),(.004,.078),(.053,.056)]
    for i,ends in enumerate(zip(bands,bands[1:])):
        loft([[(x,-r*cos(a*tau/8),r*sin(a*tau/8)) for a in range(8)]
              for x,r in ends], INK if i%2 else GOLD)
    oval(.081,0,.005,.064,.067,.067,INK,8)
    for s in (-1,1):
        bead(.099,s*.055,.022,.018,.014,.026,CREAM)
        wings = [(.022,.059,.022),(.071,.104,.052),(.103,.14,.044),(.118,.151,.02)]
        loft([[(-.59*z+r*cos(a*tau/6),s*y-.36*r*sin(a*tau/6),z)
               for a in range(6)] for y,z,r in wings],"d6faff")
    panel([(-.155,-.008),(-.11,-.028),(-.11,.009)],0,.025,INK)


def honey():
    lathe(0,0,[(.155,0),(.216,.048),(.24,.23),(.22,.31),(.173,.38)],"d6761b")
    lathe(0,0,[(.236,.165),(.245,.224),(.231,.286)],CREAM)
    lathe(0,0,[(.176,.352),(.217,.379),(.217,.44),(.186,.45),(.16,.44),(.16,.378)],"884127")
    lathe(0,0,[(.158,.346),(.158,.384)],GOLD)
    for i,h in enumerate([.088,.052,.109,.045,.089,.059,.073]):
        a = i*tau/7+.32
        oval(.216*cos(a),.216*sin(a),.43-h,.042,.042,h+.014,GOLD)
    for s in (-1,1):
        oval(0,s*.245,.223,.053,.012,.055,"bf5a20",6)


def flowers(color):
    lathe(0,0,[(.142,0),(.203,.284)],color)
    lathe(0,0,[(.168,.205),(.199,.211),(.203,.245)],"ffde98")
    lathe(0,0,[(.216,.267),(.224,.348),(.20,.363)],color)
    lathe(0,0,[(.173,.358),(.189,.366)],"613a34")
    for x,h in [(-.127,.541),(.119,.519),(.017,.655)]:
        beam(0,.35,x,h,-.025,.019,.018,"4a7e44")
        oval(x*1.35,0,.433,.102,.056,.043,"76ac40")
        for j in range(5):
            a = j*tau/5+.42
            bead(x+.071*cos(a),0,h+.071*sin(a),.055,.031,.053,
                 CREAM if x == .017 else "ff846f")
        bead(x,.029,h,.051,.035,.051,GOLD)


FUR, SHADE, MUZZLE = "985034", "653127", "ffc486"
# Les cinq pièces conservent le même plan de contact, donné par la base de l'ovale du pied.
FOOT_Z, FOOT_RADIUS = .185, .197
BEAR_FLOOR = FOOT_Z - .94*FOOT_RADIUS


def bear_arm(s):
    # Bras levés en décalé, gros coussinets et pattes en plein élan.
    reach = .26+.095*s
    oval(.585*s,.07,1.056,.228,.299,.26,FUR,12)
    oval(.66*s,reach,1.13+.095*s,.222,.241,.248,SHADE,12)
    oval(.66*s,reach+.222,1.092+.095*s,.103,.042,.093,"ed9464")
    for k in (-1,0,1):
        oval(.66*s+.105*k,reach+.198,1.23+.095*s-.034*abs(k),
             .037,.03,.045,MUZZLE,6)


def bear_leg(s):
    oval(.319*s,-s*.104,.41,.224,.254,.285,FUR,12)
    oval(.325*s,.102-s*.238,FOOT_Z,.238,.287,FOOT_RADIUS,SHADE,12)
    for k in (-1,0,1):
        oval(.325*s+.104*k,.362-s*.238-.035*abs(k),.178,.046,.04,.043,MUZZLE,6)


def pelage(y,z,w,d,h,base,light,n):
    """Fourrure nuancée, volumes plus pleins sur le bas du ventre et les joues."""
    rows = []
    for k in range(10):
        a = (k-4.5)*pi/10
        r = cos(a)*(1-.13*sin(a))
        row = []
        for i in range(n):
            u = i*tau/n
            tone = .45+.32*sin(a)-.17*sin(u)+.05*cos(3*u+2*a)
            row.append((w*r*cos(u),d*r*sin(u)-y,z+h*sin(a),blend(base,light,tone)))
        rows.append(row)
    start = len(verts)
    surface(rows, True)
    faces.extend((range(start+n-1,start-1,-1), range(len(verts)-n,len(verts))))


def bear():
    pelage(0,.847,.618,.482,.68,"582b26","af5e34",18)
    pelage(.354,.836,.418,.183,.517,"af5532","ffbb6e",16)
    oval(0,-.48,.606,.142,.135,.149,SHADE)
    pelage(.028,1.623,.642,.523,.555,"713028","b86436",24)
    # Mèches rabattues par la course.
    for i in range(3):
        x = -.138+.104*i
        loft([[(x+.094*t+r*cos(a),.262-.128*t-r*sin(a),1.978+(.23-.013*i)*t)
               for a in (j*tau/7 for j in range(7))]
              for t,r in [(0,.086),(.65,.069),(1,.007)]], "a9522c")
    for s in (-1,1):
        oval(.461*s,0,1.995,.213,.134,.211,SHADE,12)
        oval(.461*s,.105,1.995,.146,.069,.143,"e79161",12)
        # Les pupilles convergent vers le miel.
        oval(.253*s,.476,1.73,.102,.041,.124,CREAM,12)
        oval(.232*s,.509,1.723,.062,.032,.087,INK,12)
        oval(.232*s-.016,.535,1.762,.019,.01,.024,"ffffff")
        beam(.145*s,1.828,.343*s,1.908,.458,.046,.054,SHADE)
        beam(.343*s,1.908,.394*s,1.893,.444,.032,.047,SHADE)
        oval(.379*s,.43,1.541,.074,.026,.043,"ec7b56")
    pelage(.533,1.503,.298,.188,.23,"dd894e","ffdc9b",16)
    oval(0,.687,1.447,.146,.049,.093,INK,12)
    oval(.042,.721,1.395,.078,.037,.049,"ff7370",10)
    oval(0,.705,1.605,.147,.086,.092,INK,14)
    oval(-.046,.776,1.637,.039,.011,.013,"b77e74")


def tree():
    # Même atlas que la prairie, sur un tronc courbé, avec contreforts et fourches.
    rng = Random(493)
    def wood(nodes, n):
        rows = []
        for x,d,z,r in nodes:
            row = []
            for j in range(n):
                a = j*tau/n
                radius = r*(1+.132*sin(3*a+z)+.065*cos(7*a))
                tone = .29+.093*z+.22*cos(a+.6)+.102*sin(5*a+z)
                row.append((x+radius*cos(a),d+radius*sin(a),z,
                            blend("452835","d39858",tone)))
            rows.append(row)
        surface(rows, True)

    wood([(0,0,0,.285),(.033,.016,.225,.196),(.053,.05,.535,.164),
          (-.075,.042,1.08,.136),(-.113,0,1.39,.121),(-.057,-.072,1.78,.094),
          (.126,-.08,2.25,.079),(.102,-.031,2.91,.039)],10)
    for i in range(6):
        a = i*tau/6
        wood([(.41*cos(a),.41*sin(a),.006,.095),(.21*cos(a),.21*sin(a),.17,.102),
              (.056*cos(a),.066*sin(a),.45,.08)],5)
    for i in range(8):
        a = 2.4*i
        r = 0 if i==0 else .69+.18*sin(2.8*i)
        x,d = .096+r*cos(a),r*sin(a)
        z = 3.04 if not i else 1.65+.151*i
        if i:
            start = z-.757
            wood([(-.066,0,start,.074),(.29*x,.41*d,start+.281,.063),
                  (.81*x,.65*d,z-.326,.052),(x,d,z+.105,.021)],6)
            wood([(.65*x,.57*d,z-.422,.039),(.87*x-.22*sin(a),.75*d+.22*cos(a),z-.22,.028),
                  (x-.324*sin(a),d+.324*cos(a),z+.033,.012)],5)
        for j in range(10):
            theta = a+j*2.4
            w = .78 if i==0 else rng.uniform(.465,.675)
            rise = rng.uniform(.72,1.24)
            tone = blend("78a397","fff6b8",.45*rise+.16*(z-1.6)+.14*sin(theta))
            spray(x+.27*w*cos(theta),d+.31*w*sin(theta),z-.255*w,
                  w*rng.uniform(1.43,2.02),w*rise,theta,w*rng.uniform(-1.06,1.06),i%2,tone)


def crack():
    # Les lèvres du sol se soulèvent de chaque côté de la faille.
    # Le fond reste juste au-dessus du terrain, dans l'ombre.
    def fissure(path, width, offset, branch=False):
        rows = []
        for i,(x,d) in enumerate(path):
            j,k = min(i+1,len(path)-1), max(0,i-1)
            dx,dd = path[j][0]-path[k][0], path[j][1]-path[k][1]
            t = i/(len(path)-1)
            taper = (1-t)**.82 if branch else sin(t*pi)**.54
            r = width*(.015+taper)*(.87+.22*sin(4.62*i))
            length = (dx*dx+dd*dd)**.5
            c,s = dx/length,dd/length
            row = []
            for u,h,pigment in [(1.89,0,"809551"),(1.41,.44,"a79949"),(1.06,.66,"bf8248"),
                                (.74,.25,"552e2a"),(.53,.06,"2b1522"),(-.58,.06,"211623"),
                                (-.88,.32,"613333"),(-1,.74,"aa6339"),(-1.53,.46,"878f40"),
                                (-1.84,0,"668447")]:
                w = u*r*(1+.19*sin(4*i+u))
                height = h*r*(.81+.45*cos(i*4.4+u))
                row.append((x-w*s,d+w*c,offset+height,pigment))
            rows.append(row)
        surface(rows)

    fault = [(-2,0),(-1.82,-.124),(-1.57,-.102),(-1.33,.034),(-1.18,-.025),
             (-.95,.162),(-.6,.248),(-.38,.118),(-.16,.202),(.171,-.051),
             (.425,.028),(.614,-.16),(.976,-.144),(1.205,-.29),(1.31,-.17),
             (1.59,-.121),(1.7,-.02),(2,.143)]
    fissure(fault,.203,0)
    for start, path in [
        (2,[(-1.44,.293),(-1.56,.418),(-1.479,.67),(-1.62,.935)]),
        (4,[(-1.10,-.44),(-1.22,-.486),(-1.17,-.74),(-1.52,-1.03)]),
        (6,[(-.74,.61),(-.675,.751),(-.89,1.041),(-.772,1.327)]),
        (7,[(-.45,-.325),(-.18,-.479),(-.28,-.85),(-.177,-1.018),(-.29,-1.5)]),
        (9,[(.187,.422),(.391,.689),(.313,.816),(.478,1.115),(.353,1.5)]),
        (11,[(.558,-.452),(.762,-.608),(.802,-.92),(1.098,-1.107)]),
        (12,[(.89,.211),(1.071,.443),(.988,.618),(1.33,.972)]),
        (14,[(1.484,-.49),(1.678,-.539),(1.818,-.858)]),
    ]:
        fissure([fault[start],*path],.11,.005,True)
    # Mottes arrachées sur les bords, le côté exposé garde sa mince couche d'herbe.
    for i,(x,d) in enumerate(fault[2:-2]):
        r = .083+.039*cos(i*7.52)
        d += (-1)**i*(.25+.103*sin(2*i))
        rows = []
        for w,z,c in [(1,0,"713e29"),(.84,1,"b27846"),(.72,1.31,"b5bc50")]:
            rows.append([(x+w*r*cos(a),d+.79*w*r*sin(a),r*z*(1+.31*sin(a+i)),c)
                         for a in (tau*j/5+i for j in range(5))])
        surface(rows, True)
        faces.append(range(len(verts)-5,len(verts)))


def robot():
    case = "173944"
    lathe(0,0,[(.394,0),(.502,.023),(.558,.075),(.577,.213),(.533,.25)],case,28)
    lathe(0,0,[(.552,.201),(.581,.213),(.563,.265),(.526,.287)],CORAL,28)
    lathe(0,0,[(.54,.254),(.52,.301),(.419,.322)],"ffeed2",28)
    lathe(0,-.165,[(.189,.317),(.172,.383)],case,18)
    lathe(0,-.165,[(.143,.38),(.126,.398)],"68e2d4")
    lathe(0,.224,[(.081,.32),(.061,.34)],CORAL)
    for s in (-1,1):
        beam(.066*s,.113,.202*s,.163,.561,.044,.039,"68fff6")
        for j in range(3):
            a = .05+.45*j
            # Brossettes avant en éventail.
            x,y = .446*s,.264
            brush = [(.0,-.025),(.0,.025),(.251,.038),(.236,-.038)]
            rows = [[(x+s*(u*cos(a)-v*sin(a)), y+u*sin(a)+v*cos(a), z)
                     for u,v in brush] for z in (.015,.046)]
            loft(rows[::s],"498b8a")


def roll():
    lathe(0,0,[(.165,0),(.181,.014),(.181,.385),(.17,.398),(.078,.398),
               (.078,.046)],"fffdf0",20)
    lathe(0,0,[(.079,.386),(.079,.4),(.065,.4),(.065,.045)],"ae7950")
    lathe(0,0,[(.065,.044),(.065,.055)],"634337")
    # Le dernier feuillet se recourbe vers l'avant.
    rows = []
    for y,z in [(.11,.38),(.176,.351),(.201,.261),(.223,.144),(.29,.089)]:
        rows.append([(x,y+d,z) for x,d in [(-.135,-.004),(.135,-.004),(.135,.004),(-.135,.004)]])
    loft(rows,"ece9d8")


def cushion():
    # Deux pièces de tissu froncées autour du bouton central. Les plis
    # suivent la tension du galon, qui remonte en pointe aux quatre coins.
    def point(a,r,z):
        u,v = cos(a),sin(a)
        corner = abs(sin(2*a))**7
        radius = r*(1+.116*corner)/(u**8+v**8)**.125
        rise = z*(1-.48*corner*r*r+.087*sin(16*a)*r**3)
        return (.545*radius*u,.444*radius*v,rise+.048*r*r*sin(6*a+.6))

    n = 48
    for side in (-1,1):
        rows = []
        for r,z in [(1,.008),(.942,.068),(.802,.122),(.612,.164),(.36,.178),(.197,.155),(.053,.102)]:
            row = []
            for j in range(n):
                a = tau*j/n
                tone = z*3.13+.176*sin(12*a+.5)*r+.09*cos(20*a+r*3)+.19*r
                color = blend("a71c43","ff7263",tone)
                row.append((*point(a,r,z*side),color))
            rows.append(row)
        surface(rows[::side], True)
        oval(0,0,.117*side,.063,.063,.039,GOLD,12)
        # Points de surpiqûre en fil de lin sur les deux faces.
        for j in range(n):
            a = tau*j/n
            corners = [point(a+t,r,.075*side) for t,r in
                       [(0,.931),(.074,.931),(.074,.954),(0,.954)]]
            mesh([(x,-d,h) for x,d,h in corners],[(0,1,2,3)],"fff0c1")
    rows = []
    for r,z,c in [(.982,-.026,"cd6136"),(1.015,-.014,"ffd78a"),
                  (1.019,.008,"ffe59c"),(.983,.025,"ef963b")]:
        rows.append([(*point(tau*j/n,r,z),c) for j in range(n)])
    surface(rows, True)


def feather():
    # Rachis cambré et barbes de longueurs inégales. Les deux faces sont
    # visibles dans le vol avec le matériau DoubleSide du Bazar.
    def quill(t):
        return -.208+.412*t, .036*sin(4*t), .173*t*t-.068*t

    spine = []
    for i in range(10):
        t = i/9
        x,y,z = quill(t)
        r = .009-.007*t
        spine.append([(x,y-r*cos(j*tau/4),z+r*sin(j*tau/4)) for j in range(4)])
    loft(spine,"d29e65")
    for s in (-1,1):
        rows = []
        for i in range(16):
            u = i/15
            x,y,z = quill(.165+.835*u)
            w = .001+.071*sin(pi*u)**.74*(1.07-.3*u)
            if i in ((4,10) if s==1 else (7,12)):
                w *= .32
            rows.append([(x,-y,z,"ffe9c2"),
                         (x+.41*w,-y-.022*sin(4*u),z+s*w,"fffefd" if s==1 else "fff9ed")])
        surface(rows[::s])


def carton():
    # Carton creux. Les faces plissées, la tranche des rabats et les découpes
    # des poignées restent visibles quand les caisses dégringolent.
    box(0,0,.022,.988,.988,.044,"9d5a31")
    box(0,0,.044,.94,.94,.012,"653b26")
    for s in (-1,1):
        # Plis de compression et reflets du papier kraft au bord des angles.
        rows = []
        for j,z in enumerate([0,.045,.112,.166,.328,.522,.656,.693]):
            row = []
            for i,x in enumerate([-.495,-.449,-.362,-.141,.053,.262,.411,.489]):
                crease = .021*sin(i*2.64+j*2.7)*exp(-((z-.137)/.078)**2)
                dent = (.031*sin(i*1.6)+.016*cos(j*2.4))*abs(x)**2
                tone = .45+.32*z+.11*sin(i*3+j)+3*crease
                row.append((s*x,-s*(.486+crease+dent),z+crease*.4,
                            blend("934f2f","ffc17a",tone)))
            rows.append(row)
        surface(rows)
        box(0,.456*s,.351,.979,.033,.678,"975329")
        # Oculus découpé dans les deux parois latérales. Les quatre contours
        # donnent à voir la tranche intérieure lorsque le carton tourne.
        rim = [(-.47,0),(.47,0),(.47,.467),(.47,.545),(.47,.69),
               (.15,.69),(-.15,.69),(-.47,.69),(-.47,.545),(-.47,.467)]
        hole = [(-.137,.451),(.137,.451),(.174,.48),(.174,.528),(.137,.561),
                (.089,.561),(-.089,.561),(-.137,.561),(-.174,.528),(-.174,.48)]
        surface([[(s*x,s*d,z,color) for d,z in contour]
                 for contour,x,color in [(rim,.493,"e7a255"),(hole,.504,"bf743e"),
                                           (hole,.46,"633820"),(rim,.459,"94532b")]], True)
        # Ruban coupé en biseau et papier d'expédition imprimé.
        panel([(-.096,.002),(.066,.002),(.083,.641),(.011,.602),(-.054,.653)],s*.497,.034,"f5c780")
        box(s*.277,.504*s,.437,.313,.012,.245,"8d4e2c")
        box(s*.261,.514*s,.454,.31,.012,.237,CREAM)
        for k in range(9):
            box(s*(.161+.024*k),.522*s,.504,.008+.005*(k%3),.007,.085,INK)
        for k in range(2):
            box(s*(.245-.018*k),.522*s,.407-.031*k,.202-.038*k,.006,.013,"8e5840")
        for x in (.206,.339):
            box(-s*x,.491*s,.314,.048,.025,.15,"933c28")
            panel([(-s*x-.061,.381),(-s*x+.061,.381),(-s*x,.466)],.492*s,.026,"933c28")
        box(-.273*s,.491*s,.213,.263,.028,.019,"933c28")
        # Deux petits rabats rentrés, deux grands partiellement relevés.
        beam(.49*s,.683,.264*s,.596,0,.028,.907,"b5773e")
        flap = []
        for i in range(7):
            x = -.49+i*.163
            edge = .126+.055*sin(i*1.24+s)
            z = .794+.051*sin(2.4*i+s)+.026*s
            flap.append([(x,s*y,h) for y,h in [(.5,.688),(.5,.715),(.32,.731),
                         (edge,z), (edge,z-.026),(.32,.705)]])
        loft(flap[::s],"ebb271" if s==1 else "d99756")
        # Le bord du carton est plus clair que le kraft.
        for i in range(1,len(flap)+1):
            palette[-6*i+3] = "f8ce90"
            palette[-6*i+4] = "d48d48"


# Pivots de l'ours dans le repère Blender, avec les épaules et hanches à profondeur nulle.
BEAR_PIVOTS = {
    "Bear": (0,0,0),
    "BearArmL": (-.53,0,1.1), "BearArmR": (.53,0,1.1),
    "BearLegL": (-.319,0,.51), "BearLegR": (.319,0,.51),
}

# Décalages horizontaux dans le fichier de travail uniquement.
MODELS = {
    "capybara": [("Fish",fish,-5), ("Dune",dune,-2.58), ("Funnel",funnel,1.66), ("Leaf",leaf,4.24)],
    "chien": [("Bee",bee,-5.5), ("Honey",honey,-4.75), ("Pot",lambda: flowers("d25f3e"),-3.85),
              ("Bear",bear,-2.28),
              ("BearArmL",lambda: bear_arm(-1),-2.28), ("BearArmR",lambda: bear_arm(1),-2.28),
              ("BearLegL",lambda: bear_leg(-1),-2.28), ("BearLegR",lambda: bear_leg(1),-2.28),
              ("Tree",tree,.5), ("Crack",crack,4.43)],
    "chat": [("Robot",robot,-4), ("Roll",roll,-2.59), ("Cushion",cushion,-1),
             ("Feather",feather,.35), ("Box",carton,1.71), ("Flower",lambda: flowers("329b93"),3)],
}


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    out = ROOT / "public" / "models" / "bazar"
    out.mkdir(exist_ok=True)
    for row,(species,items) in enumerate(MODELS.items()):
        group = bpy.data.collections.new("COL_" + species)
        bpy.context.scene.collection.children.link(group)
        triangles = 0
        for name,draw,_ in items:
            draw()
            obj = finish(name,0)
            if name == "Tree":
                uv = obj.data.uv_layers.new(name="Feuillage")
                for loop in obj.data.loops:
                    uv.data[loop.index].uv = foliage_uv.get(loop.vertex_index, (0,0))
                foliage_uv.clear()
            group.objects.link(obj)
            bpy.context.scene.collection.objects.unlink(obj)
            if name in BEAR_PIVOTS:
                obj.location = BEAR_PIVOTS[name]
                for vertex in obj.data.vertices:
                    vertex.co -= obj.location
                    vertex.co.z -= BEAR_FLOOR
            else:
                center = obj.bound_box[0][2]
                if name in {"Fish","Bee","Feather","Cushion"}:
                    center = (center+obj.bound_box[6][2])/2
                for vertex in obj.data.vertices:
                    vertex.co.z -= center
            if name not in {"Crack","Box","Leaf","Feather"}:
                for face in obj.data.polygons:
                    face.use_smooth = True
                obj.data.set_sharp_from_angle(angle=pi*.385)
            obj.data.update()
            triangles += len(obj.data.loop_triangles)
            obj.select_set(True)
        print(species, triangles, "triangles")
        assert 0 < triangles < 10_000
        bpy.ops.export_scene.gltf(filepath=str(out / (species + ".glb")),
                                  use_selection=True, export_format="GLB",
                                  export_vertex_color="ACTIVE", export_materials="NONE",
                                  export_active_vertex_color_when_no_material=True,
                                  export_animations=False)
        for name,_,offset in items:
            obj = group.objects[name]
            obj.select_set(False)
            obj.location.x += offset
            obj.location.y += 5-row*5
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.shading.color_type = "VERTEX"
                view.region_3d.view_distance = 15
                view.region_3d.view_rotation = (cos(.44),sin(.44),0,0)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "design" / "bazar.blend"), compress=True)


if __name__ == "__main__":
    build()
