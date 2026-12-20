import * as T from 'three'
import {looks} from './characters.js'
import {palette} from './palette.js'
import {loadTraveler,animateTraveler,attachProp} from './traveler-rig.js'
import {ball,bead,drum,box,soft,ring,cloth,part,cordon,visage,boucle} from './atelier.js'

const {coffee:ink,parchment:cream,brass:gold,leather}=palette
const sides=[-1,1]
const round=(count,fn)=>Array.from({length:count},(_,i)=>fn(i*2*Math.PI/count,i))
const cone=new T.CylinderGeometry(.76,1,1,22)
const pencil=new T.CylinderGeometry(.1,1,1,9)
const brim=new T.TorusGeometry(1,.057,7,32)
const curl=new T.SphereGeometry(1,7,5)
function face({skin,hair,id}){
 const shine=new T.Color(hair).multiplyScalar(1.48)
 return part(add=>{
  add(visage(skin,hair,id),null)
  add(ball,hair,0,.108,-.079,.369,.309,.347)
  const lock=(points,width,c=hair)=>add(boucle(points,width),c)
  if(id==='neo'){
   // Mèches serrées et bandeau en cuir, verres enchâssés dans deux cercles de laiton.
   for(let j=0;j<5;j++){
    const r=[.308,.337,.307,.236,.123][j]
    round([14,18,17,14,8][j],(a,i)=>{
     a+=j*.81
     const f=Math.cos(a)
     add(curl,i%3?hair:shine,r*Math.sin(a),.024+j*.097+.152*f/(1+j*.42)+.016*Math.sin(i*9),r*f-.049,.082,.099,.085)
    })
   }
   add(ball,hair,0,.396,-.04,.159,.117,.146)
   lock([[.053,.421,-.039],[.028,.493,-.05],[-.016,.543,-.064],[-.076,.559,-.072]],[.05,.043,.023,.002],shine)
   // Tempes et nuque en dégradé sous les boucles serrées.
   round(22,(a,i)=>{
    if(Math.cos(a)>.23)return
    const x=Math.sin(a),z=Math.cos(a)
    add(curl,i%4?hair:shine,.304*x,-.015+.092*z+.014*Math.sin(i),.296*z-.041,.054,.096,.067)
   })
   add(drum,0x552d22,0,.165,-.035,.407,.071,.392,0,-.153)
   add(soft,leather,0,.247,.367,.12,.061,.036)
   for(const s of sides){
    add(bead,hair,.327*s,.097,.083,.045,.112,.069,-s*.18)
    add(soft,gold,.324*s,.211,.218,.048,.095,.086,.05*s,0,.71*s)
    add(soft,leather,.333*s,.212,.226,.03,.067,.077,.05*s,0,.71*s)
    add(ball,0x4f2c20,.172*s,.244,.326,.156,.132,.068,s*-.2,-.25,s*.44)
    add(ring,gold,.19*s,.266,.374,.121,.106,.112,s*-.2,-.31,s*.44)
    add(ball,0x664627,.19*s,.266,.373,.122,.103,.033,s*-.2,-.31,s*.44)
    add(ball,0x9d7347,.198*s,.273,.388,.096,.082,.026,s*-.2,-.31,s*.44)
    add(bead,cream,.165*s-.016,.304,.415,.017,.032,.009,-.61,-.3,s*.39)
    add(bead,gold,.049*s,.263,.386,.011,.011,.011)
   }
  }else if(id==='iris'){
   add(ball,hair,0,.033,-.194,.367,.353,.249)
   const auburn=0xc3491e
   for(let j=-4;j<=4;j++){
    const x=j*.074
    lock([[x,.21,-.19],[x,.098,-.423+x*x],[x*.86,-.087,-.466+x*x],[x*.67,-.219,-.399+x*x],[.04,-.258,-.28]],
     [.021,.049,.043,.039,.004],j%2?hair:auburn)
   }
   round(10,(a,i)=>add(bead,i%3?hair:auburn,.13+.096*Math.sin(a),.373+.104*Math.cos(a),-.206,.104,.11,.15,-a))
   add(ball,hair,.13,.376,-.263,.132,.122,.13)
   add(drum,0xeca341,.114,.444,-.026,.021,.757,.021,1.31)
   for(const s of sides){
    add(pencil,0xfcc879,.114+s*.39,.444-s*.104,-.026,.021,.053,.021,-s*1.57-.26)
    add(pencil,ink,.114+s*.42,.444-s*.112,-.026,.011,.026,.011,-s*1.57-.26)
    for(let i=0;i<4;i++){
     const y=i*.033
     lock([[-.05,.263+y,.237],[s*.078,.27+y,.255],[s*.181,.21+y,.22],[s*.265,.14+y,.146],[s*.362,.073+y,.093],[s*.434,.126+y,.083]],[.053,.073,.075,.062,.047,.001],i===2?auburn:hair)
    }
    lock([[s*.296,.177,.081],[s*.327,.048,.112],[s*.324,-.08,.12],[s*.29,-.18,.103],[s*.333,-.252,.103],[s*.321,-.295,.114]],[.056,.045,.026,.017,.012,.002],hair)
    lock([[.128,.48,-.193],[.13+s*.15,.532,-.183],[.13+s*.21,.473,-.129],[.13+s*.171,.451,-.129]],[.014,.009,.006,.001],auburn)
   }
   lock([[-.044,.269,.229],[-.086,.217,.279],[-.15,.161,.289]],[.054,.031,.003])
  }else if(id==='yara'){
   // Doubles brins torsadés qui encadrent le visage et retombent sur la cape.
   for(const s of sides){
    for(let j=0;j<5;j++){
     for(let i=0;i<11;i++){
      const a=i/10*1.52
      add(bead,(i+j)%3?hair:shine,s*(.317*Math.sin(a)+.03*j/4),.334-.296*a/1.52+.049*Math.cos(3*a)+.014*(i%2),.231-j*.108-.121*Math.sin(a),.071,.066,.079,s*-.52)
     }
    }
    for(let j=0;j<4;j++){
     const end=-.59-.053*(j%3),x=s*(.308-j*.031),z=.045-j*.127
     for(let i=0;i<15;i++){
      const a=i/14
      add(curl,i%2?hair:shine,x+s*.098*a+.019*Math.sin(i*2.7),.125+(end-.125)*a,z+.015*Math.cos(i*2.7),.063-.021*a,.071,.06-.017*a,s*.26)
     }
     add(drum,gold,x+s*.097,end,z,.049,.04,.05)
     add(bead,hair,x+s*.098,end-.068,z,.048,.069,.049)
    }
   }
   add(ball,gold,0,.431,.135,.047,.049,.047)
   for(let j=-2;j<=2;j++){
    const x=j*.086
    for(let i=0;i<12;i++){
     const a=i/11*Math.PI*.84
     add(curl,(i+j)%3?hair:shine,x+.019*Math.cos(i*3),.084+.304*Math.cos(a),-.09-.344*Math.sin(a)+x*x,.062,.071,.058,.41*(i%2?1:-1))
    }
   }
  }else{
   add(ball,hair,0,-.039,-.188,.388,.328,.271)
   round(14,(a,i)=>{
    if(Math.cos(a)>.42)return
    add(bead,i%3?hair:shine,.314*Math.sin(a),-.081,.272*Math.cos(a)-.082,.106,.223,.118,.24*Math.sin(i))
   })
   for(const s of sides){
    add(bead,hair,s*.308,.086,.064,.043,.177,.071)
    for(let j=0;j<3;j++)
     lock([[-.124+j*.094,.318,.08],[s*.097,.236+j*.035,.234],[s*.19,.178+j*.026,.204],[s*.26,.154,.189],[s*.365,.146,.099]],[.06,.067,.043,.025,.002],j===1?shine:hair)
   }
   const hat=0x57352c
   add(drum,hat,0,.232,-.01,.578,.045,.513,-.118,-.106)
   add(brim,0x724532,0,.232,-.01,.561,.497,.428,-.12,1.46,0)
   add(cone,hat,.01,.367,-.03,.389,.286,.336,-.1,-.04)
   add(ball,hat,.023,.499,-.036,.3,.065,.258,-.104)
   add(drum,0x392020,0,.3,-.03,.382,.074,.334,-.103,-.041)
   add(drum,leather,0,.269,-.031,.391,.014,.343,-.103,-.041)
   add(ball,gold,.279,.302,.211,.052,.052,.028)
   add(bead,leather,.279,.302,.234,.032,.032,.012)
   for(let i=0;i<12;i++){
    const l=.017+.049*Math.sin(i*.26)
    add(bead,i%2?0xa35b34:0xb9794c,.291+.017*i,.321+.018*i,.204,l,.017,.016,.3)
   }
   lock([[.278,.297,.221],[.378,.419,.221],[.483,.53,.221]],[.007,.006,.002],cream)
  }
 })
}
function echarpe(add,scarf,id){
 const ombre=new T.Color(scarf).multiplyScalar(.73)
 const fil=new T.Color(scarf).multiplyScalar(1.24)
 add(ball,scarf,0,.484,0,.268,.108,.243,.121)
 add(ball,ombre,0,.449,.026,.277,.082,.251,-.172)
 // Mailles en chevrons sur les deux tours du col.
 for(const s of sides){
  round(32,a=>{
   const x=.27*Math.sin(a)
   const y=s===1?.49+.121*x:.437-.172*x
   const z=.245*Math.cos(a)+(s===1?0:.026)
   for(const k of sides)add(curl,k===1?fil:scarf,x,y+.015*k,z,.028,.012,.013,.48*k,0,a)
  })
 }
 if(id==='yara')return
 add(soft,scarf,-.116,.313,.244,.118,.296,.049,-.074)
 for(let i=-3;i<=3;i++)add(drum,scarf,-.126+i*.016,.15,.247,.006,.064,.006)
 // Le pan libre retombe à gauche du sac, visible dans la caméra de suivi.
 add(soft,scarf,.251,.275,-.282,.116,.34,.058,.087)
 for(let j=0;j<5;j++){
  add(drum,j%2?ombre:scarf,.225+j*.018,.082,-.282,.008,.077,.009,.087)
  for(const s of sides)add(curl,fil,.24+.005*j,.405-j*.054+s*.011,-.311,.05,.01,.006,.29*s)
 }
}

