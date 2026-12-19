import * as T from 'three'
import {placeModel, animalPath} from '../js/models3d.js'
import {rigAnimal} from '../js/rig.js'
import {createActors} from './actors.js'
import {dialogue,stageObstacles} from './conversations.js'
import {buildWorld} from './world.js'
import {sites, spawn, floor, walkable} from './valley.js'

const $=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
const reduce=matchMedia('(prefers-reduced-motion: reduce)')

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

export async function startVillage({enter,paused,update,listening}){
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
 const [{obstacles,ground,animate,clearSight},pet]=await Promise.all([
  buildWorld(scene),
  placeModel(animalPath('capybara'),{height:1.24})
 ])
 const actors=createActors(scene)
 const collisions=obstacles.concat(stageObstacles)
 const rig=rigAnimal(pet,'capybara')
 pet.traverse(o=>{if(o.isMesh)o.castShadow=true})
 scene.add(pet)
 const pos=pet.position
 pos.set(spawn.x,.055,spawn.z)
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
 pet.rotation.y=Math.PI+yaw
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
 $('enter').onclick=()=>{if(near>=0){reset();enter(near)}}
 function travel(index){
  const dest=sites[index]
  const [x,z]=dest.door
  pos.set(x,floor(x,z)+.055,z)
  yaw=dest.yaw;pitch=.25;pet.rotation.y=Math.PI+yaw
  jump=vy=0;reset()
 }
 window.addEventListener('blur',reset)
 window.addEventListener('keydown',e=>{
  if(paused()||listening()||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='KeyM')$('plan').click()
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
 canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId}})
 canvas.addEventListener('pointerup',e=>{
  if(listening()||paused()||start?.id!==e.pointerId||Math.hypot(start.x-e.clientX,start.y-e.clientY)>5)return
  ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
  const hit=ray.intersectObject(ground,false)[0]?.point
  if(!hit||!walkable(hit.x,hit.z))return
  destination=hit
  marker.position.set(hit.x,floor(hit.x,hit.z)+.08,hit.z)
  marker.visible=true
 })
 drag(canvas,(_,dx,dy)=>{
  yaw+=dx*.006
  pitch=clamp(pitch-dy*.004,.08,.92)
 })
 const help=$('help')
 help.textContent=matchMedia('(pointer:coarse)').matches?'Pouce gauche pour marcher · Glisse à droite pour regarder':'ZQSD / WASD ou flèches · Glisse pour regarder · R pour courir · Espace pour sauter'
 const pressed=(...codes)=>Number(codes.some(c=>keys.has(c)))
 let last=performance.now(),time=0
 let framed=null,frameAspect
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(paused()||$('rotate').offsetWidth){reset();return}
  time+=dt
  if(!reduce.matches)animate(time)
  const conversation=listening()
  pet.visible=!conversation
  actors.update(pos,time,reduce.matches,conversation)
  if(conversation){
   if(framed!==conversation || camera.aspect!==frameAspect){
    reset()
    actors.frame(camera,conversation.buttons)
    clearSight(pos,camera.position)
    framed=conversation
    frameAspect=camera.aspect
   }
   renderer.render(scene,camera)
   return
  }
  framed=null
  help.hidden=time>6||Math.abs(sx)+Math.abs(sz)>.03||keys.size>0
  const side=sx+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
  const forward=-sz+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
  const len=Math.hypot(side,forward),speed=(running||pressed('ShiftLeft','ShiftRight')?6.6:3.6)
  const c=Math.cos(yaw),s=Math.sin(yaw)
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
  if(walkable(pos.x+dx,pos.z))pos.x+=dx
  if(walkable(pos.x,pos.z+dz))pos.z+=dz
  for(const ob of collisions){
   const x=pos.x-ob.x,z=pos.z-ob.z,r=Math.hypot(x,z)
   if(r>0&&r<ob.r){pos.x=ob.x+x*ob.r/r;pos.z=ob.z+z*ob.r/r}
  }
  if(!walkable(pos.x,pos.z)){pos.x=oldX;pos.z=oldZ}
  if(len>.03||destination){
   const delta=Math.atan2(dx,dz)-pet.rotation.y
   pet.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*15)
  }
  const distance=Math.hypot(pos.x-oldX,pos.z-oldZ)
  if(destination&&distance<step*.05)cancelWalk()
  phase+=distance*12
  vy-=15*dt;jump=Math.max(0,jump+vy*dt)
  if(!jump)vy=0
  const level=floor(pos.x,pos.z)
  pos.y=level+.055+jump
  const sxLight=Math.round(pos.x),szLight=Math.round(pos.z)
  sun.target.position.set(sxLight,level,szLight)
  sun.position.set(sxLight-16,level+26,szLight+12)
  rig.pose({walk:jump ? .18 : Math.min(1,distance/Math.max(.001,dt*2)),phase,breath:reduce.matches?0:Math.sin(time*3)*.016})
  // Raccourcir la perche avant un mur, en gardant la cible au centre.
  let boom=5.2
  for(const ob of obstacles){
   const x=ob.x-pos.x,z=ob.z-pos.z,along=x*s+z*c,across=x*c-z*s
   if(along>0&&Math.abs(across)<ob.r)
    boom=Math.min(boom,Math.max(.1,along-Math.sqrt(ob.r**2-across**2)))
  }
  const clear=boom/5.2
  const reach=boom*Math.cos(pitch)
  const high=level+1.48+jump*.35+5.2*Math.sin(pitch)+(5.2-boom)*.32
  camera.position.set(pos.x+s*reach,high,pos.z+c*reach)
  clearSight(pos,camera.position)
  camera.lookAt(pos.x-s*.4,level+1.38*clear+.35*jump,pos.z-c*.4)
  near=sites.findIndex(({door:[x,z]})=>Math.hypot(x-pos.x,z-pos.z)<2.5)
  update(pos,yaw,near)
  $('enter').hidden=near<0
  if(near>=0){
   const label=(dialogue(sites[near])?'Écouter · ':'')+sites[near].name
   if($('enter').textContent!==label)$('enter').textContent=label
  }
  renderer.render(scene,camera)
 }
 renderer.setAnimationLoop(frame)
 return travel
}
