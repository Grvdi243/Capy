import * as T from 'three'
import {part,ball,bead,drum,ring,soft,cloth,cordon} from './atelier.js'

// Planches 04 et 05. Les patrons sont en millimètres, face vers +Z.
// On fusionne par articulation et on réutilise les mêmes maillages entre individus.
const sides=[-1,1],circle=Math.PI*2
const cream=0xffe6bc,ink=0x39212a,glint=0xfff9df,leaf=0x8caa42,moss=0x526933
const honey=0xffb43f,cocoa=0x653a2a,pink=0xe99175
const cache=new Map()
const facet=new T.SphereGeometry(1,8,6)

function stripe(add,color,points,radius,steps=6){
 add(cordon(points,radius,steps),color)
}

function blossom(add,x,y,z,size,color=cream){
 for(let i=0;i<5;i++){
  const a=i*circle/5
  add(bead,color,x+size*.6*Math.sin(a),y+size*.35,z+size*.6*Math.cos(a),
   size*.42,size*.36,size*.64,0,0,a)
 }
 add(bead,honey,x,y+size*.63,z,size*.5,size*.41,size*.5)
}

function eyes(add,x,y,z,r,angle=.41){
 for(const s of sides){
  const pupil=(color,w,h,depth,offset,dy=0,dx=0)=>{
   add(ball,color,x*s+r*(s*offset*Math.sin(angle)+dx),y+dy*r,z+r*offset*Math.cos(angle),
    w*r,h*r,depth*r,0,0,s*angle)
  }
  pupil(ink,1.09,1.15,.42,0,.04)
  pupil(glint,1.02,1.08,.41,.04)
  pupil(0x843d1e,.89,.97,.36,.15)
  pupil(0xf19c32,.81,.76,.28,.24,-.17)
  pupil(0x271720,.71,.79,.27,.325,.125)
  pupil(glint,.157,.157,.113,.56,.52,-.22)
  pupil(cream,.067,.067,.06,.56,.34,-.44)
 }
}

function smile(add,y,z,w){
 stripe(add,ink,[[-w,y+9,z-7],[-w*.83,y+2,z-3],[-w*.46,y,z],[0,y+3,z+1],
  [w*.46,y,z],[w*.83,y+2,z-3],[w,y+9,z-7]],3)
}

// Petites pousses sur une calotte. Pas de tirage dans la graine du paysage.
function cushion(add,x,y,z,w,d,autumn=false){
 for(let i=0;i<32;i++){
  const a=i*2.4,r=Math.sqrt(i/32),px=x+w*r*Math.cos(a),pz=z+d*r*Math.sin(a)
  const py=y-56*r*r
  const tone=autumn?[0xb3ba39,0x9aaa36,0x78972d,0xc0c544]:[moss,leaf,0x758b31,0xa6b342]
  const k=autumn?.8+.14*Math.sin(i*7):1
  add(bead,tone[i%4],px,py,pz,43*k,29*k,53*k)
  if(i%7===1)blossom(add,px,py+26,pz,autumn&&w>100?26:17,i===8?pink:glint)
  if(i%4===0)for(const s of sides)add(facet,tone[1],px+9*s,py+32,pz,9,23,9,-s*.55)
 }
}

