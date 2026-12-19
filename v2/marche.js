import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {floor} from './valley.js'

// L'étal est tourné vers l'entrée du pont, avec sa charrette côté rivière.
export async function installMarket(scene){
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
 return {stalls,light(t){
  material.opacity=.66+.08*Math.sin(3*t)+.04*Math.sin(7*t)
  host.scale.y=1+.006*Math.sin(t*2.7)
 }}
}
