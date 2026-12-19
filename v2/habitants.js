import * as T from 'three'
import {ball,bead,drum,soft,ring,cloth,part,visage,oeil,cordon,boucle} from './atelier.js'
import {depth} from './conversations.js'
import {palette} from './palette.js'

const {coffee:encre,parchment:lin,brass:or,leather:cuir}=palette
const tabac=0x4f3028
const prune=0x71304f,sarcelle=0x276873,robe=0xc4442b,vert=0x287359
const tenues={
 merveille:{peau:0xa55235,cheveux:0x40211b,haut:robe,bas:robe},
 junior:{peau:0x85432e,cheveux:0x3e241e,haut:vert,bas:0x343b55},
 alma:{peau:0xbd754e,cheveux:0x3d2927,haut:prune,bas:0x516473},
 lina:{peau:0x783c28,cheveux:0x311e21,haut:0x303f60,bas:sarcelle},
 vendeur:{peau:0x85432e,cheveux:0x39211b,haut:palette.plum,bas:0x39435c}
}
const côtés=[-1,1]
const tour=2*Math.PI
const cache=new Map()
const grain=new T.SphereGeometry(1,6,4)

// Les mêmes coiffures et vêtements sont partagés entre les parvis et les intérieurs.
// Les parties qui bougent ensemble ne constituent qu'un seul maillage.
function lunettes(add,couleur){
 for(const s of côtés){
  add(ring,couleur,.136*s,.009,.334,.11,.11,.092,0,0,.26*s)
  add(cordon([[.24*s,.02,.305],[.33*s,.032,.17],[.36*s,.042,.005]],.012),couleur)
 }
 add(cordon([[-.036,.016,.363],[0,.029,.368],[.036,.016,.363]],.011),couleur)
}

function ruban(add,x,y,z,couleur,sens){
 for(const s of côtés){
  add(ring,couleur,x+s*.064,y+s*.026*sens,z,.066,.037,.14,s*.31+sens*.32)
  add(soft,couleur,x+s*.054,y-.075,z-.009,.039,.18,.018,s*.49)
 }
 add(bead,couleur,x,y,z,.035,.032,.032)
}

