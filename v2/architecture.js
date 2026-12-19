import * as T from 'three'

// Repère local en mètres, façade vers +Z. Les formes sont partagées avec les lots du paysage.
const disc=new T.CylinderGeometry(.5,.5,1,24).rotateX(Math.PI/2)
const hip=new T.CylinderGeometry(.42,Math.SQRT1_2,1,4).rotateY(Math.PI/4)
const spire=new T.ConeGeometry(Math.SQRT1_2,1,4).rotateY(Math.PI/4)
const roofEnd=new T.CylinderGeometry(.5,.5,1,3).rotateX(-Math.PI/2)
 .translate(0,-.125,0).scale(2/Math.sqrt(3),4/3,1)
const awning=new T.BoxGeometry().rotateX(.3)
const wood=0x663829,cream=0xffe6ad,blue=0x40848b,glass=0x275663,gold=0xf5a937
const rust=0xbf4730,jade=0x266555,plum=0x704063,slate=0x355776
const sides=[-1,1]

// Les motifs suivent le bâtiment, même lorsque son entrée est en biais sur le chemin.
export function paintForecourt(ctx,site){
 const {model,x,z,yaw}=site
 if(model==='Fountain')return
 ctx.save()
 ctx.translate(x,z)
 ctx.rotate(-yaw)
 if(model==='Home'||model==='Porch'){
  for(let i=0;i<6;i++){
   ctx.beginPath()
   ctx.ellipse(.2*Math.cos(i*3),5.6+i*.83,1.08,.38,.07*Math.sin(i),0,Math.PI*2)
   ctx.fillStyle=i%2?'#ffe0a6':'#dcb986'
   ctx.fill()
   ctx.lineWidth=.066
   ctx.strokeStyle='#b59462'
   ctx.stroke()
  }
 }else{
  const court={
   Shop:['#be876d','#e8bf9a','#f7d8aa'],
   Cafe:['#9e5839','#c87d50','#dc935e'],
   School:['#84766b','#c0b49a','#cbc3a9'],
   Market:['#ac805b','#deb47d','#e3c18e']
  }
  const [joint,a,b]=court[model]
  ctx.beginPath()
  ctx.roundRect(-7,1,14,9,model==='School'?1:3)
  ctx.clip()
  ctx.fillStyle=joint
  ctx.fillRect(-7,1,14,9)
  for(let row=0;row<12;row++)for(let col=-8;col<=7;col++){
   ctx.fillStyle=(row+col)%2?a:b
   ctx.fillRect(col+.5*(row%2),1+row*.75,.925,.68)
  }
 }
 ctx.restore()
}

function flowerBorder(model,{add,leaf,pine}){
 const color={Home:gold,Porch:0xe696c6,Shop:0xbc76ce,School:cream}[model]
 if(!color)return
 for(const s of sides)for(let j=0;j<21;j++){
  const x=s*(2.45+j*.285),z=7.65+.65*Math.sin(j*.24)+.34*Math.cos(j*11)
  const h=model==='Shop'?.94:.46
  add(leaf,x,h*.3,z,.72,h*.85,.68,j%3?0x58913b:0x84a640)
  for(let k=-1;k<=1;k++){
   const y=h*(.74+.14*Math.sin(k*2+j))
   add(pine,x+.19*k,y,z+.13*k,.18,h*.72,.19,0x679246,k*-.21)
   add(leaf,x+.19*k,y+h*.27,z+.14*k,.23,model==='Shop'?.57:.25,.24,j%4?color:cream)
  }
 }
}

