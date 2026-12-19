import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Raycaster,Vector3} from 'three'
import {solidSites} from './valley.js'
import {buildInterior,insideRoom,entranceZ} from './interiors.js'
import {indoorActors} from './actors.js'
import {clipPath,store,shopAnswer,balance,chairOffer,buyChair} from './store.js'
import {lines as es} from './es.js'
import {pages} from './story.js'
import {restore,looks} from './arrival.js'
import {classroom} from './conversations.js'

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
  const solo={School:'alma',Shop:'mbayo'}[site.model]
  assert.equal(people.occupied,!!site.scene||!!solo)
  if(solo){
   people.update(0,true,{exchange:true,speaking:solo},'observe')
   room.scene.updateMatrixWorld()
   const tap=new Raycaster(new Vector3(0,1.56,entranceZ),new Vector3(0,0,-1))
   assert.equal(people.pick(tap),solo)
  }
 }
})
test('la demande écrite désigne le bon objet au bon moment',()=>{
 assert.equal(shopAnswer('welcome','  Quisiera AGUA !').next,'water')
 assert.equal(shopAnswer('welcome','El sillon verde').next,'chair')
 assert.equal(shopAnswer('chair','De l’eau'),undefined)
 assert.equal(shopAnswer('welcome','inconnu'),undefined)
})
test('la voix suit la sauvegarde, y compris dans le carnet, sans modifier les habitants ni la cloche',()=>{
 const voices=['-neo','','-yara','-malo']
 assert.equal(looks.length,voices.length)
 for(const line of [...Object.values(es),pages('chime')[0][1]]){
  assert.ok(line.id&&line.t)
  const player=['narrator','player'].includes(line.who)
  const recordings=[]
  for(const index of looks.keys()){
   const {look}=restore({look:index,stage:'basket'})
   const file=line.id+(player?voices[index]:'')+'.wav'
   const folder=line.who&&line.who!=='narrator'?'voix-es/':'voix-fr/'
   assert.equal(clipPath(line,look),'/Capy/v2/'+folder+file)
   if(!player&&index)continue
   const wav=readFileSync(new URL('./public/'+folder+file,import.meta.url))
   assert.equal(wav.toString('ascii',0,4),'RIFF')
   assert.equal(wav.toString('ascii',8,12),'WAVE')
   assert.ok(wav.length>1000,file)
   if(line.id!=='chime'){
    const data=wav.indexOf('data')+8
    assert.ok(data>=44,file)
    assert.equal(wav.readUInt32LE(24),24000,file)
    assert.equal(wav.readUInt16LE(22),1,file)
    assert.equal(wav.readUInt16LE(34),16,file)
    const seconds=(wav.length-data)/wav.readUInt32LE(28)
    assert.ok(seconds>0.15&&seconds<20,file)
    let peak=0
    for(let i=data;i<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)))
    assert.ok(peak>250&&peak<32000,file)
   }
   assert.ok(!recordings.some(other=>other.equals(wav)),file)
   recordings.push(wav)
  }
 }
})
test('Alma peut relire la commande à deux débits, sans prérequis',()=>{
 const choose=(key,id)=>classroom[key].options.find(option=>option.id===id).next
 const start=choose('schoolWelcome','introduce')
 const slow=choose(start,'slower')
 const normal=choose(start,'repeat')
 const length=key=>readFileSync(new URL('./public/voix-es/'+classroom[key].line.id+'.wav',import.meta.url)).length
 assert.ok(length(slow)>length(normal))
 assert.equal(choose(slow,'repeat'),normal)
 assert.equal(choose(normal,'slower'),slow)
 for(const key of [slow,normal]){
  assert.equal(classroom[key].line.who,'alma')
  assert.equal(choose(key,'thankYou'),'lessonEnd')
 }
})
test('les répliques de la boutique renvoient à leur enregistrement',()=>{
 for(const {line,options} of Object.values(store)){
  assert.equal(es[line.id],line)
  for(const {id,t,next} of options){
   assert.ok(store[next]?.line.t)
   assert.equal(es[id].t,t)
   assert.equal(es[id].who,'player')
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
 assert.equal(shopAnswer('price','Sí, me lo llevo'),undefined)
 assert.equal(shopAnswer('chair','cuanto cuesta').next,'price')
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
