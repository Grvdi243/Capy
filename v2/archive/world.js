import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {solidSites, porchCorners, bridges, river, terrain, pathDistance, windmill, posts, inClearing, furnishings} from './valley.js'
import {buildGroves} from './bosquets.js'
import {leafy,soil} from './pigments.js'
import {paintTrails} from './sentiers.js'
import {buildLandmark,paintForecourt} from './architecture.js'
import {palette} from './palette.js'
import {soft} from './atelier.js'
import {buildSquare} from './square.js'

// Les deux faces d'une pancarte restent lisibles depuis les deux sens de marche.
function paintedBoard(text, direction, paint) {
 const canvas=document.createElement('canvas')
 canvas.width=512
 canvas.height=128
 const ctx=canvas.getContext('2d')
 ctx.save()
 if(direction<0){ctx.translate(512,0);ctx.scale(-1,1)}
 ctx.fillStyle=paint
 ctx.strokeStyle='#38251d'
 ctx.lineWidth=8
 ctx.lineJoin='round'
 ctx.beginPath()
 ctx.moveTo(6,9)
 ctx.lineTo(451,7)
 ctx.lineTo(506,64)
 ctx.lineTo(451,121)
 ctx.lineTo(6,119)
 ctx.closePath()
 ctx.fill()
 ctx.stroke()
 ctx.strokeStyle='#fff0c1'
 ctx.lineWidth=7
 ctx.beginPath()
 ctx.moveTo(439,36)
 ctx.lineTo(464,64)
 ctx.lineTo(439,92)
 ctx.stroke()
 ctx.restore()
 ctx.fillStyle='#fff5d8'
 ctx.textAlign='center'
 ctx.font='bold 62px Georgia'
 ctx.fillText(text,256-direction*32,84,387)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,alphaTest:.5})
}

