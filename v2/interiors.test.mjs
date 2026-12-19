import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {Raycaster,Vector3} from 'three'
import {solidSites} from './valley.js'
import {buildInterior} from './interiors.js'
import {indoorActors} from './actors.js'
import {clipPath,otherVoice,recordedLines,store,shopAnswer} from './store.js'
import {steps,replies} from './arrival.js'

test('les six intérieurs ont un accès libre et un sol cliquable',()=>{
 const buildings=solidSites.filter(s=>s.model!=='Fountain')
 assert.equal(buildings.length,6)
 for(const site of buildings){
  const room=buildInterior(site.model)
  const people=indoorActors(room,site)
  room.scene.updateMatrixWorld()
  const ray=new Raycaster(new Vector3(0,4,2.4),new Vector3(0,-1,0))
  assert.equal(ray.intersectObject(room.ground).length>0,true,site.name)
  for(const ob of room.obstacles){
   assert.ok(Number.isFinite(ob.r)&&ob.r>0)
   for(let z=0;z<=2.4;z+=.2)assert.ok(Math.hypot(ob.x,ob.z-z)>ob.r,site.name)
  }
  assert.equal(people.occupied,!!site.scene||site.model==='Shop')
  if(site.model==='Shop'){
   people.update(0,true,null,'observe')
   room.scene.updateMatrixWorld()
   const tap=new Raycaster(new Vector3(0,1.56,2.4),new Vector3(0,0,-1))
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
