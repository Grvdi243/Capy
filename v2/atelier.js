import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const ball=new T.SphereGeometry(1,18,14)
export const bead=new T.SphereGeometry(1,9,7)
export const drum=new T.CylinderGeometry(1,1,1,18)
export const box=new T.BoxGeometry()
export const soft=new RoundedBoxGeometry(1,1,1,1,.18)
export const ring=new T.TorusGeometry(1,.13,7,24)
export const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.89})

// Géométries partagées en entrée. Une seule surface colorée par articulation en sortie.
export function part(draw){
 const pieces=[],pivot=new T.Object3D()
 draw((shape,color,x=0,y=0,z=0,w=1,h=1,d=1,rz=0,rx=0,ry=0)=>{
  pivot.position.set(x,y,z)
  pivot.scale.set(w,h,d)
  pivot.rotation.set(rx,ry,rz,'YXZ')
  pivot.updateMatrix()
  const piece=shape.clone().applyMatrix4(pivot.matrix)
  const n=piece.attributes.position.count
  if(!piece.index)piece.setIndex(Array.from({length:n},(_,i)=>i))
  if(!piece.attributes.normal)piece.computeVertexNormals()
  for(const key of Object.keys(piece.attributes))if(!['position','normal','color'].includes(key))piece.deleteAttribute(key)
  if(color!=null||!piece.attributes.color){
   const rgb=new T.Color(color??0xfff0cc)
   const colors=new Float32Array(3*n)
   for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
   piece.setAttribute('color',new T.BufferAttribute(colors,3))
  }
  pieces.push(piece)
 })
 return mergeGeometries(pieces,false)
}

// Tube à section variable. Transporte le repère le long du fil sans vriller le maillage.
export function cordon(points,rayon,segments=7){
 const path=points.map(p=>new T.Vector3(...p))
 const vertices=[],faces=[]
 let side=new T.Vector3(0,0,1)
 for(let i=0;i<path.length;i++){
  const t=new T.Vector3().subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]).normalize()
  if(Math.abs(t.dot(side))>.999)side.set(Math.abs(t.x)<.8?1:0,Math.abs(t.x)<.8?0:1,0)
  const up=new T.Vector3().crossVectors(t,side).normalize()
  side.crossVectors(up,t).normalize()
  const r=Array.isArray(rayon)?rayon[i]:rayon
  for(let j=0;j<segments;j++){
   const a=j*2*Math.PI/segments
   const p=path[i].clone().addScaledVector(side,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a))
   vertices.push(p.x,p.y,p.z)
   if(i){
    const l=i*segments+j,k=i*segments+(j+1)%segments
    faces.push(l-segments,k-segments,l,l,k-segments,k)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(faces)
 g.computeVertexNormals()
 return g
}

const ink=0x291822
export function oeil(hair,feminin=false){
 return part(add=>{
  add(ball,0xffefda,0,0,.002,.071,.061,.021)
  add(ball,0x391b19,0,-.001,.02,.045,.052,.012)
  add(ball,0x97502b,0,-.008,.027,.039,.043,.011)
  add(ball,0x200f12,0,.003,.033,.031,.038,.011)
  add(bead,0xfff9ec,-.015,.022,.044,.0095,.01,.004)
  add(bead,0xffdaae,.019,-.02,.042,.004,.004,.003)
  add(cordon(Array.from({length:11},(_,i)=>{
   const a=(i/10)*Math.PI
   return [.067*Math.cos(a),.054*Math.sin(a)+.002,.007]
  }),feminin?.008:.005),hair)
 })
}

export function visage(skin,hair,style,full=true){
 const neo=style==='neo'
 const fem=['iris','yara','merveille','lina','alma'].includes(style)
 const face=new T.SphereGeometry(1,36,26)
 const p=face.attributes.position
 const colors=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  // Joues pleines et léger dégradé aux pommettes, sans texture.
  const blush=Math.max(z,0)*Math.exp(-((Math.abs(x)-.64)**2+(y+.2)**2)*14)
  const c=new T.Color(skin).lerp(new T.Color(0xcd4b35),blush*.52).multiplyScalar(1-.15*Math.max(0,-y))
  colors.push(c.r,c.g,c.b)
  p.setX(i,x*(1+.07*Math.exp(-((y+.34)**2)*10)))
 }
 face.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const dark=new T.Color(skin).multiplyScalar(.64)
 return part(add=>{
  add(face,null,0,0,0,.346,.326,.317)
  add(ball,skin,0,-.055,.316,.052,.038,.045)
  add(ball,skin,0,-.032,.303,.037,.061,.034)
  const eyes=full?oeil(hair,fem):null
  for(const s of [-1,1]){
   add(ball,skin,s*.337,-.016,0,.078,.099,.063)
   add(ball,dark,s*.354,-.018,.043,.044,.066,.021,0,0,s*.27)
   add(bead,skin,s*.342,-.045,.055,.027,.039,.016)
   if(style==='iris'||style==='lina')for(let j=0;j<7;j++){
    const x=.148+.018*j,y=-.064+.019*Math.cos(4*j)
    add(bead,dark,s*x,y,.318*Math.sqrt(1-(x/.36)**2-(y/.326)**2),.004,.0037,.004)
   }
   if(!full)continue
   add(eyes,null,s*.133,.008,.292,1,1,1,0,0,s*.38)
   add(cordon([[s*.059,.109,.295],[s*.088,.123,.285],[s*.141,.126,.263],[s*.179,.119,.247],[s*.212,.101,.226]],[.009,neo?.019:.015,neo?.021:.016,.014,.003]),hair)
   if(fem)add(bead,ink,s*.194,.04,.268,.02,.006,.007,s*.6)
  }
  if(full){
   const smile=style==='iris'
   add(cordon(Array.from({length:13},(_,i)=>{
    const x=(i-6)/6
    return [x*.094,-.135+x*x*.021+x*.004,.29-.005*x*x]
   }),Array.from({length:13},(_,i)=>.002+(smile?.014:.004)*Math.sin(i*Math.PI/12))),0x5d231e)
   if(smile)add(ball,0xfff1de,0,-.128,.301,.056,.008,.005)
  }
 })
}