function coiffure(add,id,cheveux){
 const lina=id==='lina',junior=id==='junior',merveille=id==='merveille'
 add(ball,cheveux,0,.12,-.096,.381,.306,.327)
 if(lina||junior){
  // Des mèches de tailles et de courbures différentes entourent la tête.
  const n=lina?17:13
  for(let i=0;i<n;i++){
   const a=tour*i/n,x=Math.sin(a),z=Math.cos(a),avant=z>.57
   const hauteur=avant ? .179+.021*Math.sin(i*12):lina?-.22+.053*Math.sin(i*5):-.025
   const meche=[[.062*x,.351,-.055+.048*z],[.206*x-.065*z,.373+.027*Math.sin(5*i),-.065+.199*z+.065*x],
    [.337*x,.243,-.064+.306*z],[.379*x+.027*z,(.21+hauteur)/2,-.057+.364*z],[.376*x,hauteur,-.038+.38*z],
    [.404*x-.057*z,hauteur+(lina?-.014:.045),-.02+.396*z+.057*x]]
   add(boucle(meche,[.028,.105,.097,.083,.048,.002]),i%3?cheveux:lina?0x43252a:0x533024)
   if(lina){
    for(let j=2;j<5;j++){
     const [a,b,c]=meche[j]
     for(const s of côtés){
      add(grain,s===1?cheveux:0x49282a,a+.035*z*s+.026*x,b+.021*s,c-.035*x*s+.026*z,.059,.074,.068,s*.58,0,-tour*i/n)
     }
    }
   }
  }
  if(lina){
   ruban(add,-.27,.263,.31,0x2a928e,1)
   ruban(add,.268,.258,.314,0xe85232,-1)
   ruban(add,.045,.379,.239,0x6698b7,1)
   ruban(add,-.21,.2,-.396,0xb65032,-1)
   ruban(add,.207,.142,-.42,0x298b86,1)
   for(const s of côtés){
    for(const j of [0,1]){
     const x=s*(.25+.045*j)
     add(cordon([[x,.18,-.411],[x+.026,.03,-.437],[x,-.12,-.42],[x+s*.05,-.255+.097*j,-.396]],[.018,.021,.021,.017],5),j?0xe46347:0x638bbc)
    }
   }
  }else{
   // Épi souple au-dessus des mèches courtes du boulanger.
   for(const s of côtés){
    add(boucle([[.01*s,.357,.153],[.129*s,.411,.209],[.195*s,.337,.276],[.18*s,.245,.324],
     [.113*s,.181,.35],[.132*s,.144,.353]],[.015,.057,.076,.064,.03,.002]),s===1?0x492622:0x5c3427)
   }
   add(boucle([[-.17,.304,.11],[-.115,.433,.15],[.016,.46,.206],[.132,.419,.253],
    [.189,.353,.28],[.26,.352,.282],[.29,.399,.248]],[.018,.047,.061,.061,.044,.022,.003]),0x533024)
   // Farine sur la joue, le nez et deux mèches.
   for(const [x,y,z] of [[-.212,-.043,.247],[.183,-.058,.265],[.012,-.038,.355],[.094,.399,.293],[-.194,.318,.267]]){
    for(let k=0;k<8;k++){
     const a=k*2.4,r=.0035+.002*(k%4),dx=.005*k*Math.cos(a)
     add(grain,lin,x+dx,y+.003*k*Math.sin(a),z-dx*x*3,r*1.35,r,r)
    }
   }
  }
  return
 }
 if(id==='vendeur'){
  lunettes(add,or)
  add(ball,0x306d5d,0,.297,-.04,.427,.167,.381)
  add(drum,0x224c3e,0,.255,-.004,.395,.075,.383)
  add(ball,0x21584c,0,.231,.23,.357,.031,.24)
  for(const s of côtés)add(ball,cheveux,s*.061,-.093,.326,.081,.028,.022,-s*.2)
  return
 }
 for(const s of côtés){
  // Frange en deux vagues, séparée au milieu du front.
  for(let i=0;i<3;i++){
   const v=i*.044
   const chemin=[[.009*s,.241+v,.21-v],[.072*s,.277+v,.24-v],[.146*s,.265+v,.23-v],
    [.218*s,.21+v,.217-v],[.285*s,.151+v,.183-v],[.343*s,.122+v,.11-v],[.398*s,.157+v,.079-v]]
   add(boucle(chemin,[.021,.057,.061,.063,.056,.046,.002]),i===1?0x57322a:cheveux)
  }
  add(cordon([[.287*s,.18,.108],[.321*s,.085,.113],[.31*s,.005,.134],[.341*s,-.073,.115],
   [.355*s,-.139,.11],[.31*s,-.199,.126],[.316*s,-.22,.136]],[.031,.029,.02,.018,.016,.012,.002]),cheveux)
  add(ball,cheveux,s*.16,-.107,-.201,.217,.22,.21)
 }
 if(merveille){
  // Le foulard enveloppe l'arrière du crâne. Motifs semés sur son ellipsoïde.
  add(ball,0xe7a447,0,.124,-.14,.412,.356,.39)
  add(bead,cheveux,0,.287,.179,.116,.095,.082)
  for(let i=0;i<3;i++){
   const a=.235+i*.41
   for(let j=0;j<12;j++){
    const b=tour*(j+i*.5)/12
    if(Math.cos(b)>.52&&i<2)continue
    const position=(u,v)=>[.412*Math.cos(u)*Math.sin(v),.124+.356*Math.sin(u),-.14+.39*Math.cos(u)*Math.cos(v)]
    const couleur=j%2?0xb54029:0x738041
    add(grain,couleur,...position(a,b),.015,.038,.009,0,-a,b)
    for(const s of côtés)add(grain,couleur,...position(a-.06,b+s*.071),.012,.025,.009,-s*.81,-a,b)
   }
  }
  add(bead,0xe7a447,.061,-.081,-.41,.077,.07,.061)
  for(const s of côtés){
   add(ring,or,s*.369,-.101,.065,.037,.064,.125,0,0,s*.44)
   add(bead,or,s*.369,-.176,.068,.017,.021,.017)
   add(soft,0xe4a146,.065+s*.068,-.195,-.419,.121,.257,.049,s*.48)
   add(soft,0xb94f2f,.065+s*.103,-.261,-.42,.122,.025,.054,s*.48)
   for(let j=-3;j<=3;j++)add(grain,or,.065+s*.13+j*.016,-.323+j*.008*s,-.418,.008,.047,.009,s*.48)
  }
 }else{
  lunettes(add,0x562b27)
  for(let i=-3;i<=3;i++){
   const x=i*.09
   add(boucle([[x*.65,.22,-.266],[x,.076,-.34+x*x],[x*.87,-.065,-.35+x*x],[x*1.1,-.198,-.34+x*x],[x*.87,-.334,-.287],[x,-.35,-.2]],[.085,.102,.107,.099,.063,.003]),i%3?cheveux:0x492c28)
  }
  add(ball,cheveux,0,.005,-.438,.176,.153,.106)
  for(let j=0;j<8;j++){
   const a=tour*j/8
   add(bead,0x4b2d26,.072*Math.sin(a),.066*Math.cos(a),-.497,.049,.097,.049,-a+.46)
  }
 }
}

