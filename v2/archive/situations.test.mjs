import {test} from 'node:test'
import assert from 'node:assert/strict'
import {steps,restore,recognizedText,proceed,coins} from './arrival.js'
import {course,exercises,fieldOptions,practiceInVillage,encounter} from './exercises.js'
import {classroom} from './conversations.js'
import {store} from './store.js'
import {meetingAt,waterTurns,helpLina,waterAnswer} from './lina.js'
import {chapterStep,drawSituations,orderAtShop,optionFor,target,normalize} from './situations.js'

const start=n=>({look:0,stage:'market',situations:drawSituations({},()=>n)})
const field=(p,unit)=>({...p,school:{unit,step:'field',done:[]}})
test('Alma présente les différentes réponses possibles avant le panier, les pommes et la commande',()=>{
 for(const [id,expected] of [['deliver',['deliver','hers']],['twoApples',['oneApple','twoApples','threeApples']],['askWater',['askWater','askSoup']]]){
  const answers=new Set()
  for(const n of [0,.5,.99]){
   const p=restore(field(start(n),id))
   const unit=course(p).field
   const answer=target(p,unit)
   answers.add(answer.id)
   assert.ok(unit.options.includes(answer),answer.id+' doit être entendu en classe')
   const next=practiceInVillage(p,unit.model,unit.turn,answer.id)
   assert.deepEqual(next.school.done,[id])
  }
  assert.deepEqual([...answers],expected)
 }
})
test('quand Junior cherche son propre panier, il ne renvoie pas à celui de Merveille',()=>{
 const p=field({...start(.99),stage:'basket'},'deliver')
 const visit=encounter(p,'Market')
 assert.equal(visit.line.id,'basketAgain')
 assert.notEqual(visit.again?.id,'ownerHint')
 assert.equal(target(p,course(p).field).id,'deliver')
})
test('les consignes ne contiennent ni la réponse espagnole ni sa traduction',()=>{
 const turns=[...exercises,...Object.values(steps),...Object.values(waterTurns),...Object.values(store),...Object.values(classroom)]
 for(const p of [start(0),start(.5),start(.99)]){
  turns.push(orderAtShop(p),chapterStep(steps,'market',p),chapterStep(steps,'news',p))
  for(const unit of exercises)turns.push({...unit,options:fieldOptions[unit.turn]})
  for(const key of Object.keys(waterTurns))turns.push(meetingAt(key,p))
 }
 for(const {goal,listenFor='',options=[],answer,accept} of turns){
  for(const line of [...options,answer,accept].filter(Boolean)){
   for(const phrase of [line.t,line.fr]){
    for(const text of [goal,listenFor])
     assert.ok(!normalize(text).includes(normalize(phrase)),line.id+' · '+text)
   }
  }
 }
})
test('les questions du chapitre ne changent pas après rechargement et le gain reste unique',()=>{
 for(const n of [0,.99]){
  let p=restore(start(n))
  assert.deepEqual(drawSituations(p,()=>1-n),p.situations)
  for(const stage of ['market','news']){
   const step=chapterStep(steps,stage,p)
   const correct=stage==='market'?(n?'hers':'deliver'):(n?'her':'me')
   assert.equal(step.answer.id,correct)
   for(const o of step.options){
    assert.equal(recognizedText(stage,o.t,p).id,o.id)
    assert.equal(proceed(stage,'Market',o.id,p)!==stage,o.id===correct)
   }
   for(const text of step.accepts)assert.equal(recognizedText(stage,text,p).id,correct)
   p=restore({...p,stage:proceed(stage,'Market',correct,p)})
  }
  assert.equal(coins(p.stage),12)
  assert.equal(proceed(p.stage,'Market','her',p),'done')
 }
 assert.equal(recognizedText('market','sí',start(.99)),undefined)
 assert.equal(recognizedText('news','Yo',start(.99)),undefined)
 assert.equal(restore({...start(0),situations:{apples:'constructor'}}).situations,undefined)
})
test('la quantité varie sans changer la leçon validée et la saisie suit les mêmes choix',()=>{
 for(const [index,n] of [0,.5,.99].entries()){
  const p=field(start(n),'twoApples')
  const expected=target(p,course(p).field)
  assert.equal(expected,optionFor(fieldOptions.apples,['una','dos','tres'][index],0))
  for(const answer of fieldOptions.apples){
   const next=practiceInVillage(p,'Market','apples',answer.id)
   if(answer===expected)assert.deepEqual(next.school.done,['twoApples'])
   else assert.equal(next,p)
  }
 }
})
test('soif ou faim, de la boutique au cadeau les objets et le récit restent cohérents',()=>{
 for(const n of [0,.99]){
  const p=field(start(n),'askWater')
  const request=meetingAt('request',p)
  assert.equal(request.line.id,n?'needSoup':'request')
  const asked=restore(helpLina(p,'KiteSquare','request','wait'))
  const task=orderAtShop(asked)
  for(const text of ['agua','sopa','jugo']){
   const option=optionFor(task.options,text,0)
   const updated=practiceInVillage(asked,'Shop','welcome',option.id)
   assert.equal(updated!==asked,text===(n?'sopa':'agua'))
  }
  const carrying=restore(helpLina(asked,'Shop','water','takeWater'))
  const give=waterAnswer('return',n?'Aquí tienes tu sopa':'Aquí tienes tu agua',carrying)
  assert.equal(waterAnswer('return',n?'Aquí tienes tu agua':'Aquí tienes tu sopa',carrying),undefined)
  const result=restore(helpLina(carrying,'KiteSquare','return',give.id))
  assert.deepEqual(result,{...p,water:'given'})
 }
 assert.equal(drawSituations({water:'asked'},()=>.99).meal,'askWater')
})
