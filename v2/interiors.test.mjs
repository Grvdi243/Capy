import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Raycaster,Vector3} from 'three'
import {solidSites} from './valley.js'
import {buildInterior,insideRoom,entranceZ} from './interiors.js'
import {indoorActors} from './actors.js'
import {clipPath,store,shopAnswer,balance,chairOffer,buyChair} from './store.js'
import {lines as fr} from './fr.js'
import {pages} from './story.js'
import {restore} from './arrival.js'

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
 assert.equal(shopAnswer('welcome','  Je voudrais de L’EAU !').next,'water')
 assert.equal(shopAnswer('welcome','Le fauteuil vert').next,'chair')
 assert.equal(shopAnswer('chair','De l’eau'),undefined)
 assert.equal(shopAnswer('welcome','inconnu'),undefined)
})
test('chaque réplique française et la cloche ont un enregistrement WAV local',()=>{
 for(const line of [...Object.values(fr),pages('chime')[0][1]]){
  assert.ok(line.id&&line.t)
  assert.equal(clipPath(line),'/Capy/v2/voix-fr/'+line.id+'.wav')
  const wav=readFileSync(new URL('./public/voix-fr/'+line.id+'.wav',import.meta.url))
  assert.equal(wav.toString('ascii',0,4),'RIFF')
  assert.equal(wav.toString('ascii',8,12),'WAVE')
  assert.ok(wav.length>1000,line.id)
 }
 for(const {line,options} of Object.values(store)){
  assert.equal(fr[line.id],line)
  for(const {id,t,next} of options){
   assert.ok(store[next]?.line.t)
   assert.equal(fr[id].t,t)
   assert.equal(fr[id].who,'player')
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
 assert.equal(shopAnswer('chair','Combien ça coûte ?').next,'price')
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