function jacket({skin,coat,scarf,bag,id}){
 const dark=new T.Color(coat).multiplyScalar(.62)
 const trim=id==='neo'?leather:dark
 return part(add=>{
  add(ball,coat,0,.235,0,.252,.296,.183)
  const hem=id==='neo'?-.147:-.074
  add(cone,coat,0,(.294+hem)/2,0,.277,.294-hem,.202)
  add(drum,dark,0,hem,0,.277,.024,.202)
  round(38,a=>add(box,dark,.273*Math.sin(a),hem+.028,.199*Math.cos(a),.005,.039,.008,0,0,a))
  add(drum,skin,0,.536,0,.096,.17,.092)
  add(soft,cream,0,.301,.153,.245,.31,.095)
  add(soft,leather,0,.149,.182,.201,.058,.039)
  for(const s of sides){
   add(soft,coat,s*.154,.19,.129,.171,.517,.142,s*.105)
   add(soft,trim,s*.216,.059,.168,.104,.123,.039,-s*.238,0,s*.412)
   add(soft,coat,s*.217,.043,.177,.104,.104,.027,-s*.238,0,s*.412)
   for(let i=0;i<3;i++)add(bead,i===1?gold:trim,s*.113,.074+i*.111,.204,.016,.017,.007)
  }
  const side=id==='neo'?-1:1
  add(soft,bag,side*.039,.248,.221,.042,.577,.026,side*.74)
  add(soft,leather,side*.288,.034,.058,.174,.194,.184,-side*.12)
  add(soft,bag,side*.292,.041,.067,.166,.183,.193,-side*.12)
  add(soft,leather,side*.291,.091,.169,.154,.094,.022,-side*.12)
  add(bead,gold,side*.292,.058,.183,.014,.014,.009)
  // Sac en toile doublé, carte roulée et deux boucles en laiton.
  add(soft,bag,0,.245,-.217,.42,.394,.219)
  for(const s of sides){
   add(soft,leather,.21*s,.198,-.227,.089,.171,.156)
   add(soft,bag,.219*s,.191,-.229,.089,.148,.144)
   add(soft,leather,.229*s,.244,-.231,.092,.057,.151)
   add(bead,gold,.276*s,.225,-.232,.008,.013,.012)
  }
  add(soft,leather,0,.309,-.313,.402,.163,.082)
  add(soft,bag,0,.309,-.325,.385,.145,.076)
  add(soft,bag,0,.161,-.323,.316,.154,.102)
  add(soft,new T.Color(bag).multiplyScalar(1.3),0,.193,-.372,.285,.071,.019)
  add(bead,gold,0,.165,-.385,.016,.015,.009)
  for(let i=-5;i<=5;i++)add(box,cream,.023*i,.176,-.382,.012,.003,.003)
  add(soft,leather,0,.294,-.361,.115,.07,.012)
  add(soft,gold,0,.293,-.369,.036,.036,.006,.785)
  add(drum,0xf7d396,0,.419,-.274,.079,.525,.079,Math.PI/2)
  for(const s of sides){
   add(soft,leather,s*.126,.316,-.35,.038,.199,.051)
   add(soft,gold,s*.126,.292,-.37,.057,.046,.017)
   add(soft,leather,s*.126,.292,-.38,.034,.027,.005)
   add(drum,leather,s*.125,.419,-.274,.083,.033,.083,Math.PI/2)
   for(let j=0;j<3;j++)add(bead,ink,s*.126,.273-j*.02,-.377,.004,.004,.002)
   for(let j=0;j<3;j++)add(ring,0x985e3a,s*.264,.419,-.274,.018+j*.023,.018+j*.023,.032,0,0,Math.PI/2)
  }
  if(id==='yara'){
   // Rangées incurvées de pièces de tissu sur les épaules.
   const colors=[0xc86537,0x427b79,0xd8a352,0x663729]
   for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    const a=2*Math.PI*i/16
    if(Math.cos(a)>.91||Math.cos(a)<-.74)continue
    add(soft,colors[(i+3*j)%4],(.282+.054*j)*Math.sin(a),.413-j*.08,(.186+j*.04)*Math.cos(a),.158,.115,.057,0,-.462,a)
   }
   for(const s of sides)add(soft,leather,s*.054,.38,.244,.017,.239,.014,-s*.523)
   add(ball,0x633824,0,.261,.246,.089,.092,.03)
   add(ball,cream,0,.261,.261,.076,.077,.023)
   add(ring,gold,0,.261,.274,.078,.078,.076)
   for(const s of sides)add(pencil,s<0?0xc04527:ink,s*.017,.261+s*.028,.29,.012,.072,.012,-.51+(s<0?Math.PI:0))
  }
  echarpe(add,scarf,id)
 })
}

