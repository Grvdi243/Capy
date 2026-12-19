import * as T from 'three'
import {makeKite} from './actors.js'

const box=new T.BoxGeometry()
const round=new T.CylinderGeometry(.5,.5,1,18)
const shade=new T.CylinderGeometry(.28,.5,1,18)
const ball=new T.SphereGeometry(.5,10,6)
const fir=new T.ConeGeometry(.5,1,9)
const arch=new T.TorusGeometry(.5,.035,6,24,Math.PI)
export const entranceZ=5.8
// Garder une marge autour des lambris et du relief de la verrière au fond.
export const insideRoom=(x,z)=>Math.abs(x)<=10.32&&z>=-7.86&&z<=8.5
const floor=new T.PlaneGeometry(22,18).rotateX(-Math.PI/2)
const paint=new T.MeshLambertMaterial()
const daylight=new T.MeshBasicMaterial()
const parquet=new T.MeshLambertMaterial({color:0x764633})

const oak=0xa55d38,walnut=0x663827,ink=0x3e2926,honey=0xe6a45e
const red=0xc7442f,cream=0xffebbe,jade=0x277065,brass=0xfbad36,indigo=0x36587b
const books=[red,indigo,brass,jade,cream,0x985070]
const palettes={
 Shop:[0xe2b5b2,0x6a3a59,0x276d68],
 Market:[0xffe6ac,0x427e5c,0xcc4934],
 Cafe:[0xe38a5e,0x285e63,0xac362b],
 Porch:[0xc3e1bd,0x407264,0x985070],
 Home:[0xffebbc,0x508061,0xc45c38],
 School:[0x88afba,0x26415c,0x934135]
}

