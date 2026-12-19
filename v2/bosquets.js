import * as T from 'three'
import {terrain} from './valley.js'
import {palette} from './palette.js'
import {trailDetails} from './sentiers.js'

const tour=2*Math.PI
const tronc=new T.CylinderGeometry(.28,.5,1,7,1,true)
const tige=new T.CylinderGeometry(.32,.43,1,5)
const baie=new T.SphereGeometry(.5,6,4)
const dôme=new T.SphereGeometry(.5,9,6)
const étage=new T.SphereGeometry(.5,16,5)
const lointain=new T.SphereGeometry(.5,6,4)
const aiguille=new T.ConeGeometry(.5,1,8)
const racine=new T.SphereGeometry(.5,6,3)

// Le bord festonné retombe sous chaque étage. La cime reste très arrondie.
function modeler(g,déforme){
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const [r,h]=déforme(Math.atan2(x,z),y,Math.hypot(x,z))
  p.setX(i,x*r)
  p.setY(i,h)
  p.setZ(i,z*r)
 }
 g.computeVertexNormals()
}
modeler(étage,(a,y,r)=>{
 const f=Math.cos(a*8),ourlet=y<-.35&&r>.1
 if(ourlet)return [1.51+.105*f,-.377-.071*f]
 if(y<-.45)return [1,-.402]
 return [y>.3 ? .442:y>0 ? .482:.831+.04*f,y]
})
modeler(dôme,(a,y,r)=>[1+.077*Math.cos(5*a+4*y)+.058*Math.sin(3*a),y+.061*r*Math.cos(3*a)])

