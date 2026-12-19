import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {sites, bridges, river, terrain, trails, pathDistance, windmill} from './valley.js'

function meadow(scene, random) {
  const size=192
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')
  ctx.translate(1024,1024)
  ctx.scale(2048/size,2048/size)
  ctx.fillStyle='#92b966'
  ctx.fillRect(-96,-96,192,192)
  function patch(x,z,r,color){
    const brush=ctx.createRadialGradient(x,z,0,x,z,r)
    brush.addColorStop(0,color)
    brush.addColorStop(1,'transparent')
    ctx.fillStyle=brush
    ctx.fillRect(x-r,z-r,2*r,2*r)
  }
  for(let i=0;i<320;i++)patch(180*random()-90,140*random()-70,4+10*random(),i%2?'#d5d86a98':'#467f5977')
  for(const s of sites)patch(s.x,s.z,23,s.z>0?'#eada7775':'#3e79548c')
  ctx.lineJoin=ctx.lineCap='round'
  ctx.beginPath()
  for(let z=-96;z<=96;z++)ctx.lineTo(river(z),z)
  for(const [color,width] of [['#779e53',13],['#e6c690',11.4]]){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  ctx.beginPath()
  for(const line of trails){
    ctx.moveTo(...line[0])
    for(const p of line.slice(1))ctx.lineTo(...p)
  }
  for(const {x,z,door} of sites){
    ctx.moveTo(...door)
    ctx.lineTo(x,z)
  }
  for(const [color,width] of [['#c6c574',3.95],['#d8b576',3.48],['#efd19a',3.16]]){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  for(let i=0;i<36000;i++){
    ctx.fillStyle=i%2?'#79512c25':'#fffbdd35'
    ctx.fillRect(random()*168-84,random()*124-62,random()*.42,.12)
  }
  for(const s of sites)patch(s.x,s.z,5.5,'#4e3426c4')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const land=new T.PlaneGeometry(size,size,224,224).rotateX(-Math.PI/2)
  const attr=land.attributes.position
  for(let i=0;i<attr.count;i++)attr.setY(i,terrain(attr.getX(i),attr.getZ(i)))
  land.computeVertexNormals()
  const ground=new T.Mesh(land,new T.MeshLambertMaterial({map}))
  ground.receiveShadow=true
  scene.add(ground)
  const water=new T.Mesh(new T.PlaneGeometry(34,192).rotateX(-Math.PI/2),
    new T.MeshLambertMaterial({color:0x50b9b4}))
  water.position.y=-.58
  water.receiveShadow=true
  scene.add(water)
  return ground
}

export async function buildWorld(scene) {
 const {scene:models}=await new GLTFLoader().loadAsync(new URL('../design/village.glb',import.meta.url).href)
 const obstacles=[]
 let seed=942
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const ground=meadow(scene,rand)
 const box=new T.BoxGeometry(), round=new T.CylinderGeometry(.5,.5,1,24)
 const leaf=new T.IcosahedronGeometry(.5,0), pine=new T.ConeGeometry(.5,1,7)
 const batches=new Map(), outlines=[], matrix=new T.Matrix4(), point=new T.Vector3()
 const crowns=[]
 let crown=null
 const ink=0x493627, timber=0x754533
 let parent=new T.Matrix4()
 function add(shape,x,y,z,w,h,d,color,angle=0,edge=false){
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
 function label(name){
  const canvas=document.createElement('canvas')
  canvas.width=512; canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#563729';ctx.fillRect(0,0,512,128)
  ctx.strokeStyle='#e6bb7c';ctx.lineWidth=5;ctx.strokeRect(10,10,492,108)
  ctx.font='bold 62px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff4d8';ctx.fillText(name,256,84,465)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(3,.75),new T.MeshBasicMaterial({map}))
  sign.position.set(0,3.126,2.68);sign.applyMatrix4(parent);scene.add(sign)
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
 for(const site of sites){
  const {name,model,x,z,yaw}=site
  frame(x,z,yaw)
  place(model,x,z,yaw)
  if(model!=='Fountain')label(name)
  obstacles.push(site)
 }

 // Les deux rives ont des ponts de couleurs différentes. Les passerelles sont au niveau du chemin.
 for(const b of bridges){
  const paint=b>0?0xb54d32:0x296961
  frame(river(b),b,0,0)
  for(let k=-15;k<=15;k++){
   block(k*.45,0,0,.443,.25,4.55,k%3?0xb97844:0xd08b4c)
  }
  for(const s of [-1,1]){
   for(let j=-3;j<=3;j++){
    block(j*2.15,0,s*2.18,.21,2.7,.21,paint,0,true)
    block(j*2.15,1.34,s*2.18,.29,.12,.29,ink)
    if(Math.abs(j)===3){
     block(j*2.15,1.57,s*2.18,.34,.42,.34,0xffd675,0,true)
     add(pine,j*2.15,1.94,s*2.18,.73,.36,.73,ink)
    }
   }
   for(const y of [.48,1.12])block(0,y,s*2.18,13.3,.14,.15,paint,0,true)
  }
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
 function tree(x,z,h,kind,near=false){
  frame(x,z,rand()*6.28)
  block(0,h*.22,0,h*.08,h*.49,h*.08,timber)
  if(near){
   crown={x,z,r:h*.4,first:outlines.length,parts:[],hidden:false}
   crowns.push(crown)
  }
  if(kind==='fir'){
   for(let k=0;k<3;k++) add(pine,0,h*(.42+.18*k),0,h*(.64-.12*k),h*.52,h*(.64-.12*k),[0x346251,0x508550,0x82a95e][k],0,true)
  }else{
   const colors=kind==='blossom'?[0xc46b68,0xea9380,0xffb49b]:[0x578546,0x78a54e,0xacc454]
   for(let j=0;j<3;j++){
    add(leaf,(j-1)*h*.16,(j===1 ? .79 : .59)*h,0,h*.53,h*.53,h*.58,colors[j],0,true)
   }
   if(kind==='apple')for(let j=0;j<10;j++)add(leaf,(rand()-.5)*h*.48,h*(.47+rand()*.28),h*(j%2 ? .24 : -.24),.32,.34,.32,0xda502c)
  }
  if(crown){
   crown.end=outlines.length
   crown=null
  }
 }
 for(let j=0;j<4;j++)for(let k=-10;k<=10;k++){
  const x=j<2?k*8.6:(j===2?84:-84),z=j<2?(j===0?61:-61):k*6
  frame(j<2?x:Math.sign(x)*103,j<2?Math.sign(z)*79:z,0,0)
  add(leaf,0,-3,0,26+rand()*22,18+rand()*45,29,0x779864)
  for(let n=0;n<3;n++)tree(x+rand()*5-3,z+rand()*4-2,6+rand()*6,n===1?'oak':'fir')
 }
 for(let i=0;i<740;i++){
  const x=rand()*154-77,z=rand()*106-53
  if(Math.abs(x-river(z))<8 || pathDistance(x,z)<4 || obstacles.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+2.6))continue
  const rocky=i%5===0
  if(rocky){
   frame(x,z,rand()*3)
   add(leaf,0,.2,0,2.2,2,2.3,i%2?0xa89878:0x968670)
  }else{
   const type= z<-8?'fir':x<-32?'blossom':x<0?'apple':i%3?'oak':'fir'
   tree(x,z,4.2+rand()*3.2,type,true)
  }
  obstacles.push({x,z,r:rocky?1.38:.88})
 }
 for(let i=0;i<3400;i++){
  const x=rand()*158-79,z=rand()*110-55
  if(Math.abs(x-river(z))<5.7||pathDistance(x,z)<1.9)continue
  frame(x,z,rand()*6)
  add(pine,0,.15,0,.16,.41,.16,0x668d40,.29)
  add(pine,.14,.13,0,.15,.37,.15,0x769a45,-.35)
  if(i%2===0)add(leaf,0,.37,0,.26,.23,.26,z<0?0xc1a1cb:i%4?0xffcd48:0xfff8ea)
 }
 const arc=new T.QuadraticBezierCurve3(
  new T.Vector3(0,1.42,.74),new T.Vector3(0,1.54,1.03),new T.Vector3(0,.56,1.32)
 )
 const stream=new T.TubeGeometry(arc,14,.029,6,false)
 const ripple=new T.InstancedMesh(new T.RingGeometry(.9,1,24).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0xd9fff8}),6)
 const source=sites.find(s=>s.model==='Fountain')
 ripple.position.set(source.x,terrain(source.x,source.z),source.z)
 scene.add(ripple)
 for(let i=0;i<6;i++){
  frame(source.x,source.z,i*Math.PI/3)
  add(stream,0,0,0,1,1,1,0x78d5d9)
  add(leaf,0,.575,1.32,.19,.075,.19,0xb7ecdb)
 }
 function animate(time){
  wheel.rotation.z=.55-time*.25
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,r=.075+.15*((time*1.35+i*.37)%1)
   ripple.setMatrixAt(i,matrix.makeScale(r,1,r).setPosition(1.32*Math.sin(a),.58,1.32*Math.cos(a)))
  }
  ripple.instanceMatrix.needsUpdate=true
 }
 animate(0)
 const material=new T.MeshLambertMaterial()
 for(const [geometry,instances] of batches){
  const mesh=new T.InstancedMesh(geometry,material,instances.length)
  instances.forEach(([m,c,tree],i)=>{
   mesh.setMatrixAt(i,m)
   mesh.setColorAt(i,new T.Color(c))
   if(tree)tree.parts.push({mesh,i,m})
  })
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(outlines,3))
 scene.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:ink})))
 // Garder les troncs solides. Masquer uniquement les couronnes qui coupent la ligne de vue.
 const collapsed=new T.Matrix4().makeScale(0,0,0)
 const edges=lines.attributes.position
 const original=edges.array.slice()
 function clearSight(pos,eye){
  const dx=eye.x-pos.x,dz=eye.z-pos.z
  const lengthSq=dx*dx+dz*dz
  for(const tree of crowns){
   const x=tree.x-pos.x,z=tree.z-pos.z
   if(!tree.hidden && x*x+z*z>100)continue
   const t=Math.max(0,Math.min(1,(x*dx+z*dz)/lengthSq))
   const hide=Math.hypot(x-t*dx,z-t*dz)<tree.r+(tree.hidden ? .4 : .15)
   if(hide===tree.hidden)continue
   tree.hidden=hide
   for(const {mesh,i,m} of tree.parts){
    mesh.setMatrixAt(i,hide?collapsed:m)
    mesh.instanceMatrix.needsUpdate=true
   }
   if(hide)edges.array.fill(0,tree.first,tree.end)
   else edges.array.set(original.subarray(tree.first,tree.end),tree.first)
   edges.needsUpdate=true
  }
 }
 return {obstacles,ground,animate,clearSight}
}