// Deux petites tuiles peintes au chargement, sans toucher à la graine des plantations.
function brushwork(water=false){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=water?'#'+palette.river.toString(16).padStart(6,'0'):'#fffefb'
 ctx.fillRect(0,0,256,256)
 const ripples=['#21677527','#dbfff525','#b0e8ce37','#fff3c568']
 for(let i=1;i<=900;i++){
  const x=256*((i*.75487766)%1),y=256*((i*.56984029)%1)
  const w=(water?1:4)*(1+Math.sin(i*31)**2)
  const h=water?4+14*Math.cos(i*13)**2:.7+Math.sin(i)**2
  ctx.fillStyle=water?ripples[i%4]:'#74442312'
  const radius=Math.max(w,h)
  for(const u of [x,x<128?x+256:x-256]){
   for(const v of [y,y<128?y+256:y-256]){
    if(u+radius<0||u-radius>256||v+radius<0||v-radius>256)continue
    ctx.beginPath()
    ctx.ellipse(u,v,w,h,.12*Math.sin(i),0,2*Math.PI)
    ctx.fill()
   }
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 if(water)map.repeat.set(3,16)
 return map
}

function meadow(scene, random) {
  const size=192
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')
  ctx.translate(1024,1024)
  ctx.scale(2048/size,2048/size)
  ctx.fillStyle='#a1b950'
  ctx.fillRect(-96,-96,192,192)
  function patch(x,z,r,color){
    const brush=ctx.createRadialGradient(x,z,0,x,z,r)
    brush.addColorStop(0,color)
    brush.addColorStop(1,'transparent')
    ctx.fillStyle=brush
    ctx.fillRect(x-r,z-r,2*r,2*r)
  }
  for(let i=0;i<320;i++)patch(180*random()-90,140*random()-70,4+10*random(),i%2?'#d5d86a98':'#467f5977')
  for(const s of solidSites)patch(s.x,s.z,23,s.z>0?'#eada7775':'#3e79548c')
  ctx.lineJoin=ctx.lineCap='round'
  ctx.beginPath()
  for(let z=-96;z<=96;z++)ctx.lineTo(river(z),z)
  for(const [color,width] of [['#779e53',13],['#e6c690',11.4]]){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  paintTrails(ctx)
  for(const s of solidSites)paintForecourt(ctx,s)
  for(let i=0;i<36000;i++){
    ctx.fillStyle=i%2?'#79512c25':'#fffbdd35'
    ctx.fillRect(random()*168-84,random()*124-62,random()*.42,.12)
  }
  for(const s of solidSites)patch(s.x,s.z,s.model==='Fountain'?5.5:11,'#4e3426c4')
  // Ombres diffuses sous l'étal, le pommier, le maraîcher et la barrière.
  for(const [x,z,r] of [[-.6,28,2.4],[1.22,29.24,2.8],[-1.72,26.44,.85],[-2.4,28.9,1.1],[1.46,26.64,1.1]]){
   patch(x,z,r,'#522e19b8')
  }
  for(let i=-6;i<=6;i++)patch(-2.65+i*.32,20.54+i*.07,.76,'#4c391649')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const land=new T.PlaneGeometry(size,size,224,224).rotateX(-Math.PI/2)
  const attr=land.attributes.position
  for(let i=0;i<attr.count;i++)attr.setY(i,terrain(attr.getX(i),attr.getZ(i)))
  land.computeVertexNormals()
  const ground=new T.Mesh(land,new T.MeshLambertMaterial({map,aoMap:soil(),aoMapIntensity:.91}))
  ground.receiveShadow=true
  scene.add(ground)
  const current=brushwork(true)
  const water=new T.Mesh(new T.PlaneGeometry(34,192).rotateX(-Math.PI/2),
    new T.MeshLambertMaterial({map:current}))
  water.position.y=-.58
  water.receiveShadow=true
  scene.add(water)
  return {ground,current}
}

export async function buildWorld(scene) {
 const {scene:models}=await new GLTFLoader().loadAsync(new URL('../design/village.glb',import.meta.url).href)
 const obstacles=[]
 let seed=942
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const {ground,current}=meadow(scene,rand)
 const box=new T.BoxGeometry(), round=new T.CylinderGeometry(.5,.5,1,24)
 const leaf=new T.IcosahedronGeometry(.5,0), pine=new T.ConeGeometry(.5,1,7)
 const batches=new Map(), outlines=[], matrix=new T.Matrix4(), point=new T.Vector3()
 const crowns=[]
 let crown=null,skipPlant=false
 const ink=palette.ink, timber=palette.wood
 let parent=new T.Matrix4()
 function add(shape,x,y,z,w,h,d,color,angle=0,edge=false){
  if(skipPlant)return
  matrix.makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z).premultiply(parent)
  if(!batches.has(shape)) batches.set(shape,[])
  batches.get(shape).push([matrix.clone(),color,crown])
  if(edge){
   const lines=shape.userData.edges??=new T.EdgesGeometry(shape,30).attributes.position
   for(let i=0;i<lines.count;i++) outlines.push(...point.fromBufferAttribute(lines,i).applyMatrix4(matrix).toArray())
  }
 }
 const block=(...a)=>add(box,...a)
 function frame(x,z,yaw,y=terrain(x,z)){parent.makeRotationY(yaw).setPosition(x,y,z)}
 function label(siteName,y,z,paint){
  const canvas=document.createElement('canvas')
  canvas.width=512; canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=paint;ctx.fillRect(0,0,512,128)
  ctx.strokeStyle='#e6bb7c';ctx.lineWidth=5;ctx.strokeRect(10,10,492,108)
  ctx.font='bold 62px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff4d8';ctx.fillText(siteName,256,84,465)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(2.65,.66),new T.MeshBasicMaterial({map}))
  sign.position.set(0,y,z);sign.applyMatrix4(parent);scene.add(sign)
 }
 const painted=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const contour=new T.LineBasicMaterial({color:ink,transparent:true,opacity:.46})
 function place(name,x,z,yaw){
  const mesh=models.getObjectByName(name)
  mesh.position.set(x,terrain(x,z),z)
  mesh.rotation.y=yaw
  mesh.material=painted
  mesh.castShadow=mesh.receiveShadow=true
  mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry,52),contour))
  scene.add(mesh)
 }
 for(const site of solidSites){
  const {name,model,x,z,yaw}=site
  frame(x,z,yaw)
  if(model==='Fountain')place(model,x,z,yaw)
  else buildLandmark(site,{block,add,leaf,pine,round,label:label.bind(null,name)})
  obstacles.push(site)
 }

 // Les panneaux et les fanions ne modifient pas le tirage des arbres.
 const board=new T.PlaneGeometry(3,.75)
 const paintCache=new Map()
 for(const {x,z,boards} of posts){
  frame(x,z,0)
  add(round,0,1.72,0,.18,3.54,.18,timber)
  add(leaf,0,3.58,0,.38,.45,.38,0xe9a64e,0,true)
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3
   add(leaf,Math.cos(a)*.32,.19,Math.sin(a)*.32,.55,.64,.5,k%2?0x618539:0x96af50)
   add(leaf,Math.cos(a)*.4,.51,Math.sin(a)*.4,.17,.22,.17,k%2?0xffdb63:0xfff0cc)
  }
  boards.forEach(({name,yaw},i)=>{
   frame(x,z,yaw)
   const paint=['#1b6359','#99402d','#754728'][i]
   for(const side of [-1,1]){
    const key=name+paint+side
    if(!paintCache.has(key))paintCache.set(key,paintedBoard(name,side,paint))
    const sign=new T.Mesh(board,paintCache.get(key))
    sign.position.set(.13,3.04-i*.78,side*.12)
    if(side<0)sign.rotation.y=Math.PI
    sign.applyMatrix4(parent)
    scene.add(sign)
   }
  })
 }

 // Le tablier reste au niveau de la marche. Les arches et les parapets dessinent la courbe.
 const pennant=new T.ConeGeometry(.5,1,4).rotateZ(Math.PI)
 const lamp=new T.SphereGeometry(.5,10,7)
 const stones=[0x998770,0xb7a88e,0xbb9671,0xc0ad8e]
 for(const b of bridges){
  const south=b>0
  frame(river(b),b,0,0)
  const rise=x=>.51-.0097*x*x
  if(south){
   for(let j=-15;j<=15;j++)
    add(soft,j*.45,-.03,0,.458,.313,4.52,[0xac6840,0xbe824c,0xc5925c][(j+15)%3])
  }else{
   block(0,-.116,0,14,.32,4.48,0x6e6252)
   for(let j=-8;j<=8;j++)for(let i=-3;i<=3;i++)
    add(soft,j*.793+(i%2?.18:0),.032,i*.608,.785,.19,.602,stones[(j+18+i)%4])
  }
  for(const s of [-1,1]){
   const z=s*2.18
   // Assise maçonnée jusqu'au bord de l'eau.
   for(let j=-9;j<=9;j++){
    const x=j*.716
    add(soft,x,-.32-.012*x*x,z,.74,.5,.5,south?timber:stones[(j+9)%4],-.024*x)
    if(!south){
     add(soft,x,.148+rise(x)*.55,z,.729,.3+rise(x),.443,stones[(j+11)%4],-.019*x)
     add(soft,x,.38+rise(x),z,.73,.226,.539,stones[(j+10)%4],-.019*x)
    }
   }
   for(let j=-3;j<=3;j++){
    const x=j*2.15,h=rise(x)
    if(south||Math.abs(j)===3){
     const y=south?1.27+h:.89
     add(soft,x,y*.5,z,.31,y,.31,south?timber:0x95816b)
     add(soft,x,y,z,.382,.15,.382,south?0xd29352:0xb6a184)
     add(soft,x,y-.18,z,.328,.085,.328,ink)
    }
    if(j===3||!south)continue
    for(const dy of [.37,.94]){
     const mx=x+1.075
     add(soft,mx,rise(mx)+dy,z,2.25,.148,.19,dy>.5?0xac693f:timber,-.0194*mx)
    }
   }
   // Guirlandes latérales et cordages.
   for(const j of [-1,1]){
    const x=6.45*j,y=south?3.14:3.34
    block(x,y/2,z,.2,y,.2,timber)
    add(soft,x,y,z,.33,.15,.33,0xd19351)
    add(round,x,y+.127,z,.195,.11,.195,ink)
   }
   for(let i=-8;i<=8;i++){
    const x=i*.76,y=(south?1.93:2.22)+.023*x*x
    block(x,y,z,.82,.039,.037,ink,.046*x)
    if(south)add(pennant,x,y-.29,z,.59,.63,.1,[palette.tomato,palette.gold,palette.teal,0xe59072][(i+8)%4],.046*x)
    else if(i%2===0){
     block(x,y-.15,z,.032,.33,.034,ink)
     add(lamp,x,y-.5,z,.41,.526,.415,palette.gold)
     for(const dy of [.236,-.236])add(round,x,y-.5+dy,z,.225,.07,.224,ink)
     for(const dy of [-.094,0,.094])add(round,x,y-.5+dy,z,dy?.395:.421,.028,dy?.395:.421,0xffdb82)
    }
   }
  }
 }
 // Une corde transversale rend les fanions lisibles dès l'entrée du pont.
 frame(river(24)-6.45,24,Math.PI/2,0)
 for(let i=-4;i<=4;i++){
  const u=i*.484,y=2.89+.05*u*u
  block(u,y,0,.495,.032,.031,ink,u*.1)
  add(pennant,u,y-.22,0,.398,.487,.069,[palette.gold,palette.teal,palette.tomato][(i+4)%3],u*.1)
 }
 for(let i=0;i<640;i++){
  const z=rand()*126-63,s=i%2?1:-1
  const x=river(z)+s*(rand()*4)
  frame(x,z,0,-.565)
  block(0,0,0,.035,.01,rand()*.94+.1,i%3?0x9cdbcd:0xe6f3cc)
  if(i%4||bridges.some(b=>Math.abs(b-z)<3))continue
  frame(river(z)+s*(4.3+rand()*.6),z,0,-.59)
  add(leaf,0,.08,0,.85,.66,.72,0x9b9475)
  for(let j=0;j<3;j++)add(pine,j*.13,.43,0,.14,1+rand(),.13,0x678441,j*.16)
 }

 // Le moulin sur le coteau sert de point de repère visible depuis les deux ponts.
 const {x:millX,z:millZ}=windmill
 frame(millX,millZ,-.9)
 add(new T.CylinderGeometry(.31,.5,1,12),0,3.8,0,6,7.6,6,0xffe6bc,0,true)
 add(pine,0,8.85,0,5.6,3.3,5.6,0xbc4d30,0,true)
 add(round,0,7.48,0,5.2,.3,5.2,ink)
 for(let j=0;j<8;j++){
  frame(millX,millZ,j*Math.PI/4)
  block(0,4.6,2.44,.68,1.23,.14,timber,0,true)
 }
 const wheel=new T.Group()
 frame(millX,millZ,-.9)
 wheel.position.set(0,7,3.24).applyMatrix4(parent)
 wheel.rotation.y=-.9
 const sail=new T.MeshLambertMaterial({color:0xffe8b8})
 const pole=new T.MeshLambertMaterial({color:ink})
 for(let i=0;i<4;i++){
  const blade=new T.Group()
  blade.rotation.z=i*Math.PI/2
  wheel.add(blade)
  for(const [x,y,w,h,material] of [[0,2.4,.15,4.8,pole],[.54,3.25,.95,2.88,sail],[1,3.25,.06,2.94,pole]]){
   const part=new T.Mesh(box,material)
   part.position.set(x,y,0)
   part.scale.set(w,h,.14)
   part.castShadow=true
   blade.add(part)
  }
 }
 wheel.rotation.z=.55
 scene.add(wheel)
 obstacles.push(windmill)

 // Bosquets discontinus et vergers. Aucun tronc ni rocher sur les sentiers.
 const grove=buildGroves(scene,{add,block,leaf,frame,rand})
 function tree(x,z,h,kind,near=false){
  frame(x,z,rand()*6.28)
  grove.trunk(h,near)
  if(near){
   crown={x,z,r:h*.4,parts:[],hidden:false}
   crowns.push(crown)
  }
  grove.canopy(h,kind,near)
  crown=null
 }
 for(let j=0;j<4;j++)for(let k=-10;k<=10;k++){
  const x=j<2?k*8.6:(j===2?84:-84),z=j<2?(j===0?61:-61):k*6
  frame(j<2?x:Math.sign(x)*103,j<2?Math.sign(z)*79:z,0,0)
  add(lamp,0,-3,0,26+rand()*22,18+rand()*45,29,0x779864)
  for(let n=0;n<3;n++)tree(x+rand()*5-3,z+rand()*4-2,6+rand()*6,n===1?'oak':'fir')
 }
 // Conserver les emplacements des bosquets hors du périmètre agrandi.
 const planting=solidSites.map(site=>({...site.forecourt,r:site.model==='Fountain'?site.r:4.15}))
 planting.push(windmill)
 const built=(x,z,margin)=>solidSites.some(p=>p.model!=='Fountain'&&Math.hypot(x-p.x,z-p.z)<p.r+margin)
 for(let i=0;i<740;i++){
  const x=rand()*154-77,z=rand()*106-53
  if(Math.abs(x-river(z))<8 || pathDistance(x,z)<4 || planting.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+2.6))continue
  const rocky=i%5===0
  // Effectuer les mêmes tirages et garder les mêmes distances entre arbres hors de la place.
  skipPlant=inClearing(x,z)||built(x,z,3.9)
  if(rocky){
   frame(x,z,rand()*3)
   grove.rock(i)
  }else{
   const type= z<-8?'fir':x<-32?'blossom':x<0?'apple':i%3?'oak':'fir'
   tree(x,z,4.2+rand()*3.2,type,!skipPlant)
  }
  const trunk={x,z,r:rocky?1.38:.88}
  planting.push(trunk)
  if(!skipPlant)obstacles.push(trunk)
 }
 skipPlant=false
 for(let i=0;i<3400;i++){
  const x=rand()*158-79,z=rand()*110-55
  if(Math.abs(x-river(z))<5.7||pathDistance(x,z)<1.9)continue
  frame(x,z,rand()*6)
  if(inClearing(x,z)||built(x,z,3.3))continue
  grove.patch(x,z,i)
 }
 const bendGrass=grove.finish()
 const fly=buildSquare(scene,{frame,block,add,leaf,round})
 const arc=new T.QuadraticBezierCurve3(
  new T.Vector3(0,1.42,.74),new T.Vector3(0,1.54,1.03),new T.Vector3(0,.56,1.32)
 )
 const stream=new T.TubeGeometry(arc,14,.029,6,false)
 const ripple=new T.InstancedMesh(new T.RingGeometry(.9,1,24).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0xd9fff8}),6)
 const source=solidSites.find(s=>s.model==='Fountain')
 ripple.position.set(source.x,terrain(source.x,source.z),source.z)
 frame(source.x,source.z,0)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.sin(a)*1.98,z=Math.cos(a)*1.98
  add(lamp,x,.28,z,.72,.72+.21*Math.sin(a*7),.68,stones[i%4])
  if(i%3===0)continue
  add(lamp,x,.61+.082*Math.sin(a*7),z,.51,.19,.44,palette.pine)
  add(lamp,x*1.074,.744,z*1.074,.125,.129,.124,i%2?palette.gold:palette.cream)
 }
 scene.add(ripple)
 for(let i=0;i<6;i++){
  frame(source.x,source.z,i*Math.PI/3)
  add(stream,0,0,0,1,1,1,0x78d5d9)
  add(leaf,0,.575,1.32,.19,.075,.19,0xb7ecdb)
 }
 function animate(time){
  current.offset.set(.013*Math.sin(time*.49),time*.022)
  fly(time)
  wheel.rotation.z=.55-time*.25
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,r=.075+.15*((time*1.35+i*.37)%1)
   ripple.setMatrixAt(i,matrix.makeScale(r,1,r).setPosition(1.32*Math.sin(a),.58,1.32*Math.cos(a)))
  }
  ripple.instanceMatrix.needsUpdate=true
 }
 animate(0)
 obstacles.push(...posts,...furnishings,...porchCorners)
 const material=new T.MeshLambertMaterial({map:brushwork()})
 const foliage=new T.MeshLambertMaterial({map:leafy(),color:0xffffff})
 foliage.color.multiplyScalar(1.38)
 const plain=new T.MeshLambertMaterial()
 const glass=new T.MeshLambertMaterial({transparent:true,opacity:.38,depthWrite:false})
 for(const [geometry,instances] of batches){
  const surface=geometry.userData.verriere?glass:geometry.userData.feuillage?foliage:geometry.attributes.uv?material:plain
  const mesh=new T.InstancedMesh(geometry,surface,instances.length)
  instances.forEach(([m,c,tree],i)=>{
   mesh.setMatrixAt(i,m)
   mesh.setColorAt(i,new T.Color(c))
   if(tree)tree.parts.push({mesh,i,m})
  })
  mesh.castShadow=!geometry.userData.verriere
  mesh.receiveShadow=true
  scene.add(mesh)
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(outlines,3))
 scene.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:ink})))
 // Garder les troncs solides. Masquer uniquement les couronnes qui coupent la ligne de vue.
 const collapsed=new T.Matrix4().makeScale(0,0,0)
 function clearSight(pos,eye){
  bendGrass(pos)
  const dx=eye.x-pos.x,dz=eye.z-pos.z
  const lengthSq=dx*dx+dz*dz
  for(const tree of crowns){
   const x=tree.x-pos.x,z=tree.z-pos.z
   if(!tree.hidden && x*x+z*z>169)continue
   const t=Math.max(0,Math.min(1,(x*dx+z*dz)/lengthSq))
   const hide=Math.hypot(x-t*dx,z-t*dz)<tree.r+(tree.hidden ? .4 : .15)
   if(hide===tree.hidden)continue
   tree.hidden=hide
   for(const {mesh,i,m} of tree.parts){
    mesh.setMatrixAt(i,hide?collapsed:m)
    mesh.instanceMatrix.needsUpdate=true
   }
  }
 }
 return {obstacles,ground,animate,clearSight}
}
