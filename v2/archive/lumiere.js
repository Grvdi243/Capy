import * as T from 'three'
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js'
import rig from './eclairage.json' with {type:'json'}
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

// Le ciel, les directions et les énergies proviennent de tools/lumiere.py.
// Les couleurs des lampes sont déjà en linéaire à la sortie de Blender.
function sources(scene,profile,distance,extent,resolution,bias,normalBias){
 const lamps={}
 for(const [role,{direction,couleur,energie,ombre}] of Object.entries(rig[profile])){
  const light=new T.DirectionalLight(new T.Color(...couleur),energie)
  light.position.fromArray(direction).multiplyScalar(distance)
  if(ombre){
   light.castShadow=true
   const shadow=light.shadow
   Object.assign(shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:.1,far:2*distance+extent})
   shadow.camera.updateProjectionMatrix()
   shadow.mapSize.set(resolution,resolution)
   shadow.normalBias=normalBias
   shadow.bias=bias
   scene.add(light.target)
  }
  scene.add(light)
  lamps[role]=light
 }
 // Les matériaux Lambert ne lisent pas le panorama. La composante diffuse
 // est intégrée dans Blender, le reste vient du HDR sur les matières PBR.
 const ambient=new T.HemisphereLight(new T.Color(...rig.ciel),new T.Color(...rig.sol),1-rig.reflets)
 scene.add(ambient)
 return lamps
}

async function film(scene,renderer,exterior){
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=rig.exposition
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const base=import.meta.env?.DEV?'/Capy/v2/public/':'/Capy/v2/'
 try{
  const hdr=await new RGBELoader().loadAsync(base+'lumiere/vallee.hdr')
  hdr.mapping=T.EquirectangularReflectionMapping
  scene.environment=hdr
  scene.environmentIntensity=rig.reflets
  if(exterior){
   scene.background=hdr
   scene.backgroundIntensity=rig.horizon
  }
 }catch(error){
  console.warn('Panorama indisponible, lumière diffuse seule',error)
  if(exterior)scene.background=scene.fog.color
  scene.environmentIntensity=0
 }
}

export async function studioLight(scene,renderer){
 await film(scene,renderer,false)
 sources(scene,'studio',10,3.6,512,-.0003,.014)
 const floor=new T.Mesh(new T.PlaneGeometry(10,8).rotateX(-Math.PI/2),
  new T.ShadowMaterial({opacity:.11,color:0x653d27,depthWrite:false}))
 floor.receiveShadow=true
 scene.add(floor)
}

export function indoorLight(scene,model){
 sources(scene,model==='Cafe'?'cafe':'interieur',21,15,1024,-.0003,.018)
}

export async function afternoon(scene,renderer,atlas=false){
 scene.fog=new T.FogExp2(new T.Color(...rig.brume),rig.densite)
 await film(scene,renderer,true)
 const {soleil,portrait}=sources(scene,'vallee',atlas?145:37,atlas?112:22,atlas?4096:1536,-.00035,.027)
 portrait.visible=false
 const offset=soleil.position.clone()
 function lighting(x,y,z){
  soleil.target.position.set(Math.round(x),y,Math.round(z))
  soleil.position.copy(soleil.target.position).add(offset)
 }
 return {lighting,fill:portrait}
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