export function buildLandmark(site,{block,add,leaf,pine,round,label}){
 const beam=(x,y,z,w,h,d,color,angle=0)=>block(x,y,z,w,h,d,color,angle,true)
 const disk=(x,y,z,w,color)=>add(disc,x,y,z,w,w,.09,color)
 const sphere=(x,y,z,w,h,color)=>add(leaf,x,y,z,w,h,w,color)
 const post=(x,z,h,color)=>beam(x,h/2,z,.24,h,.25,color)
 function gable(x,y,z,width,height,depth,wall,tile){
  add(roofEnd,x,y+height/2,z,width,height,depth,wall,0,true)
  const angle=Math.atan2(height,width/2)
  for(const s of sides){
   const slope=-s*angle
   beam(x+s*width/4,y+height/2+.1,z,Math.hypot(width/2,height)+.62,.24,depth+.72,tile,slope)
   for(let j=1;j<=6;j++)
    block(x+s*width*j/12,y+height*(1-j/6)+.25,z,.15,.1,depth+.72,tile,slope)
  }
  beam(x,y+height+.2,z,.32,.28,depth+.91,wood)
 }
 function pane(x,y,z,w,h,trim){
  beam(x,y,z,w+.22,h+.22,.15,trim)
  block(x,y,z+.09,w,h,.1,glass)
  block(x,y+h*.24,z+.15,w,.42*h,.03,blue)
  block(x,y,z+.18,.09,h,.08,cream)
  block(x,y+h*.1,z+.18,w,.09,.08,cream)
  beam(x,y-h/2-.14,z+.12,w+.42,.15,.39,trim)
 }
 function entry(z,color){
  beam(0,1.52,z,2.44,3.04,.34,wood)
  for(const s of sides){
   beam(s*.545,1.41,z+.2,1.07,2.82,.12,color)
   if(site.model==='School'){
    for(let i=1;i<=4;i++)beam(s*(i-.5)*.268,1.42,z+.29,.25,2.81,.1,wood)
    for(const y of [.42,2.27]){
     block(s*.55,y,z+.38,.97,.15,.07,slate)
     for(const x of [.25,.85])sphere(s*x,y,z+.46,.1,.1,gold)
    }
   }else if(site.model==='Home'){
    disk(s*.545,1.98,z+.31,.81,wood)
    disk(s*.545,1.98,z+.39,.63,blue)
    beam(s*.55,.66,z+.29,.74,.87,.09,color)
   }else if(site.model==='Porch'||site.model==='Cafe'){
    pane(s*.543,1.55,z+.29,.72,2.12,site.model==='Cafe'?cream:jade)
   }else{
    pane(s*.543,2.01,z+.29,.66,1.03,wood)
    beam(s*.55,.66,z+.29,.74,.87,.09,color)
   }
   sphere(s*.18,1.15,z+.42,.17,.18,gold)
  }
  for(let j=0;j<3;j++)beam(0,.15-j*.055,z+.56+j*.42,2.8+j*.42,.23-j*.045,.52,0xe5bc89)
 }
 function planter(x,z,w,bloom,y=.15){
  beam(x,y+.22,z,w,.44,.61,0xaf5838)
  block(x,y+.43,z,w+.1,.12,.7,0xe08d55)
  for(let j=0;j<9;j++){
   const u=x+w*(j-4)*.11
   sphere(u,y+.61,z,.51,.56,j%2?jade:0x709a3d)
   sphere(u,y+.85+.12*Math.sin(5*j),z+.12,.26,.27,j%3?bloom:cream)
  }
 }
 function walls(height,color,trim){
  beam(0,height/2,0,12,height,9.6,color)
  beam(0,height,0,12.41,.29,10,trim)
  for(const s of sides){
   for(const t of sides)post(s*5.9,t*4.76,height,trim)
   for(const x of [-3,0,3]){
    block(6.04*s,2.14,x,.15,2.3,1.82,trim)
    block(6.14*s,2.14,x,.08,2.03,1.56,glass)
    block(6.2*s,2.14,x,.06,2.03,.12,cream)
    block(6.2*s,2.36,x,.06,.12,1.56,cream)
    block(x,2.14,-4.88,1.92,2.31,.16,trim)
    block(x,2.14,-5,1.62,2,.1,glass)
    block(x,2.14,-5.09,.11,2,.08,cream)
    block(x,2.25,-5.09,1.62,.11,.08,cream)
   }
  }
 }
 function arch(x,y,z,r,trim){
  for(let j=0;j<12;j++){
   const a=(j+.5)*Math.PI/12
   beam(x+r*Math.cos(a),y+r*Math.sin(a),z,.23,r*.28,.34,trim,a)
  }
 }
 flowerBorder(site.model,{add,leaf,pine})
 beam(0,.13,0,12.24,.36,9.83,0xc79969)
 switch(site.model){
 case 'Home':{
  walls(3.82,cream,wood)
  gable(0,3.86,0,12.36,3.84,9.94,cream,rust)
  beam(0,5.75,5.05,.23,3.75,.21,wood)
  for(const s of sides){
   beam(2.64*s,4.85,5.04,.22,2.1,.22,wood)
   beam(s*1.35,4.98,5.05,3.22,.19,.2,wood,-s*.69)
   pane(s*3.47,2.04,4.89,1.79,1.77,wood)
   for(const t of sides){
    const x=s*3.47+t*1.38
    beam(x,2.04,4.95,.71,2.02,.16,jade)
    for(const y of [1.32,2.75])block(x,y,5.05,.74,.12,.08,0x498456)
   }
   planter(s*3.47,5.25,2.39,gold,.4)
   post(s*1.83,4.88,3.92,wood)
   // Deux pommiers encadrent le perron.
   const x=s*5.21
   post(x,5.64,2.52,wood)
   for(let j=0;j<3;j++)sphere(x+.68*(j-1),2.52+(j%2)*.82,5.62,2.1,2.23,[0x658e39,0x92ac45,0x508845][j])
   for(let j=0;j<8;j++)sphere(x+Math.sin(j*4),2.49+.58*Math.cos(j*2.7),6.48,.29,.31,0xec4529)
  }
  disk(0,5.78,5.22,1.66,wood)
  disk(0,5.78,5.29,1.37,jade)
  for(const a of [0,Math.PI/2])block(0,5.78,5.36,1.31,.1,.08,cream,a)
  beam(3.69,5.66,-1.47,1.28,4.35,1.2,0xaa5942)
  beam(3.69,7.77,-1.47,1.54,.34,1.48,wood)
  entry(4.94,jade)
  label(3.74,5.45,'#26543b')
  break
 }
 case 'Porch':{
  // Serre à deux nefs et pergola de glycines.
  walls(3.92,0xb8dac2,jade)
  for(const s of sides){
   gable(s*3,3.97,0,6,2.36,9.81,0xa7d6ce,0x4c9997)
   for(let j=-1;j<=1;j++){
    const x=s*(3+j*1.72)
    pane(x,2.16,4.9,1.47,2.98,jade)
    post(x,5,4.86-Math.abs(j)*.65,jade)
   }
   planter(s*3.95,5.5,3.49,0xe6a7de)
   for(const x of [2.26,5.66])post(x*s,6.35,3.64,wood)
  }
  beam(0,3.57,6.35,12.81,.29,.35,wood)
  for(let j=-11;j<=11;j++){
   const x=j*.55
   beam(x,3.83,5.72,.14,.19,2.34,wood)
   const h=.55+.47*Math.cos(j*2.3)
   sphere(x,3.94,6.57,1.25,1.13-h*.57,j%2?0x54803b:0x85a743)
   if(Math.abs(j)>3)for(let k=0;k<4;k++)
    sphere(x,3.73-k*h*.38,6.88,.5-k*.09,.53,k%2?0xb37abb:0x8859a1)
  }
  entry(4.97,0xa15338)
  label(3.41,7.09,'#66355a')
  break
 }
 case 'Market':{
  // Charpente traversante, lanterneau et étals de fruits.
  for(const s of sides){
   for(const x of [-5.8,-1.9,1.9,5.8])post(x,s*4.67,4.38,jade)
   for(const z of [-2.4,0,2.4])post(5.8*s,z,4.38,jade)
   beam(0,4.22,s*4.68,12.62,.31,.34,jade)
   for(const x of [-3.88,0,3.88])arch(x,2.36,s*4.66,1.91,jade)
   for(let j=0;j<9;j++){
    const x=s*(1.9+.49*j),color=j%2?cream:rust
    add(awning,x,3.54,5.62,.49,.5,1.87,color,0,true)
    block(x,3.13,6.49,.49,.4,.12,color)
    disk(x,2.96,6.51,.49,color)
   }
   for(let j=0;j<3;j++){
    const x=s*(2.54+j*1.31)
    beam(x,.67,5.26,1.28,1.12,1.18,wood)
    for(let k=0;k<4;k++)beam(x,.33+k*.25,5.88,1.25,.19,.11,0xd18c45)
    for(let k=0;k<9;k++)sphere(x+(k%3-1)*.34,1.28+(k===4?.27:0),4.88+Math.floor(k/3)*.35,.43,.45,[gold,0x8db23e,0xe74c26][j])
   }
   beam(4.16*s,.88,-1.42,2.14,1.57,5,0xb66e3c)
   beam(4.16*s,1.76,-1.42,2.33,.24,5.3,cream)
  }
  add(hip,0,5.09,0,13.4,1.75,11.02,0x2d817b,0,true)
  beam(0,6.31,0,7.46,.92,6.08,cream)
  for(let j=-3;j<=3;j++)pane(j,6.33,3.1,.7,.5,jade)
  add(hip,0,7.14,0,8.35,1.06,6.96,jade,0,true)
  label(4.12,5.74,'#953925')
  break
 }
 case 'Shop':{
  walls(5.78,0xffcb98,plum)
  add(hip,0,6.85,0,13.13,2.29,10.75,plum,0,true)
  beam(0,8.01,0,7.99,.23,6.54,0x542e50)
  for(const s of sides){
   for(const x of [1.32,4.14]){
    pane(x*s,4.66,4.94,1.56,1.36,plum)
    beam(x*s,5.51,5,2.16,.19,.3,cream)
   }
   const x=s*3.86
   beam(x,1.73,5.24,4.1,3.46,1.02,plum)
   pane(x,1.83,5.79,3.54,2.35,cream)
   for(let j=-1;j<=1;j++){
    const u=x+j*1.04
    beam(u,1.04,6.06,.81,.62,.34,0xae6d44)
    add(round,u,1.32,6.04,.87,.13,.43,gold)
    sphere(u,1.62,6.03,.49,.59,0x608144)
    sphere(u,1.94,6.05,.27,.25,0xf6a3d8)
   }
   add(hip,x,3.48,5.3,4.73,.71,2.13,plum,0,true)
   planter(x,6.46,3.33,0xbd79c9)
   beam(5.82*s,1.52,5.74,.22,3,.29,cream)
  }
  entry(4.98,plum)
  for(const s of sides){
   beam(1.48*s,2.85,5.34,.12,.14,1.08,wood)
   add(round,1.48*s,2.39,5.77,.43,.69,.43,gold,0,true)
   add(pine,1.48*s,2.84,5.77,.67,.36,.67,wood)
  }
  label(3.43,5.64,'#582e4e')
  break
 }
 case 'Cafe':{
  walls(4.7,0xf6a45e,rust)
  // Toit-terrasse et salle haute décentrée.
  beam(-2.31,5.93,-1.31,6.6,2.34,6.22,0xffdd9b)
  add(hip,-2.31,7.47,-1.31,7.39,1.05,6.93,rust,0,true)
  for(let i=0;i<3;i++)pane(-4.46+i*2.15,5.9,1.85,1.32,1.59,jade)
  for(let i=-10;i<=10;i++)block(i*.59,5.38,4.76,.11,1.11,.12,cream)
  beam(0,5.93,4.76,12.41,.2,.29,cream)
  for(const x of [-4,0,4])arch(x,2.43,5.21,1.94,cream)
  for(const x of [-5.92,-2,2,5.92])beam(x,1.29,5.21,.36,2.58,.41,cream)
  for(const s of sides){
   const x=s*4
   pane(x,1.84,4.91,2.67,2.41,jade)
   add(round,x,.87,6.39,1.94,.17,1.65,cream,0,true)
   post(x,6.39,2.75,wood)
   add(pine,x,2.97,6.39,3.7,1.02,3.62,s>0?gold:rust,0,true)
   add(pine,x,3.14,6.39,2.69,.75,2.66,cream)
   sphere(x,3.53,6.39,.23,.27,gold)
   for(const t of sides){
    add(round,x+t*1.2,.34,6.19,.67,.65,.68,jade,0,true)
    add(round,x+t*.53,1.08,6.42,.24,.31,.24,rust)
   }
   for(let j=0;j<3;j++)
    sphere(s*5.87,5.45+j*.45,3.62,1.22-.26*j,1.22,jade)
  }
  entry(4.96,jade)
  label(3.44,5.72,'#933728')
  break
 }
 case 'School':{
  walls(4.46,0xecc78c,slate)
  add(hip,0,5.25,0,13.06,1.84,10.78,slate,0,true)
  for(const s of sides){
   for(const u of [3.38,5.01]){
    const x=s*u
    disk(x,3.1,4.9,1.44,slate)
    disk(x,3.1,4.99,1.17,blue)
    pane(x,2.07,4.91,1.18,2,slate)
    beam(x,3.32,5.1,.09,.66,.08,cream)
   }
   for(let j=0;j<3;j++)add(pine,s*5.08,1.64+j*.77,5.95,1.89-j*.34,3,1.89-j*.34,j%2?jade:0x438760)
  }
  beam(0,4.71,2.83,4.82,9.37,5.81,0xffe6b9)
  for(const s of sides)for(let j=0;j<14;j++)
   block(s*2.23,j*.66+.33,5.73,j%2?.54:.38,.58,.21,0xc79969)
  for(const y of [4.23,9.18])beam(0,y,2.83,5.38,.29,6.27,slate)
  add(spire,0,11.31,2.83,5.88,4.18,6.75,slate,0,true)
  sphere(0,13.54,2.83,.56,.64,gold)
  disk(0,6.73,5.86,3.86,slate)
  disk(0,6.73,5.94,3.41,gold)
  disk(0,6.73,6.04,3.17,cream)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   block(Math.sin(a)*1.32,6.73+Math.cos(a)*1.32,6.13,.1,j%3?.21:.35,.09,wood,-a)
  }
  beam(-.34,7,6.17,.92,.13,.13,wood,-.68)
  beam(.43,7.15,6.18,1.28,.12,.12,wood,.76)
  disk(0,6.73,6.28,.27,gold)
  entry(5.87,slate)
  label(3.63,6.38,'#274863')
  break
 }
 }
}