// Jupe évasée avec douze plis fins et ourlet tissé.
function jupe(add,alma,couleur){
 const base=alma ? .301:.106,h=.837-base,largeur=alma ? .381:.44
 const tissu=new T.CylinderGeometry(.254/largeur,1,1,60,4)
 const p=tissu.attributes.position
 for(let i=0;i<p.count;i++){
  const vague=1+.022*Math.sin(12*Math.atan2(p.getX(i),p.getZ(i)))+.03*Math.cos(Math.PI*p.getY(i))
  p.setX(i,p.getX(i)*vague)
  p.setZ(i,p.getZ(i)*vague)
 }
 tissu.computeVertexNormals()
 add(tissu,couleur,0,base+h/2,0,largeur,h,.303)
 if(alma)return
 for(const y of [.178,.278]){
  const r=.46-(y-base)*.25
  add(drum,0xe68e39,0,y,0,r,.014,r*.715)
 }
 for(let i=0;i<16;i++){
  const a=i*tour/16,x=Math.sin(a),z=Math.cos(a)
  add(grain,0xe39041,.42*x,.224,.303*z,.021,.022,.022)
  for(const s of côtés){
   const b=a+s*.096
   add(grain,0xdc983e,.421*Math.sin(b),.227,.302*Math.cos(b),.014,.033,.016,-s*.84,0,b)
  }
 }
}
function jambes(add,id,{bas,peau}){
 const alma=id==='alma',lina=id==='lina',merveille=id==='merveille'
 if(alma||merveille)jupe(add,alma,bas)
 for(const s of côtés){
  const x=s*.143
  if(alma||merveille)add(drum,alma?tabac:peau,x,.253,0,.078,.297,.083)
  else{
   add(ball,bas,x,.522,0,.136,.359,.147,s*.036)
   add(drum,bas,x,.453,0,.126,.42,.134)
   add(drum,lina?0x447e80:0x495367,x,.259,0,.137,.09,.148)
   add(drum,lina?lin:tabac,x,.187,0,.089,.092,.096)
   if(lina){
    add(soft,0xb44936,x+s*.051,.401,.137,.098,.125,.022,s*.14,0,.4*s)
    add(soft,0x346d75,x,.681,-.129,.161,.136,.027,-s*.13)
   }
  }
  add(ball,cuir,x,.092,.041,.108,.087,.164,0,0,.14*s)
  add(drum,tabac,x,.031,.048,.114,.05,.164,0,0,.14*s)
  add(drum,cuir,x,.142,0,.099,.129,.117)
  for(const z of [.11,.137])add(bead,tabac,x,.207-.4*z,z,.067,.009,.013)
 }
}

function bretelle(add,s,couleur){
 const x=.162*s
 add(soft,couleur,x,.437,.181,.052,.247,.038,-s*.2,-.54)
 add(soft,couleur,x,.532,0,.058,.042,.286)
 add(soft,couleur,x,.462,-.168,.052,.199,.037,-s*.25,.58)
 add(soft,couleur,-s*.004,.217,-.221,.056,.523,.029,-s*.709)
}

