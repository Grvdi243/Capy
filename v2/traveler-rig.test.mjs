import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Object3D,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {animateTraveler} from './traveler-rig.js'

// Node ne décode pas les textures WebP. Lire le squelette et les animations
// du vrai GLB sans demander le chargement de ses images ni modifier le fichier.
async function loadRig(){
 const bytes=readFileSync(new URL('./public/modeles/neo.glb',import.meta.url))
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

test('Néo garde son échelle et son orientation après optimisation du GLB',async()=>{
 const {scene,animations}=await loadRig()
 assert.deepEqual(animations.map(a=>a.name).sort(),['idle','run','talk','walk','wave'])
 scene.updateMatrixWorld(true)
 const body=scene.getObjectByProperty('isSkinnedMesh',true)
 assert.equal(body.skeleton.bones.length,21)
 assert.ok(body.geometry.index.count/3<12000)
 const bounds=body.geometry.boundingBox.clone().applyMatrix4(body.matrixWorld)
 assert.ok(Math.abs(bounds.min.y)<.01)
 assert.ok(Math.abs(bounds.max.y-1.94)<.02)
 assert.ok(scene.getObjectByName('mouth').getWorldPosition(new Vector3()).z<0)
 assert.ok(readFileSync(new URL('./public/modeles/neo.glb',import.meta.url)).length<700000)
})

test('Les paupières se ferment puis se rouvrent pendant le repos et les gestes',async()=>{
 const {root,pose}=animateTraveler(await loadRig(),new Object3D(),new Object3D())
 function opening(){
  const top=root.getObjectByName('lid_top').getWorldPosition(new Vector3())
  return top.distanceTo(root.getObjectByName('lid_bottom').getWorldPosition(new Vector3()))
 }
 const rest=opening()
 for(const [frame,options] of [[28,{}],[116,{}],[16,{speech:1}],[34,{wave:true}]]){
  pose({time:frame/24,...options})
  assert.ok(opening()<rest*.05)
  pose({time:(frame+6)/24,...options})
  assert.ok(Math.abs(opening()-rest)<1e-5)
  pose({time:frame/24,...options,reduced:true})
  assert.ok(Math.abs(opening()-rest)<1e-5)
 }
})

test('Le maillage des deux yeux se ferme sans entraîner les sourcils',async()=>{
 const {root,pose}=animateTraveler(await loadRig(),new Object3D(),new Object3D())
 const skin=root.getObjectByProperty('isSkinnedMesh',true)
 const head=root.getObjectByName('head')
 const scale=841/1.94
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
  const x=225+p.x*scale,y=959-p.y*scale
  const eye=x>248?1:0
  if(Math.abs(x-(eye?291:204))>8)continue
  if(y>=298+4*eye&&y<=332.1+4*eye)eyes[eye].push(i)
  if(y>=260&&y<289)brows.push([i,head.worldToLocal(p)])
 }
 pose({time:28/24})
 root.updateMatrixWorld(true)
 for(const indices of eyes){
  assert.ok(indices.length>=4)
  const rows=indices.map(i=>head.worldToLocal(point(i)).y*scale)
  assert.ok(Math.max(...rows)-Math.min(...rows)<1.5)
 }
 assert.ok(brows.length>=2)
 for(const [i,rest] of brows)assert.ok(head.worldToLocal(point(i)).distanceTo(rest)<1e-5)
})

test('Un seul salut en entrant, interrompu par la parole et désactivé en mouvement réduit',async()=>{
 const {root,pose}=animateTraveler(await loadRig(),new Object3D(),new Object3D())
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

test('Néo joue les clips Blender et garde une pose fixe en mouvement réduit',async()=>{
 const asset=await loadRig()
 const {root,pose}=animateTraveler(asset,new Object3D(),new Object3D())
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

test('Néo peut porter la gourde et le panier sans dérive du bras',async()=>{
 const basket=new Object3D(),bottle=new Object3D()
 const {root,pose}=animateTraveler(await loadRig(),basket,bottle)
 assert.equal(basket.parent.name,'handL')
 assert.equal(bottle.parent.name,'hips')
 const rest=snapshot(root,'handL')
 const options={carrying:true,water:'carrying'}
 pose(options)
 assert.ok(basket.visible&&bottle.visible)
 const hold=snapshot(root,'handL')
 assert.notDeepEqual(hold,rest)
 for(let i=0;i<5;i++)pose(options)
 assert.deepEqual(snapshot(root,'handL'),hold)
 for(const running of [false,true])for(let i=0;i<16;i++){
  pose({...options,walk:1,running,phase:i*Math.PI/8*(running?1.5:1)})
  const up=new Vector3(0,1,0).applyQuaternion(basket.getWorldQuaternion(new Quaternion()))
  assert.ok(up.y>.999)
  // Le bord du panier doit rester à l'extérieur du caban.
  assert.ok(basket.getWorldPosition(new Vector3()).x>.46)
 }
 pose()
 assert.ok(!basket.visible&&!bottle.visible)
 assert.deepEqual(snapshot(root,'handL'),rest)
})
