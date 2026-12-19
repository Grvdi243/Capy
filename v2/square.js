import * as T from 'three'
import {anchors, benches, pillars} from './valley.js'

// Une seule surface peinte pour le dallage, sans ajouter un maillage par carreau.
function mosaic() {
  const tile=document.createElement('canvas')
  tile.width=1152
  tile.height=1008
  const ctx=tile.getContext('2d')
  ctx.scale(72,72)
  const outline=new Path2D('M0 4 L3 0.6 L10.8 0.6 L16 10.4 L13.8 13.7 L1.7 13.7 L0 12 Z')
  ctx.clip(outline)
  ctx.fillStyle='#b2835b'
  ctx.fillRect(0,0,16,14)
  const stone=['#f5d2a3','#eabe8f','#f3cc96','#efc49a','#f7ddb4']
  for(let row=0;row<28;row++)for(let col=-1;col<20;col++){
    ctx.fillStyle=stone[(row*7+col*13+row*col+40)%stone.length]
    ctx.fillRect(.8*col+.4*(row%2),row*.5,.78,.48)
  }
  for(const [color,width] of [['#824a39',1.25],['#fbe4b7',1.10],['#1b756e',.9],['#fbe4b7',.38],['#af5236',.21]]){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke(outline)
  }
  // Motif oblique de trois losanges et de leurs rubans en terre cuite.
  for(const [x,y,size,angle,paint] of [[6.5,6.6,2.1,-.38,'#b84930'],[10.5,8,1.3,.32,'#26756f'],[4.4,10.6,.95,-.65,'#d89432']]){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.scale(size,size)
    const shape=new Path2D('M0 -1.32 L1 0 L0 1.32 L-1 0 Z')
    ctx.lineWidth=.11
    ctx.strokeStyle='#7d4230'
    ctx.stroke(shape)
    ctx.fillStyle=paint
    ctx.fill(shape)
    ctx.fillStyle='#fff2ca'
    ctx.fill(new Path2D('M0 0 L0 -1.32 L1 0 Z M0 0 L0 1.32 L-1 0 Z'))
    ctx.strokeStyle='#1f665d'
    ctx.lineWidth=.06
    ctx.stroke(new Path2D('M0 1.32 Q.65 1.54 0 1.88 T0 2.45'))
    ctx.fillStyle='#e49e36'
    ctx.scale(.3,.3)
    ctx.fill(shape)
    ctx.restore()
  }
  ctx.fillStyle='#74351d44'
  for(let i=0;i<80;i++){
    ctx.fillRect(i*.2,0,.009,14)
    ctx.fillRect(0,i*.2,16,.009)
  }
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  const paving=new T.Mesh(new T.PlaneGeometry(16,14),new T.MeshLambertMaterial({map,alphaTest:.5}))
  paving.rotation.x=-Math.PI/2
  paving.position.set(-12.5,.025,6)
  paving.receiveShadow=true
  return paving
}