// Une mèche courbe d'un seul tenant, effilée en haut. La démarcation
// irrégulière des deux teintes suit les sommets, même vue par derrière.
function lock(base,tip,bend,breakAt){
 const g=ball.clone(),p=g.attributes.position
 const low=new T.Color(base),high=new T.Color(tip),color=new T.Color()
 const colors=new Float32Array(3*p.count)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const taper=1-.5*y-.29*y*y
  p.setXYZ(i,x*taper,y,z*taper+bend*(1-y*y))
  const edge=y+.115*Math.sin(10*x+4*z)
  color.copy(low).lerp(high,Math.min(1,Math.max(0,(edge-breakAt)*3.2)))
  color.toArray(colors,3*i)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function faon(mesh,autumn){
 const fur=autumn?0xd2833e:0x488b90,navy=autumn?0x5c3322:0x255666,tuft=autumn?0xf9bd67:0x71b5b2
 const body=mesh('dos',0,380,0,add=>{
  add(ball,fur,0,0,0,239,222,395)
  add(ball,cream,0,-94,3,200,146,340)
  add(ball,fur,0,51,234,204,238,186)
  add(ball,cream,0,35,322,166,200,152)
  for(const s of sides){
   for(let j=0;j<4;j++)add(bead,cream,s*(57+27*j),-55+28*j,439-18*j,30,58,27,.56*s)
   for(let i=0;i<(autumn?4:8);i++){
    const z=91-i*46,y=128-36*(i%2)
    const x=239*Math.sqrt(1-(z/395)**2-(y/222)**2)
    add(bead,cream,s*x,y,z,9,13+i%3*3,14+i%3*3,0,0,-s*.2)
   }
  }
  add(ball,moss,0,187,-64,164,45,230)
  cushion(add,0,228,-64,158,219,autumn)
  for(const s of sides)for(let j=0;j<(autumn?3:1);j++){
   const z=-179+98*j+s*32
   for(let i=0;i<5-j%2;i++){
    const y=170-19*i+16*j,x=239*Math.sqrt(1-(z/395)**2-(y/222)**2)
    add(bead,i%2?leaf:moss,s*x,y,z+9*Math.sin(i*3+j),28-3*i,31-2*i,35-4*i,s*.38)
   }
  }
  if(autumn){
   for(const s of sides){
    add(ball,cream,s*58,-30,-322,84,108,71,.22*s)
    for(let i=0;i<3;i++)add(bead,tuft,s*(150+i*12),70-21*i,-261,11,26,12,-.36*s,.42)
   }
  }
 })
 const width=autumn ? .78 : 1
 body.scale.x=width
 const legs=[]
 for(const s of sides)for(const d of sides){
  const leg=mesh('patte'+d,s*143*width,365,d*235,add=>{
   add(ball,fur,0,-81,-11,94,174,109,0,d<0?.36:-.18)
   add(ball,fur,0,-209,1,79,115,91,0,-.22)
   add(ball,autumn?0xaf5e33:cream,0,-281,26,73,83,86,0,-.44)
   for(const side of sides)add(bead,navy,side*27,-334,69,34,32,55)
  })
  if(autumn)leg.scale.set(d<0?.65:.58,1,.62)
  legs.push({leg,s,d})
 }
 const tail=mesh('queue',0,443,-333,add=>{
  add(lock(fur,glint,-.58,-.38),null,0,81,-106,73,137,64,-.16,-.76)
  for(const s of sides)add(bead,cream,s*49,64,-151,23,48,25,-.31*s,-.6)
 })
 if(autumn)tail.scale.set(1.12,1.29,1.07)
 const neck=autumn?694:651
 const head=mesh('tête',0,neck,313,add=>{
  add(ball,fur,0,12,0,258,208,223)
  add(ball,cream,0,-61,62,240,135,182)
  for(const s of sides){
   if(autumn){
    add(lock(fur,0x884323,.18,.28),null,s*229,153,-71,96,164,54,-s*.71,-.19,s*.47)
    add(lock(0xf8c780,0xb66039,.16,-.53),null,s*256,157,-29,66,136,28,-s*.71,-.19,s*.47)
    add(bead,cream,s*230,108,12,23,58,22,-s*.46)
   }else{
    add(ball,fur,s*233,124,-59,78,145,53,-s*.86,0,s*.14)
    add(ball,0xd78e6a,s*236,120,-26,51,104,26,-s*.86)
    add(bead,cream,s*209,92,3,19,47,19,-s*.91)
   }
   for(let n=0;n<3;n++)add(bead,n?cream:tuft,s*208,-n*29,67,autumn?55:84-n*7,30,73,s*.27)
   add(ball,cream,s*105,24,139,92,105,73,0,0,s*.46)
   add(ball,cream,s*41,-49,203,75,52,48)
   add(bead,navy,s*87,111,177,28,12,14,s*.34)
   add(bead,glint,s*46,132,177,7,13,6,-s*.4)
   if(autumn){
    stripe(add,cocoa,[[85*s,171,0],[95*s,236,-11],[115*s,279,-17],[162*s,334,-21],[180*s,374,-24],[181*s,413,-27]],[32,26,23,18,14,10],9)
    stripe(add,cocoa,[[153*s,326,-21],[209*s,352,-28],[231*s,391,-36]],[17,13,9])
    stripe(add,cocoa,[[111*s,277,-17],[87*s,330,1]],[18,10])
    for(const [x,y,z] of [[181,413,-27],[231,391,-36],[87,330,1]]){
     add(bead,honey,s*x,y,z,19,26,19)
     add(bead,0xfff6b6,s*x,y+11,z,18,22,18)
     add(bead,glint,s*x,y+17,z-13,10,14,9)
    }
    continue
   }
   const twig=[[84,171,0],[111,239,-17],[149,268,-22],[223,291,-25],[266,332,-29],[269,400,-33],[250,452,-37]]
   stripe(add,0x866035,twig.map(([x,y,z])=>[x*s,y,z]),[52,45,38,33,25,20,7],10)
   stripe(add,0x916939,[[252*s,316,-26],[307*s,354,-28],[322*s,390,-36]],[23,14,5])
   for(let n=0;n<8;n++)add(bead,n%3?moss:leaf,(133+16*n)*s,277+7*n,4,26,17,23)
   add(bead,leaf,s*156,312,18,14,34,16,-s*.42)
   add(bead,leaf,s*253,403,-22,14,36,13,s*.63)
   for(const [x,y,d] of [[189,298,1],[310,360,-1]]){
    stripe(add,moss,[[x*s,y,5],[(x+6)*s,y+30*d,19],[(x+17)*s,y+50*d,31]],[10,7,6])
    for(const k of [-1,0,1])add(bead,honey,s*(x+16)+k*17,y+d*64,34-13*Math.abs(k),16,26,15,-k*d*.64)
    add(bead,0xffed86,s*(x+16),y+63*d,44,19,16,15)
   }
  }
  for(let j=-1;j<2;j++)add(bead,tuft,27*j,213-10*Math.abs(j),45,30,37,48,-.43,.57)
  if(autumn){
   cushion(add,0,211,-60,92,118,true)
   for(let i=0;i<7;i++){
    const x=27*Math.sin(i*2),y=141-i*19
    add(bead,i%2?leaf:0xb1b537,x,y,-221*Math.sqrt(1-((y-12)/208)**2),31-i*2,22,19)
   }
   eyes(add,144,21,181,47,.65)
  }else eyes(add,110,23,196,51)
  add(ball,0x673426,0,-33,246,39,26,23)
  add(bead,0xc17b59,-10,-21,264,9,4,4)
  stripe(add,ink,[[0,-46,260],[0,-72,246]],3)
  smile(add,-74,246,69)
 })
 if(autumn)head.scale.set(.88,.96,.96)
 return (t,m,f,phase=9*t,side=1)=>{
  const rise=22*f*Math.sin(phase)**2
  body.position.y=380+rise
  body.scale.y=1+.018*m*Math.sin(t*2.6)
  tail.position.y=443+rise
  tail.rotation.y=.31*m*Math.sin(t*4)
  head.position.y=neck+.74*rise
  const glance=autumn?side*(1-f)*.94:0
  head.rotation.set(.03*m*Math.cos(t*2)-.08*Math.abs(glance),glance+.12*m*Math.sin(t*1.6),-.045+.045*m*Math.sin(t))
  for(const {leg,s,d} of legs){
   // Les deux diagonales alternent. La patte qui avance se relève.
   leg.rotation.x=.43*s*d*f*Math.sin(phase)
   leg.position.y=365+63*f*Math.max(0,-s*d*Math.cos(phase))
  }
 }
}

// Membrane nervurée de la loutre, légèrement bombée et visible sur ses deux faces.
function membrane(side){
 const edge=[[0,-148],[125,-60],[226,-6],[273,42],[313,136],[374,241],[442,305],
  [381,305],[296,282],[180,221],[85,157],[0,101]]
 const vertices=[side*185,98,1],indices=[]
 for(const [x,y] of edge)vertices.push(side*x,y,-.28*x)
 for(let i=1;i<=edge.length;i++)indices.push(0,i,i%edge.length+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
const silk=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.72,
 side:T.DoubleSide,roughness:.48,depthWrite:false})
function loutre(mesh){
 const fur=0xd89138,chest=0xffd692
 const torso=mesh('corps',0,455,0,add=>{
  add(ball,fur,0,0,0,242,280,203)
  add(ball,chest,0,-29,66,210,228,174)
  add(ball,cream,0,161,96,164,92,125)
  for(const s of sides){
   for(let j=0;j<4;j++)stripe(add,cream,[[s*(14+30*j),150,190-j*6],
    [s*(16+30*j),112+j*8,209-j*9],[s*(18+29*j),76+j*14,224-j*11]],[26,22,1])
   add(ball,fur,s*152,-107,102,107,117,127)
   add(ball,cocoa,s*144,-186,215,58,76,29,s*.35,.27)
   for(let i=-1;i<=1;i++)add(bead,0x522d23,s*144+34*i,-141-i*s*11,234,22,32,24,s*.27)
   add(ball,fur,s*161,75,126,78,115,98,-s*.66,-.43)
   add(ball,cocoa,s*106,30,217,54,49,46)
   for(let i=-1;i<=1;i++)add(bead,0x693723,s*(91+6*i),28+19*i,238,40,15,23,-s*.21)
  }
 })
 const head=mesh('tête',0,226,31,add=>{
  add(ball,0xecac50,0,0,0,207,167,168)
  add(ball,cream,0,-53,51,202,112,148)
  for(const s of sides){
   add(ball,fur,s*174,66,-16,48,44,35)
   add(ball,cocoa,s*178,68,7,30,28,17)
   add(ball,cream,s*47,-30,169,74,41,43)
   for(const [x,y,z] of [[62,-18,210],[78,-32,208],[58,-41,209]])add(facet,cocoa,x*s,y,z,3,3,3)
   add(bead,cream,s*87,87,129,15,8,10,s*.43)
   for(let i=0;i<3;i++)stripe(add,cocoa,[[s*101,-29+i*6,181],[s*181,-45+i*19,206],
    [s*238,-71+i*34,219]],[1.8,1.2,.4],4)
  }
  eyes(add,93,31,144,27,.42)
  add(ball,0x4e2f2c,0,-12,206,42,29,25)
  stripe(add,ink,[[0,-26,221],[0,-58,205]],3)
  smile(add,-59,206,70)
 },torso)
 const tail=mesh('queue',0,-169,-97,add=>{
  const curve=[[0,0,0],[40,-66,-128],[111,-116,-237],[199,-102,-340],[302,-48,-413],[371,-34,-445],[431,-48,-468]]
  stripe(add,0x4695b0,curve.map(([x,y,z])=>[x,y-28,z]),[67,81,75,60,40,24,3],12)
  stripe(add,fur,curve,[90,93,91,79,63,46,6],12)
 },torso)
 const wings=sides.map(s=>{
  const wing=mesh('nervure'+s,s*169,0,-79,add=>{
   for(const path of [
    [[0,100,0],[85,157,-22],[180,221,-50],[296,282,-83],[381,305,-106],[442,305,-124]],
    [[0,60,0],[120,90,-17],[182,132,-26],[251,236,-68],[296,282,-83]],
    [[0,56,0],[123,85,-16],[212,99,-29],[310,91,-78]],
    [[0,44,0],[97,22,-15],[166,-34,-45]]
   ])stripe(add,0xe4aa67,path.map(([x,y,z])=>[s*x,y,z]),path.length===6?[24,16,10,7,5,2]:4)
  },torso)
  mesh('aile'+s,0,0,0,add=>add(membrane(s),0x92dbf9),wing,silk)
  return wing
 })
 return (t,m)=>{
  torso.position.y=455+m*34*Math.sin(2.6*t)
  tail.rotation.x=m*.12*Math.sin(3*t)
  head.rotation.y=m*.18*Math.sin(t)
  wings.forEach((wing,i)=>wing.rotation.y=sides[i]*(.04+m*.32*Math.sin(t*7)))
 }
}

function chouette(mesh){
 const plum=0x663154,inkPlum=0x472241,sand=0xe0b680
 const body=mesh('corps',0,225,0,add=>{
  add(ball,plum,0,0,0,232,218,191)
  add(ball,cream,0,18,59,190,159,157)
  for(const s of sides){
   for(let i=0;i<3;i++){
    add(bead,glint,s*(26+44*i),98-6*i,190-12*i,29,53,21,s*.6)
    add(bead,sand,s*(27+47*i),-43+25*i,202-14*i,11,15,7,s*.25)
    add(bead,sand,s*(72+i*31),-194,116,22,29,44)
    add(ball,plum,s*(50+i*61),-115,-220,56,52,194,-s*.2,-.26,s*-.34)
    add(bead,cream,s*(50+i*61)+s*38,-153,-342,40,39,73,-s*.2,-.26,s*-.34)
   }
   add(ball,plum,s*95,-138,71,94,69,94)
   add(ball,inkPlum,s*211,6,6,70,126,108,s*.21,.48)
   for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const x=s*(244+j*23),y=-33+j*57+(i-1)**2*4,z=-128+i*61
    add(bead,cream,x,y-36,z-16,26,70,35,.29*s,.67)
    add(ball,j?plum:inkPlum,x,y,z+22,30,87,42,.29*s,.67)
   }
  }
 })
 const head=mesh('masque',0,306,0,add=>{
  add(ball,plum,0,0,0,269,223,227)
  add(ball,cream,0,-38,121,231,127,109)
  for(const s of sides){
   add(ball,cream,s*108,5,129,117,127,107,0,0,s*.48)
   add(ball,plum,s*182,139,1,95,34,87,s*.52)
   for(let j=0;j<4;j++)add(bead,sand,s*(253-j*4),55-34*j,60+j*10,8,13,8,-.4*s)
   stripe(add,glint,[[4*s,71,218],[51*s,122,205],[124*s,142,163],[186*s,148,136],[234*s,180,102]],
    [3,20,19,14,1],9)
   stripe(add,cream,[[114*s,133,165],[195*s,137,123],[234*s,153,95]],[17,11,1])
   for(let j=0;j<3;j++){
    add(bead,sand,s*(16+j*23),159+j*8,161-j*14,7,6,9)
    stripe(add,inkPlum,[[175*s,-39-j*12,185],[232*s,-34-j*17,205],[286*s,-28-j*27,218]],[3,2,1])
   }
  }
  eyes(add,102,16,218,61,.32)
  add(bead,0xe68c7f,0,-22,235,26,20,26)
  stripe(add,sand,[[0,-23,242],[0,-42,255],[0,-70,247]],[20,12,1])
 },body)
 const key=mesh('clé',118,0,-128,add=>{
  stripe(add,inkPlum,[[-118,-74,0],[-46,-118,-94],[104,-108,-170],[202,-76,-212],[244,-4,-237],[259,91,-243]],[31,24,20,17,14,11],9)
  add(drum,inkPlum,260,116,-243,16,175,16)
  for(const y of [59,95])add(soft,inkPlum,281,y,-243,55,17,18)
  add(ring,inkPlum,260,264,-243,83,78,101)
  for(const s of sides)add(ring,plum,260+s*25,264,-243,29,56,57,-s*.79)
  add(ring,plum,260,361,-243,31,31,65)
  add(ring,sand,260,338,-243,22,22,42,0,0,Math.PI/2)
  for(const s of sides){
   add(bead,cream,260+s*30,151,-243,32,25,11)
   add(bead,sand,260+s*23,128,-246,10,37,8,s*.72)
  }
  add(soft,cream,260,149,-231,30,28,18)
 },body)
 return (t,m)=>{
  body.scale.y=1+.016*m*Math.sin(2.4*t)
  head.rotation.set(0,.27*m*Math.sin(t*1.35),.087+.088*m*Math.cos(t*1.7))
  key.rotation.y=-.14+.12*m*Math.cos(2*t)
 }
}