export function buildInterior(model){
 const scene=new T.Scene(),obstacles=[]
 const [wall,trim,accent]=palettes[model]
 scene.background=new T.Color(wall)
 const ground=new T.Mesh(floor,parquet)
 ground.receiveShadow=true
 const sun=new T.DirectionalLight(model==='Cafe'?0xffcdab:0xffeed0,1.98)
 sun.position.set(-6,18,8)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:41})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024)
 sun.shadow.bias=-.0003
 sun.shadow.normalBias=.018
 const fill=new T.DirectionalLight(0xffe9cb,.7)
 fill.position.set(6,4,3)
 scene.add(ground,sun,sun.target,fill,new T.HemisphereLight(0xfff9ea,0xffdbbb,1.72))

 // Les dimensions sont des largeurs totales, y compris pour les formes arrondies.
 const batches=new Map(),pivot=new T.Object3D()
 function add(shape,x,y,z,w,h,d,color,rz=0,rx=0,ry=0){
  pivot.position.set(x,y,z)
  pivot.scale.set(w,h,d)
  pivot.rotation.set(rx,ry,rz)
  pivot.updateMatrix()
  if(!batches.has(shape))batches.set(shape,[])
  batches.get(shape).push([pivot.matrix.clone(),new T.Color(color)])
 }
 const rect=(...args)=>add(box,...args)
 const oval=(...args)=>add(ball,...args)
 const tube=(...args)=>add(round,...args)
 function block(x,z,r){obstacles.push({x,z,r:r+.36})}

 const sides=[-1,1]
 const tiles={
  Shop:[0xe7be96,0xd3a481,0xb47c5b],Cafe:[0xf8c890,0xa4482c,0x732f27],
  Market:[0xd2a76e,0xd7b378,0xb88052],Porch:[0xa2b184,0xabb98a,0x738868]
 }
 const boards=model==='School'?[0x9b5b37,0xaa6948,0xac6040,0x975236]:[0xcf8956,0xc68050,0xd99054,0xc97b47]
 // Le sol de collision reste continu sous le motif, à hauteur zéro.
 if(tiles[model]){
  const [a,b,border]=tiles[model]
  for(let i=0;i<22;i++)for(let j=0;j<18;j++){
   const edge=i===1||i===20||j===1||j===16
   rect(i-10.5,-.02,j-8.5,.987,.05,.987,edge?border:(i+j)%2?a:b)
   if(model==='Shop'&&!edge)rect(i-10.5,.008,j-8.5,.125,.006,.125,trim,0,0,Math.PI/4)
  }
 }else{
  for(let i=0;i<36;i++)for(let j=0;j<9;j++){
   const x=-11+j*2.75-(i%2)*1.375
   const a=Math.max(x,-11),b=Math.min(x+2.75,11)
   if(b>a)rect((a+b)/2,-.019,-8.75+i*.5,b-a-.013,.05,.488,boards[(i+j*3)%4])
  }
 }
 // Le côté ouvert laisse passer la caméra. Le seuil couvre le bas du cadre en reculant.
 rect(0,-.17,10.5,31,.32,3,walnut)
 for(let i=0;i<6;i++)rect(0,-.04,9.25+i*.5,31,.08,.47,boards[i%4])
 rect(0,.01,9.07,22,.03,.13,trim)
 function walls(){
  const skirt=model==='School'?1.55:model==='Porch' ? .58 : 1.04
  for(const [y,h,width,color] of [[3.5,7,.1,wall],[skirt/2,skirt,.16,trim],[skirt,.095,.25,walnut],[.1,.2,.24,walnut],[5.3,.24,.31,walnut]]){
   rect(0,y,-9.05,22.15,h,width,color)
   for(const s of sides)rect(s*11.05,y,0,width,h,18,color)
  }
  for(const s of sides)for(const z of [-8.7,-4,.7,5.4,8.8]){
   rect(s*10.88,2.7,z,.224,5.4,.203,trim)
   rect(s*10.82,1.74,z,.233,.119,.237,brass)
  }
 }
 walls()
 function roundRug(x,z,d,color){
  for(const [i,tone] of [color,cream,color,brass,color].entries())
   tube(x,.012+i*.005,z,d-i*.17,.011,d-i*.17,tone)
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   rect(x+Math.sin(a)*(d/2-.6),.04,z+Math.cos(a)*(d/2-.6),.21,.01,.21,cream,0,0,a+Math.PI/4)
  }
 }
 function rug(x,z,w,d){
  rect(x,.017,z,w,.018,d,accent)
  rect(x,.028,z,w-.19,.01,d-.19,cream)
  rect(x,.035,z,w-.29,.01,d-.29,accent)
  for(const s of [-1,1]){
   for(let i=-5;i<=5;i++){
    const u=x+i*w*.078
    rect(u,.044,z+s*(d/2-.34),.164,.012,.164,i%2?cream:brass)
    rect(u,.015,z+s*(d/2+.065),.12,.018,.155,cream)
   }
  }
 }
 // Petit panorama en relief, découpé par les croisillons de chaque fenêtre.
 function windowAt(x,s){
  rect(x,2.43,-8.920,2.6,2.29,.1,ink)
  rect(x,2.43,-8.850,2.4,2.12,.055,0x94dbe6)
  oval(x+s*.63,2.98,-8.790,.48,.48,.04,0xffdd84)
  for(const [u,v] of [[-.85,3.07],[-.62,3.18],[-.4,3.09]])oval(x+u*s,v,-8.790,.51,.22,.04,0xfffbd7)
  rect(x,1.72,-8.790,2.4,.69,.08,0x8dbd59)
  for(let i=-2;i<=2;i++){
   const u=x+i*.46,h=i%2 ? .74 : 1.04
   oval(u,1.97,-8.745,.72,.68+.28*Math.sin(i),.046,0x94b967)
   add(fir,u,1.89+h*.46,-8.680,.54,h,.08,i%2?0x478358:0x356958)
  }
  for(const u of [-1.22,0,1.22])rect(x+u,2.43,-8.630,.078,2.23,.1,cream)
  for(const v of [1.36,2.52,3.52])rect(x,v,-8.630,2.54,.08,.105,cream)
  rect(x,1.25,-8.660,2.89,.155,.48,oak)
  rect(x,3.65,-8.510,2.98,.067,.067,walnut)
  for(const side of [-1,1]){
   oval(x+1.49*side,3.65,-8.510,.14,.14,.14,brass)
   oval(x+1.14*side,2.98,-8.520,.395,1.42,.176,accent,.19*side)
   add(shade,x+side*1.25,1.88,-8.5,.36,1.09,.2,accent)
   tube(x+side*1.25,2.37,-8.5,.27,.12,.19,brass)
  }
 }
 function lamp(x,y,z){
  tube(x,(5.24+y)/2,z,.031,5.24-y,.031,ink)
  tube(x,y+.13,z,.128,.21,.128,walnut)
  add(shade,x,y,z,.67,.298,.67,brass)
  oval(x,y-.127,z,.28,.287,.28,0xfff8b4)
 }
 function plant(x,z,y=0,size=1){
  if(!y)block(x,z,.29*size)
  tube(x,y+.22*size,z,.48*size,.44*size,.48*size,0xc2623e)
  tube(x,y+.4*size,z,.56*size,.107*size,.56*size,0xea985a)
  for(let i=-2;i<=2;i++)
   oval(x+i*.13*size,y+(.815-.064*Math.abs(i))*size,z,.29*size,.97*size,.283*size,[jade,0x499053,0x8aac52,0x387a41,0x5ca156][i+2],-.58*i)
 }
 function bottle(x,y,z){
  tube(x,y+.189,z,.201,.378,.201,0x3b98a5)
  oval(x,y+.366,z,.201,.142,.201,0x3b98a5)
  tube(x,y+.448,z,.104,.133,.104,0x79c4c6)
  tube(x,y+.51,z,.126,.069,.126,indigo)
  tube(x,y+.212,z,.207,.142,.207,cream)
  oval(x,y+.212,z+.104,.07,.092,.012,indigo)
 }
 function fruit(x,y,z,i){
  oval(x,y+.133,z,.304,.286,.303,[red,brass,0xa6b63c][i%3])
  oval(x+.04,y+.281,z,.158,.067,.084,jade,.44)
 }
 function shelf(x,stock){
  const z=-8.53
  block(x-.66,z,.52);block(x+.66,z,.52);block(x,z,.45)
  rect(x,1.26,z-.18,2.61,2.46,.1,walnut)
  for(const s of [-1,1])rect(x+s*1.25,1.23,z,.12,2.46,.56,oak)
  for(let i=0;i<=3;i++){
   const y=.18+.758*i
   rect(x,y-.065,z,2.75,.13,.656,i===3?walnut:oak)
   if(i===3)break
   for(let j=0;j<9;j++){
    const u=x+(j-4)*.249
    if(stock==='water'&&i===1)bottle(u,y,z+.08)
    else if(stock==='fruit')fruit(u,y,z+.053,i)
    else{
     const h=.373+.061*((j+3*i)%4)
     rect(u,y+h/2,z+.03,.225,h,.31,books[(i*4+j)%6])
     rect(u,y+.109,z+.197,.18,.035,.029,cream)
    }
   }
  }
  plant(x-.83,z,2.455,.62)
 }
 function table(x,z,width,depth,top=.805){
  if(width>2)block(x,z,depth/2)
  for(const s of [-1,1]){
   block(x+s*(width/2-.31),z,depth/2+.044)
   for(const t of [-1,1])rect(x+s*(width/2-.149),top/2,z+t*(depth/2-.119),.112,top,.112,walnut)
  }
  rect(x,top-.116,z,width-.091,.133,depth-.082,walnut)
  rect(x,top-.05,z,width,.1,depth,honey)
 }
 function seat(x,z,width,color){
  for(const s of [-1,1]){
   block(x+s*(width/2-.43),z,.63)
   for(const t of [-1,1])rect(x+s*(width/2-.21),.139,z+t*.384,.115,.278,.115,walnut)
   rect(x+s*(width/2-.125),.561,z,.244,.552,1.084,color)
   oval(x+s*(width/2-.124),.817,z,.31,.255,1.17,color)
  }
  rect(x,.313,z,width-.057,.31,1.105,color)
  rect(x,.91,z-.427,width-.19,.852,.316,color)
  oval(x,1.289,z-.42,width-.164,.359,.354,color)
  rect(x,.533,z+.104,width-.49,.2,.82,color)
  for(const i of [-1,0,1])oval(x+i*.237,1.198,z-.268,.068,.068,.071,brass)
  rect(x+.115,.878,z-.111,.462,.467,.197,cream,.21)
  rect(x+.115,.878,z,.225,.226,.03,brass,.996)
 }
 function breakfast(x,z){
  block(x,z,.823)
  tube(x,.085,z,.922,.165,.922,walnut)
  tube(x,.38,z,.172,.747,.172,walnut)
  tube(x,.738,z,1.67,.218,1.67,red)
  tube(x,.847,z,1.672,.042,1.672,cream)
  for(const s of [-1,1]){
   tube(x+s*.472,.893,z+.083,.438,.046,.438,indigo)
   tube(x+s*.472,.918,z+.083,.387,.019,.387,cream)
   oval(x+s*.472,.99,z+.083,.289,.147,.165,honey,.06)
   add(shade,x+s*.354,.96,z-.281,.169,.207,.169,jade,Math.PI)
   tube(x+s*.354,1.064,z-.281,.148,.019,.148,walnut)
  }
  oval(x,1.025,z-.154,.262,.312,.262,jade)
  for(let i=-1;i<=1;i++){
   tube(x+i*.051,1.259,z-.154,.022,.301,.022,jade,-i*.45)
   oval(x+i*.127,1.431-.098*Math.abs(i),z-.154,.161,.156,.162,i?red:brass)
  }
 }
 function stool(x,z){
  block(x,z,.357)
  for(const s of [-1,1])for(const t of [-1,1])
   rect(x+s*.194,.226,z+t*.194,.074,.452,.074,walnut)
  tube(x,.45,z,.695,.112,.695,oak)
  tube(x,.518,z,.625,.033,.625,trim)
 }
 function bed(x,z){
  for(const s of [-1,1]){
   for(const t of [-1,0,1])block(x+s*.524,z+t*.921,.596)
   rect(x+.943*s,.651,z-1.42,.141,1.3,.141,oak)
   oval(x+.943*s,1.357,z-1.42,.198,.198,.198,brass)
  }
  rect(x,.78,z-1.421,1.869,.846,.137,oak)
  rect(x,.259,z,2.045,.469,2.886,walnut)
  rect(x,.548,z,1.926,.36,2.875,cream)
  rect(x,.707,z+.388,1.976,.219,2.141,trim)
  oval(x,.792,z-.99,1.391,.321,.672,cream)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const color=(i+j)%2===0?cream:i%2?red:brass
   rect(x+i*.379,.827,z+.389+j*.392,.339,.027,.342,color)
  }
 }
 function clock(x,y,z){
  add(round,x,y,z,1.087,.142,1.087,walnut,0,Math.PI/2)
  add(round,x,y,z+.08,.933,.042,.933,cream,0,Math.PI/2)
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6
   rect(x+.396*Math.sin(angle),y+.396*Math.cos(angle),z+.109,.031,.067,.017,ink,-angle)
  }
  rect(x-.094,y+.082,z+.121,.048,.282,.027,ink,.839)
  rect(x+.079,y+.141,z+.122,.04,.339,.029,ink,-.511)
  oval(x,y,z+.151,.098,.098,.049,red)
 }
 function blackboard(){
  rect(0,2.28,-8.895,3.282,2.077,.129,oak)
  rect(0,2.28,-8.810,3.099,1.879,.083,0x235148)
  rect(0,1.314,-8.695,3.33,.102,.269,honey)
  // Le dessin d'une maison et des sapins à la craie.
  for(const s of [-1,1]){
   rect(s*.451,2.025,-8.753,.043,.714,.031,cream)
   rect(s*.29,2.636,-8.753,.79,.05,.031,cream,-s*.737)
   rect(s*.1,1.912,-8.753,.038,.434,.031,cream)
   rect(s*1.04,1.845,-8.753,.052,.341,.031,cream)
   for(let j=0;j<3;j++)
    add(fir,s*1.04,2.056+.212*j,-8.753,.603-.11*j,.59,.041,0xc0daa2)
  }
  rect(0,2.129,-8.752,.218,.035,.034,cream)
  rect(0,1.683,-8.752,2.834,.043,.037,cream)
  oval(-1.11,2.923,-8.740,.242,.242,.036,brass)
  rect(.882,1.389,-8.655,.296,.043,.039,cream)
 }
 function desk(x,z){
  table(x,z,1.715,.809)
  stool(x,z+.736)
  for(const s of [-1,1]){
   rect(x+s*.163,.832,z,.315,.054,.4,indigo)
   rect(x+s*.156,.865,z,.292,.028,.381,cream)
  }
  tube(x+.531,.936,z,.179,.251,.179,red)
  for(let i=-1;i<=1;i++)rect(x+.531+i*.046,1.11,z,.034,.343,.034,books[i+2],-.093*i)
 }


 // Les baies prennent tout le mur du fond des halles et de la serre.
 function panorama(greenhouse){
  const plinth=greenhouse ? .59 : 1.04
  rect(0,3.54,-8.89,21.88,5.86,.084,0x93d6df)
  rect(0,1.27,-8.82,21.87,1.49,.064,0xa1c968)
  oval(-3,4.27,-8.799,1.27,1.27,.052,0xffdb69)
  for(const x of [-7,-1.23,4.65,7.88]){
   for(const s of [-1,0,1])oval(x+s*.531,4.57-.233*Math.abs(s),-8.755,1.27,.56,.05,cream)
  }
  for(let i=-5;i<=5;i++)oval(i*1.94,1.71,-8.74,4.22,1.93+Math.cos(i*4),.072,i%2?0x729e5d:0x679780)
  for(let i=-8;i<=8;i++){
   const x=i*1.24,h=1.891+.68*Math.sin(i*12.7)
   rect(x,1.448,-8.685,.199,1.57,.097,walnut)
   if(greenhouse){
    oval(x,1.44+h*.337,-8.61,1.584,h,.148,i%2?0x498749:0x69a254)
    for(const s of [-1,0,1])oval(x+s*.353,1.89+.44*Math.sin(i+s),-8.493,.19,.207,.071,s?red:brass)
   }else add(fir,x,1.45+h*.373,-8.592,1.369,h,.174,i%2?jade:0x40885e)
  }
  for(const y of [plinth,3.28,5.34])rect(0,y,-8.419,21.97,.108,.142,greenhouse?cream:walnut)
  rect(0,plinth/2,-8.432,21.97,plinth,.108,trim)
  for(let i=-5;i<=5;i++){
   rect(i*2.08,2.669,-8.367,greenhouse ? .114 : .211,5.339,.125,greenhouse?cream:walnut)
   if(greenhouse)add(arch,i*2.08,3.28,-8.344,2.08,2.49,.82,cream)
  }
 }
 // Un encadrement arrondi avec une traverse et des carreaux de couleur.
 function arcade(x,width,height,frame,sky){
  const z=-8.783
  rect(x,height/2,z,width,height,.073,sky)
  add(round,x,height,z,width,.072,width,sky,0,Math.PI/2)
  add(arch,x,height,z+.115,width,width,2.05,frame)
  for(const s of sides)rect(x+s*width/2,height/2,z+.115,width*.067,height,.176,frame)
  rect(x,height,z+.099,width,.131,.121,frame)
  for(const angle of [-.758,0,.758])
   rect(x-Math.sin(angle)*width*.25,height+Math.cos(angle)*width*.25,z+.086,.067,width*.5,.085,frame,angle)
 }
 const counterZ=-6
 function counter(){
  block(0,counterZ-.85,.38)
  for(const x of [-.93,-.465,0,.465,.93])block(x,counterZ,.345)
  rect(0,.334,counterZ,2.28,.668,.57,trim)
  rect(0,.07,counterZ,2.36,.137,.61,walnut)
  rect(0,.71,counterZ,2.4,.12,.65,oak)
  for(const x of [-1,-.5,0,.5,1])rect(x,.39,-5.698,.197,.197,.03,cream,Math.PI/4)
 }
 function sideFrames(){
  for(const s of sides)for(const z of [-6.35,-1.65,3.05,7.11]){
   rect(s*10.86,2.55,z,.102,2.15,1.95,walnut)
   rect(s*10.791,2.55,z,.043,2,1.81,cream)
   rect(s*10.76,2.55,z,.022,1.867,1.645,0x94c9c5)
   oval(s*10.73,2.93,z+.31,.036,.549,.549,brass)
   for(const t of sides)add(fir,s*10.713,2.335,z+t*.31,.084,1.268+t*.27,.973,t>0?trim:jade)
  }
 }
 function wallLight(x,z){
  block(x,z,.368)
  tube(x,.084,z,.726,.15,.726,walnut)
  tube(x,1.091,z,.087,2.16,.087,walnut)
  add(shade,x,2.169,z,.81,.53,.81,cream)
  tube(x,1.917,z,.816,.066,.816,brass)
  oval(x,1.853,z,.224,.239,.224,0xffea8c)
 }
 function kiosk(x,z,color){
  block(x,z,.672)
  tube(x,.31,z,1.325,.594,1.325,color)
  tube(x,.604,z,1.416,.116,1.416,honey)
 }
 function present(x,y,z,color,size){
  rect(x,y+.32*size,z,size*.796,size*.64,size*.797,color)
  rect(x,y+.651*size,z,.876*size,.109*size,.866*size,color)
  for(const side of sides)oval(x+side*.093*size,y+.762*size,z,.272*size,.147*size,.173*size,brass,side*.56)
  rect(x,y+.353*size,z,.129*size,.716*size,.891*size,cream)
  rect(x,y+.353*size,z,.893*size,.718*size,.12*size,cream)
 }
 function crate(x,z,n){
  block(x,z,.751)
  for(const s of sides)rect(x+s*.613,.34,z,.085,.625,1.08,walnut)
  for(let i=0;i<3;i++)rect(x,.16+i*.185,z,1.231,.154,1.1,oak)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)fruit(x+i*.342,.578,z+j*.325,n)
  fruit(x,.807,z+.143,n)
 }

 function shop(){
  counter()
  sideFrames()
  rug(0,-1.045,4.319,7.284)
  // Vitrines en arc, rayonnages pour les articles et un soleil en marqueterie.
  for(const s of sides){
   arcade(s*3.419,3.98,2.952,trim,0x98c9be)
   rect(s*3.419,1.495,-8.664,.082,2.895,.101,cream)
   rect(s*3.419,1.623,-8.664,3.78,.083,.101,cream)
   shelf(s*8.116,'books')
   lamp(s*2.176,3.144,-6.31)
   plant(s*5.31,-7.849,0,1.7)
   plant(s*9.39,3.227,0,1.573)
  }
  shelf(0,'water')
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   rect(.848*Math.sin(a),3.49+.848*Math.cos(a),-8.546,.122,.328,.085,brass,-a)
  }
  clock(0,3.49,-8.55)
  seat(-3,counterZ,1.55,jade)
  table(3,counterZ,1.79,.93)
  for(let i=-2;i<=2;i++)bottle(3+.299*i,.805,counterZ)
  // Groupes décalés de nouveautés, cadeaux et coins d'essai.
  for(const [x,z,n] of [[-5.127,-.319,0],[-6.812,.706,1],[5.41,-2.61,2],[4.039,2.864,3],[6.095,3.616,4]]){
   kiosk(x,z,n%2?trim:accent)
   present(x,.67,z,books[n],1.017)
   present(x+.395,.67,z+.329,books[n+1],.54)
  }
  seat(-7.3,-4.619,2.24,trim)
  seat(-4.39,4.73,1.81,0xdd7045)
  wallLight(-5.864,4.329)
  plant(8.212,-2.292,0,1.75)
 }
 function market(){
  panorama(false)
  counter()
  // Long store rayé, avec les cagettes visibles entre les montants.
  for(let i=-14;i<=14;i++){
   const color=i%2?cream:red
   rect(i*.699,3.823,-7.358,.699,.104,2.915,color,0,.199)
   oval(i*.699,3.436,-5.917,.719,.548,.164,color)
  }
  for(const x of [-9.771,-5.041,5.041,9.771]){
   block(x,-5.931,.18)
   rect(x,1.766,-5.931,.226,3.542,.21,walnut)
   rect(x,.336,-5.931,.306,.649,.308,oak)
  }
  for(const s of sides){
   table(3.31*s,-6.33,2.47,1.21)
   for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)fruit(3.31*s+i*.317,.805,-6.33+j*.331,i+3)
   for(let i=-3;i<=3;i++)fruit(3.31*s+i*.317,1.019,-6.18,i+3)
   shelf(7.451*s,'fruit')
   plant(9.081*s,-1.371,0,1.43)
   for(let i=0;i<3;i++)crate(s*(4.029+i*1.419),s*1.223+i*.142,i)
  }
  for(const [x,z,c] of [[-8.68,3.67,jade],[6.872,5.22,red],[-4.92,4.262,brass],[7.395,-4.157,indigo]]){
   block(x,z,.724)
   // Chariot à roues et parasol.
   rect(x,.752,z,1.622,.332,.931,honey)
   for(const s of sides){
    tube(x+s*.68,.349,z,.721,.123,.721,walnut,Math.PI/2)
    tube(x+s*.68,.349,z,.49,.156,.49,brass,Math.PI/2)
   }
   for(let i=-2;i<=2;i++)fruit(x+i*.29,.918,z+.172,i+3)
   tube(x,1.693,z-.194,.063,2.132,.063,walnut)
   add(fir,x,2.691,z-.194,2.682,.638,2.682,c)
   tube(x,2.381,z-.194,2.699,.095,2.699,cream)
  }
 }
 function cafe(){
  for(const x of [-8.39,-4.195,0,4.195,8.39]){
   arcade(x,3.868,2.688,cream,0xe89c7c)
   if(x===0)oval(.286,2.146,-8.613,.901,.901,.038,0xffdb63)
   else if(Math.abs(x)<5){
    const u=x+Math.sign(x)*.511
    oval(u,1.805,-8.579,1.029,.208,.107,walnut)
    rect(u,2.137,-8.602,.036,.795,.039,ink)
    add(fir,u-.177,2.248,-8.564,.421,.594,.03,cream,-.245)
   }else{
    for(let i=0;i<5;i++)oval(x+i*.643-1.277,1.695,-8.627,1.1,1+.382*Math.sin(i),.065,trim)
   }
   rect(x,.891,-8.536,3.757,1.773,.081,0x548b94)
   for(let i=0;i<5;i++)rect(x-1.11+.55*i,1.708-i*.083,-8.47,.669,.026,.057,0x9ecbc0)
   rect(x,1.364,-8.387,3.861,.104,.138,trim)
   for(let i=-3;i<=3;i++)rect(x+i*.456,.691,-8.342,.091,1.353,.117,trim)
   lamp(x,3.036,-7.051)
  }
  for(const [x,z,n] of [[-3.78,-5.782,0],[4.178,-5.972,1],[-8.26,-3.365,2],[7.547,-.764,3],[-4.981,1.692,4],[3.795,3.385,5],[-8.288,5.993,6]]){
   breakfast(x,z)
   if(n<2)seat(x,z-1.414,2.207,trim)
   else stool(x,z-1.2)
   stool(x,z+1.2)
   if(n%2)stool(x+1.2,z)
  }
  for(const x of [-9.71,-6.284,6.284,9.71])plant(x,-7.602,0,1.812)
  plant(-8.04,.651,0,1.33)
  plant(9.286,4.884,0,1.711)
 }
 function classroom(){
  blackboard()
  clock(0,4.189,-8.75)
  // Blason du beffroi, entre les deux galeries.
  add(arch,0,4.189,-8.688,1.493,1.493,1.363,brass)
  for(const s of sides)for(let i=0;i<3;i++){
   const size=i===1 ? .239 : .138
   rect(s*(.966+.312*i),4.189,-8.691,size,size,.058,brass,Math.PI/4)
  }
  for(const s of sides){
   shelf(3.725*s,'books')
   windowAt(7.668*s,s)
   lamp(2.42*s,3.583,-6.658)
   for(let i=0;i<3;i++)for(const x of [3.698,6.576])desk(s*x,-3.312+i*3.56)
   for(const z of [-5.038,.311,5.663]){
    rect(s*10.781,3.526,z,.081,2.617,2,trim)
    rect(s*10.725,3.58,z,.081,.955,.955,brass,0,.785)
   }
   for(const x of [1.961,5.657,9.692]){
    rect(s*x,2.71,-8.691,.186,5.428,.343,walnut)
    rect(s*x,4.71,-8.524,.36,.287,.398,honey)
   }
  }
  // Grand boulier près du tableau.
  table(-7.706,-6.414,2.626,.941)
  for(const s of sides)rect(-7.706+s*1.117,1.47,-6.414,.108,1.381,.129,oak)
  for(let i=0;i<4;i++){
   const y=1+i*.318
   rect(-7.706,y,-6.414,2.17,.029,.045,ink)
   for(let j=0;j<7;j++)oval(-8.67+j*.182+(j>i ? .79 : 0),y,-6.414,.164,.226,.237,books[i])
  }
  // Globe et socle au bout du deuxième rang.
  kiosk(8,-6.632,trim)
  tube(8,.916,-6.632,.141,.49,.141,walnut)
  oval(8,1.599,-6.632,1.281,1.281,1.281,indigo)
  oval(8.164,1.753,-6.077,.612,.449,.141,0x78a45b,.532)
  oval(7.67,1.378,-6.125,.383,.481,.141,0x78a45b,.13)
  add(arch,8,1.599,-6.632,1.537,1.537,1.162,brass,-1.092)
  rug(0,1.564,3.023,9.173)
 }

 function cottage(){
  sideFrames()
  // Cheminée en briques surmontée de la charpente du chalet.
  rect(0,3.862,-8.707,2.015,6.897,.373,0x96432f)
  for(let i=0;i<8;i++)for(let j=-1;j<=1;j++)
   rect(j*.597+(i%2 ? .142 : -.142),2.537+i*.264,-8.503,.564,.237,.048,[0xb56145,0xa24e36,0xbe7452][(i+j+3)%3])
  rect(0,1.187,-8.387,3.079,2.364,.885,walnut)
  rect(0,2.286,-8.341,3.385,.238,1.174,oak)
  rect(0,.916,-7.893,2.278,1.723,.181,ink)
  for(const s of [-1,0,1]){
   block(s*1.126,-8.365,.663)
   oval(s*.321,.737,-7.745,.563,1.263-Math.abs(s)*.291,.262,0xef722f,-s*.365)
   oval(s*.252,.559,-7.627,.377,.743,.158,0xffcf54,-s*.284)
  }
  rect(0,.181,-7.609,2.989,.341,.51,oak)
  for(const s of sides){
   rect(s*5.04,4.76,-8.411,10.76,.262,.241,walnut,-s*.248)
   windowAt(4.278*s,s)
   lamp(3.086*s,3.054,-6.258)
  }
  shelf(-8.476,'books')
  bed(-5.747,-5.911)
  wallLight(-7.529,-5.169)
  plant(-3.856,-6.812,0,1.37)
  rug(-5.921,-2.889,3.64,1.82)
  table(5.04,-5.226,2.659,1.193)
  for(let i=-2;i<=2;i++)fruit(5.031+i*.305,.805,-5.229,i%2?0:2)
  stool(4.552,-4.051)
  stool(5.659,-4.051)
  plant(7.172,-6.416,0,1.628)
  shelf(8.69,'fruit')
  roundRug(0,2.621,5.497,accent)
  wallLight(-4.334,2.041)
  seat(3.489,2.511,2.261,red)
  plant(5.346,2.148,0,1.482)
  table(-7.927,1.282,2.339,1.273)
  plant(-8.56,1.16,.805,.843)
  stool(-7.551,2.287)
  block(6.513,5.468,.447)
  present(6.513,.01,5.468,trim,.927)
 }
 function greenhouse(){
  panorama(true)
  // Treille fleurie et retombées de feuillage.
  for(const x of [-9.518,-5.863,5.863,9.518]){
   block(x,-5.157,.291)
   rect(x,2.248,-5.157,.267,4.531,.278,walnut)
   for(let j=0;j<7;j++)oval(x+.144*Math.sin(j),4.115-.304*j,-5.312,.818,.682,.881,j%2?jade:0x679748)
  }
  rect(0,4.22,-5.155,20.511,.241,.266,walnut)
  for(let i=-14;i<=14;i++){
   const x=i*.653
   oval(x,4.09,-5.026,1.154,.745,.719,i%2?0x5a883e:0x88aa46)
   for(let j=0;j<=i*i%3+1;j++)
    oval(x-.036*j,3.901-.219*j,-4.817,.369-.055*j,.425,.281,j%2?0xd283ac:0xad6098)
  }
  for(const x of [-8,-3.591,3.178,7.53]){
   plant(x,-7.238,0,1.915)
   plant(x+.879,-7.036,0,1.037)
  }
  seat(-3.672,-5.411,2.274,accent)
  breakfast(-3.672,-3.893)
  seat(3.697,-5.094,1.55,trim)
  table(3.697,-3.843,1.407,.636,.513)
  plant(4.015,-3.843,.513,.542)
  for(let i=0;i<3;i++)rect(3.399,.577+.112*i,-3.843,.456,.109,.346,books[i+1])
  roundRug(0,-3.538,4.431,accent)
  for(const [x,z] of [[-7.476,-1.333],[5.993,.724],[-4.461,4.792],[7.82,5.929]]){
   table(x,z,2.634,1.169,.48)
   for(const s of [-1,0,1])plant(x+s*.87,z,.48,1.21-.48*s)
  }
  seat(-7.476,2.067,2.157,trim)
  seat(3.987,4.314,1.556,accent)
 }
 const plans={Shop:shop,Market:market,Cafe:cafe,School:classroom,Home:cottage,Porch:greenhouse}
 plans[model]()
 function furnish(){
  for(const [geometry,instances] of batches){
   const mesh=new T.InstancedMesh(geometry,geometry===fir?daylight:paint,instances.length)
   instances.forEach(([matrix,color],i)=>{
    mesh.setMatrixAt(i,matrix)
    mesh.setColorAt(i,color)
   })
   mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
   mesh.castShadow=mesh.receiveShadow=geometry!==fir
   scene.add(mesh)
  }
  batches.clear()
 }
 furnish()
 // La maison peut avoir été visitée avant la livraison.
 let delivered=false
 function deliverChair(){
  if(model!=='Home'||delivered)return
  seat(-3.1,2.5,1.55,jade)
  furnish()
  delivered=true
 }
 let gift
 function hangKite(){
  if(model!=='Home'||gift)return
  gift=makeKite()
  gift.position.set(-6.48,3.55,-8.05)
  gift.rotation.z=-.19
  gift.scale.setScalar(1.82)
  scene.add(gift)
 }
 return {scene,ground,obstacles,deliverChair,counterZ,hangKite}
}