// Les deux pans de la voile se rejoignent sur une arête, avec une queue nouée en ruban.
function kite(anchor, index) {
  const [dx,h,dz,yaw,paint]=[
    [7.6,4.7,-6,-.84,0xe95435],
    [10,5.95,-4.1,-1.15,0x13817f],
    [10.6,4.9,-4.9,-1.46,0xf5aa27]
  ][index]
  const root=new T.Group()
  root.position.set(anchor.x,1.42,anchor.z)
  const sail=new T.Group()
  sail.position.set(dx,h-1.42,dz)
  sail.rotation.y=yaw
  root.add(sail)
  const faces=[],colors=[],edges=[]
  function triangle(a,b,c,hex){
    faces.push(...a,...b,...c)
    const color=new T.Color(hex)
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b)
    edges.push(...a,...b,...b,...c)
  }
  const corners=[[0,1.22,0],[1,.15,-.27],[0,-1.4,0],[-1,.15,-.27]]
  for(let i=0;i<4;i++){
    const [x,y,z]=corners[i]
    triangle([x,y,z],corners[(i+1)%4],[0,.15,.12],i%2?paint:0xffe6aa)
  }
  let tip=corners[2]
  for(let i=1;i<=9;i++){
    const next=[.13*i+.15*Math.sin(i),-1.4-i*.19,-i*.08]
    edges.push(...tip,...next)
    tip=next
    if(i%3!==1)continue
    for(const s of [-1,1]){
      const [x,y,z]=tip
      triangle(tip,[x+s*.21,y+.11,z],[x+s*.19,y-.11,z],paint)
    }
  }
  const fabric=new T.BufferGeometry()
  fabric.setAttribute('position',new T.Float32BufferAttribute(faces,3))
  fabric.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  sail.add(new T.Mesh(fabric,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  const ink=new T.LineBasicMaterial({color:0x56352c})
  const lines=new T.BufferGeometry()
  lines.setAttribute('position',new T.Float32BufferAttribute(edges,3))
  sail.add(new T.LineSegments(lines,ink))
  const thread=new T.BufferGeometry().setFromPoints([new T.Vector3(),sail.position])
  root.add(new T.Line(thread,new T.LineBasicMaterial({color:0x774e37,transparent:true,opacity:.65})))
  return {
    root,
    fly(t){
      const gust=Math.sin(.83*t+index*2)
      root.rotation.y=.045*gust
      root.rotation.z=.022*Math.sin(t*1.25+index)
      sail.rotation.z=.21*gust-.14
    }
  }
}

export function buildSquare(scene,{frame,block,add,leaf,round}){
  scene.add(mosaic())
  const wood=0x77412c,trim=0x28645b,cream=0xffdb8a
  for(const {x,z,yaw} of benches){
    frame(x,z,yaw)
    for(const side of [-1,1]){
      block(side*.92,.29,0,.16,.58,.72,wood)
      block(side*.92,.92,-.27,.12,1.07,.14,wood)
    }
    for(let j=0;j<3;j++){
      block(0,.63,j*.24-.24,2.7,.1,.21,trim,0,true)
      block(0,.87+j*.23,-.27,2.7,.195,.095,j===1?cream:trim,0,true)
    }
  }
  for(const {x,z} of pillars){
    frame(x,z,0)
    block(0,1.88,0,.21,3.8,.21,wood,0,true)
    block(0,.3,0,.38,.6,.38,trim,0,true)
    block(0,3.47,0,.4,.19,.4,cream,0,true)
    if(x===-18){
      block(-1,3.76,0,2.94,.26,.23,wood,0,true)
      for(const s of [-1,1])block(-1+s*.75,3.31,0,.17,.96,.16,wood,-s*.7)
    }
  }
  frame(-19,7,0)
  for(const s of [-1,1])block(s,3.9,0,.25,.24,9.21,wood,0,true)
  for(let j=-9;j<=9;j++){
    const z=j*.5
    block(0,4.12,z,3.27,.19,.15,trim,0,true)
    for(const side of [-1,1]){
      add(leaf,side*1.29,4.18+.1*Math.sin(j),z,.96,.67,1.03,j%2?0x519059:0x88af50)
      for(let k=0;k<3;k++){
        add(leaf,side*1.52,4.01-k*.2+.18*Math.cos(4*j),z,.41-k*.09,.36,.33,j%3?0xcb5170:0xf38f73)
      }
    }
  }
  for(const z of [-3,-1,1,3]){
    block(1.34,3.42,z,.045,1.22,.045,wood)
    add(round,1.34,2.82,z,.43,.58,.43,cream,0,true)
    for(const y of [2.51,3.12])add(round,1.34,y,z,.38,.07,.38,wood)
  }
  const kites=anchors.map(kite)
  for(const [i,{x,z}] of anchors.entries()){
    frame(x,z,0)
    block(0,.7,0,.18,1.48,.18,trim,0,true)
    add(round,0,1.47,0,.32,.13,.32,wood)
    add(round,0,.32,0,.83,.62,.83,0xc96a40,0,true)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      add(leaf,.31*Math.cos(a),.68,.31*Math.sin(a),.4,.46,.39,0x62974e)
      add(leaf,.36*Math.cos(a),.9+.08*Math.sin(3*a),.36*Math.sin(a),.23,.22,.21,j%2?cream:0xe25641)
    }
    scene.add(kites[i].root)
  }
  return time=>{ for(const k of kites)k.fly(time) }
}