const costumes=[]
function costume(index){
 const look=looks[index]
 const arm=part(add=>{
  add(ball,look.coat,0,-.116,0,.107,.223,.118)
  add(drum,look.coat,0,-.215,.024,.094,.138,.102,0,-.207)
  const cuff=index===0?leather:new T.Color(look.coat).multiplyScalar(.65)
  add(drum,cuff,0,-.296,.047,.097,.083,.103,0,-.239)
  add(drum,look.coat,0,-.319,.053,.098,.014,.105,0,-.239)
  if(index===0){
   for(const s of sides)add(soft,leather,s*.098,-.081,0,.023,.12,.092,0,.22)
   add(drum,ink,0,-.363,.069,.077,.09,.08,0,-.239)
  }
  add(bead,gold,0,-.295,.148,.014,.014,.009)
  add(ball,look.skin,0,-.382,.074,.074,.096,.077)
  add(bead,look.skin,0,-.375,.136,.041,.051,.041,.25)
 })
 const shape={head:face(look),jacket:jacket(look),arm,
  thigh:part(add=>{
   add(drum,look.pants,0,-.105,0,.102,.263,.109)
   add(ball,look.pants,0,-.23,0,.102,.092,.108)
  }),
  boot:part(add=>{
   add(ball,leather,0,-.012,.045,.112,.081,.162)
   add(drum,0x432622,0,-.073,.047,.113,.034,.165)
   for(let i=0;i<3;i++)add(bead,0x3c2020,0,.021+i*.022,.135-i*.011,.063,.007,.013,.1*(i%2?1:-1))
  })
 }
 for(const s of sides)shape['shin'+s]=part(add=>{
  add(drum,look.pants,0,-.034,0,.095,.102,.104)
  add(drum,new T.Color(look.pants).multiplyScalar(1.34),0,-.076,0,.107,.066,.114)
  const sock=index===1?(s===1?0x278077:0xe9a03b):cream
  add(drum,sock,0,-.137,0,.081,.074,.083)
  add(drum,index===1?look.pants:leather,0,-.132,0,.083,.012,.085)
  add(drum,leather,0,-.212,0,.097,.105,.109)
  if(index===0){
   add(drum,0xe5c79a,0,-.137,0,.106,.066,.112)
   round(15,(a,i)=>add(curl,i%3?0xeed6aa:0xd9b88c,.084*Math.sin(a),-.136,.091*Math.cos(a),.029,.035,.026))
  }
 })
 return shape
}

