import * as T from 'three'

const box=new T.BoxGeometry()
const round=new T.CylinderGeometry(.5,.5,1,18)
const shade=new T.CylinderGeometry(.28,.5,1,18)
const ball=new T.SphereGeometry(.5,12,8)
const fir=new T.ConeGeometry(.5,1,9)
const floor=new T.PlaneGeometry(11,9).rotateX(-Math.PI/2)
const paint=new T.MeshLambertMaterial()
const daylight=new T.MeshBasicMaterial()
const parquet=new T.MeshLambertMaterial({color:0x764633})

const oak=0xa55d38,walnut=0x663827,ink=0x3e2926,honey=0xe6a45e
const red=0xc7442f,cream=0xffebbe,jade=0x277065,brass=0xfbad36,indigo=0x36587b
const books=[red,indigo,brass,jade,cream,0x985070]
const palettes={
 Shop:[0xffdca2,0x895172,0x276d68],
 Market:[0xffe6ac,0x427e5c,0xcc4934],
 Cafe:[0xffcf99,0x285e63,0xac362b],
 Porch:[0xfbd5b9,0x964f46,0x38827c],
 Home:[0xffebbc,0x508061,0xc45c38],
 School:[0xffe3af,0x37657b,0x398172]
}

export function buildInterior(model){
 const scene=new T.Scene(),obstacles=[]
 const [wall,trim,accent]=palettes[model]
 scene.background=new T.Color(wall)
 const ground=new T.Mesh(floor,parquet)
 ground.receiveShadow=true
 const sun=new T.DirectionalLight(0xffeed0,1.98)
 sun.position.set(-3,9,4)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:23})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024)
 sun.shadow.bias=-.0003
 sun.shadow.normalBias=.018
 const fill=new T.DirectionalLight(0xffe9cb,.7)
 fill.position.set(6,4,3)
 scene.add(ground,sun,sun.target,fill,new T.HemisphereLight(0xfff9ea,0xffdbbb,1.72))

 // Les dimensions sont des largeurs totales, y compris pour les formes arrondies.
 const batches=new Map(),pivot=new T.Object3D()
 function add(shape,x,y,z,w,h,d,color,rz=0,rx=0){
  pivot.position.set(x,y,z)
  pivot.scale.set(w,h,d)
  pivot.rotation.set(rx,0,rz)
  pivot.updateMatrix()
  if(!batches.has(shape))batches.set(shape,[])
  batches.get(shape).push([pivot.matrix.clone(),new T.Color(color)])
 }
 const rect=(...args)=>add(box,...args)
 const oval=(...args)=>add(ball,...args)
 const tube=(...args)=>add(round,...args)
 function block(x,z,r){obstacles.push({x,z,r:r+.36})}

 // Lambris à deux tons et parquet à joints décalés.
 for(let i=0;i<18;i++){
  const z=-4.25+i*.5
  for(let j=0;j<5;j++){
   const x=-5.5+j*2.75-(i%2)*1.375
   const a=Math.max(x,-5.5),b=Math.min(x+2.75,5.5)
   if(b>a)rect((a+b)/2,-.019,z,b-a-.013,.05,.488,[0xcf8956,0xc68050,0xd99054,0xc97b47][(i+j*3)%4])
  }
 }
 for(const [y,h,width,color] of [[2.55,5.1,.1,wall],[.51,1.02,.16,trim],[1.03,.095,.25,walnut],[.1,.2,.24,walnut],[4.3,.24,.31,walnut]]){
  rect(0,y,-4.55,11.15,h,width,color)
  for(const s of [-1,1])rect(s*5.55,y,0,width,h,9,color)
 }
 for(const x of [-5.32,-1.79,1.79,5.32])rect(x,2.14,-4.34,.19,4.28,.22,walnut)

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
 rug(0,1.05,3.8,3.6)

 // Petit panorama en relief, découpé par les croisillons de chaque fenêtre.
 function windowAt(x,s){
  rect(x,2.43,-4.42,2.6,2.29,.1,ink)
  rect(x,2.43,-4.35,2.4,2.12,.055,0x94dbe6)
  oval(x+s*.63,2.98,-4.29,.48,.48,.04,0xffdd84)
  for(const [u,v] of [[-.85,3.07],[-.62,3.18],[-.4,3.09]])oval(x+u*s,v,-4.29,.51,.22,.04,0xfffbd7)
  rect(x,1.72,-4.29,2.4,.69,.08,0x8dbd59)
  for(let i=-2;i<=2;i++){
   const u=x+i*.46,h=i%2?.74:1.04
   oval(u,1.97,-4.245,.72,.68+.28*Math.sin(i),.046,0x94b967)
   add(fir,u,1.89+h*.46,-4.18,.54,h,.08,i%2?0x478358:0x356958)
  }
  for(const u of [-1.22,0,1.22])rect(x+u,2.43,-4.13,.078,2.23,.1,cream)
  for(const v of [1.36,2.52,3.52])rect(x,v,-4.13,2.54,.08,.105,cream)
  rect(x,1.25,-4.16,2.89,.155,.48,oak)
  rect(x,3.65,-4.01,2.98,.067,.067,walnut)
  for(const side of [-1,1]){
   oval(x+1.49*side,3.65,-4.01,.14,.14,.14,brass)
   oval(x+1.14*side,2.98,-4.02,.395,1.42,.176,accent,.19*side)
   add(shade,x+side*1.25,1.88,-4,.36,1.09,.2,accent)
   tube(x+side*1.25,2.37,-4,.27,.12,.19,brass)
  }
 }
 for(const s of [-1,1])windowAt(3.55*s,s)

 function lamp(x,y,z){
  tube(x,(4.36+y)/2,z,.031,4.36-y,.031,ink)
  tube(x,y+.13,z,.128,.21,.128,walnut)
  add(shade,x,y,z,.67,.298,.67,brass)
  oval(x,y-.127,z,.28,.287,.28,0xfff8b4)
 }
 for(const s of [-1,1])lamp(2.07*s,3.07,-2.62)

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
  const z=-4.03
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
  rect(0,2.28,-4.395,3.282,2.077,.129,oak)
  rect(0,2.28,-4.31,3.099,1.879,.083,0x235148)
  rect(0,1.314,-4.195,3.33,.102,.269,honey)
  // Le dessin d'une maison et des sapins à la craie.
  for(const s of [-1,1]){
   rect(s*.451,2.025,-4.253,.043,.714,.031,cream)
   rect(s*.29,2.636,-4.253,.79,.05,.031,cream,-s*.737)
   rect(s*.1,1.912,-4.253,.038,.434,.031,cream)
   rect(s*1.04,1.845,-4.253,.052,.341,.031,cream)
   for(let j=0;j<3;j++)
    add(fir,s*1.04,2.056+.212*j,-4.253,.603-.11*j,.59,.041,0xc0daa2)
  }
  rect(0,2.129,-4.252,.218,.035,.034,cream)
  rect(0,1.683,-4.252,2.834,.043,.037,cream)
  oval(-1.11,2.923,-4.24,.242,.242,.036,brass)
  rect(.882,1.389,-4.155,.296,.043,.039,cream)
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

 // Les cadres des murs latéraux restent hors de l'allée.
 for(const s of [-1,1]){
  for(const z of [-1.4,1.8]){
   rect(s*5.39,2.36,z,.102,1.641,1.53,walnut)
   rect(s*5.318,2.36,z,.049,1.49,1.4,cream)
   rect(s*5.281,2.36,z,.032,1.368,1.283,0x94c9c5)
   oval(s*5.248,2.739,z+.238,.03,.349,.349,brass)
   for(const t of [-1,1])add(fir,s*5.218,2.186,z+t*.248,.073,.955+t*.169,.806,t>0?trim:jade)
  }
  rect(s*5.354,2.151,.197,.167,4.27,.22,walnut)
 }
 if(model==='Shop'||model==='Market'){
  block(0,-2.35,.38)
  for(const x of [-.93,-.465,0,.465,.93])block(x,-1.5,.345)
  rect(0,.334,-1.5,2.28,.668,.57,trim)
  rect(0,.07,-1.5,2.36,.137,.61,walnut)
  rect(0,.71,-1.5,2.4,.12,.65,oak)
  for(const x of [-1,-.5,0,.5,1])rect(x,.39,-1.198,.197,.197,.03,cream,Math.PI/4)
  shelf(0,model==='Shop'?'water':'fruit')
  if(model==='Shop'){
   clock(0,3.309,-4.277)
   seat(-3,-1.5,1.55,jade)
   table(3,-1.5,1.79,.93)
   for(let i=-2;i<=2;i++)bottle(3+.299*i,.805,-1.5)
  }else{
   for(let i=-6;i<=6;i++){
    const color=i%2?cream:red
    rect(i*.699,3.812,-3.621,.699,.104,1.616,color,0,.25)
    oval(i*.699,3.611,-2.841,.719,.548,.164,color)
   }
   for(const s of [-1,1]){
    table(3.31*s,-1.83,2.47,1.21)
    for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++)fruit(3.31*s+i*.317,.805,-1.83+j*.331,i+3)
    for(let i=-3;i<=3;i++)fruit(3.31*s+i*.317,1.019,-1.68,i+3)
   }
  }
 }else if(model==='Cafe'){
  shelf(0,'water')
  clock(0,3.314,-4.277)
  for(const s of [-1,1]){
   seat(3.43*s,-2.796,2.207,trim)
   breakfast(3.43*s,-1.382)
   stool(4.363*s,-.898)
   stool(3.43*s,-.178)
  }
 }else if(model==='School'){
  blackboard()
  clock(0,3.817,-4.245)
  for(const s of [-1,1])for(const z of [-2.26,.162,2.579])desk(3.472*s,z)
 }else if(model==='Home'){
  shelf(0,'books')
  clock(0,3.334,-4.277)
  bed(-3.45,-2.21)
  table(3.55,-2.313,2.263,1.193)
  for(let i=-2;i<=2;i++)fruit(3.451+i*.253,.805,-2.229,i*i%2===0?0:2)
  plant(4.166,-2.482,.805,.89)
  stool(3.269,-1.353)
  seat(3.68,.765,1.55,red)
 }else{
  shelf(0,'books')
  clock(0,3.331,-4.277)
  seat(-3.416,-2.715,2.274,accent)
  breakfast(-3.416,-1.191)
  seat(3.633,-1.893,1.55,trim)
  plant(2.567,-2.753,0,1.77)
  table(3.633,-.664,1.407,.636,.513)
  plant(3.955,-.664,.513,.542)
  for(let i=0;i<3;i++)rect(3.353,.577+.112*i,-.674,.456,.109,.346,books[i+1])
 }
 for(const s of [-1,1])plant(4.81*s,-3.04,0,1.25)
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
  seat(-3.42,.765,1.55,jade)
  furnish()
  delivered=true
 }
 return {scene,ground,obstacles,deliverChair}
}
