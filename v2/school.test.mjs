import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restore} from './arrival.js'
import {exercises,course,study,practiceInVillage,encounter} from './exercises.js'
import {forLook,looks} from './characters.js'
import {tracksFor} from './tools/lines.mjs'
import {sites} from './valley.js'
import {lines as es} from './es.js'

const previous={look:1,stage:'done',ending:'passed',water:'given',chair:true,bell:'heard',intro:true}
const ids=exercises.map(e=>e.answer.id)
const fieldSave=(unit,extra={})=>({...previous,...extra,school:{unit,step:'field',done:ids.slice(0,ids.indexOf(unit))}})

test('un ancien carnet, même rempli, conserve les quêtes et commence à la première leçon',()=>{
 const full={...previous,spanish:exercises.map(e=>e.answer.id)}
 for(const school of [null,{},'end',{unit:'constructor',step:'field'},{unit:'sell',step:'done'}]){
  const saved=restore({...full,school})
  assert.deepEqual(saved,full)
  assert.equal(course(saved).index,0)
  assert.equal(course(saved).step,'discover')
 }
})

test('chaque leçon se reprend après rechargement et exige la bonne réplique au bon endroit',()=>{
 let p=previous
 for(const [index,unit] of exercises.entries()){
  const {answer,model,turn}=unit
  assert.ok(sites.some(s=>s.model===model))
  assert.equal(course(p).index,index)
  assert.equal(study(p,unit,'build',answer.t),p)
  assert.equal(study(p,exercises[(index+1)%exercises.length],'discover'),p)
  assert.deepEqual(course(p).done,ids.slice(0,index))
  const steps=[['discover',null],['meaning',unit.meanings[0]],['build',answer.t]]
  if(index){
   assert.ok(course(p).done.includes(unit.recall))
   steps.unshift(['recall',unit.recall])
  }
  for(const [step,value] of steps){
   assert.equal(course(p).step,step)
   assert.equal(course(p).field,null)
   assert.equal(practiceInVillage(p,model,turn,answer.id),p)
   if(value)assert.equal(study(p,unit,step,'erreur'),p)
   p=restore(study(p,unit,step,value))
  }
  assert.equal(course(p).field,unit)
  assert.equal(study(p,unit,'discover'),p)
  assert.equal(practiceInVillage(p,'School',turn,answer.id),p)
  assert.equal(practiceInVillage(p,model,'autre',answer.id),p)
  assert.equal(practiceInVillage(p,model,turn,'autre'),p)
  p=restore(practiceInVillage(p,model,turn,answer.id))
  assert.equal(practiceInVillage(p,model,turn,answer.id),p)
  assert.deepEqual(p,{...previous,school:p.school})
 }
 assert.equal(course(p).index,exercises.length)
 assert.equal(course(p).task,undefined)
 assert.equal(study(p,exercises[0],'discover'),p)
 assert.deepEqual(p.school,{unit:'end',done:ids})
})

test('les conversations de la quête restent prioritaires quand elles permettent de pratiquer',()=>{
 for(const stage of ['observe','hello']){
  const p=fieldSave('helloBack',{stage})
  assert.equal(encounter(p,'Porch').line,es.firstHello)
  assert.equal(practiceInVillage(p,'Porch','hello','helloBack').stage,'basket')
 }
 assert.equal(encounter(fieldSave('deliver',{stage:'market'}),'Market'),null)
 assert.equal(encounter(fieldSave('need',{water:undefined}),'KiteSquare'),null)
 for(const id of ['askWater','sell'])assert.equal(encounter(fieldSave(id),'Shop'),null)
 const after=practiceInVillage(fieldSave('need'),'KiteSquare','thirst','need')
 assert.equal(course(after).task.answer,es.askWater)
})

test('les anciens habitants ont un autre échange et Junior peut ralentir son histoire au café',()=>{
 for(const [unit,model,line,reply] of [
  ['helloBack','Porch',es.helloAgain,es.helloReply],
  ['deliver','Market',es.basketAgain,es.basketThanks],
  ['slower','Cafe',es.firstCoffee,es.firstCoffee],
  ['myName','KiteSquare',es.writeName,es.signKite],
  ['noThanks','Porch',es.offerSlice,es.saveSlice],
  ['twoApples','Market',es.howMany,es.countTwo],
  ['need','KiteSquare',es.knot,es.knotHelp]
 ]){
  const progress=fieldSave(unit)
  const visit=encounter(progress,model)
  assert.equal(visit.line,line)
  assert.equal(visit.reply,reply)
  assert.equal(!!visit.slow,unit==='slower')
  assert.equal(encounter(progress,'School'),null)
  assert.equal(encounter(previous,model),null)
 }
})

test('l’ancienne fin débloque uniquement les trois nouvelles leçons, dans l’ordre',()=>{
 const legacy=['helloBack','deliver','slower','need','askWater','sell']
 let p=restore({...previous,school:{unit:'end'}})
 assert.deepEqual(new Set(course(p).done),new Set(legacy))
 for(const id of ['myName','noThanks','twoApples']){
  const {task,done}=course(p)
  assert.equal(task.answer.id,id)
  p=restore(practiceInVillage({...p,school:{unit:id,step:'field',done}},task.model,task.turn,id))
 }
 assert.deepEqual(p.school,{unit:'end',done:ids})
 for(const [n,id] of legacy.entries()){
  for(const step of ['meaning','build','field']){
   const state=restore({...previous,school:{unit:id,step}})
   assert.equal(course(state).step,step)
   assert.equal(course(state).task.answer.id,id)
   assert.deepEqual(new Set(course(state).done),new Set(legacy.slice(0,n)))
   assert.deepEqual(restore(state),state)
  }
 }
 const partial=restore({...previous,school:{unit:'deliver',step:'discover'}})
 assert.equal(course(partial).task.answer.id,'myName')
 const corrupt=restore({...previous,school:{unit:'end',done:['helloBack','helloBack','constructor']}})
 assert.deepEqual(course(corrupt).done,['helloBack'])
 assert.equal(course(corrupt).task.answer.id,'myName')
})

test('le prénom de la phrase, de la correction et de la piste correspond au personnage choisi',()=>{
 const tracks=tracksFor(es)
 const unit=exercises.find(e=>e.answer.id==='myName')
 for(const [look,{name,id}] of looks.entries()){
  const line=forLook(unit.answer,look)
  assert.equal(line.t,'Me llamo '+name+'.')
  assert.equal(line.fr,'Je m’appelle '+name+'.')
  assert.equal(tracks.find(t=>t.id.startsWith('myName')&&t.profile===id).t,line.t)
  const p={look,stage:'basket',school:{unit:'myName',step:'build',done:['helloBack']}}
  assert.equal(study(p,unit,'build','Me llamo Alma.'),p)
  assert.equal(course(study(p,unit,'build',line.t)).step,'field')
 }
})

test('faire répéter est possible sans valider le ralentissement, refuser une tarte ne refuse pas le panier',()=>{
 const coffee=fieldSave('slower')
 assert.equal(practiceInVillage(coffee,'Cafe','coffee','repeat'),coffee)
 const basket=fieldSave('noThanks',{stage:'basket',reply:'apology'})
 const after=practiceInVillage(basket,'Porch','offer','noThanks')
 assert.equal(after.reply,'apology')
 assert.equal(after.stage,'basket')
 assert.equal(course(after).task.answer.id,'deliver')
})
