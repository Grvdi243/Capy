import * as T from 'three'
import {palette} from './palette.js'

// Façade vers +Z. Un lot par forme dans toute la vallée, y compris les tuiles.
const disc=new T.CylinderGeometry(.5,.5,1,20).rotateX(Math.PI/2)
const hip=new T.CylinderGeometry(.38,Math.SQRT1_2,1,4).rotateY(Math.PI/4)
const spire=new T.ConeGeometry(Math.SQRT1_2,1,4).rotateY(Math.PI/4)
const roofEnd=new T.CylinderGeometry(.5,.5,1,3).rotateX(-Math.PI/2)
 .translate(0,-.125,0).scale(2/Math.sqrt(3),4/3,1)
const wood=palette.wood,cream=palette.cream,gold=palette.gold,jade=palette.teal
const oak=0xa96740,honey=0xc99058,walnut=0x613a2a,iron=0x49332d
const glass=0x44615d,light=0xffdb8a,leafy=0x72933c
const stones=[0xa79279,0xc3aa90,0xac937b,0xc6ad8c]
const straw=[0xdeae60,0xe5bc77,0xc99454,0xd7a65a]
const plum=[palette.plum,0x98556c,0x834262,0x713b56]
const clay=[0xaf5640,0x9c4a39,0xc36b4e,0xb46245]
const sides=[-1,1]