// Origine sur la poignée pour suivre la main sans glisser pendant la marche.
export function createBasket(){
 const woven=part(add=>{
  for(let i=0;i<6;i++){
   const w=.155+i*.011
   add(drum,i%2?0xa75023:0xe69741,0,-.303+.03*i,0,w,.034,w*.85)
  }
  add(drum,0xffbb4a,0,-.15,0,.219,.026,.188)
  add(ball,0x762e22,0,-.139,0,.196,.035,.16)
  for(let i=0;i<=12;i++){
   const a=Math.PI*i/12
   add(ball,leather,.19*Math.cos(a),.154*Math.sin(a)-.15,0,.018,.036,.018,a)
  }
  // Le torchon de Merveille recouvre la part et les deux fourchettes.
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
   if(Math.abs(i)+Math.abs(j)>4)continue
   const color=i%2&&j%2?0xa82d27:i%2||j%2?0xef8d76:cream
   add(box,color,i*.052,-.121-.002*(i*i+j*j),j*.056,.053,.038,.057)
  }
 })
 const basket=new T.Mesh(woven,cloth)
 basket.castShadow=true
 return attachProp(basket,'Panier')
}

export function createBottle(){
 const bottle=new T.Mesh(part(add=>{
  add(drum,0x218b96,0,0,0,.079,.26,.079)
  add(ball,0x53c9c6,0,.125,0,.079,.053,.079)
  add(drum,0x218b96,0,.17,0,.04,.08,.04)
  add(drum,0xffbb4a,0,.21,0,.051,.041,.051)
  add(drum,cream,0,.035,0,.082,.08,.082)
 }),cloth)
 bottle.scale.setScalar(.96)
 return attachProp(bottle,'Gourde')
}