function tortue(mesh){
 const shell=0x795b36,green=0x999044,stone=0xaf904e,claw=0xcfaa76
 const body=mesh('carapace',0,427,0,add=>{
  add(ball,0xac8748,0,-63,0,357,201,446)
  add(ball,shell,0,65,0,394,296,473)
  for(let i=0;i<14;i++){
   const a=circle*i/14
   const c=Math.cos(a),s=Math.sin(a)
   const y=30+52*Math.cos(2*a)
   add(soft,shell,357*s,y,424*c,193,142,116,0,-.43,a)
   add(soft,i%3?stone:0x9c7d42,364*s,y+14,434*c,165,127,110,0,-.43,a)
  }
  for(let i=0;i<9;i++){
   const a=circle*(i+.5)/9,c=Math.cos(a),s=Math.sin(a)
   add(soft,shell,292*s,194,336*c,286,231,138,0,-.68,a)
   add(soft,i%2?stone:0xb0924b,305*s,206,348*c,249,204,134,0,-.68,a)
   add(soft,0x948443,320*s,228,367*c,197,158,103,0,-.68,a)
  }
  // Motte de mousse parsemée de jeunes pousses.
  add(ball,moss,0,327,-24,277,81,324)
  for(let i=0;i<24;i++){
   const a=i*2.4,r=Math.sqrt(i/24),x=307*Math.cos(a)*r,z=345*Math.sin(a)*r
   const y=382-116*r*r
   add(bead,[moss,leaf,0x708d39][i%3],x,y,z,94,49,85)
   if(i%3===0)blossom(add,x,y+43,z,19,i%2?cream:pink)
   if(i%4===0)for(let k=-1;k<=1;k++)add(bead,leaf,x+k*18,y+54,z,9,47,10,-k*.43)
  }
  // La mousse retombe dans les rainures de la carapace.
  for(let i=0;i<9;i++){
   const a=circle*i/9
   for(let j=0;j<5;j++){
    const r=1+j*.071
    add(facet,j%2?0x708d39:moss,298*r*Math.sin(a),302-j*36,347*r*Math.cos(a),41-j*5,47,42-j*4)
   }
  }
  stripe(add,0x65512b,[[-93,360,-61],[-81,414,-83],[-110,445,-71],[-157,486,-64],
   [-161,536,-52],[-131,584,-47],[-105,592,-48]],[49,45,34,29,20,13,5],9)
  stripe(add,moss,[[-151,472,-62],[-199,510,-33],[-240,506,-37]],[16,8,2])
  for(const [x,y,a] of [[-255,504,.35],[-177,573,.57],[-90,593,-.44],[135,508,.68],[168,505,-.67]])
   add(bead,leaf,x,y,-42,17,37,17,a)
  stripe(add,0x85603c,[[91,353,-27],[130,417,-37],[149,475,-44],[149,500,-44]],[42,26,11,6])
  stripe(add,shell,[[119,406,-29],[184,450,-22],[254,464,-6],[309,455,9],[352,469,18]],[26,18,12,9,3])
  add(ring,0xcf8841,295,434,8,19,33,40,0,0,Math.PI/2)
  stripe(add,0xe3aa51,[[295,422,8],[295,413,8],[295,396,8],[295,363,8],[295,348,8]],[6,22,27,34,48],12)
  add(drum,honey,295,346,8,49,11,49)
  add(bead,0xaf7030,295,331,8,13,15,13)
 })
 const neck=mesh('cou',0,-93,308,add=>{
  stripe(add,green,[[0,0,0],[0,9,128],[0,58,200],[0,106,267]],[140,116,105,95],14)
  add(ball,0xb29b52,0,114,301,139,118,154)
  add(ball,0xd4ac69,0,57,351,106,61,97)
  add(ball,0xab9047,0,98,392,114,79,80)
  for(const s of sides){
   add(ball,0x947f41,s*107,144,370,44,47,38)
   add(bead,ink,s*122,144,386,28,16,24,0,0,.68*s)
   add(bead,glint,s*132,148,405,5,4,5)
   add(ball,0xb5a258,s*119,164,385,36,21,28,0,0,.68*s)
   add(bead,0x67472d,s*22,121,465,7,10,6)
   for(let k=0;k<4;k++)add(bead,stone,s*(138-4*k),116+k*14,297-k*14,9,16,14)
  }
  stripe(add,0x573a21,[[-107,63,406],[-76,54,433],[0,46,455],[76,54,433],[107,63,406]],3)
 },body)
 const legs=[]
 for(const s of sides)for(const d of sides){
  const leg=mesh('pied',s*252,315,d*291,add=>{
   add(ball,green,0,-117,21,104,181,106,0,-.13)
   add(ball,0xa29550,0,-253,38,103,67,118)
   for(let k=-1;k<=1;k++){
    add(bead,claw,k*48,-283,133-11*Math.abs(k),24,32,37)
    add(bead,stone,k*41,-161,119-12*Math.abs(k),27,26,12)
    add(bead,stone,k*37,-111,121-9*Math.abs(k),20,20,10)
   }
  })
  legs.push({leg,s,d})
 }
 return (t,m)=>{
  body.rotation.z=.022*m*Math.sin(2*t)
  neck.rotation.x=-.13+.088*m*Math.cos(1.7*t)
  neck.rotation.y=.22*m*Math.sin(.84*t)
  for(const {leg,s,d} of legs){
   const stride=s*d
   leg.rotation.x=.22*m*stride*Math.sin(t*2)
   leg.position.y=315+32*m*Math.max(0,stride*Math.cos(t*2))
  }
 }
}

