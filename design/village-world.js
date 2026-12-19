import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// Une seule texture pour les pavés. Le décalage d'un rang sur deux évite les joints continus.
function plaza(){
 const surface=document.createElement('canvas')
 surface.width=surface.height=1024
 const ctx=surface.getContext('2d')
 ctx.translate(512,512)
 ctx.fillStyle='#b29573'
 ctx.fillRect(-512,-512,1024,1024)
 const stones=['#e1c79f','#e3c9a5','#edd5ad','#d5ba95','#e6cda7']
 for(let row=4;row<20;row++){
  const radius=row*25.6
  const count=Math.floor(2*Math.PI*radius/46)
  const span=2*Math.PI/count
  for(let k=0;k<count;k++){
   const a=(k+.5*(row%2))*span
   const gap=.72/radius
   ctx.beginPath()
   ctx.arc(0,0,radius+25,a+gap,a+span-gap)
   ctx.arc(0,0,radius+.6,a+span-gap,a+gap,true)
   ctx.closePath()
   ctx.fillStyle=row===6||row===19?'#b89672':stones[(k*13+row*7+k*row)%stones.length]
   ctx.fill()
   ctx.strokeStyle='#ffecd080'
   ctx.stroke()
  }
 }
 const shadow=ctx.createRadialGradient(0,0,110,0,0,160)
 shadow.addColorStop(0,'#452e2288')
 shadow.addColorStop(1,'#452e2200')
 ctx.fillStyle=shadow
 ctx.fillRect(-160,-160,320,320)
 const map=new T.CanvasTexture(surface)
 map.colorSpace=T.SRGBColorSpace
 const disk=new T.Mesh(new T.CircleGeometry(8,96),new T.MeshLambertMaterial({map}))
 disk.rotation.x=-Math.PI/2
 disk.position.y=.024
 disk.receiveShadow=true
 return disk
}