// Prisme à coins coupés et flancs biseautés, commun aux bardeaux et aux pierres.
function bevel(){
 const xyz=[],index=[]
 const path=[[.5,.41],[.41,.5],[-.41,.5],[-.5,.41],[-.5,-.41],[-.41,-.5],[.41,-.5],[.5,-.41]]
 for(const [y,k] of [[-.5,1],[.5,.94]])for(const [x,z] of path)xyz.push(x*k,y,z*k)
 for(let i=0;i<8;i++){
  const j=(i+1)%8
  index.push(i,i+8,j,j,i+8,j+8)
  if(i>0&&i<7)index.push(0,i,i+1,8,j+8,i+8)
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 shape.setIndex(index)
 const flat=shape.toNonIndexed()
 flat.computeVertexNormals()
 return flat
}
const stone=bevel()
const vitrage=new T.BoxGeometry()
vitrage.userData.verriere=true

// Un parasol rayé utilise deux couronnes de quartiers alternés.
function fabric(parity){
 const xyz=[]
 for(let i=parity;i<12;i+=2){
  const u=i*Math.PI/6,v=u+Math.PI/6
  const p=(a,y)=>[Math.cos(a)*.5,y,Math.sin(a)*.5]
  const a=p(u,0),b=p(v,0),c=p(u,-.18),d=p(v,-.18),top=[0,.85,0]
  xyz.push(...top,...b,...a,...top,...a,...b,...a,...b,...c,...c,...b,...d)
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 shape.computeVertexNormals()
 return shape
}
const panels=[fabric(0),fabric(1)]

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
   Cafe:['#aa8c6b','#dfba92','#edceac'],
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

export function buildLandmark(site,{block,add,leaf,pine,round,label}){
 const brick=(x,y,z,w,h,d,c,a=0)=>add(stone,x,y,z,w,h,d,c,a)
 const disk=(x,y,z,w,c)=>add(disc,x,y,z,w,w,.09,c)
 const bush=(x,y,z,r,h,c)=>add(leaf,x,y,z,r,h,r,c)
 const post=(x,z,h,c,w=.28,y=0)=>block(x,y+h/2,z,w,h,w,c)
 function sign(y,z,c){
  brick(0,y,z-.12,2.88,.84,.21,walnut)
  label(y,z,c)
 }
 function arch(x,y,z,r,c){
  for(let j=0;j<10;j++){
   const a=(j+.5)*Math.PI/10
   block(x+r*Math.cos(a),y+r*Math.sin(a),z,.17,r*.325,.28,c,a)
  }
 }
 function pane(x,y,z,w,h,trim=wood,paint=glass){
  block(x,y,z,w+.22,h+.22,.15,trim)
  block(x,y,z+.09,w,h,.1,paint)
  block(x,y,z+.18,.09,h,.08,oak)
  block(x,y+h*.09,z+.18,w,.1,.08,oak)
  brick(x,y-h/2-.14,z+.12,w+.46,.17,.41,trim)
  brick(x,y+h/2+.12,z+.1,w+.42,.18,.27,trim)
 }
 function archedPane(x,y,z,r){
  disk(x,y,z,r*2+.24,walnut)
  disk(x,y,z+.08,r*2,light)
  pane(x,y-.72,z,r*2,1.44,wood,light)
  arch(x,y,z+.14,r+.07,oak)
  block(x,y+r*.49,z+.18,.1,r,.09,wood)
 }
 function entry(z,y=.25,arched=false){
  block(0,y+1.4,z,2.28,2.82,.3,walnut)
  if(arched){
   disk(0,y+2.35,z+.1,2.45,walnut)
   disk(0,y+2.35,z+.19,2.07,oak)
   arch(0,y+2.35,z+.23,1.14,stones[1])
  }else brick(0,y+2.89,z+.05,2.7,.26,.45,oak)
  for(let j=0;j<8;j++){
   const x=(j-3.5)*.24
   const h=arched?2.35+Math.sqrt(1-x*x):2.73
   block(x,y+h/2,z+.19,.23,h,.11,j%3?oak:0xab7042)
  }
  for(const s of sides){
   block(s*1.11,y+1.26,z+.16,.23,2.52,.23,arched?stones[1]:wood)
   for(const h of [.46,2.14]){
    block(s*.78,y+h,z+.26,.46,.12,.07,iron)
    bush(s*.63,y+h,z+.31,.085,.085,gold)
   }
  }
  disk(.69,y+1.31,z+.29,.25,iron)
  bush(.69,y+1.31,z+.42,.19,.2,gold)
 }
 function steps(z,y=.36,n=3){
  for(let j=0;j<n;j++){
   const h=y*(1-j/n)
   brick(0,h/2,z+.42*j,2.6+.1*j,h,.53,stones[j%4])
  }
 }
 function lamp(x,y,z){
  block(x,y+.67,z-.28,.12,.12,.81,iron)
  block(x,y+.42,z,.075,.46,.075,iron)
  add(spire,x,y+.31,z,.67,.29,.67,iron)
  block(x,y-.08,z,.39,.52,.39,0xffdb73)
  block(x,y-.36,z,.56,.11,.56,iron)
  for(const s of sides)for(const t of sides)block(x+s*.205,y-.06,z+t*.205,.056,.55,.056,iron)
 }
 function flowers(x,y,z,w,c){
  const n=Math.ceil(w*2.7)
  for(let j=0;j<n;j++){
   const u=x+w*((j+.5)/n-.5)
   bush(u,y,z,.6,.54,j%2?leafy:0x93aa4d)
   bush(u+.035,y+.22+.09*Math.sin(j*4),z+.14,.26,.25,j%4?c:cream)
  }
 }
 function planter(x,y,z,w,c){
  brick(x,y+.2,z,w,.45,.58,wood)
  block(x,y+.41,z,w+.1,.1,.67,honey)
  flowers(x,y+.57,z,w,c)
 }
 function chimney(x,y,z){
  block(x,y+1.76,z,1.04,3.54,.99,0x806253)
  for(let i=0;i<8;i++){
   for(const s of sides)brick(x+s*.286,y+.22+i*.44,z,.55,.425,1.08,stones[(i+s+2)%4])
  }
  brick(x,y+3.63,z,1.39,.33,1.36,stones[2])
  block(x,y+3.81,z,.79,.05,.79,iron)
 }
 // Les deux versants sont légèrement creusés. Les stores et les tuiles
 // utilisent les mêmes tangentes, ainsi que les chevrons en bout de toit.
 function roof(x,y,z,width,height,depth,colors,wall){
  const glassRoof=colors==='glass',stripe=colors==='stripe'
  if(wall)add(roofEnd,x,y+height/2-.12,z,width-1,height,depth-.93,wall)
  const n=Math.ceil(depth/(stripe?.74:1.14))
  const rows=stripe?3:glassRoof?2:Math.ceil(width*.54)
  const curve=f=>y+height*(1-f)-Math.min(.3,height*.08)*4*f*(1-f)
  for(const s of sides){
   for(let j=0;j<rows;j++){
    const a=curve(j/rows),b=curve((j+1)/rows)
    const u=x+s*(j+.5)*width/(2*rows)
    const v=(a+b)*.5
    const l=Math.hypot(width/(2*rows),a-b)
    const slope=-s*Math.atan2(a-b,width/(2*rows))
    if(glassRoof)add(vitrage,u,v,z,l,.05,depth,0xa7d9de,slope)
    else block(u,v,z,l+.06,.2,depth,walnut,slope)
    for(const t of sides)block(u,v,z+t*(depth/2+.04),l+.09,.41,.26,oak,slope)
    for(let i=0;i<n;i++){
     const w=depth/n,p=z+(i+.5-n/2)*w
     if(stripe){
      const c=i%2?cream:0xe6734e
      block(u,v+.16,p,l+.04,.16,w+.005,c,slope)
      if(j===rows-1){
       block(x+s*(width/2-.07),y-.13,p,.15,.46,w,c)
       bush(x+s*(width/2-.07),y-.35,p,w,.32,c)
      }
     }else if(glassRoof){
      if(i%2===0)block(u,v+.12,p,l+.075,.17,.15,oak,slope)
     }else{
      const k=(i*17+j*31+j*i+2*s+5)%colors.length
      brick(u,v+.16,p,l+.17,.219,w*.995,colors[k],slope+s*.064)
     }
    }
   }
   if(glassRoof)block(x+s*width*.25,curve(.5)+.1,z,.17,.17,depth,oak)
   block(x+s*(width/2-.12),y-.07,z,.26,.28,depth+.34,wood)
  }
  brick(x,y+height+.14,z,.49,.42,depth+.77,glassRoof||stripe?oak:colors[1])
 }
 function braces(x,y,z,w,h){
  block(x,y,z,w,.25,.3,oak)
  block(x,y+h*.5,z,.24,h,.21,wood)
  // Aisseliers courbes suivant le creux du pignon.
  for(const s of sides){
   for(let j=0;j<5;j++){
    const t=j/5,u=(j+1)/5
    const a=w*(.077+.196*t*t+.029*t),b=w*(.077+.196*u*u+.029*u)
    const dy=h*.071
    block(x+s*(a+b)/2,y+dy*(j+.5),z,Math.hypot(b-a,dy)+.066,.2,.19,wood,s*Math.atan2(dy,b-a))
   }
  }
 }
 function walls(height,color){
  block(0,height/2,0,12,height,9.6,color)
  block(0,height,0,12.41,.29,10,wood)
  for(const s of sides){
   for(const t of sides)post(s*5.87,t*4.74,height,wood,.33)
   for(const x of [-3,0,3]){
    block(6.04*s,2.14,x,.15,2.24,1.78,wood)
    block(6.14*s,2.14,x,.08,1.96,1.52,glass)
    block(6.2*s,2.14,x,.06,2.03,.12,honey)
    block(6.2*s,2.36,x,.06,.12,1.56,honey)
    block(x,2.1,-4.95,1.8,2.23,.21,wood)
    block(x,2.1,-5.06,1.59,2,.1,glass)
    block(x,2.1,-5.13,.09,2,.06,honey)
    block(x,2.25,-5.13,1.64,.1,.06,honey)
   }
   for(let i=0;i<8;i++)brick(5.96*s,.4,(i-3.5)*1.21,.48,.7,1.19,stones[i%4])
  }
  for(let i=0;i<10;i++)brick((i-4.5)*1.21,.4,4.81,1.18,.7,.53,stones[(i+2)%4])
 }
 function barrel(x,z){
  add(round,x,.68,z,1.08,1.36,1.08,oak)
  for(const y of [.23,1.18])add(round,x,y,z,1.14,.11,1.14,iron)
  add(round,x,1.36,z,.99,.06,.99,wood)
 }
 brick(0,.1,0,12.24,.36,9.83,0xc79969)
 switch(site.model){
 case 'Home':{
  walls(6.32,0xffe6bc)
  roof(0,6.38,0,13.66,3.8,10.64,straw,0xffe6bc)
  chimney(-3.88,7.38,.29)
  for(const s of sides){
   braces(0,6.39,s*4.95,12.32,3.48)
   block(0,3.84,s*4.96,12.46,.36,.48,oak)
   block(s*6.04,3.84,0,.36,.36,9.76,oak)
   post(s*1.78,4.89,6.4,wood)
   for(const y of [2.07,5.08]){
    const x=s*3.48
    pane(x,y,4.89,1.56,1.52,wood,y>3?glass:0xad804d)
    for(const t of sides){
     const u=x+t*1.19
     brick(u,y,5.02,.58,1.66,.19,jade)
     for(const v of [-.56,.56])block(u,y+v,5.14,.65,.13,.09,0x538565)
    }
    planter(x,y-1.29,5.2,1.83,y>3?gold:0xda6e68)
   }
   for(const x of [1.73,3.5,5.27])block(x*s,3.55,4.91,.25,.36,.52,wood)
   block(5.14*s,4.56,4.94,1.88,.21,.23,wood,s*.77)
   // Les feuillages s'arrêtent de part et d'autre du passage.
   const x=s*5.36
   post(x,5.65,2.77,wood,.33)
   for(const t of sides)block(x+t*.4,2.13,5.65,.21,1.34,.26,wood,-t*.77)
   for(let j=0;j<3;j++){
    const u=x+.79*(j-1),y=2.62+(j%2)*.79
    bush(u,y,5.78,2.21,2.24,[0x658e39,0x92ac45,0x508845][j])
    for(let k=0;k<4;k++){
     const a=k*1.57+j
     bush(u+.75*Math.cos(a),y+.63*Math.sin(a),6.31,.86,.84,k%2?0xa9ba57:0x729643)
    }
   }
   for(let j=0;j<9;j++)bush(x+1.35*Math.sin(j*4),2.93+.78*Math.cos(j*2.7),6.69,.33,.36,0xe74123)
   flowers(s*5.15,.42,6.42,2.45,gold)
  }
  pane(0,5.07,4.89,1.7,1.57)
  planter(0,3.91,5.2,1.88,gold)
  entry(4.98)
  steps(5.49)
  sign(3.47,5.63,'#38654a')
  lamp(1.67,2.46,5.52)
  break
 }
 case 'Porch':{
  // Verrière, bois clair et soubassement sarcelle. Les reflets restent mats.
  add(vitrage,0,2.86,0,11.91,3.47,9.47,0x92c9cc)
  for(const s of sides){
   block(s*4.4,1.47,-1.47,2.46,.25,6.17,honey)
   for(let j=0;j<4;j++){
    const u=s*(4.23+.46*Math.cos(j*2.7)),z=1-j*1.52
    add(round,u,1.97,z,.93,.87,.93,0xbd623c)
    add(round,u,2.29,z,1.06,.24,1.06,0xe3935b)
    for(let k=-1;k<=1;k++)add(leaf,u+.34*k,2.88,z,.63,k?1.54:2.33,.68,k?0x558a4c:0x9ca749,-k*.63)
   }
  }
  for(const s of sides){
   block(s*5.96,.69,0,.2,1.08,9.6,jade)
   block(0,.69,s*4.74,11.86,1.08,.14,jade)
  }
  roof(0,4.68,0,13.13,3.77,10.65,'glass')
  function wisteria(x,y,z,n){
   for(let i=0;i<n;i++){
    const u=x+.41*(i-(n-1)/2),v=y+.15*Math.sin(i*3.7)
    bush(u,v,z,.86,.62,i%2?0x618539:0x91aa43)
    const length=.2+.09*Math.sin(i*4.72)
    for(let j=0;j<5;j++){
     const r=.49-.07*j
     bush(u+.1*Math.sin(j*3),v-.2-j*length,z+.32,r,r*1.22,[0x9163aa,0x784c98,0xb08ad8,0xbd87ce][(j+i)%4])
    }
   }
  }
  for(const s of sides){
   braces(0,4.71,s*4.96,12,3.52)
   for(let j=-3;j<=3;j++)post(s*5.97,1.56*j,4.63,oak,j%3?.14:.29)
   for(const y of [1.19,3.69,4.66])block(s*5.99,y,0,.24,.21,9.96,wood)
   for(let j=-2;j<=2;j++)block(s*6.06,2.43,j*1.55,.15,2.24,.1,oak)
   for(const x of [2.41,4.76]){
    block(x*s,2.46,4.82,.11,2.38,.15,oak)
    for(const y of [1.23,3.63])block(x*s,y,4.84,2.38,.14,.21,oak)
    arch(x*s,3.59,4.96,.97,jade)
    for(const t of sides)block(x*s+t*.33,3.94,4.95,.072,.85,.11,jade,-t*.73)
    for(const t of sides)post(s*(x+t*1.16),4.85,4.7,wood,.23)
   }
   for(const x of [1.54,5.55]){
    post(x*s,6.23,1.39,oak)
    brick(x*s,1.43,6.23,.38,.16,.38,honey)
   }
   block(3.51*s,1.24,6.23,4,.2,.17,oak)
   planter(s*3.86,.47,5.67,2.98,0xd78cc4)
   wisteria(s*5.21,4.78,5.31,7)
   wisteria(s*5.68,4.76,-4.99,4)
   for(let i=0;i<8;i++){
    const a=1.27*i
    bush(s*5.88+.23*Math.cos(a),4.16-.37*i,5.01+.12*Math.sin(a),.44,.55,i%2?leafy:0x9dad46)
   }
  }
  wisteria(-.84,8.17,5.31,5)
  for(let i=-4;i<=4;i++)block(i*1.24,.31,-.12,1.22,.11,9.25,Math.abs(i)%2?oak:honey)
  for(let i=-12;i<=12;i++)block(i*.48,.18,5.58,.46,.39,1.62,Math.abs(i)%3?oak:honey)
  block(0,3.51,4.9,2.54,.21,.23,wood)
  for(const s of sides){
   block(s*.07,2.31,4.89,.12,2.33,.21,oak)
   block(s*.56,.86,4.86,1.06,.92,.17,oak)
   for(const y of [.44,1.32])block(s*.56,y,4.93,1.11,.12,.17,honey)
   disk(s*.23,1.74,5.07,.17,gold)
  }
  steps(6.57,.38,3)
  sign(3.94,5.05,'#68405c')
  break
 }
 case 'Market':{
  // Deux étages de toiles rayées sur une charpente ouverte.
  for(const s of sides){
   for(const x of [-5.69,-1.96,1.96,5.69]){
    post(x,s*4.64,4.52,wood,.39)
    brick(x,.41,s*4.64,.72,.86,.72,stones[1])
    for(const t of sides){
     if(Math.abs(x+t)>6)continue
     block(x+.59*t,3.73,s*4.67,1.84,.22,.24,oak,t*.73)
    }
   }
   for(const z of [-2.4,0,2.4])post(5.69*s,z,4.45,wood,.33)
   braces(0,4.45,s*4.68,12.02,2.81)
   for(const x of [-2.94,0,2.94])post(x,s*2.97,1.33,wood,.25,5.89)
   braces(0,7.15,s*2.98,6.36,1.71)
   for(let j=0;j<3;j++){
    const x=s*(2.54+j*1.31)
    block(x,.67,5.46,1.28,1.12,1.22,wood)
    for(let k=0;k<4;k++)block(x,.33+k*.25,6.11,1.25,.19,.11,honey)
    for(const t of sides)block(x+t*.56,.75,6.18,.13,1.02,.11,oak)
    block(x,1.2,6.19,1.29,.14,.12,oak)
    for(let k=0;k<9;k++){
     const z=5.1+Math.floor(k/3)*.35
     bush(x+(k%3-1)*.34,1.35+(k===4?.27:0),z,.43,.45,[gold,0x8db23e,0xd74129][j])
    }
   }
   lamp(s*5.83,3.44,5.46)
   lamp(s*2.05,3.44,5.46)
   barrel(s*5.29,-4.93)
   block(4.16*s,.88,-1.42,2.14,1.57,5,oak)
   block(4.16*s,1.76,-1.42,2.33,.24,5.3,cream)
  }
  roof(0,4.49,0,13.05,2.96,11.22,'stripe')
  roof(0,7.24,0,7.69,1.95,7.04,'stripe')
  // Auvents en façade et bordure festonnée.
  for(const s of sides)for(let i=0;i<7;i++){
   const x=s*(1.94+i*.59),c=i%2?cream:0xe6734e
   block(x,4.29,5.71,.59,.56,1.7,c)
   disk(x,4.05,6.54,.59,c)
  }
  for(const s of sides){
   // Cordes de fruits et petites cagettes sur les comptoirs du fond.
   block(4.01*s,3.54,-1.59,3.87,.064,.08,walnut)
   for(let j=-1;j<=1;j++){
    const u=s*(4.08+.91*j),h=2.86+.12*Math.sin(j*3.6)
    block(u,3.29,-1.59,.05,.53,.06,leafy)
    for(const t of sides)bush(u+t*.12,h,-1.59,.31,.52,[palette.tomato,gold,leafy][j+1])
    block(u,2.01,-1.59,.83,.3,1.1,oak)
    bush(u,2.23,-1.56,.68,.54,[leafy,palette.tomato,gold][j+1])
   }
  }
  sign(4.31,5.22,'#95442a')
  break
 }
 case 'Shop':{
  walls(4.21,0xf5dfb9)
  roof(0,4.32,0,13.4,4.01,10.96,plum,0xffe6bc)
  for(const s of sides){
   braces(0,4.39,s*5.08,12.31,3.54)
   block(5.12*s,3.46,4.94,1.96,.21,.23,wood,s*.77)
   // Les hauts sapins cadrent la toiture de la boutique.
   const x=s*5.72
   for(let j=0;j<4;j++)add(pine,x,3.08+j*1.25,-3.95,4.53-j*.71,3.8,4.53-j*.71,[0x386547,0x467445,0x648948,0x87a149][j])
   planter(s*4.77,.41,5.25,1.7,0xb074a5)
   flowers(s*5.5,.4,6.69,2.4,0xb277b6)
   lamp(s*1.59,2.98,5.59)
  }
  for(let i=-12;i<=12;i++)block(i*.48,.18,5.88,.46,.39,2.22,Math.abs(i)%3?oak:honey)
  pane(-3.59,2.34,4.86,3.06,2.23,wood,0xcd9455)
  pane(3.54,2.35,4.86,2.04,1.84,wood,light)
  // Meubles de la vitrine et exemplaire d'exposition du fauteuil vert.
  for(const s of sides){
   block(-3.58+s*.71,1.71,5.09,1.17,.77,.41,wood)
   for(const y of [1.55,1.89]){
    brick(-3.58+s*.71,y,5.32,1.07,.3,.11,honey)
    bush(-3.58+s*.71,y,5.42,.09,.09,gold)
   }
  }
  const chair=-3.29
  brick(chair,1.36,5.72,1.67,1.52,.46,0x709448)
  brick(chair,.84,6.07,1.71,.56,1.22,0x64803e)
  brick(chair,1.02,6.11,1.24,.39,1.2,0x93af52)
  for(const s of sides){
   brick(chair+s*.74,1.14,6.04,.37,.71,1.28,0x759347)
   for(const t of sides)post(chair+s*.7,6.05+t*.46,.48,wood,.14,.33)
   bush(chair+s*.31,1.68,5.97,.1,.1,0x4f642d)
  }
  add(round,-1.85,.94,6.18,.79,.19,.79,honey)
  post(-1.85,6.18,.61,wood,.19,.34)
  barrel(2.46,5.88)
  entry(4.97,.36)
  pane(0,2.42,5.28,1.48,1.1,wood,light)
  steps(7.13,.37,2)
  sign(3.77,5.18,'#663856')
  break
 }
 case 'Cafe':{
  // Deux terrasses étagées autour de l'escalier. La terrasse haute accueille la salle.
  block(0,1.53,-1.87,12,3.06,5.86,0xecc78c)
  for(const s of sides){
   block(s*3.67,1.53,2.38,4.66,3.06,2.71,0xf2cc98)
   for(let i=0;i<5;i++){
    const x=s*(1.82+i*.93)
    brick(x,3.13,3.72,.92,.3,.71,stones[1])
    brick(x,.43,3.78,.92,.63,.54,stones[(i+2)%4])
    if(i===2)continue
    block(x,3.79,3.75,.17,1.18,.18,wood)
   }
   for(let i=0;i<4;i++)brick(s*(4.4+i*.38),2.71-.38*i,3.75,.66,.31,.25,0xc38963)
   block(s*3.68,4.22,3.76,4.65,.21,.28,oak)
   for(let i=0;i<8;i++)post(s*5.84,i-3.77,1.14,wood,.17,3.07)
   block(s*5.85,4.22,-.24,.25,.19,8.28,oak)
   flowers(2.72*s,3.38,4.02,2.48,0xef948d)
   for(let i=0;i<8;i++){
    bush(3.17*s+.16*Math.cos(i),3.12-.25*i,3.94,.76-.045*i,.72,leafy)
    if(i%2)bush(3.19*s,3.22-.26*i,4.17,.27,.25,0xe28a94)
   }
  }
  for(let i=0;i<12;i++){
   const h=3.08*(12-i)/12
   brick(0,h/2,1.14+i*.456,2.75,h,.48,stones[(i+1)%4])
   for(const s of sides)brick(s*1.39,h+.1,1.14+i*.456,.32,.49,.5,stones[1])
  }
  block(-1.76,5.04,-1.45,7.19,3.97,6.44,0xffdfae)
  roof(-1.76,7.05,-1.45,8.01,2.58,7.27,straw,0xffdfae)
  entry(1.9,3.06,true)
  disk(-1.76,8.02,1.92,1.17,wood)
  disk(-1.76,8.02,1.98,.9,light)
  for(const a of [0,Math.PI/2])block(-1.76,8.02,2.05,.94,.085,.07,wood,a)
  for(const x of [-4.33,-2.49]){
   archedPane(x,5.45,1.84,.61)
   planter(x,3.54,2.07,1.55,0xd97575)
  }
  lamp(1.49,5.55,2.58)
  function terrace(x,y,z){
   add(round,x,y+.82,z,1.73,.19,1.65,honey)
   post(x,z,2.81,wood,.13,y)
   for(let i=0;i<2;i++)add(panels[i],x,y+2.67,z,3.78,.97,3.78,i?cream:gold)
   bush(x,y+3.51,z,.25,.27,oak)
   for(const t of sides){
    const u=x+t*1.24
    block(u,y+.45,z,.73,.16,.68,oak)
    for(const v of sides){
     post(u+t*.29,z+v*.26,1.33,wood,.1,y)
     post(u-t*.29,z+v*.26,.44,wood,.1,y)
    }
    block(u+t*.28,y+1.1,z,.11,.41,.69,honey)
    add(round,x+t*.53,y+1.04,z+.12,.23,.27,.23,palette.tomato)
   }
  }
  terrace(3.89,3.13,.86)
  for(const s of sides){
   terrace(s*3.85,.13,5.91)
   flowers(5.37*s,.33,6.61,1.49,cream)
  }
  for(let i=0;i<9;i++){
   const h=7.21-i*.26
   bush(-5.27+.11*Math.cos(i*3),h,1.97,.65-i*.028,.64,leafy)
   if(i%2===0)bush(-5.25,h,2.18,.27,.25,0xe68c8d)
  }
  sign(6.91,2.45,'#944730')
  break
 }
 case 'School':{
  // L'horloge occupe la tour décentrée. La nef plus basse reste dans l'axe du passage.
  walls(4.25,0xf6d9ac)
  roof(1.61,4.34,0,9.91,2.94,10.59,clay,0xffe2b9)
  braces(1.61,4.35,5,9.49,2.61)
  block(-4.44,4.44,-2.62,3.63,.19,5.04,clay[1])
  chimney(4.45,5.36,-1.36)
  for(const x of [2.41,4.55])archedPane(x,2.61,4.94,.71)
  entry(5.01,.36,true)
  steps(5.51)
  lamp(-1.59,2.56,5.64)
  sign(4.19,5.34,'#67452f')
  const x=-3.98,z=2.19
  block(x,4.48,z,4.46,8.96,5.84,0xf8deb2)
  for(const s of sides){
   for(let i=0;i<13;i++){
    if(i%3===2)continue
    brick(x+s*2.06,.81+i*.61,5.11,i%2?.54:.38,.49,.24,stones[i%4])
    if(i%4===0)brick(x+s*1.61,1.28+i*.61,5.11,.66,.39,.2,0xc9906c)
   }
   for(const t of sides){
    post(x+s*1.97,z+t*2.24,2.82,wood,.41,8.91)
    block(x+s*1.61,11.03,z+t*2.26,.28,1.44,.32,oak,s*.72)
   }
   arch(x,9.52,z+s*2.24,1.96,wood)
  }
  for(let i=-2;i<=2;i++){
   brick(x+i*.92,.38,5.13,.9,.81,.56,stones[(i+2)%4])
   block(x+i*.93,8.57,5.18,.26,.56,.45,wood)
  }
  for(const y of [8.98,11.65])brick(x,y,z,5.13,.41,6.24,oak)
  // Battant et cloche suspendue sous la flèche à coyaux.
  const bell=z+.71
  post(x,bell,1.6,wood,.15,9.93)
  bush(x,10.72,bell,1.33,1.14,0xc58232)
  add(round,x,10.39,bell,1.34,.87,1.34,0xc58232)
  add(round,x,10.05,bell,1.58,.27,1.58,0xdf993d)
  add(round,x,9.86,bell,1.91,.16,1.91,gold)
  bush(x,9.68,bell,.45,.49,0x975320)
  add(hip,x,12.34,z,6.57,1.12,6.96,clay[1])
  for(let j=0;j<7;j++){
   const w=4.62-.61*j
   add(spire,x,13.9+.187*j,z,w,2.68-.374*j,w*1.06,clay[j%4])
  }
  bush(x,15.29,z,.42,.49,gold)
  disk(x,6.16,5.18,3.39,wood)
  disk(x,6.16,5.28,3.09,honey)
  disk(x,6.16,5.36,2.94,cream)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   block(x+Math.sin(a)*1.21,6.16+Math.cos(a)*1.21,5.44,.09,j%3?.19:.33,.08,iron,-a)
  }
  block(x,6.66,5.53,.1,1.06,.11,iron)
  block(x+.29,6.39,5.52,.84,.13,.12,iron,.68)
  disk(x,6.16,5.61,.27,iron)
  // Banc sous le cadran.
  for(const u of [-.98,.98])post(x+u,5.86,.55,wood,.19)
  for(const v of [0,.37])block(x,.56,5.63+v,2.66,.14,.34,honey)
  for(const y of [.91,1.26])block(x,y,5.49,2.66,.26,.13,oak)
  for(const s of sides)block(x+s,1,5.43,.16,.96,.16,wood)
  flowers(4.42,.4,5.49,3.09,cream)
  break
 }
 }
}
