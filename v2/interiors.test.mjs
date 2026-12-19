import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Raycaster,Vector3} from 'three'
import {solidSites} from './valley.js'
import {buildInterior,insideRoom,entranceZ} from './interiors.js'
import {indoorActors} from './actors.js'
import {clipPath,otherVoice,recordedLines,store,shopAnswer,balance,chairOffer,buyChair} from './store.js'
import {steps,replies,restore} from './arrival.js'

test('les six intérieurs ont un accès libre et un sol cliquable',()=>{
 const buildings=solidSites.filter(s=>s.model!=='Fountain')
 assert.equal(buildings.length,6)
 for(const site of buildings){
  const room=buildInterior(site.model)
  const people=indoorActors(room,site)
  room.scene.updateMatrixWorld()
  // Parcourir les deux moitiés de la pièce et vérifier les limites du sol de 22 × 18 m.
  for(const x of [-10.2,0,10.2])for(const z of [-7.8,entranceZ,8.4]){
   assert.ok(insideRoom(x,z))
   const ray=new Raycaster(new Vector3(x,4,z),new Vector3(0,-1,0))
   assert.ok(ray.intersectObject(room.ground).length,site.name)
  }
  assert.equal(room.ground.geometry.parameters.width,22)
  assert.equal(room.ground.geometry.parameters.height,18)
  assert.ok(!insideRoom(11,0)&&!insideRoom(0,-9))
  for(const ob of room.obstacles){
   assert.ok(Number.isFinite(ob.r)&&ob.r>0)
   const z=Math.max(-4.5,Math.min(entranceZ,ob.z))
   assert.ok(Math.hypot(ob.x,ob.z-z)>ob.r,site.name)
  }
  assert.equal(people.occupied,!!site.scene||site.model==='Shop')
  if(site.model==='Shop'){
   people.update(0,true,null,'observe')
   room.scene.updateMatrixWorld()
   const tap=new Raycaster(new Vector3(0,1.56,entranceZ),new Vector3(0,0,-1))
   assert.equal(people.pick(tap),'mbayo')
  }
 }
})
test('la demande écrite désigne le bon objet au bon moment',()=>{
 assert.equal(shopAnswer('welcome','  Pesa ngai MAYI !').next,'water')
 assert.equal(shopAnswer('welcome','Tala oyo').next,'chair')
 assert.equal(shopAnswer('chair','Pesa ngai mayi'),undefined)
 assert.equal(shopAnswer('welcome','inconnu'),undefined)
})
test('les réponses du joueur et les répliques du vendeur ont un MP3 livré dans la démo',()=>{
 const paths=new Set(recordedLines().map(clipPath))
 for(const path of paths)assert.ok(existsSync('public/'+path),path)
 for(const step of Object.values(steps)){
  if(!step.options)continue
  for(const t of [...step.options,...step.accepts])
   assert.ok(paths.has(clipPath({who:otherVoice(step.line.who),t})),t)
 }
 for(const {t} of [...Object.values(replies),steps.basket.accept])
  assert.ok(paths.has(clipPath({who:'mbayo',t})),t)
 for(const {line,options,variants=[]} of Object.values(store)){
  assert.ok(paths.has(clipPath(line)))
  for(const {t,next} of [...options,...variants]){
   assert.ok(store[next]?.line.t)
   assert.ok(paths.has(clipPath({t,who:otherVoice(line.who)})))
  }
 }
})

test('le prix et la saisie ne débitent rien, la confirmation dépense une seule fois',()=>{
 const empty={stage:'observe',look:1}
 assert.equal(chairOffer(empty),'short')
 assert.equal(buyChair(empty),empty)
 assert.equal(restore({...empty,chair:true}).chair,undefined)
 const eligible=restore({stage:'done',look:0,chair:'true'})
 assert.equal(balance(eligible),12)
 assert.equal(chairOffer(eligible),'price')
 assert.equal(shopAnswer('price','Oui'),undefined)
 assert.equal(shopAnswer('chair','Talo boni ?').next,'price')
 const bought=restore(buyChair(eligible))
 assert.equal(chairOffer(bought),'owned')
 assert.equal(buyChair(bought),bought)
 assert.equal(balance(bought),4)
 assert.equal(balance(eligible),12)
})
test('un seul fauteuil livré, y compris si le Verger a déjà été visité',()=>{
 const home=buildInterior('Home')
 const before=home.obstacles.length
 const meshes=home.scene.children.length
 home.deliverChair()
 assert.equal(home.obstacles.length,before+2)
 const furnished=home.scene.children.length
 assert.ok(furnished>meshes)
 home.deliverChair()
 assert.equal(home.scene.children.length,furnished)
 assert.equal(home.obstacles.length,before+2)
 for(const block of home.obstacles.slice(before))assert.ok(block.x+block.r < -1.65)
})
