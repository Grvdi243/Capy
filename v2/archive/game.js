import * as T from 'three'
import {createTraveler,preloadTraveler} from './traveler.js'
import {advanceCycle} from './traveler-rig.js'
import {afternoon,fireflies,contactShade} from './lumiere.js'
import {createCreature} from './creatures.js'
import {beside} from './promenade.js'
import {installMarket} from './marche.js'
import {mesurer} from './mesures.js'
import {wildlife} from './faune.js'
import {createActors,indoorActors,createMaker} from './actors.js'
import {buildInterior,entranceZ,insideRoom} from './interiors.js'
import {stageObstacles} from './conversations.js'
import {buildWorld} from './world.js'
import {bindAction, bindGesture} from './controls.js'
import {sites, spawn, floor, walkable, atDoor, square, makerSpot, kiteStand} from './valley.js'

const $=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const roomTitles={Shop:'La boutique',Market:'Les halles',Cafe:'Les terrasses',Porch:'La treille',School:'Le beffroi',Home:'Le verger'}

async function fullscreen(){
 try{
  if(document.fullscreenElement) return await document.exitFullscreen()
  await document.documentElement.requestFullscreen()
  await screen.orientation.lock('landscape')
 }catch{
  // Les navigateurs sans verrouillage utilisent le message CSS en portrait.
 }
}
$('full').onclick=$('landscape').onclick=fullscreen