function fallbackTraveler(){
 const root=new T.Group()
 const hips=new T.Group()
 root.add(hips)
 const pieces=[]
 function attach(parent,id,x,y,z){
  const m=new T.Mesh(ball,cloth)
  m.position.set(x,y,z)
  m.castShadow=true
  parent.add(m)
  pieces.push({m,id})
  return m
 }
 const torso=attach(hips,'jacket',0,0,0)
 const head=attach(torso,'head',0,.82,0)
 const mouth=new T.Mesh(ball,new T.MeshStandardMaterial({color:ink}))
 mouth.position.set(0,-.135,.292)
 head.add(mouth)
 const limbs=[-1,1].map(side=>{
  const arm=attach(torso,'arm',side*.248,.382,0)
  const thigh=attach(hips,'thigh',side*.116,0,0)
  const shin=attach(thigh,'shin'+side,0,-.23,0)
  const boot=attach(shin,'boot',0,-.23,0)
  return {side,arm,thigh,shin,boot}
 })
 function select(index){
  if(!Number.isInteger(index)||!looks[index])index=0
  const shape=costumes[index]??=costume(index)
  for(const {m,id} of pieces)m.geometry=shape[id]
 }
 const basket=createBasket()
 limbs[1].arm.add(basket)
 basket.position.set(0,-.404,.079)
 // Bouteille dans la poche latérale du sac, même si les mains portent le panier.
 const bottle=createBottle()
 torso.add(bottle)
 bottle.position.set(.238,.248,-.232)
 function pose({walk=0,phase=0,breath=0,jump=0,carrying=false,water,speech=0}={}){
  mouth.visible=speech>0
  mouth.scale.set(.05,.013+speech*.035,.015)
  bottle.visible=water==='carrying'
  basket.visible=carrying
  const air=Math.min(1,jump*3)
  const step=Math.sin(phase)*walk*(1-air)
  const lift=Math.cos(phase)*walk*(1-air)
  hips.position.y=.55-.046*step*step
  torso.position.y=breath*.54
  torso.rotation.set(.095*walk+.11*air,-.109*step,.045*lift)
  head.rotation.set(-.065*walk+breath,-.035*step,-.03*lift)
  for(const {side,arm,thigh,shin,boot} of limbs){
   const knee=.74*Math.max(0,side*lift)+air*(.7+side*.3)
   thigh.rotation.x=-side*step*.46-knee*.56-air*side*.29
   shin.rotation.x=knee
   boot.rotation.x=-thigh.rotation.x-knee+.21*air
   arm.rotation.set(side*step*.52-.065-.52*air,0,side*(.183+.84*air))
   if(carrying&&side===1){
    arm.rotation.set(-.32+.14*step,0,.52)
    basket.quaternion.copy(arm.quaternion).invert()
    basket.rotateY(Math.PI/2)
   }
  }
 }
 return {root,select,pose}
}

export function preloadTraveler(index){
 return loadTraveler(looks[index]?.id)?.ready
}

export function createTraveler(initial=0){
 const root=new T.Group()
 const models=new Map()
 let fallback,current,selected,state={}
 function pose(options={}){
  state=options
  current.pose(state)
 }
 function select(index){
  if(!Number.isInteger(index)||!looks[index])index=0
  selected=index
  const {id}=looks[index]
  const file=loadTraveler(id)
  root.userData.modele=file?.asset?id:null
  if(file?.asset){
   if(!models.has(id))models.set(id,animateTraveler(file.asset,createBasket(),createBottle(),id))
   current=models.get(id)
  }else{
   fallback??=fallbackTraveler()
   fallback.select(index)
   current=fallback
   file?.ready.then(()=>{
    // Un changement de costume peut précéder la fin du téléchargement.
    if(file.asset&&selected===index&&!models.has(id)){
     select(index)
     root.dispatchEvent({type:'loaded'})
    }
   })
  }
  root.clear().add(current.root)
  current.pose(state)
 }
 select(initial)
 return {root,select,pose}
}
