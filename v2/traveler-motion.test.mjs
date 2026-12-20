import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Object3D,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {advanceCycle,animateTraveler} from './traveler-rig.js'

// Garder les véritables poids de peau et les courbes des GLB. Comme pour
// traveler-rig.test.mjs, ignorer uniquement les matériaux WebP sous Node.
async function loadRig(id){
 const bytes=readFileSync(new URL('./public/modeles/'+id+'.glb',import.meta.url))
 const end=20+bytes.readUInt32LE(12)
 const json=JSON.parse(bytes.subarray(20,end))
 for(const mesh of json.meshes)for(const primitive of mesh.primitives)delete primitive.material
 bytes.fill(32,20,end)
 bytes.write(JSON.stringify(json),20,end-20)
 return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
}

function sole(root,side){
 root.updateMatrixWorld(true)
 const foot=root.getObjectByName('foot'+side)
 const point=({skin,i})=>skin.getVertexPosition(i,new Vector3()).applyMatrix4(skin.matrixWorld)
 const boot=[]
 root.traverse(skin=>{
  if(!skin.isSkinnedMesh)return
  const bone=skin.skeleton.bones.indexOf(foot)
  const {skinIndex,skinWeight}=skin.geometry.attributes
  for(let i=0;i<skinIndex.count;i++){
   if(skinIndex.getX(i)===bone&&skinWeight.getX(i)>.99)boot.push({skin,i,p:point({skin,i})})
  }
 })
 const base=Math.min(...boot.map(({p})=>p.y))
 const bottom=boot.filter(({p})=>p.y<base+.003).sort((a,b)=>a.p.z-b.p.z)
 assert.ok(bottom.length&&bottom.at(-1).p.z-bottom[0].p.z>.18,'Le talon et la pointe sont distincts')
 return ()=>[point(bottom[0]),point(bottom.at(-1))]
}

for(const id of ['neo','iris','yara','malo']){
 test(id+' garde le talon et la pointe au même endroit pendant chaque appui',async t=>{
  const {root,pose}=animateTraveler(await loadRig(id),new Object3D(),new Object3D(),id)
  let worst=0,slide=0,height=0
  for(const [side,center] of [['L',.25],['R',.75]]){
   root.position.z=0
   pose()
   const shoe=sole(root,side)
   for(const running of [false,true]){
    const stride=2*Math.PI*(running?2.75:2)/7
    // Intercaler des mesures entre les échantillons de l'export à 24 i/s.
    const half=running?1/16:3/24
    const step=2*half*stride/16
    let cycle=center-half,contact
    for(let i=0;i<=16;i++){
     if(i)cycle=advanceCycle(cycle,step,running)
     root.position.z=i*step
     pose({walk:1,running,cycle,time:i*step/(running?6.6:3.6)})
     root.updateMatrixWorld(true)
     const points=shoe()
     contact??=points
     for(const [j,p] of points.entries()){
      const drift=contact[j].distanceTo(p)
      worst=Math.max(worst,drift)
      slide=Math.max(slide,Math.abs(contact[j].z-p.z))
      height=Math.max(height,Math.abs(p.y))
      const label=side+' '+(running?'course':'marche')+' '+(j?'pointe':'talon')
      assert.ok(drift<.01,label+' glisse de '+drift+' m')
      assert.ok(Math.abs(contact[j].z-p.z)<.003,label+' glisse dans le sens de la marche')
      assert.ok(Math.abs(p.y)<.008,label+' est à '+p.y+' m du sol')
     }
    }
    pose({walk:1,running,cycle:(center+.5)%1})
    root.updateMatrixWorld(true)
    assert.ok(shoe().every(p=>p.y>.045),'La botte doit quitter le sol')
    pose({walk:1,running,cycle:.9999})
    root.updateMatrixWorld(true)
    const end=shoe()
    pose({walk:1,running,cycle:.0001})
    root.updateMatrixWorld(true)
    assert.ok(shoe().every((p,j)=>p.distanceTo(end[j])<.001),'La boucle doit être continue')
   }
  }
  t.diagnostic('Écarts maximaux en mm, déplacement '+(worst*1000).toFixed(2)+
   ', glissement avant-arrière '+(slide*1000).toFixed(2)+', hauteur '+(height*1000).toFixed(2))
 })
}

test('La distance après collision pilote la cadence, y compris au changement d’allure',()=>{
 const walk=advanceCycle(0,Math.PI/7,false)
 assert.equal(advanceCycle(walk,0,true),walk)
 const run=advanceCycle(walk,2.75*Math.PI/7,true)
 assert.ok(Math.abs(run-.75)<1e-8)
})

test('Un changement d’allure conserve la phase et permet d’interrompre un fondu',async()=>{
 const asset=await loadRig('neo')
 const create=()=>animateTraveler(asset,new Object3D(),new Object3D())
 const hero=create(),reference=create()
 const foot=rig=>rig.root.getObjectByName('footL').getWorldPosition(new Vector3())
 let cycle=.2
 hero.pose({walk:1,cycle,time:0})
 cycle=advanceCycle(cycle,6.6/60,true)
 const sprint={walk:1,cycle,running:true,time:1/60}
 hero.pose(sprint)
 reference.pose({walk:1,cycle})
 assert.ok(foot(hero).distanceTo(foot(reference))<1e-5,'La marche continue dès la première image')
 cycle=advanceCycle(cycle,6.6*.08,true)
 const middle={...sprint,cycle,time:sprint.time+.08}
 hero.pose(middle)
 const before=foot(hero)
 hero.pose({...middle,running:false})
 assert.ok(foot(hero).distanceTo(before)<1e-5,'Le fondu inverse repart de la pose affichée')
 hero.pose({...middle,running:false,time:middle.time+.17})
 reference.pose({walk:1,cycle})
 assert.ok(foot(hero).distanceTo(foot(reference))<1e-5,'La marche reprend sans décalage')
})

test('Un saut sur place anime les jambes et respecte le mouvement réduit',async()=>{
 const {root,pose}=animateTraveler(await loadRig('neo'),new Object3D(),new Object3D())
 const foot=()=>root.getObjectByName('footR').getWorldPosition(new Vector3())
 const rest=foot()
 let cycle=0,rise
 for(let i=1;i<=36;i++){
  cycle=advanceCycle(cycle,0,false,1/60)
  const time=i/60
  pose({cycle,time,jump:time*(5.6-7.5*time)})
  if(i===12)rise=foot()
 }
 assert.ok(foot().distanceTo(rise)>.1,'La réception diffère de la montée')
 pose({cycle,jump:.5,time:.61,reduced:true})
 assert.ok(foot().distanceTo(rest)<1e-5)
})
