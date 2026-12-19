import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {looks} from './characters.js'

const ink=0x291e28,cream=0xffecc4,gold=0xffb52b,leather=0x743c2b
const ball=new T.SphereGeometry(1,14,10)
const drum=new T.CylinderGeometry(1,1,1,16)
const box=new T.BoxGeometry()
const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.89})

// Une géométrie par partie mobile, y compris pour les détails du visage et du sac.
function part(draw){
 const pieces=[]
 const pivot=new T.Object3D()
 draw((shape,color,x,y,z,w,h,d,turn=0)=>{
  pivot.position.set(x,y,z)
  pivot.scale.set(w,h,d)
  pivot.rotation.z=turn
  pivot.updateMatrix()
  const piece=shape.clone().applyMatrix4(pivot.matrix)
  const rgb=new T.Color(color)
  const colors=new Float32Array(3*piece.attributes.position.count)
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
  piece.setAttribute('color',new T.BufferAttribute(colors,3))
  pieces.push(piece)
 })
 return mergeGeometries(pieces)
}

function face({skin,hair,scarf},index){
 return part(add=>{
  add(ball,skin,0,0,0,.346,.326,.317)
  add(ball,skin,0,-.045,.313,.045,.036,.034)
  add(ball,ink,0,-.118,.295,.052,.012,.012)
  for(const s of [-1,1]){
   add(ball,skin,s*.329,-.016,0,.072,.089,.057)
   add(ball,ink,s*.135,.011,.293,.034,.051,.021)
   add(ball,cream,s*.135+.008,.03,.312,.011,.013,.007)
   add(ball,hair,s*.14,.102,.276,.061,.014,.017,s*.09)
   add(ball,ink,s*.049,-.11,.292,.027,.011,.01,s*.46)
  }
  add(ball,hair,0,.093,-.064,.375,.327,.348)
  if(index===0){
   for(let i=0;i<11;i++){
    const a=2*Math.PI*i/11
    add(ball,hair,.274*Math.sin(a),.219+.029*Math.cos(3*a),.247*Math.cos(a)-.042,.125,.139,.126)
   }
   add(ball,hair,0,.312,-.04,.271,.162,.277)
  }else if(index===1){
   add(ball,hair,0,-.029,-.19,.374,.361,.216)
   for(const s of [-1,1]){
    add(ball,hair,s*.313,-.05,-.012,.094,.291,.181,s*.1)
    add(ball,hair,s*.164,.235,.176,.208,.088,.137,-s*.44)
    add(ball,scarf,s*.312,.143,.195,.065,.016,.025,-s*.61)
   }
  }else if(index===2){
   add(ball,hair,0,.204,.223,.227,.072,.108,.32)
   add(ball,scarf,0,.296,-.201,.169,.065,.164)
   add(ball,hair,0,.393,-.238,.197,.155,.184)
   add(ball,scarf,.15,.317,-.213,.094,.049,.061,.44)
  }else{
   const rim=new T.TorusGeometry(.093,.012,6,24)
   for(const s of [-1,1]){
    add(rim,ink,s*.137,.011,.327,1,1,1)
    add(box,ink,s*.243,.014,.235,.024,.021,.19)
    add(ball,hair,s*.304,.116,.018,.062,.105,.112)
   }
   add(box,ink,0,.03,.327,.102,.018,.018)
   add(ball,scarf,0,.27,-.052,.408,.206,.39)
   add(ball,scarf,0,.18,.224,.391,.038,.277)
   add(ball,cream,0,.468,-.052,.043,.023,.043)
   add(ball,cream,0,.299,.323,.064,.06,.021)
   add(ball,gold,0,.3,.342,.034,.033,.011)
  }
 })
}

function jacket({skin,coat,scarf,bag}){
 return part(add=>{
  add(ball,coat,0,.244,0,.278,.303,.208)
  add(drum,coat,0,.141,0,.259,.261,.191)
  add(drum,scarf,0,.028,0,.265,.054,.197)
  add(drum,skin,0,.544,0,.092,.17,.089)
  add(ball,scarf,0,.471,0,.235,.087,.211)
  add(ball,scarf,.047,.404,.2,.059,.114,.035,.43)
  for(let i=0;i<3;i++)add(ball,cream,0,.12+i*.078,.205,.019,.018,.012)

  // Sac de randonnée, rabat contrasté, écusson capybara et carte roulée.
  add(ball,bag,0,.229,-.205,.265,.263,.164)
  add(drum,bag,0,.209,-.214,.239,.275,.159)
  add(ball,leather,0,.333,-.271,.245,.124,.121)
  add(ball,cream,0,.189,-.365,.098,.079,.02)
  add(ball,leather,0,.157,-.385,.035,.019,.008)
  add(drum,cream,0,.428,-.238,.059,.572,.059,Math.PI/2)
  for(const s of [-1,1]){
   add(ball,leather,s*.174,.317,.113,.043,.194,.058,-s*.195)
   add(box,leather,s*.148,.244,-.349,.047,.199,.051)
   add(box,gold,s*.148,.245,-.382,.056,.046,.017)
   add(drum,bag,s*.157,.428,-.238,.065,.049,.064,Math.PI/2)
   add(ball,cream,s*.063,.25,-.363,.028,.027,.018)
   add(ball,ink,s*.046,.202,-.383,.01,.014,.006)
  }
 })
}

const costumes=[]
function costume(index){
 const look=looks[index]
 return {
  head:face(look,index),
  jacket:jacket(look),
  arm:part(add=>{
   add(ball,look.coat,0,-.131,0,.099,.232,.115)
   add(drum,look.coat,0,-.23,0,.086,.158,.092)
   add(drum,cream,0,-.311,0,.091,.053,.098)
   add(ball,look.skin,0,-.402,.024,.081,.099,.089)
  }),
  thigh:part(add=>{
   add(drum,look.pants,0,-.105,0,.102,.263,.109)
   add(ball,look.pants,0,-.23,0,.102,.092,.108)
  }),
  shin:part(add=>{
   add(drum,look.pants,0,-.079,0,.093,.198,.101)
   add(drum,leather,0,-.176,0,.097,.128,.109)
   add(drum,cream,0,-.127,0,.099,.034,.112)
  }),
  boot:part(add=>{
   add(ball,leather,0,-.006,.038,.113,.082,.158)
   add(drum,ink,0,-.074,.039,.115,.032,.158)
   add(ball,look.scarf,0,.033,.116,.087,.017,.024)
  })
 }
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
 return basket
}

export function createTraveler(){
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
 mouth.position.set(0,-.119,.299)
 head.add(mouth)
 const limbs=[-1,1].map(side=>{
  const arm=attach(torso,'arm',side*.248,.382,0)
  const thigh=attach(hips,'thigh',side*.116,0,0)
  const shin=attach(thigh,'shin',0,-.23,0)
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
 basket.position.set(0,-.404,.028)
 // Bouteille dans la poche latérale du sac, même si les mains portent le panier.
 const bottle=new T.Mesh(part(add=>{
  add(drum,0x218b96,0,0,0,.079,.26,.079)
  add(ball,0x53c9c6,0,.125,0,.079,.053,.079)
  add(drum,0x218b96,0,.17,0,.04,.08,.04)
  add(drum,0xffbb4a,0,.21,0,.051,.041,.051)
  add(drum,cream,0,.035,0,.082,.08,.082)
 }),cloth)
 torso.add(bottle)
 bottle.position.set(.267,.24,-.305)
 bottle.scale.setScalar(1.28)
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
 select(0)
 pose()
 return {root,select,pose}
}