function capybara(mesh){
 const fur=0xc58c53,flax=0xdfa76b,toe=0x875332
 const body=mesh('dos',0,307,-65,add=>{
  add(ball,fur,0,4,0,392,346,588)
  for(const s of sides){
   add(ball,fur,s*236,-29,-308,163,227,217)
   add(ball,toe,s*264,-262,-208,102,49,135)
   add(ball,flax,s*278,-118,273,109,121,176,0,.68)
   add(ball,fur,s*289,-226,427,88,73,170,0,.30)
   for(let i=-1;i<=1;i++){
    add(bead,toe,s*289+i*36,-271,562,31,34,94)
    add(bead,toe,s*270+i*41,-281,-91,32,28,83)
   }
  }
  // Petit étang bordé de galets. Les nénuphars ont une fente en V.
  add(ball,0x33928a,0,316,-39,260,46,367)
  add(ball,0x65d4c8,0,332,-39,241,35,343)
  for(let i=0;i<19;i++){
   const a=circle*i/19
   const x=263*Math.cos(a),z=-39+365*Math.sin(a)
   const color=[0xb68b6a,0xecc88b,0x9f8468,0x8c9a43][i%4]
   add(bead,color,x,296+13*Math.cos(4*a),z,54+9*Math.sin(a*7),44,77,0,0,-a)
   if(i%5===1)for(let k=-1;k<=1;k++)add(bead,leaf,x+k*17,339,z,12,51,14,-k*.48)
  }
  for(const [x,y,z,r] of [[7,355,142,58],[127,355,20,68],[-122,357,-59,52],[-55,497,-207,111]]){
   if(y>400)stripe(add,0x44813e,[[x+22,321,z],[x,419,z+9],[x,y,z]],8)
   for(const s of sides)add(bead,leaf,x+s*.29*r,y,z,.67*r,12,r,-s*.05,.13,-s*.35)
  }
  blossom(add,128,364,24,43,0xffc7ba)
  for(let i=-1;i<=1;i++)add(bead,glint,129+i*15,403,21,13,39,12,-i*.45)
 })
 const head=mesh('tête',0,-42,424,add=>{
  add(ball,0xd8995d,0,19,63,270,240,290)
  add(ball,0xd3985c,0,-39,188,234,211,241)
  for(const s of sides){
   add(ball,0xc88b53,s*79,-111,293,119,134,151)
   add(ball,toe,s*172,195,15,51,91,53,-s*.46)
   add(bead,0x653b2e,s*182,208,46,34,56,36,-s*.46)
   add(ball,0xdb9d5d,s*164,69,219,75,65,70)
   for(let j=0;j<4;j++){
    const x=217-8*j,y=33-26*j
    stripe(add,j%2?flax:fur,[[s*x,y,268],[s*(x+18),y-13,238],[s*(x+24),y-33,201]],[14,11,1])
   }
   stripe(add,ink,[[s*116,74,313],[s*149,66,294],[s*181,64,290],[s*209,71,275],[s*228,83,249]],
    [2,7,8,7,2],7)
   for(let i=0;i<4;i++)add(bead,0x8f5637,s*(84+(i%2)*18),-86-18*i,438-4*i,4,4,4)
  }
  add(ball,0x966141,0,-25,391,100,64,68)
  for(const s of sides)add(bead,0x4c3025,s*48,-35,448,18,11,11,s*.38)
 },body)
 return (t,m)=>{
  body.scale.y=1+.016*m*Math.sin(t*1.65)
  head.rotation.x=.086+.010*m*Math.sin(t*1.65)
 }
}