function tablier(add,vendeur){
 const tissu=vendeur?0xb66e32:0xf0cd96
 for(const s of côtés){
  bretelle(add,s,cuir)
  add(soft,or,s*.142,.357,.248,.063,.058,.018,-s*.21)
  add(soft,tabac,s*.142,.357,.26,.042,.036,.009,-s*.21)
  add(bead,or,s*.124,.276,.25,.013,.013,.007)
 }
 add(drum,cuir,0,.016,0,.31,.079,.236)
 add(soft,tissu,0,.14,.212,.419,.375,.069)
 add(soft,tissu,0,-.126,.196,.527,.376,.071,0,.09)
 for(let i=-9;i<=9;i++)add(soft,cuir,.025*i,-.287,.218,.014,.003,.004)
 add(soft,vendeur?0xe2a964:0xe8c08f,.106,-.128,.237,.18,.143,.025)
 if(vendeur)add(soft,lin,0,.21,.254,.177,.084,.016)
 else{
  add(bead,0x729151,.105,-.143,.256,.008,.036,.006)
  for(let i=0;i<5;i++){
   const a=i*tour/5
   add(bead,0x994985,.105+.024*Math.sin(a),-.104+.024*Math.cos(a),.258,.013,.019,.009,-a)
  }
  add(bead,or,.105,-.104,.263,.014,.014,.006)
 }
}

function salopette(add){
 add(drum,sarcelle,0,.038,0,.292,.203,.224)
 add(soft,sarcelle,0,.159,.211,.395,.388,.058)
 add(soft,0x397d82,0,.153,.245,.21,.126,.027)
 for(let i=-4;i<=4;i++)add(soft,lin,.021*i,.202,.259,.011,.003,.003)
 for(const s of côtés){
  bretelle(add,s,sarcelle)
  add(bead,or,s*.148,.329,.258,.021,.022,.01)
 }
 add(drum,cuir,0,.006,0,.311,.082,.242,.106)
 add(soft,or,0,.004,.254,.117,.079,.026,.106)
 add(soft,tabac,0,.004,.276,.081,.043,.015,.106)
 // Bobine, alêne rouge et pinceaux pris dans les passants du ceinturon.
 for(const y of [-.149,.003])add(drum,cuir,-.286,y,.15,.082,.022,.082)
 for(let i=0;i<8;i++)add(drum,i%2?lin:0xe8bd85,-.286,-.136+i*.018,.15,.066,.017,.066)
 add(soft,0xb43b30,-.178,-.068,.228,.039,.266,.031,-.052)
 add(soft,cuir,-.178,-.027,.239,.062,.047,.03)
 for(const s of [0,1]){
  const x=.126+.055*s
  add(drum,0xd18c45,x,-.016,.246,.016,.25,.016,.168)
  add(drum,tabac,x-.018,.056,.246,.018,.024,.018,.168)
  add(bead,0xe1b063,x-.023,.093,.246,.019,.038,.019,.168)
 }
 add(soft,cuir,.254,-.077,.166,.149,.16,.098,.123,0,.68)
 add(bead,or,.292,-.038,.213,.019,.021,.012)
}

