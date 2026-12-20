import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Object3D,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {animateTraveler} from './traveler-rig.js'

// Node ne décode pas les textures WebP. Lire le squelette et les animations
// du vrai GLB sans demander le chargement de ses images ni modifier le fichier.
async function loadRig(id){
 const bytes=readFileSync(new URL('./public/modeles/'+id+'.glb',import.meta.url))
 const end=20+bytes.readUInt32LE(12)
 const json=JSON.parse(bytes.subarray(20,end))
 for(const mesh of json.meshes)for(const primitive of mesh.primitives)delete primitive.material
 bytes.fill(32,20,end)
 bytes.write(JSON.stringify(json),20,end-20)
 return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
}

function snapshot(root,part){
 root.updateMatrixWorld(true)
 return root.getObjectByName(part).matrixWorld.toArray().map(x=>Math.round(x*1e5))
}

for(const {name,id,height,hand,sign,center,sole,top,eyesAt,blinks} of [
 {name:'Néo',id:'neo',height:1.94,hand:'handL',sign:1,center:225,sole:959,top:118,
  eyesAt:[[181,298,332],[269,298,332]],blinks:[28,116]},
 {name:'Iris',id:'iris',height:1.96,hand:'handR',sign:-1,center:181,sole:957,top:147,
  eyesAt:[[117,320,352],[204,315,347]],blinks:[38,98]},
 {name:'Yara',id:'yara',height:1.85,hand:'handR',sign:-1,center:185,sole:959,top:194,
  eyesAt:[[131,325,358],[219,320,353]],blinks:[24,110]},
 {name:'Malo',id:'malo',height:1.94,hand:'handR',sign:-1,center:225,sole:965,top:80,
  eyesAt:[[181,252,282],[255,247,277]],blinks:[32,106]}
]){
test(name+' garde son échelle et son orientation après optimisation du GLB',async()=>{
 const {scene,animations}=await loadRig(id)
 assert.deepEqual(animations.map(a=>a.name).sort(),['idle','run','talk','walk','wave'])
 scene.updateMatrixWorld(true)
 const bounds=new Box3()
 let triangles=0
 scene.traverse(body=>{
  if(!body.isSkinnedMesh)return
  assert.equal(body.skeleton.bones.length,({neo:27,yara:25,malo:22})[id]??21)
  triangles+=body.geometry.index.count/3
  bounds.union(body.geometry.boundingBox.clone().applyMatrix4(body.matrixWorld))
 })
 assert.ok(triangles>0&&triangles<12000)
 assert.ok(Math.abs(bounds.min.y)<.01)
 assert.ok(Math.abs(bounds.max.y-height)<.02)
 assert.ok(scene.getObjectByName('mouth').getWorldPosition(new Vector3()).z<0)
 assert.ok(readFileSync(new URL('./public/modeles/'+id+'.glb',import.meta.url)).length<700000)
})

test(name+' cligne des yeux pendant le repos et les gestes',async()=>{
 const {root,pose}=animateTraveler(await loadRig(id),new Object3D(),new Object3D(),id)
 function opening(){
  const top=root.getObjectByName('lid_top').getWorldPosition(new Vector3())
  return top.distanceTo(root.getObjectByName('lid_bottom').getWorldPosition(new Vector3()))
 }
 const rest=opening()
 for(const [frame,options] of [[blinks[0],{}],[blinks[1],{}],[16,{speech:1}],[34,{wave:true}]]){
  pose({time:frame/24,...options})
  assert.ok(opening()<rest*.05)
  pose({time:(frame+6)/24,...options})
  assert.ok(Math.abs(opening()-rest)<1e-5)
  pose({time:frame/24,...options,reduced:true})
  assert.ok(Math.abs(opening()-rest)<1e-5)
 }
})

test(name+' ferme les deux yeux sans entraîner les sourcils',async()=>{
 const {root,pose}=animateTraveler(await loadRig(id),new Object3D(),new Object3D(),id)
 // Retrouver la peau par les poids des paupières, quel que soit l'ordre
 // dans lequel l'exporteur énumère les matériaux.
 let skin
 root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const lid=mesh.skeleton.bones.indexOf(root.getObjectByName('lid_top'))
  const {skinIndex,skinWeight}=mesh.geometry.attributes
  for(let i=0;i<skinIndex.count;i++){
   if(['getX','getY','getZ','getW'].some(get=>skinIndex[get](i)===lid&&skinWeight[get](i)>.01)){
    skin=mesh
    break
   }
  }
 })
 assert.ok(skin)
 const head=root.getObjectByName('head')
 const scale=(sole-top)/height
 const eyes=[[],[]],brows=[]
 root.updateMatrixWorld(true)
 function point(i){
  return skin.getVertexPosition(i,new Vector3()).applyMatrix4(skin.matrixWorld)
 }
 // Retrouver les sommets dans les coordonnées de la découpe, sans dépendre
 // de l'ordre des indices après soudure et optimisation du modèle.
 for(let i=0;i<skin.geometry.attributes.position.count;i++){
  const p=point(i)
  if(p.z<.17)continue
  const x=center+p.x*scale,y=sole-p.y*scale
  const eye=eyesAt.findIndex(([cx])=>Math.abs(x-cx)<=8)
  if(eye<0)continue
  const [,start,end]=eyesAt[eye]
  if(y>=start&&y<=end+.1)eyes[eye].push(i)
  if(y>=start-39&&y<start-9)brows.push([i,head.worldToLocal(p)])
 }
 pose({time:blinks[0]/24})
 root.updateMatrixWorld(true)
 for(const indices of eyes){
  assert.ok(indices.length>=4)
  const rows=indices.map(i=>head.worldToLocal(point(i)).y*scale)
  assert.ok(Math.max(...rows)-Math.min(...rows)<1.5)
 }
 assert.ok(brows.length>=2)
 for(const [i,rest] of brows)assert.ok(head.worldToLocal(point(i)).distanceTo(rest)<1e-5)
})