// Coordonnées du plan converties en mètres, façades tournées vers la place.
export async function buildWorld(scene,sites){
 const {scene:models}=await new GLTFLoader().loadAsync(new URL('./village.glb',import.meta.url).href)
 const buildings=['Home','Porch','Market','Shop','Cafe','School']
 const stops=[], obstacles=[]
 const box=new T.BoxGeometry(), round=new T.CylinderGeometry(.5,.5,1,24)
 const leaf=new T.IcosahedronGeometry(.5,0), pine=new T.ConeGeometry(.5,1,7)
 const batches=new Map(), outlines=[], matrix=new T.Matrix4(), point=new T.Vector3()
 const ink=0x493627, timber=0x754533
 let parent=new T.Matrix4()
 function add(shape,x,y,z,w,h,d,color,angle=0,edge=false){
  matrix.makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z).premultiply(parent)
  if(!batches.has(shape)) batches.set(shape,[])
  batches.get(shape).push([matrix.clone(),color])
  if(edge){
   const lines=shape.userData.edges??=new T.EdgesGeometry(shape,30).attributes.position
   for(let i=0;i<lines.count;i++) outlines.push(...point.fromBufferAttribute(lines,i).applyMatrix4(matrix).toArray())
  }
 }
 const block=(...a)=>add(box,...a)
 function frame(x,z,yaw){parent.makeRotationY(yaw).setPosition(x,0,z)}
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
  mesh.position.set(x,0,z)
  mesh.rotation.y=yaw
  mesh.material=painted
  mesh.castShadow=mesh.receiveShadow=true
  mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry,52),contour))
  scene.add(mesh)
 }
 add(round,0,-.17,0,110,.32,110,0x96bf68)
 scene.add(plaza())
 for(let j=0;j<6;j++){
  const [name,mx,mz]=sites[j]
  const x=(mx-380)*.054,z=(mz-350)*.067,yaw=Math.atan2(-x,-z)
  frame(x,z,yaw)
  const dist=Math.hypot(x,z)
  block(0,.002,dist/2-2,3.3,.018,dist-4,0xeacd9a)
  place(buildings[j],x,z,yaw)
  label(name)
  stops.push({x:x* (1-4.8/dist),z:z*(1-4.8/dist),yaw})
  obstacles.push({x,z,r:4.15})
 }
 stops.push({x:0,z:3.5,yaw:0})
 obstacles.push({x:0,z:0,r:2.26})
 place('Fountain',0,0,.49)
 const arc=new T.QuadraticBezierCurve3(
  new T.Vector3(0,1.42,.74),new T.Vector3(0,1.54,1.03),new T.Vector3(0,.56,1.32)
 )
 const stream=new T.TubeGeometry(arc,14,.029,6,false)
 const ripple=new T.InstancedMesh(new T.RingGeometry(.9,1,24).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color:0xd9fff8}),6)
 scene.add(ripple)
 for(let i=0;i<6;i++){
  frame(0,0,i*Math.PI/3)
  add(stream,0,0,0,1,1,1,0x78d5d9)
  add(leaf,0,.575,1.32,.19,.075,.19,0xb7ecdb)
 }
 function water(time){
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,r=.075+.15*((time*1.35+i*.37)%1)
   ripple.setMatrixAt(i,matrix.makeScale(r,1,r).setPosition(1.32*Math.sin(a),.58,1.32*Math.cos(a)))
  }
  ripple.instanceMatrix.needsUpdate=true
 }
 water(0)
 let seed=182
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<200;i++){
  const a=rand()*6.283,r=21+rand()*18,h=4+rand()*8
  frame(Math.sin(a)*r,Math.cos(a)*r,a)
  block(0,h*.22,0,.45,h*.44,.45,timber)
  if(i%3)for(let k=0;k<3;k++) add(pine,0,h*(.42+.18*k),0,h*(.64-.12*k),h*.52,h*(.64-.12*k),[0x427158,0x5c905e,0x79a35e][k],0,true)
  else add(leaf,0,h*.63,0,h*.63,h,h*.63,0x95b85d,0,true)
 }
 for(let i=0;i<6;i++){
  const a=(i+.5)*Math.PI/3
  const x=Math.sin(a)*8.25,z=Math.cos(a)*8.25
  frame(x,z,a)
  obstacles.push({x,z,r:.94})
  add(round,0,1.65,0,.15,3.3,.15,ink)
  block(0,3.36,0,.56,.82,.56,0xffe59b,0,true)
  for(const s of [-.26,.26])for(const t of [-.26,.26])block(s,3.36,t,.06,.86,.06,ink)
  add(pine,0,3.94,0,1,.5,1,ink)
  for(let j=0;j<9;j++)add(leaf,rand()*2-1,.28,rand()*.9,.91,.79,.93,0x659746)
  if(i%2){
   const bx=x+Math.sin(a)*2.1,bz=z+Math.cos(a)*2.1
   frame(bx,bz,a)
   obstacles.push({x:bx,z:bz,r:1.55})
   for(const side of [-1,1]){
    block(side*1.04,.36,0,.13,.72,.62,ink)
    block(side*1.04,1,.29,.12,.91,.11,ink)
   }
   for(let k=0;k<3;k++){
    block(0,.73,k*.23-.24,2.65,.1,.19,timber,0,true)
    block(0,.95+k*.21,.24,2.65,.17,.1,0xb86c43,0,true)
   }
  }
 }
 for(let i=0;i<1200;i++){
  const a=rand()*Math.PI*2,r=8.5+rand()*11
  const x=Math.sin(a)*r,z=Math.cos(a)*r
  if(stops.slice(0,6).some(p=>Math.abs(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))<1.8))continue
  frame(x,z,a)
  add(pine,0,.13,0,.13,.32,.13,0x638d3e,.25)
  add(pine,.1,.1,0,.13,.29,.13,0x699746,-.38)
  if(i%3===0)add(leaf,0,.34,0,.2,.16,.2,i%2?0xffce44:0xfff6df)
 }
 const material=new T.MeshLambertMaterial()
 for(const [geometry,instances] of batches){
  const mesh=new T.InstancedMesh(geometry,material,instances.length)
  instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))})
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
 }
 const lines=new T.BufferGeometry()
 lines.setAttribute('position',new T.Float32BufferAttribute(outlines,3))
 scene.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:ink})))
 return {stops,obstacles,water}
}