function professeur(add){
 add(soft,prune,0,.095,-.166,.558,.644,.178)
 add(soft,0x523340,0,.234,-.265,.045,.84,.032,-.71)
 add(soft,tabac,-.352,-.071,-.034,.17,.276,.261,-.1)
 add(soft,cuir,-.371,.012,-.039,.176,.088,.278,-.1)
 for(const s of côtés){
  add(soft,prune,s*.213,.105,.043,.238,.644,.376,-s*.07)
  add(soft,0x8c4365,s*.122,.12,.238,.054,.626,.04,s*.011)
  for(let i=0;i<15;i++){
   add(grain,0x964668,s*.122,.389-i*.039,.256,.024,.012,.007,s*.29)
   add(grain,0x8c4365,s*.015,.389-i*.039,-.253,.011,.029,.009,s*.58)
  }
  add(soft,lin,s*.082,.502,.135,.156,.085,.059,s*.39,.36)
  add(soft,lin,s*.031,.433,.199,.028,.106,.017,s*.4)
 }
 add(bead,lin,0,.477,.174,.031,.031,.027)
 for(let i=0;i<4;i++)add(bead,tabac,.119,.29-i*.134,.265,.018,.018,.012)
 // Broche hibou et montre suspendue, avec aiguilles et anneau.
 add(bead,cuir,.188,.392,.237,.056,.068,.025)
 add(bead,lin,.188,.373,.254,.035,.038,.014)
 for(const s of côtés){
  add(bead,or,.188+.029*s,.432,.245,.016,.04,.016,-s*.37)
  add(bead,lin,.188+.023*s,.41,.26,.025,.024,.012)
  add(bead,encre,.188+.023*s,.41,.27,.012,.013,.006)
 }
 add(bead,or,.188,.392,.27,.011,.014,.006)
 add(cordon([[.119,.278,.269],[.096,.175,.273],[.087,.119,.275],[.067,.096,.285]],.006),or)
 add(ring,or,.067,.077,.286,.018,.023,.042)
 add(ball,or,.067,.006,.285,.068,.069,.023)
 add(bead,lin,.067,.006,.302,.056,.056,.012)
 add(cordon([[.042,.024,.314],[.067,.006,.315],[.085,.042,.314]],.004),encre)
}

function buste(add,id,{haut,peau,bas}){
 const alma=id==='alma',merveille=id==='merveille'
 add(drum,peau,0,.558,0,.102,.227,.098)
 add(ball,alma?bas:haut,0,.264,0,.298,.314,.225)
 add(drum,alma?bas:haut,0,.126,0,.26,.225,.191)
 if(merveille){
  add(drum,0x9b2e25,0,.051,0,.27,.047,.214)
  add(ball,peau,0,.503,0,.169,.065,.155)
  for(const s of côtés)add(cordon([[0,.401,.207],[s*.084,.464,.177],[s*.16,.49,.108],[s*.197,.48,.056]],.013),or)
  add(ring,or,0,.515,0,.141,.155,.052,0,Math.PI/2)
  add(bead,or,0,.478,.176,.023,.026,.01)
  add(cordon([[.229,.495,.116],[.149,.411,.208],[.111,.309,.242]],.008),0x52632d)
  for(let j=0;j<9;j++){
   const r=.037-.003*j
   add(bead,j%2?0xa35fa9:0xc284c9,.16-.006*j+r*(j%2?1:-1)*.63,.429-.023*j,.225+.006*j,r,r*1.1,r)
  }
  add(bead,0x7d9138,.213,.452,.201,.023,.058,.019,-.92)
 }else if(alma)professeur(add)
 else{
  for(const s of côtés)add(soft,haut,s*.084,.499,.12,.098,.143,.052,s*.57,.53)
  if(id==='lina')salopette(add)
  else tablier(add,id==='vendeur')
 }
}

function bras(add,id,s,{peau,haut}){
 const merveille=id==='merveille',alma=id==='alma'
 const longueur=merveille ? .229:alma ? .477:.326
 add(cordon([[0,0,0],[.048*s,-.235,.004],[.053*s,-.317,.036],[.025*s,-.525,.101]],
  [.072,.086,.084,.066],11),peau)
 add(ball,haut,.028*s,-.082,.002,.123,.189,.134,s*.127)
 if(!merveille){
  add(cordon([[.021*s,-.088,0],[.045*s,-.236,.008],[.054*s,-.309,.031],[.035*s,alma?-.461:-.335,alma ? .08:.047]],
   [.105,.111,.114,alma ? .094:.087],12),haut)
 }
 add(drum,merveille?or:haut,.043*s,-longueur,longueur*.18,alma ? .103:.111,alma ? .092:.056,.111,0,-.32)
 if(merveille){
  for(let j=0;j<3;j++)add(drum,or,.031*s,-.426-j*.028,.075+.011*j,.087,.02,.088,0,-.32)
 }
 add(ball,peau,.022*s,-.557,.113,.083,.101,.091)
 add(bead,peau,-.03*s,-.531,.166,.044,.058,.041,-s*.52)
 if(alma&&s<0){
  add(soft,cuir,.019,-.453,.218,.284,.376,.032,.141,.56)
  add(soft,0x3e4543,.019,-.462,.239,.245,.33,.017,.141,.56)
  for(let i=0;i<3;i++)add(bead,peau,-.087,-.512-.023*i,.221-.013*i,.059,.02,.026)
 }
}

