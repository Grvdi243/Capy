import * as T from 'three'
import {createBasket} from './traveler.js'
import {actors,depth,stages,dialogue} from './conversations.js'
import {terrain} from './valley.js'

const ball=new T.SphereGeometry(1,16,12)
const drum=new T.CylinderGeometry(1,1,1,20)
const flare=new T.CylinderGeometry(.68,1,1,18)
const box=new T.BoxGeometry()
const materials=new Map()
const ink=0x291822,cream=0xffedc4,gold=0xf9aa33,jade=0x16645e,red=0xc4442b

function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 parent.add(g)
 g.position.set(x,y,z)
 return g
}
function piece(parent,shape,color,x,y,z,w,h,d){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.88}))
 const m=new T.Mesh(shape,materials.get(color))
 m.position.set(x,y,z)
 m.scale.set(w,h,d)
 m.castShadow=true
 parent.add(m)
 return m
}

function character(parent,{who,x,maker=false},vendor=false){
 const junior=who==='mbayo'
 const teacher=who==='alma'
 const skin=teacher?0xbd754e:maker?0x783c28:junior?0x85432e:0xa55235
 const cloth=teacher?0x4266a1:maker?0x197e86:vendor?0x744578:junior?jade:red
 const root=group(parent,x,0,depth)
 const facing=junior?1:-1
 const torso=group(root,0,.76,0)
 const head=group(torso,0,.77,0)
 const eyes=[],arms=[],features=[]
 for(const side of [-1,1]){
  piece(root,ball,ink,side*.14,.095,.044,.126,.094,.185)
  piece(root,drum,junior?0x334156:skin,side*.14,.44,0,.107,.63,.11)
  const arm=group(torso,side*.285,.405,0)
  arm.rotation.z=.16*side
  piece(arm,ball,skin,0,-.32,0,.081,.303,.088)
  piece(arm,ball,skin,0,-.59,.05,.094,.124,.105)
  piece(arm,ball,cloth,0,-.08,0,.123,.196,.146)
  piece(arm,drum,cream,0,-.195,0,.108,.036,.122)
  if(!junior)piece(arm,drum,gold,0,-.48,0,.092,.04,.098)
  arms.push(arm)
  piece(head,ball,skin,side*.342,.058,0,.09,.107,.074)
  if(!junior)piece(head,ball,gold,side*.367,-.03,.04,.045,.055,.046)
 }
 piece(root,flare,teacher?0x68334a:maker?0x33496d:junior?0x334156:jade,0,junior ? .725 : .56,0,junior ? .18 : .55,junior ? .29 : .406,.266)
 if(!junior)piece(root,drum,gold,0,.34,0,.398,.042,.267)
 piece(torso,ball,cloth,0,.238,0,.32,.361,.226)
 piece(torso,drum,cloth,0,.128,0,.29,.26,.206)
 piece(torso,drum,junior?cream:gold,0,.045,0,.295,.042,.211)
 piece(torso,drum,skin,0,.58,0,.134,.24,.135)
 piece(torso,ball,cream,0,.503,0,.19,.075,.16)
 for(let i=0;i<3;i++)piece(torso,box,gold,(i-1)*.119,.303,.221-Math.abs(i-1)*.016,.063,.063,.023).rotation.z=.785
 piece(head,ball,skin,0,.095,0,.371,.36,.346)
 piece(head,ball,skin,0,.028,.34,.052,.045,.048)
 const hair=teacher?0xd4cdbe:ink
 piece(head,ball,hair,0,.238,-.078,.404,.337,.367)
 for(const side of [-1,1]){
  const eye=group(head,side*.148,.095,.314)
  eye.rotation.y=.4*side
  piece(eye,ball,ink,0,0,0,.034,.054,.022)
  piece(eye,ball,cream,.008,.018,.02,.01,.012,.007)
  const brow=piece(head,ball,ink,side*.152,.196,.293,.074,.018,.02)
  const corner=piece(head,ball,ink,side*.063,-.052,.309,.031,.011,.014)
  features.push({side,brow,corner})
  eyes.push(eye)
 }
 const mouth=piece(head,ball,ink,0,-.061,.312,.074,.014,.017)
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5
  piece(head,ball,hair,.29*Math.cos(a),.362+.035*Math.cos(3*a),.259*Math.sin(a)-.04,.138,.147,.147)
 }
 if(maker){
  // Foulard croisé, boucles et tablier à poche de l’artisane.
  piece(head,ball,gold,0,.445,-.071,.462,.274,.434)
  const hoop=new T.TorusGeometry(.081,.015,6,16)
  for(const s of [-1,1]){
   piece(head,ball,0xffcc48,.145*s,.416,.194,.343,.111,.193).rotation.z=s*.33
   piece(head,hoop,gold,.391*s,-.104,.061,1,1,1).rotation.y=s*.52
   piece(head,ball,0xffcc48,.258+.094*s,.667,.107,.166,.094,.118).rotation.z=.73*s
   piece(torso,box,cream,s*.159,.228,.201,.054,.491,.049).rotation.z=-.16*s
  }
  piece(head,ball,0xe8683d,.262,.63,.171,.089,.092,.084)
  piece(torso,box,0xd8603c,0,.035,.231,.39,.45,.05)
  piece(torso,box,cream,0,-.045,.266,.258,.169,.028)
  piece(torso,box,jade,0,-.039,.288,.091,.091,.018).rotation.z=Math.PI/4
 }else if(teacher){
  const rim=new T.TorusGeometry(.098,.014,6,24)
  for(const s of [-1,1]){
   piece(head,rim,0x792333,s*.144,.091,.349,1,1,1).rotation.y=.34*s
   piece(head,ball,hair,s*.332,.234,-.107,.11,.203,.19)
   piece(torso,ball,cream,s*.105,.44,.155,.137,.055,.059).rotation.z=s*.36
  }
  piece(head,box,0x792333,0,.11,.384,.112,.02,.018)
  piece(head,ball,hair,0,.432,-.336,.261,.191,.2)
  piece(head,drum,0x75334b,0,.508,-.235,.19,.038,.15).rotation.z=.15
  piece(torso,ball,gold,0,.424,.21,.062,.062,.038)
 }else if(!junior){
  piece(head,ball,gold,0,.502,-.143,.256,.1,.24)
  piece(head,ball,ink,0,.663,-.179,.327,.258,.304)
  piece(head,ball,gold,.206,.523,.047,.118,.066,.06).rotation.z=.58
 }
 if(vendor){
  const rim=new T.TorusGeometry(.09,.012,6,22)
  for(const s of [-1,1]){
   piece(head,rim,gold,s*.146,.096,.338,1,1,1).rotation.y=.38*s
   piece(head,ball,ink,s*.067,-.014,.343,.084,.027,.02).rotation.z=-.23*s
  }
  piece(head,box,gold,0,.104,.369,.13,.018,.02)
  piece(head,ball,0x32776b,0,.464,-.048,.445,.142,.402)
  piece(head,ball,0x164c43,0,.412,.192,.426,.04,.32)
  piece(torso,box,0xb86a31,0,.16,.22,.418,.49,.038)
  piece(torso,box,cream,0,.26,.245,.21,.091,.015)
 }
 function pose(time,speaking,reduced,solo,mood){
  root.rotation.y=vendor||maker||teacher?0:facing*(solo ? .35 : .84)
  const cool=mood==='cool',warm=mood==='warm'
  for(const {side,brow,corner} of features){
   brow.rotation.z=side*(cool ? .4 : warm ? -.1 : .09)
   brow.position.y=cool ? .18 : .196
   corner.rotation.z=side*(cool ? -.54 : warm ? .76 : .49)
   corner.position.y=cool ? -.072 : warm ? -.043 : -.052
  }
  const t=time+(junior?0:1.75)
  const beat=reduced?0:Math.sin(t*3)
  const talk=speaking&&!reduced
  torso.position.y=.76+beat*.009
  head.rotation.x=talk ? .065*Math.sin(t*6) : .022*beat
  head.rotation.y=facing*(talk?-.14:.07)
  mouth.scale.y=talk ? .019+.045*Math.abs(Math.sin(t*13)) : .014
  for(const eye of eyes)eye.scale.y=!reduced&&t%4.8<.12 ? .09 : 1
  arms[0].rotation.x=-.13-(talk&&!cool ? .43+.24*beat : 0)
  arms[1].rotation.x=warm ? -2.74+.12*beat : -.08-(talk ? .78-.2*beat : 0)
  arms[1].rotation.z=warm ? .75+.18*beat : .16
 }
 return {who,pose,root}
}

