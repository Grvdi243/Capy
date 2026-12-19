import * as T from 'three'

// Coordonnées du plan converties en mètres, façades tournées vers la place.
export function buildWorld(scene,sites){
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
  sign.position.set(0,2.95,2.64);sign.applyMatrix4(parent);scene.add(sign)
 }
 function cottage(name,roof,i){
  block(0,1.8,0,6,3.6,4.8,0xffe6b7,0,true)
  block(0,.22,0,6.12,.44,4.91,0xb99878)
  block(0,1.25,2.45,1.44,2.5,.18,timber,0,true)
  block(0,1.22,2.56,1.16,2.36,.1,roof,0,true)
  add(leaf,.4,1.16,2.7,.16,.16,.16,0xffcf57)
  for(const s of [-1,1]){
   block(s*2.9,1.85,2.43,.2,3.7,.18,timber)
   block(s*1.72,4.36,0,3.95,.28,5.7,roof,-s*.48,true)
   for(let j=0;j<5;j++)block(s*(.36+j*.68),5.24-j*.35,0,.08,.08,5.69,timber)
   block(s*1.98,1.66,2.46,1.36,1.6,.18,timber,0,true)
   for(const v of [-1,1])for(const u of [-1,1])
    block(s*1.98+v*.29,1.66+u*.36,2.565,.49,.61,.06,0x84b9b6)
   block(s*1.98,.83,2.73,1.56,.36,.48,timber,0,true)
   for(let k=-2;k<=2;k++)add(leaf,s*1.98+k*.29,1.08,2.78,.42,.42,.39,k%2?0xe3664e:0x719650)
  }
  for(let k=0;k<15;k++)block(0,3.63+k*.1,0,6-k*.385,.11,4.82,0xffdfaa)
  for(const s of [-1,1]){
   block(s*1.52,4.33,2.52,3.49,.12,.19,timber,-s*.48)
   block(s*.47,1.27,2.619,.025,2.15,.016,timber)
  }
  if(i===1||i===5){
   block(0,4.15,2.47,.72,.72,.15,timber,Math.PI/4,true)
   block(0,4.15,2.56,.52,.52,.06,0x85bcbc,Math.PI/4)
  }
  block(0,3.52,2.47,6.27,.17,.22,timber)
  block(1.95,4.68,-1,.76,2,.8,0xb87050,0,true)
  block(1.95,5.7,-1,.9,.18,.94,timber)
  if([2,3,4].includes(i)){
   for(let k=-5;k<=5;k++){
    const c=k%2?roof:0xfff2d5
    block(k*.56,2.53,3.1,.56,.12,1.32,c)
    block(k*.56,2.39,3.74,.56,.31,.12,c,0,true)
   }
  }
  label(name)
 }
 add(round,0,-.17,0,110,.32,110,0x96bf68)
 add(round,0,.002,0,16,.035,16,0xe6c79a)
 for(let j=0;j<6;j++){
  const [name,mx,mz,color]=sites[j]
  const x=(mx-380)*.054,z=(mz-350)*.067,yaw=Math.atan2(-x,-z)
  frame(x,z,yaw)
  const dist=Math.hypot(x,z)
  block(0,.002,dist/2-2,3.3,.018,dist-4,0xeacd9a)
  cottage(name,color,j)
  stops.push({x:x* (1-4.8/dist),z:z*(1-4.8/dist),yaw})
  obstacles.push({x,z,r:4.15})
 }
 stops.push({x:0,z:3.5,yaw:0})
 for(let ring=0;ring<3;ring++){
  const n=32+ring*6
  for(let k=0;k<n;k++){
   frame(0,0,k*2*Math.PI/n)
   block(0,.03,5.6+ring*.64,1.04,.04,.57,k%2?0xd4b68f:0xedd3a9)
  }
 }
 frame(0,0,0)
 obstacles.push({x:0,z:0,r:2.26})
 for(const [w,h,y,c] of [[3.9,.26,.13,0x937760],[3.6,.42,.36,0xe3c49e],[3.24,.05,.59,0x50c5ce],[.68,1.2,1.14,0xb68c6e],[1.84,.22,1.68,0xecd2a2],[1.6,.05,1.81,0x63c7d6]])
  add(round,0,y,0,w,h,w,c,0,true)
 add(leaf,0,2.13,0,.58,.72,.58,0xffb345)
 for(let i=0;i<8;i++){
  frame(0,0,i*Math.PI/4)
  add(round,0,1.13,.91,.055,1.1,.055,0x86dce1)
 }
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
 return {stops,obstacles}
}