function costume(id){
 if(cache.has(id))return cache.get(id)
 const tenue=tenues[id],{peau,cheveux}=tenue
 const geo={
  jambes:part(add=>jambes(add,id,tenue)),
  buste:part(add=>buste(add,id,tenue)),
  tête:part(add=>{
   add(visage(peau,cheveux,id,false),null)
   coiffure(add,id,cheveux)
  }),
  oeil:oeil(cheveux,['lina','alma','merveille'].includes(id)),
  bouche:part(add=>add(bead,0x54211d,0,0,0,.063,.01,.013)),
  commissure:part(add=>add(bead,0x54211d,0,0,0,.026,.008,.01)),
  côtés:côtés.map(s=>({
   bras:part(add=>bras(add,id,s,tenue)),
   sourcil:part(add=>add(cordon([[-s*.076,-.012,.03],[-s*.047,.002,.023],[0,.01,0],[s*.045,.003,-.016],[s*.076,-.013,-.037]],
    [.007,.016,.018,.013,.003]),cheveux))
  }))
 }
 cache.set(id,geo)
 return geo
}

function mobile(parent,forme,x=0,y=0,z=0){
 const m=new T.Mesh(forme,cloth)
 m.position.set(x,y,z)
 parent.add(m)
 m.castShadow=true
 return m
}
export function character(parent,{who,x,maker=false},vendor=false){
 const id=vendor?'vendeur':maker?'lina':who==='alma'?'alma':who==='mbayo'?'junior':'merveille'
 const geo=costume(id)
 const root=mobile(parent,geo.jambes,x,0,depth)
 const torso=mobile(root,geo.buste,0,.76,0)
 const head=mobile(torso,geo.tête,0,.906,0)
 const mouth=mobile(head,geo.bouche,0,-.134,.292)
 const traits=côtés.map((s,i)=>{
  const arm=mobile(torso,geo.côtés[i].bras,s*.281,.408,0)
  const eye=mobile(head,geo.oeil,s*.133,.008,.292)
  eye.rotation.y=.38*s
  const brow=mobile(head,geo.côtés[i].sourcil,.135*s,.117,.274)
  const corner=mobile(head,geo.commissure,s*.068,-.126,.285)
  return {s,arm,eye,brow,corner}
 })
 function pose(time,speaking,reduced,solo,mood){
  const facing=who==='mbayo'?1:-1
  root.rotation.y=vendor||maker||who==='alma'?0:facing*(solo ? .35:.84)
  const cool=mood==='cool',warm=mood==='warm'
  const t=time+(who==='mbayo'?0:1.75)
  const beat=reduced?0:Math.sin(t*3)
  const talk=speaking&&!reduced
  torso.position.y=.76+beat*.009
  head.rotation.x=talk ? .065*Math.sin(t*6):.022*beat
  head.rotation.y=facing*(talk?-.14:.07)
  mouth.scale.y=talk?1.4+3.46*Math.abs(Math.sin(t*13)):1
  for(const {s,arm,eye,brow,corner} of traits){
   eye.scale.y=!reduced&&t%4.8<.12 ? .09:1
   brow.rotation.z=s*(cool ? .32:warm?-.08:0)
   brow.position.y=cool ? .103:.117
   corner.rotation.z=s*(cool?-.48:warm ? .62:.35)
   corner.position.y=cool?-.143:warm?-.122:-.127
   arm.rotation.x=s<0?-(who==='alma' ? .84:.13)-(talk&&!cool ? .43+.24*beat:0)
    :warm?-2.74+.12*beat:-.08-(talk ? .78-.2*beat:0)
   arm.rotation.z=warm&&s>0 ? .75+.18*beat:s*.083
  }
 }
 return {who,pose,root}
}