test(name+' salue une fois, sauf pendant la parole ou en mouvement réduit',async()=>{
 const {root,pose}=animateTraveler(await loadRig(id),new Object3D(),new Object3D(),id)
 const height=()=>root.getObjectByName('handL').getWorldPosition(new Vector3()).y
 const rest=height()
 pose({time:10,greeting:true})
 pose({time:11.35,greeting:true})
 assert.ok(height()>rest+.4)
 pose({time:17.35,greeting:true})
 assert.ok(Math.abs(height()-rest)<.1)
 for(const state of [{speech:1},{reduced:true}]){
  pose()
  pose({time:15,greeting:true})
  pose({time:15.5,greeting:true,...state})
  pose({time:16.35,greeting:true})
  assert.ok(Math.abs(height()-rest)<.1)
 }
})

test(name+' joue les clips Blender et garde une pose fixe en mouvement réduit',async()=>{
 const asset=await loadRig(id)
 const {root,pose}=animateTraveler(asset,new Object3D(),new Object3D(),id)
 for(const [options,part] of [
  [{time:.75},'spine'],[{walk:1,phase:1},'footL'],[{walk:1,running:true,phase:1},'footL'],
  [{jump:.5},'footR'],[{speech:1,time:.25},'mouth'],[{wave:true,time:.9},'handL']
 ]){
  pose()
  const idle=snapshot(root,part)
  pose(options)
  assert.notDeepEqual(snapshot(root,part),idle,JSON.stringify(options))
  pose({...options,reduced:true})
  assert.deepEqual(snapshot(root,part),idle)
 }
})

test(name+' porte la gourde et le panier de côtés opposés sans dérive du bras',async()=>{
 const basket=new Object3D(),bottle=new Object3D()
 const {root,pose}=animateTraveler(await loadRig(id),basket,bottle,id)
 assert.equal(basket.parent.name,hand)
 assert.equal(bottle.parent.name,'hips')
 const rest=snapshot(root,hand)
 const options={carrying:true,water:'carrying'}
 pose(options)
 assert.ok(basket.visible&&bottle.visible)
 const hold=snapshot(root,hand)
 assert.notDeepEqual(hold,rest)
 for(let i=0;i<5;i++)pose(options)
 assert.deepEqual(snapshot(root,hand),hold)
 for(const running of [false,true])for(let i=0;i<16;i++){
  pose({...options,walk:1,running,phase:i*Math.PI/8*(running?2.75:2)})
  const up=new Vector3(0,1,0).applyQuaternion(basket.getWorldQuaternion(new Quaternion()))
  assert.ok(up.y>.999)
  // Le bord du panier doit rester à l'extérieur du caban.
  assert.ok(sign*basket.getWorldPosition(new Vector3()).x>.46)
  assert.ok(sign*bottle.getWorldPosition(new Vector3()).x<-.25)
 }
 pose()
 assert.ok(!basket.visible&&!bottle.visible)
 assert.deepEqual(snapshot(root,hand),rest)
})
}

test('Néo garde des appuis et poignets symétriques au repos et lève le pan du côté du genou',async()=>{
 const {root,pose}=animateTraveler(await loadRig('neo'),new Object3D(),new Object3D())
 for(const part of ['upper_arm','forearm','hand','coat','thigh','shin','foot']){
  const left=root.getObjectByName(part+'L').getWorldPosition(new Vector3())
  const right=root.getObjectByName(part+'R').getWorldPosition(new Vector3())
  right.x=-right.x
  assert.ok(left.distanceTo(right)<.0001,part)
 }
 for(const [side,cycle] of [['L',.75],['R',.25]]){
  const panel=root.getObjectByName('coat'+side)
  const rest=panel.quaternion.clone()
  pose({walk:1,running:true,cycle})
  assert.ok(rest.angleTo(panel.quaternion)>.2)
  pose({reduced:true})
  assert.ok(rest.angleTo(panel.quaternion)<.001)
 }
})

