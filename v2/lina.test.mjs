import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restore,steps} from './arrival.js'
import {greeting,waterTurns,waterJournal,waterAnswer,helpLina} from './lina.js'
import {balance,clipPath,otherVoice,recordedLines} from './store.js'
import {buildInterior} from './interiors.js'

test('la demande de Lina peut attendre et ne modifie ni le panier, ni les souvenirs, ni le solde',()=>{
 for(const stage of Object.keys(steps)){
  const start=restore({stage,look:1,reply:'direct',chair:true,aid:{hello:true}})
  assert.equal(waterJournal(start)?.model,stage==='done'?'KiteSquare':undefined)
  const visit=(p,turn,text)=>helpLina(p,'KiteSquare',turn,text)
  assert.equal(greeting(start.water),'meet')
  assert.equal(visit(start,'meet','Te, matondo'),start)
  assert.equal(visit(start,'request','Te, matondo'),start)
  assert.equal(visit(start,'return','Mayi ezali awa.'),start)
  assert.equal(helpLina(start,'Shop','water','Matondo mingi'),start)
  const asked=restore(visit(start,'request','Zela moke'))
  assert.deepEqual(asked,{...start,water:'asked'})
  assert.equal(greeting(asked.water),'promise')
  assert.equal(waterJournal(asked).model,'Shop')
  assert.equal(helpLina(asked,'Shop','water','Te, matondo'),asked)
  assert.equal(helpLina(asked,'Shop','welcome','Matondo mingi'),asked)
  const carrying=restore(helpLina(asked,'Shop','water','Matondo mingi'))
  assert.equal(greeting(carrying.water),'return')
  assert.equal(waterJournal(carrying).model,'KiteSquare')
  assert.equal(visit(carrying,'return','Zela moke'),carrying)
  for(const turn of ['return','pause']){
   const given=restore(visit(carrying,turn,'Mayi ezali awa.'))
   assert.deepEqual(given,{...start,water:'given'})
   assert.equal(greeting(given.water),'friend')
   assert.equal(waterJournal(given).model,'Home')
   assert.equal(visit(given,turn,'Mayi ezali awa.'),given)
   assert.equal(balance(given),balance(start))
  }
 }
 assert.deepEqual(restore({stage:'news',look:1,water:['given']}),{stage:'news',look:1})
})

test('la négation et la question directe conduisent à la même demande, à l’écrit et en choix',()=>{
 assert.equal(waterAnswer('meet',' Ozali na nzala? ').next,'thirst')
 assert.match(waterTurns.thirst.line.t,/^Te,/)
 assert.equal(waterAnswer('thirst','Olingi nini ?').next,waterAnswer('meet','OLINGI NINI').next)
 assert.equal(waterAnswer('request','inconnu'),undefined)
 const clips=new Set(recordedLines().map(clipPath))
 for(const [turn,{line,options}] of Object.entries(waterTurns)){
  assert.ok(clips.has(clipPath(line)),line.t)
  for(const {t,next} of options){
   assert.ok(waterTurns[next],next)
   assert.ok(clips.has(clipPath({who:otherVoice(line.who),t})),t)
   assert.equal(waterAnswer(turn,t).next,next)
  }
 }
})

test('au Verger, le cerf-volant reste unique et laisse le passage libre même avec le fauteuil',()=>{
 const home=buildInterior('Home')
 const count=home.scene.children.length
 const obstacles=home.obstacles.length
 home.hangKite()
 assert.equal(home.scene.children.length,count+1)
 assert.equal(home.obstacles.length,obstacles)
 home.deliverChair()
 const furnished=home.scene.children.length
 home.hangKite()
 assert.equal(home.scene.children.length,furnished)
 assert.equal(home.obstacles.length,obstacles+2)
})
