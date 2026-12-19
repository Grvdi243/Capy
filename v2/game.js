import * as T from 'three'
import {createTraveler} from './traveler.js'
import {createActors,indoorActors} from './actors.js'
import {buildInterior,entranceZ,insideRoom} from './interiors.js'
import {stageObstacles} from './conversations.js'
import {buildWorld} from './world.js'
import {sites, spawn, floor, walkable} from './valley.js'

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

export async function startVillage({enter,paused,update,listening,preview,enterLabel,questStage,hasChair}){
 const canvas=$('view')
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.05,155)
 scene.background=new T.Color(0xffedc4)
 scene.fog=new T.FogExp2(0xfff0cc,.021)
 scene.add(new T.HemisphereLight(0xfff6df,0xe3c8ac,1.73))
 const sun=new T.DirectionalLight(0xfff2d5,2.1)
 sun.position.set(-16,26,12)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:68})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.bias=-.0004
 sun.shadow.normalBias=.035
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xffefd7,1.5)
 fill.position.set(6,4,5)
 scene.add(fill)
 const {obstacles,ground,animate,clearSight}=await buildWorld(scene)
 const actors=createActors(scene)
 const collisions=obstacles.concat(stageObstacles)
 const traveler=createTraveler()
 const hero=traveler.root
 scene.add(hero)
 const outside=new T.Vector3(spawn.x,floor(spawn.x,spawn.z),spawn.z)
 let pos=outside,room=null,returnHeading
 const rooms=new Map()
 let yaw=spawn.yaw,pitch=.23,phase=0,jump=0,vy=0,running=false,near=-1
 let destination=null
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
 function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 resize()
 window.addEventListener('resize',resize)
 const keys=new Set(),stick=$('stick'),knob=stick.firstElementChild
 let sx=0,sz=0
 function reset(){
  cancelWalk()
  keys.clear();sx=sz=0
  knob.style.transform=''
 }
 function hop(){if(!jump&&!vy)vy=5.6}
 function run(){running=!running;$('run').classList.toggle('active',running)}
 $('run').onclick=run
 $('jump').onclick=hop
 function openDoor(){
  if(near<0||room||!roomTitles[sites[near].model])return
  const site=sites[near]
  if(!rooms.has(site)){
   const interior=buildInterior(site.model)
   interior.people=indoorActors(interior,site)
   rooms.set(site,interior)
  }
  reset()
  jump=vy=0
  room=rooms.get(site)
  if(site.model==='Home'&&hasChair())room.deliverChair()
  returnHeading=heading
  heading=Math.PI
  pos=new T.Vector3(0,0,entranceZ)
  room.scene.add(hero,marker)
  $('roomName').textContent=roomTitles[site.model]
  $('world').classList.add('indoor')
  $('exit').focus({preventScroll:true})
 }
 function exitRoom(){
  if(!room)return
  reset()
  jump=vy=0
  scene.add(hero,marker)
  pos=outside
  heading=returnHeading
  room=null
  $('world').classList.remove('indoor')
  $('door').focus({preventScroll:true})
 }
 function interact(who){
  if(near<0)return
  reset()
  if(!room&&!sites[near].scene&&roomTitles[sites[near].model])return openDoor()
  if(!room||room.people.occupied)enter(near,true,who,!!room)
 }
 $('door').onclick=openDoor
 $('exit').onclick=exitRoom
 $('enter').onclick=()=>interact()
 function travel(index){
  const dest=sites[index]
  const [x,z]=dest.door
  pos.set(x,floor(x,z)+.012,z)
  yaw=dest.yaw;pitch=.25;heading=Math.PI+yaw
  jump=vy=0;reset()
 }
 window.addEventListener('blur',reset)
 window.addEventListener('keydown',e=>{
  if(paused()||preview().open||listening()||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='KeyM'&&!room)$('plan').click()
  if(e.code==='KeyF'&&!room)openDoor()
  if(e.code==='Space'){e.preventDefault();hop()}
  if(e.code==='KeyR')run()
  if(e.code==='KeyE')$('enter').click()
  keys.add(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 function drag(element,move,release){
  let active=null,x,y
  element.onpointerdown=e=>{
   if(active!==null)return
   active=e.pointerId
   element.setPointerCapture(active)
   x=e.clientX;y=e.clientY
   move(e,0,0)
  }
  element.onpointermove=e=>{
   if(active!==e.pointerId||listening()||paused())return
   move(e,e.clientX-x,e.clientY-y)
   x=e.clientX;y=e.clientY
  }
  element.onlostpointercapture=e=>{
   if(active===e.pointerId){active=null;release?.()}
  }
 }
 drag(stick,e=>{
  const r=stick.getBoundingClientRect(),radius=r.width*.33
  const dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2
  const scale=Math.max(radius,Math.hypot(dx,dz))
  sx=dx/scale;sz=dz/scale
  knob.style.transform='translate('+sx*radius+'px,'+sz*radius+'px)'
 },reset)
 let start
 function allowed(x,z){
  return room?insideRoom(x,z):walkable(x,z)
 }
 canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId}})
 canvas.addEventListener('pointerup',e=>{
  if(listening()||paused()||start?.id!==e.pointerId||Math.hypot(start.x-e.clientX,start.y-e.clientY)>5)return
  ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
  const who=(room?room.people:actors).pick(ray)
  if(who&&near>=0){interact(who);return}
  const hit=ray.intersectObject(room?room.ground:ground,false)[0]?.point
  if(!hit||!allowed(hit.x,hit.z))return
  destination=hit
  marker.position.set(hit.x,room ? .06 : floor(hit.x,hit.z)+.08,hit.z)
  marker.visible=true
 })
 drag(canvas,(_,dx,dy)=>{
  if(room)return
  yaw+=dx*.006
  pitch=clamp(pitch-dy*.004,.08,.92)
 })
 const help=$('help')
 help.textContent=matchMedia('(pointer:coarse)').matches?'Pouce gauche pour marcher · Glisse à droite pour regarder':'ZQSD / WASD ou flèches · Glisse pour regarder · R pour courir · Espace pour sauter'
 const pressed=(...codes)=>Number(codes.some(c=>keys.has(c)))
 let last=performance.now(),time=0
 let framed=null,frameAspect,look=-1
 function lighting(x,y,z){
  const px=Math.round(x),pz=Math.round(z)
  sun.target.position.set(px,y,pz)
  sun.position.set(px-16,y+26,pz+12)
 }
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(paused()||$('rotate').offsetWidth){reset();return}
  time+=dt
  if(!room&&!reduce.matches)animate(time)
  const selection=preview()
  if(look!==selection.look){
   look=selection.look
   traveler.select(look)
  }
  const breath=reduce.matches?0:Math.sin(time*3)*.016
  fill.visible=selection.open
  if(selection.open){
   reset()
   const {x,z}=spawn,y=floor(x,z)
   hero.visible=true
   hero.position.set(x,y+.012,z)
   hero.rotation.y=Math.PI/2-.68
   traveler.pose({walk:0,phase:0,breath,jump:0})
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
  const quest=questStage()
  if(room)room.people.update(time,reduce.matches,conversation,quest)
  else actors.update(pos,time,reduce.matches,conversation,quest)
  if(conversation){
   if(room){
    room.people.frame(camera,conversation)
   }else if(framed!==conversation || camera.aspect!==frameAspect){
    reset()
    actors.frame(camera,conversation.buttons)
    clearSight(pos,camera.position)
    framed=conversation
    frameAspect=camera.aspect
   }
   renderer.render(room?room.scene:scene,camera)
   return
  }
  framed=null
  help.hidden=time>6||Math.abs(sx)+Math.abs(sz)>.03||keys.size>0
  const side=sx+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
  const forward=-sz+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
  const len=Math.hypot(side,forward),speed=(running||pressed('ShiftLeft','ShiftRight')?6.6:3.6)
  const c=room?1:Math.cos(yaw),s=room?0:Math.sin(yaw)
  const step=dt*speed/Math.max(1,len)
  let dx=(side*c-forward*s)*step,dz=(-forward*c-side*s)*step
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
  phase+=distance*7
  vy-=15*dt;jump=Math.max(0,jump+vy*dt)
  if(!jump)vy=0
  const level=room?0:floor(pos.x,pos.z)
  pos.y=level+.012+jump
  if(!room)lighting(pos.x,level,pos.z)
  hero.position.copy(pos)
  hero.rotation.y=heading
  traveler.pose({walk:Math.min(1,distance/Math.max(.001,dt*2)),phase,breath,jump,carrying:quest==='market'||quest==='news'})
  if(room){
   const x=clamp(pos.x*.84+1.5,-9.6,9.6)
   camera.position.set(x,3.98,pos.z+5.9)
   camera.lookAt(x*.88,1.05,pos.z-1.6)
   $('enter').hidden=!room.people.occupied
   const label=sites[near].model==='Shop'?'Parler au vendeur':enterLabel(near)
   if($('enter').textContent!==label)$('enter').textContent=label
   renderer.render(room.scene,camera)
   return
  }
  // Raccourcir la perche avant un mur, en gardant la cible au centre.
  // Donner du recul devant les façades, sans allonger la caméra sur les chemins.
  let approach=0,clock=0
  for(const site of sites){
   if(!roomTitles[site.model])continue
   const d=Math.hypot(pos.x-site.door[0],pos.z-site.door[1])
   const weight=1-T.MathUtils.smoothstep(d,2,12)
   approach=Math.max(approach,weight)
   if(site.model==='School')clock=weight*Math.max(0,Math.cos(yaw-site.yaw))
  }
  const length=5.2+3.6*approach
  let boom=length
  for(const ob of obstacles){
   const x=ob.x-pos.x,z=ob.z-pos.z,along=x*s+z*c,across=x*c-z*s
   if(along>0&&Math.abs(across)<ob.r)
    boom=Math.min(boom,Math.max(.1,along-Math.sqrt(ob.r**2-across**2)))
  }
  const clear=boom/length
  const reach=boom*Math.cos(pitch)
  const high=level+1.48+jump*.35+length*Math.sin(pitch)+(length-boom)*.32
  camera.position.set(pos.x+s*reach,high,pos.z+c*reach)
  clearSight(pos,camera.position)
  camera.lookAt(pos.x-s*.4,level+(1.38+1.15*approach+.46*clock)*clear+.35*jump,pos.z-c*.4)
  near=sites.findIndex(({door:[x,z]})=>Math.hypot(x-pos.x,z-pos.z)<2.5)
  update(pos,yaw,near)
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
