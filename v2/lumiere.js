import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {terrain,river,floor,onBridge} from './valley.js'

function paint(width,height,draw){
 const canvas=document.createElement('canvas')
 canvas.width=width
 canvas.height=height
 const ctx=canvas.getContext('2d')
 draw(ctx)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}

// Panorama peint une seule fois. L’horizon reste fixe quand le joueur incline la caméra.
function horizon(){
 const width=1024,height=384
 const skyMap=paint(width,height,ctx=>{
  const sky=ctx.createLinearGradient(0,60,0,height/2)
  sky.addColorStop(0,'#8dcad4')
  sky.addColorStop(.52,'#d7e3ce')
  sky.addColorStop(.83,'#ffebc5')
  sky.addColorStop(1,'#fff0cc')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,width,height)
  // Nuages effilés et lueur au couchant, côté ouest.
  for(let i=0;i<34;i++){
   const x=(i*173)%width,y=122+Math.sin(i*42)*21
   for(const repeat of [-width,0,width]){
    if(x+repeat < -42 || x+repeat > width+42)continue
    ctx.save()
    ctx.translate(x+repeat,y)
    ctx.scale(30+12*Math.cos(i),3+2*Math.sin(i))
    const wisp=ctx.createRadialGradient(0,0,0,0,0,1)
    wisp.addColorStop(0,'#fffbeeac')
    wisp.addColorStop(1,'#fffbee00')
    ctx.fillStyle=wisp
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
   }
  }
  const glow=ctx.createRadialGradient(920,151,1,920,151,95)
  glow.addColorStop(0,'#fffbd9')
  glow.addColorStop(1,'#ffe09900')
  ctx.fillStyle=glow
  ctx.fillRect(825,56,190,190)
  // Fréquences entières pour raccorder les deux bords du panorama.
  for(const [k,top,color] of [[7,162,'#dfd5ba'],[9,170,'#c7c7a4'],[13,179,'#bac185']]){
   const hills=ctx.createLinearGradient(0,top-6,0,height/2)
   hills.addColorStop(0,color)
   hills.addColorStop(1,'#fff0cc')
   ctx.fillStyle=hills
   ctx.beginPath()
   ctx.moveTo(0,height/2)
   for(let x=0;x<=width;x++){
    const a=2*Math.PI*x/width
    ctx.lineTo(x,top+6*Math.sin(k*a)+3*Math.cos((2*k+1)*a)+1.2*Math.sin(37*a))
   }
   ctx.lineTo(width,height/2)
   ctx.fill()
  }
 })
 skyMap.mapping=T.EquirectangularReflectionMapping
 return skyMap
}

// L’ombre de contact reste au sol pendant un saut et épouse la pente des prés.
export function contactShade(scene,size=1){
 const map=paint(64,64,ctx=>{
  const shade=ctx.createRadialGradient(32,32,0,32,32,32)
  shade.addColorStop(0,'#42211aac')
  shade.addColorStop(.45,'#4c292053')
  shade.addColorStop(1,'#4c292000')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,64,64)
 })
 const patch=new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 patch.visible=false
 patch.place=(x,z)=>{
  patch.position.set(x,floor(x,z)+.024,z)
  if(onBridge(x,z))patch.rotation.set(0,0,0)
  else patch.rotation.set(
   Math.atan((terrain(x,z-.2)-terrain(x,z+.2))/.4),0,
   Math.atan((terrain(x+.2,z)-terrain(x-.2,z))/.4))
 }
 scene.add(patch)
 return patch
}

// Une seule préparation par contexte WebGL. Les pièces réutilisent la texture
// de la vallée et gardent leurs propres sources et leur propre ombre portée.
export function film(scene,renderer){
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.08
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const room=new RoomEnvironment()
 const generator=new T.PMREMGenerator(renderer)
 try{
  scene.environment=generator.fromScene(room,.04).texture
  scene.environmentIntensity=.35
 }finally{
  room.dispose()
  generator.dispose()
 }
}

export function studioLight(scene,renderer){
 film(scene,renderer)
 const key=new T.DirectionalLight(0xffe6c6,1.3)
 key.position.set(-2.4,8,4)
 key.castShadow=true
 Object.assign(key.shadow.camera,{left:-3.6,right:3.6,top:2.8,bottom:-2.8,near:.5,far:16})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(256,256)
 key.shadow.normalBias=.007
 key.shadow.bias=-.0003
 const rim=new T.DirectionalLight(0xffd69a,.8)
 rim.position.set(2,2,-4)
 const floor=new T.Mesh(new T.PlaneGeometry(10,8).rotateX(-Math.PI/2),
  new T.ShadowMaterial({opacity:.11,color:0x653d27,depthWrite:false}))
 floor.receiveShadow=true
 scene.add(key,rim,floor,new T.HemisphereLight(0xfff7e9,0xffd7b4,.65))
}

export function afternoon(scene,renderer){
 film(scene,renderer)
 scene.background=horizon()
 scene.fog=new T.FogExp2(0xfdeac6,.0145)
 // Les décors Lambert ont besoin de lumière diffuse même en présence du PMREM.
 scene.add(new T.HemisphereLight(0xfff9f5,0xe9c9b9,1.26))
 const rim=new T.DirectionalLight(0xffd29b,.8)
 rim.position.set(4,2,-5)
 scene.add(rim)
 const sun=new T.DirectionalLight(0xffe4b7,1.3)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:80})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.bias=-.00035
 sun.shadow.normalBias=.027
 scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xfff0df,.62)
 fill.position.set(6,4,5)
 scene.add(fill)
 return {sun,fill}
}

// Un seul lot de grains lumineux, sans post-traitement ni lumière supplémentaire.
export function fireflies(scene){
 const halo=paint(64,64,ctx=>{
  const g=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [p,c] of [[0,'#fffbd9'],[.11,'#ffed91'],[.18,'#ffdc7299'],[.4,'#ffdb5f40'],[1,'#ffd95700']])g.addColorStop(p,c)
  ctx.fillStyle=g
  ctx.fillRect(0,0,64,64)
 })
 const base=[]
 for(let i=0;i<94;i++){
  const z=i<58?(i*17%97)-48:23+Math.sin(i*12.3)*7
  const x=i<58?river(z)+(i%2?1:-1)*(3+i%9):-23+(i*19.7%48)
  base.push(x,Math.max(-.3,terrain(x,z))+.3+.85*Math.sin(i*3.71)**2,z)
 }
 const positions=new T.Float32BufferAttribute(base,3)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',positions)
 const motes=new T.Points(geometry,new T.PointsMaterial({map:halo,size:.48,transparent:true,opacity:.93,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(motes)
 return time=>{
  for(let i=0;i<positions.count;i++){
   const tick=time*.8+i
   positions.setXYZ(i,base[3*i]+.38*Math.cos(tick),base[3*i+1]+.23*Math.sin(tick*1.52),base[3*i+2]+.32*Math.sin(tick*.8))
  }
  positions.needsUpdate=true
 }
}
