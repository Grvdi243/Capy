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
 assert.equal(body.skeleton.bones.length,19)
 assert.ok(body.geometry.index.count/3<12000)
 const bounds=body.geometry.boundingBox.clone().applyMatrix4(body.matrixWorld)
 assert.ok(Math.abs(bounds.min.y)<.01)
 assert.ok(Math.abs(bounds.max.y-1.94)<.02)
 assert.ok(scene.getObjectByName('mouth').getWorldPosition(new Vector3()).z<0)
 assert.ok(readFileSync(new URL('./public/modeles/neo.glb',import.meta.url)).length<700000)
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