function oiseau(mesh,variant){
 const [wing,breast,tip]=variant?[0xffbd36,0xe88724,0xbd5030]:[0xe35038,0xc73725,0xffbb39]
 const body=mesh('poitrine',0,126,0,add=>{
  add(facet,breast,0,6,-5,89,82,108)
  add(facet,cream,0,-16,11,83,68,96)
  add(facet,wing,0,69,55,72,70,72)
  stripe(add,wing,[[0,108,66],[0,152,28],[0,164,1]],[36,19,1],5)
  stripe(add,tip,[[0,59,110],[0,51,158]],[22,1],4)
  for(const s of sides){
   add(facet,0xffcf88,s*38,50,82,33,23,37,0,0,s*.65)
   add(bead,ink,s*43,76,108,12,12,11)
   add(bead,cream,s*44,80,117,3,3,2)
   add(soft,wing,s*21,28,-128,41,21,143,0,.4,-s*.13)
   stripe(add,cocoa,[[s*31,-48,6],[s*31,-110,16]],6,5)
   for(let i=-1;i<=1;i++)stripe(add,cocoa,[[s*31,-110,16],[s*31+i*20,-116,45]],[7,4],5)
  }
 })
 const wings=sides.map(s=>mesh('aile'+s,74*s,30,36,add=>{
  for(let k=0;k<3;k++){
   const x=s*(85-12*k),z=-17-k*21
   add(soft,cream,x,0,z,120-19*k,13,25,0,s*(.30+.1*k))
  }
  add(soft,wing,s*36,0,-26,83,26,82,0,s*.38)
   add(soft,0xffd497,s*68,0,-26,12,27,82,0,s*.38)
 },body))
 return (t,m,f)=>{
  body.rotation.y=.27*m*Math.sin(t*2.7)*(1-f)
  body.rotation.x=.06*m*Math.sin(t*4)+.26*f
  body.position.y=126+m*7*Math.sin(t*4)
  wings.forEach((wing,i)=>{
   const side=sides[i]
   wing.rotation.set(0,side*(.04+1.02*(1-f)),side*(-1.20*(1-f)+f*(.48+.65*m*Math.sin(t*18))),'ZXY')
   wing.scale.x=.61+.39*f
  })
 }
}

const makers={faon,loutre,chouette,tortue,oiseau,capybara}

export function createCreature(id,variant=0){
 if(!Object.hasOwn(makers,id))throw new RangeError('Créature inconnue')
 const root=new T.Group()
 root.name=id
 const rig=new T.Group()
 rig.scale.setScalar(.001)
 root.add(rig)
 const alternate=(id==='oiseau'||id==='faon')&&variant%2===1
 function mesh(name,x,y,z,draw,parent=rig,material=cloth){
  const key=id+(alternate?'-or':'')+'/'+name
  if(!cache.has(key))cache.set(key,part(draw,480))
  const item=new T.Mesh(cache.get(key),material)
  item.position.set(x,y,z)
  item.castShadow=material===cloth
  item.name=name
  parent.add(item)
  return item
 }
 const animate=makers[id](mesh,alternate)
 function pose(time,reduced=false,movement=0,phase,side){
  animate(reduced?0:time,reduced?0:1,reduced?0:movement,reduced?0:phase,side)
 }
 pose(0,true)
 return {root,pose}
}
