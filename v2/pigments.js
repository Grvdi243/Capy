import * as T from 'three'

// Répartir les coups de pinceau indépendamment des plantations de la vallée.
function tile(size,draw){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d')
 let state=6151
 const random=()=>((state=state*16807%2147483647)/2147483647)
 ctx.fillStyle='#fff'
 ctx.fillRect(0,0,size,size)
 function dab(x,y,r,paint){
  const dx=x<r?size:x>size-r?-size:0
  const dy=y<r?size:y>size-r?-size:0
  paint(x,y)
  if(dx)paint(x+dx,y)
  if(dy)paint(x,y+dy)
  if(dx&&dy)paint(x+dx,y+dy)
 }
 draw(ctx,random,dab)
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

export function leafy(){
 const map=tile(256,(ctx,random,dab)=>{
  ctx.fillStyle='#b8bfaa'
  ctx.fillRect(0,0,256,256)
  const shades=['#949585','#c0c3ac','#e9dfad','#fff9de','#bebba3','#e5e3c9']
  for(let i=0;i<800;i++){
   const w=4+random()*7,h=w*(.4+random()*.29),angle=(random()-.5)*2.6
   const color=shades[Math.floor(random()*shades.length)]
   dab(random()*256,random()*256,w+4,(x,y)=>{
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.fillStyle='#3c381f42'
    ctx.beginPath()
    ctx.ellipse(0,h*.36,w,h,0,0,Math.PI*2)
    ctx.fill()
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.moveTo(-w,0)
    ctx.quadraticCurveTo(-w*.1,-h*1.98,w,0)
    ctx.quadraticCurveTo(0,h*1.92,-w,0)
    ctx.fill()
    ctx.restore()
   })
  }
 })
 map.repeat.set(2,1)
 map.colorSpace=T.SRGBColorSpace
 return map
}

// Le canal rouge module la lumière indirecte sur la terre et dans les prés.
export function soil(){
 const map=tile(512,(ctx,random,dab)=>{
  for(let i=0;i<4300;i++){
   const w=i<370?7+random()*23:1+random()*5,h=w*(.12+random()*.38)
   const angle=random()*2.2-1.1
   ctx.fillStyle=i<370?'#652c0c35':i%4?'#5e402445':'#ffffffae'
   dab(random()*512,random()*512,w,(x,y)=>{
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,angle,0,Math.PI*2)
    ctx.fill()
   })
  }
 })
 map.repeat.set(36,36)
 map.anisotropy=4
 return map
}

// Traces ondulées dans le sens des lattes. La teinte vient des sommets de Blender.
export function grain(){
 const map=tile(256,(ctx,random)=>{
  for(let i=0;i<220;i++){
   const y=256*random(),phase=2*Math.PI*random()
   ctx.lineWidth=.4+random()*2
   ctx.strokeStyle=i%3?'#ae67351c':'#78381b27'
   ctx.beginPath()
   for(let x=0;x<=256;x+=4){
    const wave=2*Math.sin(x*Math.PI/64+phase)+Math.sin(x*Math.PI/32)
    const knot=Math.exp(-((x-94)**2+(y-128)**2*.9)/650)
    ctx.lineTo(x,y+wave+.8*knot*(y-128))
   }
   ctx.stroke()
  }
 })
 map.colorSpace=T.SRGBColorSpace
 return map
}