function props(parent){
 const market=group(parent,0,0,3.98)
 piece(market,box,0x70412a,0,.414,0,1.04,.81,.65)
 for(let i=0;i<4;i++)piece(market,box,0x9e5931,0,.195+i*.19,.33,1.12,.165,.04)
 piece(market,box,0x583625,0,.85,0,1.23,.078,.75)
 for(let i=-2;i<=2;i++){
  const fruit=group(market,i*.187,.967,0)
  fruit.rotation.z=-i*.26
  fruit.rotation.y=-i*.14
  piece(fruit,ball,i%2?0xf9b735:0xe9c143,0,0,0,.096,.088,.334)
  piece(fruit,drum,0x696328,0,.069,-.287,.033,.125,.032).rotation.x=-.44
 }
 const cafe=group(parent,0,0,3.98)
 piece(cafe,drum,ink,0,.406,0,.089,.812,.089)
 piece(cafe,drum,ink,0,.06,0,.312,.12,.312)
 piece(cafe,drum,red,0,.802,0,.578,.132,.578)
 piece(cafe,drum,cream,0,.866,0,.582,.042,.582)
 for(const side of [-1,1]){
  piece(cafe,drum,jade,side*.328,.904,.052,.168,.026,.168)
  piece(cafe,flare,cream,side*.328,.997,.052,.11,.162,.11).rotation.x=Math.PI
  piece(cafe,drum,0x60271c,side*.328,1.08,.052,.091,.006,.091)
 }
 piece(cafe,ball,jade,0,1,-.12,.101,.17,.101)
 for(let i=-1;i<=1;i++){
  piece(cafe,drum,0x446338,i*.048,1.21,-.12,.012,.246,.012).rotation.z=-i*.44
  piece(cafe,ball,i?red:gold,i*.102,1.348-Math.abs(i)*.055,-.12,.067,.072,.062)
 }
 return {market,cafe}
}

