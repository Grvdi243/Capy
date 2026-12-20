import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {floor} from './valley.js'
import {grain} from './pigments.js'

function grainDuBois(mesh,wood){
 const geo=mesh.geometry
 const {position:p,normal:n}=geo.attributes
 const uv=new Float32Array(2*p.count)
 for(let i=0;i<p.count;i++){
  const top=Math.abs(n.getY(i))>.65
  uv[2*i]=(Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i))*.68
  uv[2*i+1]=(top?p.getZ(i):p.getY(i))*1.26
 }
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 mesh.material=wood
}

// L'étal est tourné vers l'entrée du pont, avec sa charrette côté rivière.
export async function installMarket(scene,bubble){
 const model=await new GLTFLoader().loadAsync(new URL('./marche.glb',import.meta.url).href)
 const paint=new T.MeshLambertMaterial({vertexColors:true})
 function place(name,x,z,yaw){
  const mesh=model.scene.getObjectByName(name)
  mesh.material=paint
  mesh.castShadow=mesh.receiveShadow=true
  mesh.position.set(x,floor(x,z),z)
  mesh.rotation.y=yaw
  scene.add(mesh)
  return mesh
 }
 const stand=place('Marche',-.6,28,-2.56)
 const host=place('Maraicher',-1.72,26.44,-1.96)
 const fence=place('Cloture',-2.65,20.54,-.22)
 const wood=new T.MeshLambertMaterial({vertexColors:true,map:grain()})
 grainDuBois(stand,wood)
 grainDuBois(fence,wood)
 const apple=place('Pommier',1.22,29.24,0)
 const stalls=[[-2.5,.7],[-1.2,.82],[0,.88],[1.22,.84],[1.94,.52]].map(([u,r])=>{
  const {x,z}=stand.localToWorld(new T.Vector3(u,0,.25))
  return {x,z,r}
 })
 stalls.push({x:apple.position.x,z:apple.position.z,r:.58})
 stalls.push({x:host.position.x,z:host.position.z,r:.69})
 for(let i=-4;i<=4;i++){
  const {x,z}=fence.localToWorld(new T.Vector3(i*.49,0,0))
  stalls.push({x,z,r:.45})
 }

 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d')
 const halo=ctx.createRadialGradient(32,32,1,32,32,32)
 halo.addColorStop(0,'#fff6b8')
 halo.addColorStop(.24,'#ffb239ab')
 halo.addColorStop(1,'#ff942000')
 ctx.fillStyle=halo
 ctx.fillRect(0,0,64,64)
 const material=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),blending:T.AdditiveBlending,depthWrite:false,opacity:.65})
 for(const side of [-1,1]){
  const glow=new T.Sprite(material)
  glow.position.set(side*1.08,1.81,.89)
  glow.scale.setScalar(.94)
  stand.add(glow)
 }
 if(!bubble)return
 const message=bubble.querySelector('span')
 const screen=new T.Vector3()
 let start=-Infinity,lastTime=0
 bubble.onclick=()=>{
  start=lastTime
  message.textContent='¡Hola!'
 }
 function greet(camera,pos,time,reduced){
  lastTime=time
  const elapsed=time-start
  if(elapsed>2.6&&message.textContent)message.textContent=''
  const {x,y,z}=host.position
  host.rotation.x=reduced||elapsed>.75?0:.11*Math.sin(elapsed*Math.PI/.75)
  // Ne pas faire traverser l'auvent à la bulle lorsque l'on passe derrière l'étal.
  const distant=Math.hypot(pos.x-x,pos.z-z)>6.5
  if(distant||camera.position.z>z+.3||camera.position.x>x+1.5){
   bubble.hidden=true
   return
  }
  camera.updateMatrixWorld()
  screen.set(x,y+1.81,z).project(camera)
  const compass=Math.abs(screen.x)<.28&&screen.y>.34
  bubble.hidden=compass||Math.abs(screen.z)>1||Math.abs(screen.x)>.84||screen.y>.55||screen.y<-.34
  if(!bubble.hidden){
   bubble.style.left=(50+50*screen.x)+'%'
   bubble.style.top=(50-50*screen.y)+'%'
  }
 }
 return {stalls,greet,light(t){
  material.opacity=.66+.08*Math.sin(3*t)+.04*Math.sin(7*t)
  host.scale.y=1+.006*Math.sin(t*2.7)
 }}
}
