import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restore} from './arrival.js'
import {exercises,course,study,practiceInVillage,encounter} from './exercises.js'
import {sites} from './valley.js'
import {lines as es} from './es.js'

const previous={look:1,stage:'done',ending:'passed',water:'given',chair:true,bell:'heard',intro:true}
const fieldSave=(unit,extra={})=>({...previous,...extra,school:{unit,step:'field'}})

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
  for(const [step,value] of [['discover',null],['meaning',answer.id],['build',answer.t]]){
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
 assert.deepEqual(p.school,{unit:'end'})
})

test('les conversations de la quête restent prioritaires quand elles permettent de pratiquer',()=>{
 assert.equal(encounter(fieldSave('helloBack',{stage:'observe'}),'Porch'),null)
 assert.equal(encounter(fieldSave('helloBack',{stage:'hello'}),'Porch'),null)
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
  ['slower','Cafe',es.cafeTwo,es.cafeTwo],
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