// Les trois seuils sont éloignés. Un seul duo suffit pour la scène la plus proche.
export function createActors(scene){
 const stage=group(scene)
 const pair=actors.map(actor=>character(stage,actor))
 const {market,cafe}=props(stage)
 const basket=createBasket()
 stage.add(basket)
 basket.scale.setScalar(1.38)
 let lastSite
 function update(pos,time,reduced,conversation,quest){
  const site=conversation?.site??stages.find(({door:[x,z]})=>Math.hypot(pos.x-x,pos.z-z)<18)
  stage.visible=!!site
  if(!site)return
  if(lastSite!==site){
   stage.position.set(site.forecourt.x,terrain(site.x,site.z),site.forecourt.z)
   stage.rotation.y=site.yaw
   market.visible=site.model==='Market'
   cafe.visible=site.model==='Cafe'
   lastSite=site
  }
  const replay=conversation&&!conversation.exchange
  const porch=site.model==='Porch'
  const delivering=site.model==='Market'&&['market','news','done'].includes(quest)
  const departed=porch&&quest!=='observe'
  basket.visible=!replay&&((porch&&['hello','basket'].includes(quest))||(site.model==='Market'&&(quest==='done'||!!conversation?.visit?.basket)))
  if(basket.visible){
   if(porch)basket.position.set(-.46,.45,depth)
   else basket.position.set(.03,1.35,4.2)
  }
  for(const actor of pair){
   actor.root.visible=!!replay||!(actor.who==='mbayo'?departed:delivering)
   actor.pose(time,conversation?.speaking===actor.who,reduced,!replay&&(departed||delivering),conversation?.mood)
  }
 }
 function frame(camera,buttons){
  // Conserver les deux visages dans le cadre, même sur une fenêtre presque carrée.
  const distance=Math.max(3.8,3.9/camera.aspect)
  camera.position.copy(stage.localToWorld(new T.Vector3(0,1.57,depth+distance)))
  camera.lookAt(stage.localToWorld(new T.Vector3(0,1.02,depth)))
  camera.updateMatrixWorld()
  for(const {who,root} of pair){
   const p=root.localToWorld(new T.Vector3(0,.63,0)).project(camera)
   buttons[who].style.left=(1+p.x)*50+'%'
   buttons[who].style.top=(1-p.y)*50+'%'
  }
 }
 function pick(ray){
  if(stage.visible)return pickPerson(ray,pair)
 }
 return {update,frame,pick,clearSight:clearPeople(pair)}
}