test('Néo partage une seule image entre les cinq matériaux de Blender',()=>{
 const bytes=readFileSync(new URL('./public/modeles/neo.glb',import.meta.url))
 const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
 assert.ok(json.extensionsRequired.includes('KHR_mesh_quantization'))
 assert.equal(json.images.length,1)
 const mats=json.materials.map(m=>m.pbrMetallicRoughness)
 assert.equal(mats.length,5)
 assert.equal(new Set(mats.map(m=>m.baseColorTexture.index)).size,1)
 assert.ok(mats.some(m=>m.metallicFactor>.6))
 assert.ok(mats.some(m=>m.roughnessFactor<.2))
 assert.ok(mats.some(m=>m.roughnessFactor>.8))
})

test('Néo referme les doigts sur la poignée et les rouvre après la livraison',async()=>{
 const basket=new Object3D()
 const {root,pose}=animateTraveler(await loadRig('neo'),basket,new Object3D())
 const palm=root.getObjectByName('handL')
 const fingers=root.getObjectByName('gripL')
 const tips=root.getObjectByName('tipsL')
 const open=fingers.quaternion.clone(),straight=tips.quaternion.clone()
 assert.equal(fingers.parent,palm)
 assert.equal(tips.parent,fingers)
 for(let i=0;i<10;i++){
  pose({carrying:true,walk:1,cycle:i/10})
  assert.ok(Math.abs(open.angleTo(fingers.quaternion)-.63)<.001)
  assert.ok(Math.abs(straight.angleTo(tips.quaternion)-1.13)<.001)
  const grip=basket.getWorldPosition(new Vector3())
  assert.ok(fingers.getWorldPosition(new Vector3()).distanceTo(grip)<.04)
 }
 pose({carrying:false})
 assert.ok(open.angleTo(fingers.quaternion)<.001)
 assert.ok(straight.angleTo(tips.quaternion)<.001)
})

test('Les objets de quête conservent leurs points de prise et reposent sur le comptoir',async()=>{
 const {scene}=await loadRig('accessoires')
 for(const [name,ymin,ymax] of [['Panier',-.32,.017],['Gourde',-.13,.222]]){
  const mesh=scene.getObjectByName(name)
  assert.ok(mesh.isMesh)
  assert.ok(mesh.position.length()<.001)
  const bounds=new Box3().setFromObject(mesh)
  assert.ok(Math.abs(bounds.min.y-ymin)<.003)
  assert.ok(Math.abs(bounds.max.y-ymax)<.003)
 }
})

test('La cape, les tresses et la boussole de Yara suivent le pas et se figent en mouvement réduit',async()=>{
 const {root,pose}=animateTraveler(await loadRig('yara'),new Object3D(),new Object3D(),'yara')
 for(const [part,parent] of [['braidL','head'],['braidR','head'],['compass','spine'],['cape','spine']]){
  const bone=root.getObjectByName(part)
  assert.equal(bone.parent.name,parent)
  const rest=bone.quaternion.clone()
  for(const running of [false,true]){
   pose({walk:1,running,phase:3})
   assert.ok(rest.angleTo(bone.quaternion)>.03,part)
   pose({walk:1,running,phase:3,reduced:true})
   assert.ok(rest.angleTo(bone.quaternion)<.001,part)
  }
 }
})

test('La plume de Malo bouge dans sa broche sans déplacer son point d’attache',async()=>{
 const {root,pose}=animateTraveler(await loadRig('malo'),new Object3D(),new Object3D(),'malo')
 const feather=root.getObjectByName('feather')
 assert.equal(feather.parent.name,'head')
 const rest=feather.quaternion.clone(),pin=feather.position.clone()
 for(const state of [{time:.7},{walk:1,phase:2},{walk:1,running:true,phase:2},{wave:true,time:.9}]){
  pose(state)
  assert.ok(rest.angleTo(feather.quaternion)>.01)
  assert.ok(pin.distanceTo(feather.position)<1e-5)
  pose({...state,reduced:true})
  assert.ok(rest.angleTo(feather.quaternion)<.001)
 }
})

for(const [id,name,minY,minX,maxX] of [
 ['iris','d’Iris',.1,.09,.19],['yara','de Yara',.06,.15,.21],['malo','de Malo',.10,.11,.17]
]){
test('La main gauche '+name+' reste sur la bandoulière au-dessus de la besace',async()=>{
 const {root,pose}=animateTraveler(await loadRig(id),new Object3D(),new Object3D(),id)
 const hips=root.getObjectByName('hips'),wrist=root.getObjectByName('handL')
 for(const running of [false,true])for(let i=0;i<32;i++){
  pose({walk:1,running,phase:i*Math.PI/16*(running?2.75:2)})
  const p=hips.worldToLocal(wrist.getWorldPosition(new Vector3()))
  assert.ok(p.y>minY&&p.z>.29&&p.x>minX&&p.x<maxX)
 }
})
}