// Trois feuilles bombées par bouquet, réunies en une seule géométrie légère.
function trèfle(){
 const points=[],indices=[]
 for(let i=0;i<3;i++){
  const a=i*tour/3,s=Math.sin(a),c=Math.cos(a),base=points.length/3
  points.push(.284*s,.143,.284*c)
  for(let j=0;j<7;j++){
   const b=j*tour/7,u=.213*Math.sin(b),v=.246+.329*Math.cos(b)
   points.push(s*v+c*u,-v*.526,c*v-s*u)
   indices.push(base,base+1+j,base+1+(j+1)%7)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
const feuilles=trèfle()

// Quelques lames et une corolle colorée par sommet. Le pli central accroche le soleil.
function bouquet(style){
 const positions=[],colors=[]
 function face(color,...points){
  const c=new T.Color(color)
  for(const p of points){
   positions.push(...p)
   colors.push(c.r,c.g,c.b)
  }
 }
 const bruyère=style==='bruyère'
 for(let i=0;i<(bruyère?11:6);i++){
  const a=i*2.39996,x=Math.sin(a),z=Math.cos(a),r=.088+.056*(i%3)
  const h=.214+.084*(i%4)
  const base=[x*r*.42,-.036,z*r*.42],g=[x*r-z*.047,h*.36,z*r+x*.047],d=[x*r+z*.047,h*.36,z*r-x*.047]
  const tip=[x*r*1.63,h,z*r*1.63]
  face(i%2?0x739336:0x5b842f,base,d,g)
  face(i%2?0xa9bc46:0x8eaf45,g,d,tip)
 }
 if(bruyère){
  for(let i=0;i<6;i++){
   const a=i*tour/5,x=i===5?0:Math.sin(a),z=i===5?0:Math.cos(a),y=i===5 ? .616:.484+.082*Math.sin(i*7)
   for(let j=0;j<5;j++){
    const u=j*tour/5,v=(j+1)*tour/5
    const l=[x*.193+.076*Math.sin(u),y,z*.193+.076*Math.cos(u)]
    const r=[x*.193+.076*Math.sin(v),y,z*.193+.076*Math.cos(v)]
    face(j%2?0x995391:0xab6297,l,r,[x*.107,.192,z*.107])
    face(j%2?0xdc95c2:0xcc7cb3,l,r,[x*.234,y+.16,z*.234])
   }
  }
 }else if(style!=='herbe'){
  const c=style==='souci'?0xffc33b:style==='pavot'?0xe35131:0xfff0cc
  const centre=[0,.368,0]
  face(0x688935,[-.021,0,0],[.021,0,0],centre)
  face(0x688935,[0,0,-.021],[0,0,.021],centre)
  for(let i=0;i<5;i++){
   const a=i*tour/5,b=(i+1)*tour/5,x=Math.sin(a),z=Math.cos(a)
   const l=[x*.076-z*.064,.387,z*.076+x*.064],r=[x*.076+z*.064,.387,z*.076-x*.064]
   face(c,centre,r,l)
   face(c,l,r,[x*.138,.409,z*.138])
   face(0xf39422,[0,.418,0],[x*.058,.389,z*.058],[Math.sin(b)*.058,.389,Math.cos(b)*.058])
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

function parterre(scene,touffes){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const grille=new Map(),cellule=(x,z)=>Math.floor(x/3)*256+Math.floor(z/3)
 for(const [style,plantes] of touffes){
  const instances=new T.InstancedMesh(bouquet(style),mat,plantes.length)
  instances.receiveShadow=true
  plantes.forEach(({x,z,s},i)=>{
   const m=new T.Matrix4().makeRotationY(x*17+z).scale(new T.Vector3(s,s,s)).setPosition(x,terrain(x,z),z)
   instances.setMatrixAt(i,m)
   const k=cellule(x,z)
   if(!grille.has(k))grille.set(k,[])
   grille.get(k).push({x,z,instances,i,m})
  })
  scene.add(instances)
 }
 const réduit=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 const proches=new Set(),m=new T.Matrix4()
 let px,pz
 return ({x,z})=>{
  if(x===px&&z===pz&&!réduit?.matches)return
  px=x;pz=z
  for(const p of proches){
   p.instances.setMatrixAt(p.i,p.m)
   p.instances.instanceMatrix.needsUpdate=true
  }
  proches.clear()
  if(réduit?.matches){px=undefined;return}
  const k=cellule(x,z)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const caseLocale=grille.get(k+i*256+j)
   if(!caseLocale)continue
   for(const p of caseLocale){
    const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz
    if(d2>=1)continue
    // Seule la colonne verticale fléchit. Le pied reste à sa place.
    const courbe=(1-d2)**2
    m.copy(p.m)
    m.elements[4]=dx*courbe*1.44
    m.elements[6]=dz*courbe*1.44
    m.elements[5]*=1-.64*courbe
    p.instances.setMatrixAt(p.i,m)
    p.instances.instanceMatrix.needsUpdate=true
    proches.add(p)
   }
  }
 }
}

export function buildGroves(scene,outils){
 const {add,leaf,rand}=outils
 const touffes=new Map()
 function trunk(h,près){
  add(tronc,0,h*.22,0,h*.11,h*.52,h*.11,0x855033)
  if(!près)return
  for(const s of [-1,1]){
   add(tronc,h*s*.064,h*.378,0,h*.052,h*.251,h*.052,0x855033,-s*.59)
   add(racine,h*s*.048,.092,0,h*.119,.401,h*.096,0x79502d,s*.63)
  }
 }
 function canopy(h,type,près){
  if(type==='fir'){
   for(let k=0;k<3;k++){
    const w=h*(.737-.119*k)
    add(près?étage:aiguille,0,h*(.394+.186*k),0,w,h*.462,w,[0x315e4d,0x54834c,0x85a854][k])
   }
   return
  }
  const floraison=type==='blossom'
  const teintes=floraison?[0xc46b68,0xf5a790,0xe68c76]:[0x4e7a37,0x96b43e,0x709a3d]
  for(let j=0;j<3;j++){
   const x=(j-1)*.177,y=j===1 ? .768:.596
   add(près?dôme:lointain,x*h,y*h,0,h*.536,h*.518,h*.583,teintes[j])
   if(!près)continue
   // Les petits bouquets qui dépassent cassent la silhouette de la couronne.
   for(let i=0;i<4;i++){
    const a=2.39996*i+3.1*j
    const r=.243-.015*i
    const c=floraison?i%2?0xffbe94:0xf49888:i%2?0xa6bc42:0x84a83a
    add(feuilles,h*(x+Math.sin(a)*r),h*(y+.103+i*.038),h*r*Math.cos(a),h*.196,h*.216,h*.212,c,-.63*Math.sin(a))
   }
  }
  // Deux tirages par pomme, même pour les arbres masqués.
  if(type==='apple')for(let j=0;j<10;j++){
   const x=(rand()-.5)*h*.48,y=h*(.47+rand()*.28),z=h*(j%2 ? .24:-.24)
   add(baie,x,y,z,.348,.364,.351,j%3?0xdd4224:0xf17632)
   add(leaf,x+.049,y+.179,z,.168,.069,.101,0x5b853a,.382)
  }
 }
 function rock(i){
  add(lointain,0,.211,0,2.214,1.9,2.314,i%2?0xa89878:0x968670)
  add(lointain,.015,.871,.035,1.58,.673,1.654,0x849e42)
  for(const s of [-1,1]){
   add(leaf,s*.723,.176,.46,.962,.78,.863,0x918270)
   add(leaf,s*.676,.431,.44,.67,.29,.557,0x769439)
  }
 }
 function patch(x,z,i,bord=false){
  const style=!bord&&i%29===0?'bruyère':i%2?'herbe':i%10===0?'pavot':i%4?'souci':'pâquerette'
  if(!touffes.has(style))touffes.set(style,[])
  const s=(bord ? .813:1.074)+.195*Math.cos(3.43*x+z)
  touffes.get(style).push({x,z,s})
  if(bord||i%43!==0)return
  // Pieds ivoire, chapeaux orangés et petites taches crème.
  for(let k=0;k<3;k++){
   const x=.29*k-.245,h=k===1 ? .475:.285,z=k===1?-.216:.121
   add(tige,x,h*.45,z,h*.32,h,h*.32,palette.parchment)
   add(baie,x,h,z,h*.941,h*.541,h*.941,0xfa9243)
   for(const j of [-1,1])add(leaf,x+h*.202*j,h*1.181,z+h*.211,.071,.061,.071,palette.cream)
  }
 }
 function finish(){
  trailDetails(outils,patch)
  return parterre(scene,touffes)
 }
 return {trunk,canopy,rock,patch,finish}
}