// En exploration seulement, dégager la vue sur le buste si on passe derrière
// un habitant. update rétablit sa visibilité de quête dès l'image suivante.
function clearPeople(people){
 const direction=new T.Vector3(),offset=new T.Vector3()
 return (pos,eye)=>{
  direction.subVectors(eye,pos)
  direction.y-=.94
  for(const {root} of people){
   if(!root.visible||!root.parent.visible)continue
   root.getWorldPosition(offset).sub(pos)
   offset.y+=.61
   const t=offset.dot(direction)/direction.lengthSq()
   if(t>0&&t<1&&offset.addScaledVector(direction,-t).lengthSq()<.58**2)
    root.visible=false
  }
 }
}

function pickPerson(ray,people){
 return people.find(p=>p.root.visible&&ray.intersectObject(p.root,true).length)?.who
}

// La même voile se retrouve sur le mur du Verger. L'origine est au centre du losange.
export function makeKite(){
 const kite=new T.Group()
 const coral=0xf15f40,blue=0x1e80b1
 const edges=[],faces=[],colors=[]
 function triangle(a,b,c,paint){
  faces.push(...a,...b,...c)
  const {r,g,b:azur}=new T.Color(paint)
  for(let i=0;i<3;i++)colors.push(r,g,azur)
 }
 const corners=[[0,.64,0],[.5,.105,-.054],[0,-.64,0],[-.5,.105,-.054]]
 const center=[0,.105,.068]
 for(let i=0;i<4;i++){
  const a=corners[i],b=corners[(i+1)%4]
  triangle(a,b,center,i%2?blue:coral)
  edges.push(...a,...b,...a,...center)
 }
 const diamond=[[0,.364,.103],[.194,.105,.103],[0,-.178,.103],[-.194,.105,.103]]
 for(let i=0;i<4;i++)triangle(diamond[i],diamond[(i+1)%4],[0,.105,.114],i%2?gold:cream)
 let tip=corners[2]
 for(let i=1;i<=12;i++){
  const [x,y,z]=[.106*Math.sin(.53*i),-.64-.066*i,i*.018]
  edges.push(...tip,x,y,z)
  tip=[x,y,z]
  if(i%4!==3)continue
  for(const s of [-1,1])triangle(tip,[x+s*.117,y+.062,z],[x+s*.111,y-.061,z],i===7?blue:coral)
 }
 const fabric=new T.BufferGeometry(),lines=new T.BufferGeometry()
 fabric.setAttribute('position',new T.Float32BufferAttribute(faces,3))
 fabric.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 lines.setAttribute('position',new T.Float32BufferAttribute(edges,3))
 const sail=new T.Mesh(fabric,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 sail.castShadow=true
 kite.add(sail,new T.LineSegments(lines,new T.LineBasicMaterial({color:ink})))
 return kite
}

function waterBottle(parent,x,y,z){
 const bottle=group(parent,x,y,z)
 piece(bottle,drum,0x267d89,0,.196,0,.122,.39,.122)
 piece(bottle,ball,0x267d89,0,.391,0,.122,.08,.122)
 piece(bottle,drum,0x267d89,0,.48,0,.061,.16,.061)
 piece(bottle,drum,gold,0,.567,0,.066,.049,.066)
 piece(bottle,drum,cream,0,.21,0,.126,.181,.126)
 piece(bottle,ball,jade,0,.21,.125,.043,.063,.01)
 return bottle
}

export function createMaker(scene,spot){
 const stage=group(scene,spot.x,0,spot.z)
 stage.rotation.y=spot.yaw
 const lina=character(stage,{who:'abi',x:0,maker:true})
 lina.root.position.z=0
 const people=[lina]
 // Petit établi, bobine de fil et support de la voile.
 const desk=group(stage,-1.05,0,0)
 for(const x of [-.29,.29])for(const z of [-.19,.19])
  piece(desk,box,0x77412c,x,.386,z,.077,.754,.077)
 piece(desk,box,0xac6733,0,.763,0,.92,.108,.61)
 for(const y of [.849,1.123])piece(desk,drum,cream,-.266,y,.057,.118,.043,.118)
 piece(desk,drum,red,-.266,.986,.057,.099,.26,.099)
 const kite=makeKite()
 desk.add(kite)
 kite.position.set(0,1.557,.236)
 kite.rotation.z=.12
 const bottle=waterBottle(desk,.126,.817,.091)
 const sign=group(stage,0,2.77,0)
 piece(sign,ball,0xae432b,0,0,0,.241,.247,.097)
 piece(sign,ball,cream,0,.043,.092,.032,.105,.028)
 piece(sign,ball,cream,0,-.103,.092,.033,.033,.026)
 function update(time,reduced,conversation,water){
  const talking=conversation?.waterTurn
  const given=water==='given'
  lina.root.visible=true
  kite.visible=!given
  bottle.visible=given
  sign.visible=!conversation&&!given
  sign.position.y=2.77+(reduced?0:Math.sin(time*2.7)*.044)
  lina.pose(time,talking&&conversation.speaking==='abi',reduced,true,
   talking?conversation.mood:given?'warm':null)
 }
 function frame(camera,buttons){
  const distance=Math.max(3.66,3.54/camera.aspect)
  camera.position.copy(stage.localToWorld(new T.Vector3(-.44,1.63,distance)))
  camera.lookAt(stage.localToWorld(new T.Vector3(-.44,1.18,0)))
  camera.updateMatrixWorld()
  const p=lina.root.localToWorld(new T.Vector3(0,.84,0)).project(camera)
  buttons.abi.style.left=(1+p.x)*50+'%'
  buttons.abi.style.top=(1-p.y)*50+'%'
 }
 function pick(ray){
  if(pickPerson(ray,people)||ray.intersectObject(desk,true).some(hit=>hit.object.parent.visible)
    ||sign.visible&&ray.intersectObject(sign,true).length)return 'abi'
 }
 return {update,frame,pick,clearSight:clearPeople(people)}
}

export function indoorActors({scene,obstacles,counterZ},site){
 const shop=site.model==='Shop',counter=shop||site.model==='Market'
 const z=counter?counterZ-.85:-6.1
 const school=site.model==='School'
 const people=school?[character(scene,{who:'alma',x:0})]:
  shop?[character(scene,{who:'mbayo',x:0},true)]:
  dialogue(site)?actors.map(a=>character(scene,a)):[]
 for(const {root} of people){
  root.position.z=z
  if(!shop)obstacles.push({x:root.position.x,z,r:.78})
 }
 const basket=site.model==='Porch'||site.model==='Market'?createBasket():null
 if(basket){
  scene.add(basket)
  basket.scale.setScalar(1.38)
  basket.position.set(0,counter?1.22:.45,counter?counterZ:z)
 }
 const bottle=shop?waterBottle(scene,.64,.78,counterZ+.03):null
 function update(time,reduced,conversation,quest){
  if(bottle)bottle.visible=conversation?.shop==='water'
  if(basket)basket.visible=(!conversation||conversation.exchange)&&(counter?quest==='done'||!!conversation?.visit?.basket:quest==='hello'||quest==='basket')
  for(const person of people){
   const {who,root}=person
   const alone=(conversation?.exchange&&site.model!=='Cafe')||(!conversation&&(
    site.model==='Porch'&&quest!=='observe'||site.model==='Market'&&['market','news','done'].includes(quest)))
   root.visible=shop||school||!alone||who===(site.model==='Porch'?'abi':'mbayo')
   person.pose(time,conversation?.speaking===who,reduced,alone,conversation?.mood)
  }
 }
 function frame(camera,conversation){
  const chair=['chair','price','short','owned','purchased'].includes(conversation.shop)
  const x=chair?-1.42:0
  const distance=chair?Math.max(4.75,5.1/camera.aspect):shop?3.22:Math.max(3.8,3.9/camera.aspect)
  camera.position.set(x,1.76,z+distance)
  camera.lookAt(x,shop&&!chair?1.18:1.04,z)
  camera.updateMatrixWorld()
  for(const {who,root} of people){
   const p=root.localToWorld(new T.Vector3(0,counter||school ? .88 : .63,0)).project(camera)
   const button=conversation.buttons[who]
   button.style.left=(1+p.x)*50+'%'
   button.style.top=(1-p.y)*50+'%'
  }
 }
 return {update,frame,clearSight:clearPeople(people),pick:ray=>pickPerson(ray,people),occupied:people.length>0}
}