export async function startVillage({enter,paused,update,listening,preview,enterLabel,progress,story,tell}){
 const canvas=$('view')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.05,155)
 mesurer(scene)
 const glow=fireflies(scene)
 const [{obstacles,ground,animate,clearSight},market,{lighting,fill}]=await Promise.all([
  buildWorld(scene),installMarket(scene,$('greeting')),afternoon(scene,renderer),preloadTraveler(preview().look)
 ])
 obstacles.push(...market.stalls)
 const actors=createActors(scene)
 const fauna=wildlife(scene)
 const maker=createMaker(scene,makerSpot)
 const collisions=obstacles.concat(stageObstacles,makerSpot,kiteStand)
 const traveler=createTraveler(preview().look)
 const hero=traveler.root
 scene.add(hero)
 const deer=createCreature('faon',1)
 const shadow=contactShade(scene),hoofShadow=contactShade(scene,.68)
 scene.add(deer.root)
 let trot=0
 const outside=new T.Vector3(spawn.x,floor(spawn.x,spawn.z),spawn.z)
 let pos=outside,room=null,returnHeading
 const rooms=new Map()
 let yaw=spawn.yaw-Math.PI,pitch=.248,phase=0,cycle=0,jump=0,vy=0,running=false,near=-1
 // À l'arrêt, le cadrage d'arrivée inclut l'étal. La marche reste dans l'axe du pont.
 let arrivalAngle=reduce.matches?0:-.23
 let destination=null,reach=null
 const ray=new T.Raycaster()
 const marker=new T.Mesh(new T.RingGeometry(.28,.36,28),new T.MeshBasicMaterial({color:0xfff7dc}))
 marker.rotation.x=-Math.PI/2
 marker.visible=false
 scene.add(marker)
 function cancelWalk(){
  destination=null
  marker.visible=false
 }
 let heading=Math.PI+yaw
 // La barre du navigateur et la rotation peuvent modifier la surface visible
 // après l'événement resize de la fenêtre. Toujours projeter sur le cadre CSS réel.
 let width=0,height=0,pixelRatio=0
 function syncView(){
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(1.6,devicePixelRatio)
  if(!w||!h)return false
  if(w!==width||h!==height||ratio!==pixelRatio){
   width=w;height=h
   camera.aspect=w/h
   camera.updateProjectionMatrix()
   if(ratio!==pixelRatio)renderer.setPixelRatio(ratio)
   pixelRatio=ratio
   renderer.setSize(w,h,false)
  }
  return true
 }
 const keys=new Set(),stick=$('stick'),knob=stick.firstElementChild
 let sx=0,sz=0
 function reset(){
  cancelWalk()
  keys.clear()
  for(const cancel of controls)cancel()
 }
 function hop(){if(!jump&&!vy)vy=5.6}
 function run(){
  running=!running
  $('run').setAttribute('aria-pressed',String(running))
 }
 function openDoor(){
  if(near<0||room||!roomTitles[sites[near].model])return
  const site=sites[near]
  if(!rooms.has(site)){
   const interior=buildInterior(site.model)
   interior.scene.environment=scene.environment
   interior.scene.environmentIntensity=scene.environmentIntensity
   mesurer(interior.scene)
   interior.people=indoorActors(interior,site)
   rooms.set(site,interior)
  }
  reset()
  jump=vy=0
  room=rooms.get(site)
  if(site.model==='Home'){
   if(progress().chair)room.deliverChair()
   if(progress().water==='given')room.hangKite()
  }
  returnHeading=heading
  heading=Math.PI
  pos=new T.Vector3(0,0,entranceZ)
  room.scene.add(hero,marker)
  $('roomName').textContent=roomTitles[site.model]
  $('teacher').hidden=site.model!=='School'
  $('world').classList.add('indoor')
  $('exit').focus({preventScroll:true})
  if(site.model==='Shop'&&progress().bell==='told')tell('chime')
 }
 function exitRoom(){
  if(!room)return
  reset()
  jump=vy=0
  scene.add(hero,marker)
  pos=outside
  heading=returnHeading
  room=null
  $('teacher').hidden=true
  $('world').classList.remove('indoor')
  $('door').focus({preventScroll:true})
 }
 function interact(who){
  if(near<0)return
  reset()
  if(!room&&!sites[near].scene&&roomTitles[sites[near].model])return openDoor()
  if(!room||room.people.occupied||['Home','School'].includes(sites[near].model))enter(near,true,who,!!room)
 }
 $('door').onclick=openDoor
 $('exit').onclick=exitRoom
 $('enter').onclick=()=>interact()
 $('teacher').onclick=()=>interact('alma')
 function travel(index){
  const dest=sites[index]
  const [x,z]=dest.door
  pos.set(x,floor(x,z)+.012,z)
  arrivalAngle=0
  yaw=dest.yaw;pitch=.25;heading=Math.PI+yaw;reach=null
  jump=vy=0;reset()
 }
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 window.addEventListener('keydown',e=>{
  if(paused()||preview().open||listening()||story()||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='KeyM'&&!room)$('plan').click()
  if(e.code==='KeyF'&&!room)openDoor()
  if(e.code==='Space'){e.preventDefault();hop()}
  if(e.code==='KeyR')run()
  if(e.code==='KeyE')$('enter').click()
  keys.add(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 function steer(e){
  const r=stick.getBoundingClientRect(),radius=r.width*.33
  const dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2
  const scale=Math.max(radius,Math.hypot(dx,dz))
  sx=dx/scale;sz=dz/scale
  knob.style.transform='translate('+sx*radius+'px,'+sz*radius+'px)'
 }
 function allowed(x,z){
  return room?insideRoom(x,z):walkable(x,z)
 }
 function pick(e){
  if(listening()||paused()||preview().open||sx||sz||!syncView())return
  const rect=canvas.getBoundingClientRect()
  const u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height
  ray.setFromCamera(new T.Vector2(2*u-1,1-2*v),camera)
  const who=(room?room.people:sites[near]===square?maker:actors).pick(ray)
  if(who&&near>=0){interact(who);return}
  const hit=ray.intersectObject(room?room.ground:ground,false)[0]?.point
  if(!hit||!allowed(hit.x,hit.z))return
  destination=hit
  marker.position.set(hit.x,room ? .06 : floor(hit.x,hit.z)+.08,hit.z)
  marker.visible=true
 }
 function orbit(_,dx,dy){
  if(room||paused()||listening())return
  yaw+=arrivalAngle+dx*.006
  arrivalAngle=0
  pitch=clamp(pitch-dy*.004,.08,.92)
 }
 const controls=[
  bindGesture(stick,{press:steer,move:steer,release(){
   sx=sz=0
   knob.style.transform=''
  }}),
  bindGesture(canvas,{move:orbit,tap:pick}),
  bindAction($('run'),run),
  bindAction($('jump'),hop)
 ]
 const help=$('help')
 help.textContent=matchMedia('(pointer:coarse)').matches?'Glisse pour regarder · Touche la botte pour courir':'Flèches pour marcher · R pour courir · Espace pour sauter'
 const pressed=(...codes)=>Number(codes.some(c=>keys.has(c)))
 let last=performance.now(),time=0
 let framed=null,frameAspect,look=-1
 // Plans fixes du carnet, indépendants du déplacement et de la sauvegarde.
 function frameStory(shot){
  const site=sites.find(s=>s.model.toLowerCase()===shot)
  hero.visible=false
  if(site){
   const {x,z,yaw}=site,y=floor(x,z),s=Math.sin(yaw),c=Math.cos(yaw)
   const tower=shot==='school'
   const distance=tower?24:19
   const side=shot==='home'?4:-3
   camera.position.set(x+s*distance+c*side,y+(tower?10:6.5),z+c*distance-s*side)
   camera.lookAt(x,y+(tower?3:1.55),z)
   actors.update(site,time,reduce.matches,null,progress().stage)
   lighting(x,y,z)
   clearSight(new T.Vector3(x,y,z),camera.position)
  }else{
   const bridge=shot==='bridge'
   camera.position.set(bridge?-.5:8,bridge?3.5:13,bridge?17:38)
   const target=bridge?new T.Vector3(8,.42,24):new T.Vector3(-6,1,1)
   camera.lookAt(target)
   lighting(target.x,target.y,target.z)
   clearSight(target,camera.position)
  }
  renderer.render(scene,camera)
 }
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(paused()||$('rotate').offsetWidth||!syncView()){reset();return}
  time+=dt
  shadow.visible=hoofShadow.visible=deer.root.visible=false
  if(!room&&!reduce.matches){animate(time);glow(time);market.light(time)}
  const selection=preview()
  if(!room)fauna(time,dt,selection.open?spawn:pos,reduce.matches)
  if(look!==selection.look){
   look=selection.look
   traveler.select(look)
  }
  const page=story()
  if(page){
   reset()
   if(page[2]){
    fill.visible=false
    frameStory(page[2])
    return
   }
  }
  const breath=reduce.matches?0:Math.sin(time*3)*.016
  fill.visible=selection.open
  if(selection.open){
   reset()
   const {x,z}=spawn,y=floor(x,z)
   hero.visible=true
   hero.position.set(x,y+.012,z)
   hero.rotation.y=Math.PI/2-.68
   const speech=selection.speaking&&!reduce.matches?Math.abs(Math.sin(time*13)):0
   traveler.pose({walk:0,phase:0,breath,jump:0,water:progress()?.water,speech,time,greeting:true,reduced:reduce.matches})
   actors.update(spawn,time,reduce.matches,null)
   const left=z+.66*camera.aspect
   camera.position.set(x+2.56,y+1.29,left)
   camera.lookAt(x,y+.95,left)
   lighting(x,y,z)
   clearSight(hero.position,camera.position)
   renderer.render(scene,camera)
   return
  }
  const conversation=listening()
  hero.visible=!conversation
  const {stage:quest,water}=progress()
  if(room)room.people.update(time,reduce.matches,conversation,quest)
  else{
   actors.update(pos,time,reduce.matches,conversation?.waterTurn?null:conversation,quest)
   maker.update(time,reduce.matches,conversation,water)
  }
  if(conversation){
   reset()
   if(room){
    room.people.frame(camera,conversation)
   }else if(framed!==conversation || camera.aspect!==frameAspect){
    const people=conversation.waterTurn?maker:actors
    people.frame(camera,conversation.buttons)
    clearSight(pos,camera.position)
    framed=conversation
    frameAspect=camera.aspect
   }
   renderer.render(room?room.scene:scene,camera)
   return
  }
  framed=null
  help.hidden=time>5||Math.abs(sx)+Math.abs(sz)>.03||keys.size>0
  const side=sx+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
  const forward=-sz+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
  const sprint=running||pressed('ShiftLeft','ShiftRight')>0
  const len=Math.hypot(side,forward),speed=sprint?6.6:3.6
  const forwardAngle=room?0:yaw
  const cos=Math.cos(forwardAngle),sin=Math.sin(forwardAngle)
  const step=dt*speed/Math.max(1,len)
  let dx=(side*cos-forward*sin)*step,dz=(-forward*cos-side*sin)*step
  if(len>.03)cancelWalk()
  if(destination){
   const x=destination.x-pos.x,z=destination.z-pos.z,d=Math.hypot(x,z)
   if(d<.09)cancelWalk()
   else{
    dx=x*Math.min(1,step/d)
    dz=z*Math.min(1,step/d)
   }
  }
  const oldX=pos.x,oldZ=pos.z
  // Glisser le long de la berge sans pouvoir couper la rivière.
  if(allowed(pos.x+dx,pos.z))pos.x+=dx
  if(allowed(pos.x,pos.z+dz))pos.z+=dz
  for(const ob of room?room.obstacles:collisions){
   const x=pos.x-ob.x,z=pos.z-ob.z,r=Math.hypot(x,z)
   if(r>0&&r<ob.r){pos.x=ob.x+x*ob.r/r;pos.z=ob.z+z*ob.r/r}
  }
  if(!allowed(pos.x,pos.z)){pos.x=oldX;pos.z=oldZ}
  if(len>.03||destination){
   const delta=Math.atan2(dx,dz)-heading
   heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*15)
  }
  const distance=Math.hypot(pos.x-oldX,pos.z-oldZ)
  if(destination&&distance<step*.05)cancelWalk()
  phase+=distance*7 // Le modèle de repli conserve sa cadence en radians.
  vy-=15*dt;jump=Math.max(0,jump+vy*dt)
  if(!jump)vy=0
  cycle=advanceCycle(cycle,distance,sprint,jump?dt:0)
  const level=room?0:floor(pos.x,pos.z)
  pos.y=level+.012+jump
  if(!room)lighting(pos.x,level,pos.z)
  hero.position.copy(pos)
  hero.rotation.y=heading
  traveler.pose({walk:Math.min(1,distance/Math.max(.001,dt*2)),phase,cycle,breath,jump,water,time,
   running:sprint,reduced:reduce.matches,carrying:quest==='market'||quest==='news'})
  if(room){
   const x=clamp(pos.x*.84+1.5,-9.6,9.6)
   camera.position.set(x,3.98,pos.z+5.9)
   camera.lookAt(x*.88,1.05,pos.z-1.6)
   room.people.clearSight(pos,camera.position)
   $('enter').hidden=!room.people.occupied&&!['Home','School'].includes(sites[near].model)
   const label=sites[near].model==='Shop'?'Parler au vendeur':enterLabel(near)
   if($('enter').textContent!==label)$('enter').textContent=label
   renderer.render(room.scene,camera)
   return
  }
  // Raccourcir la perche avant un mur, en gardant la cible au centre.
  // Donner du recul devant les façades, sans allonger la caméra sur les chemins.
  arrivalAngle=reduce.matches?0:Math.min(0,arrivalAngle+.095*distance)
  const viewAngle=yaw+arrivalAngle
  const c=Math.cos(viewAngle),s=Math.sin(viewAngle)
  let approach=0,clock=0
  for(const site of sites){
   if(!roomTitles[site.model])continue
   const d=Math.hypot(pos.x-site.door[0],pos.z-site.door[1])
   const facing=Math.max(0,Math.cos(yaw-site.yaw))
   const weight=facing*(1-T.MathUtils.smoothstep(d,2,12))
   approach=Math.max(approach,weight)
   if(site.model==='School')clock=weight
  }
  const length=3.45+3.6*approach+1.75*clock
  const ideal=length*Math.cos(pitch)
  let limit=ideal
  for(const ob of obstacles){
   const x=ob.x-pos.x,z=ob.z-pos.z,along=x*s+z*c,across=x*c-z*s
   if(along>0&&Math.abs(across)<ob.r)
    limit=Math.min(limit,Math.max(.1,along-Math.sqrt(ob.r**2-across**2)))
  }
  // S'arrêter avant le mur, puis reprendre progressivement la distance de suivi.
  if(reach===null||limit<=reach||reduce.matches)reach=limit
  else reach+=(limit-reach)*(1-Math.exp(-dt*9))
  const clear=reach/ideal
  const high=level+1.48+jump*.35+length*Math.sin(pitch)+(ideal-reach)*.42
  camera.position.set(pos.x+s*reach,high,pos.z+c*reach)
  clearSight(pos,camera.position)
  actors.clearSight(pos,camera.position)
  maker.clearSight(pos,camera.position)
  camera.lookAt(pos.x-s*.4,level+1.05+(.47+.51*approach+.96*clock)*clear+.35*jump,pos.z-c*.4)
  shadow.visible=true
  shadow.place(pos.x,pos.z)
  const spot=beside(pos,c,s,collisions)
  if(spot&&!page){
   const {x,z,side}=spot
   const feet=deer.root.position
   const stride=Math.hypot(feet.x-x,feet.z-z)
   trot+=Math.min(.4,stride)*5.24
   deer.root.visible=hoofShadow.visible=true
   feet.set(x,floor(x,z)+.012,z)
   hoofShadow.place(x,z)
   deer.root.rotation.y=heading+side*.36
   deer.pose(time,reduce.matches,Math.min(1,stride/Math.max(.001,dt*2)),trot,side)
  }
  near=sites.findIndex(site=>atDoor(pos,site))
  update(pos,viewAngle,near)
  market.greet(camera,pos,time,reduce.matches)
  const title=near<0?null:roomTitles[sites[near].model]
  $('door').hidden=!title
  $('enter').hidden=near<0||!!title&&!sites[near].scene
  if(title){
   const label=sites[near].scene?'Entrer':'Entrer · '+title
   if($('door').textContent!==label)$('door').textContent=label
  }
  if(near>=0){
   const label=enterLabel(near)
   if($('enter').textContent!==label)$('enter').textContent=label
  }
  renderer.render(scene,camera)
 }
 renderer.setAnimationLoop(frame)
 return travel
}
