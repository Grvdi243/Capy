import {test} from 'node:test'
import assert from 'node:assert/strict'
import {restore,steps} from './arrival.js'
import {greeting,waterTurns,waterJournal,waterAnswer,helpLina} from './lina.js'
import {balance} from './store.js'
import {buildInterior} from './interiors.js'

test('la demande de Lina peut attendre et ne modifie ni le panier, ni les souvenirs, ni le solde',()=>{
 for(const stage of Object.keys(steps)){
  const start=restore({stage,look:1,reply:'direct',chair:true,aid:{hello:true}})
  assert.equal(waterJournal(start)?.model,stage==='done'?'KiteSquare':undefined)
  const visit=(p,turn,text)=>helpLina(p,'KiteSquare',turn,text)
  assert.equal(greeting(start.water),'meet')
  assert.equal(visit(start,'meet','noThanks'),start)
  assert.equal(visit(start,'request','noThanks'),start)
  assert.equal(visit(start,'return','bring'),start)
  assert.equal(helpLina(start,'Shop','water','takeWater'),start)
  const asked=restore(visit(start,'request','wait'))
  assert.deepEqual(asked,{...start,water:'asked'})
  assert.equal(greeting(asked.water),'promise')
  assert.equal(waterJournal(asked).model,'Shop')
  assert.equal(helpLina(asked,'Shop','water','noThanks'),asked)
  assert.equal(helpLina(asked,'Shop','welcome','takeWater'),asked)
  const carrying=restore(helpLina(asked,'Shop','water','takeWater'))
  assert.equal(greeting(carrying.water),'return')
  assert.equal(waterJournal(carrying).model,'KiteSquare')
  assert.equal(visit(carrying,'return','laterOn'),carrying)
  for(const turn of ['return','pause']){
   const given=restore(visit(carrying,turn,'bring'))
   assert.deepEqual(given,{...start,water:'given'})
   assert.equal(greeting(given.water),'friend')
   assert.equal(waterJournal(given).model,'Home')
   assert.equal(visit(given,turn,'bring'),given)
   assert.equal(balance(given),balance(start))
  }
 }
 assert.deepEqual(restore({stage:'news',look:1,water:['given']}),{stage:'news',look:1})
})

test('la négation et la question directe conduisent à la même demande, à l’écrit et en choix',()=>{
 assert.equal(waterAnswer('meet',' Tu as faim? ').next,'thirst')
 assert.match(waterTurns.thirst.line.t,/^Non,/)
 assert.equal(waterAnswer('thirst','Qu’est-ce qu’il te faut ?').next,waterAnswer('meet','QU’EST-CE QU’IL TE FAUT').next)
 assert.equal(waterAnswer('request','inconnu'),undefined)
 for(const [turn,{line,options}] of Object.entries(waterTurns)){
  assert.equal(line.who,'lina')
  for(const {t,next,who} of options){
   assert.ok(waterTurns[next],next)
   assert.equal(who,'player')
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
