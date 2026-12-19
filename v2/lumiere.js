import * as T from 'three'
import {palette} from './palette.js'
import {terrain,river} from './valley.js'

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

export function afternoon(scene,renderer){
 scene.background=paint(2,256,ctx=>{
  const sky=ctx.createLinearGradient(0,0,0,117)
  sky.addColorStop(0,'#a8d1d1')
  sky.addColorStop(.52,'#ffe9c2')
  sky.addColorStop(1,'#ffefcc')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,2,256)
 })
 scene.fog=new T.FogExp2(palette.cream,.019)
 scene.add(new T.HemisphereLight(0xfff5e1,0xeca886,1.52))
 const sun=new T.DirectionalLight(0xffe6bc,2.38)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:80})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.bias=-.00035
 sun.shadow.normalBias=.027
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xfff0df,1.08)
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
