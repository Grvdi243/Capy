import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lines as es} from './es.js'
import {lines as fr} from './fr.js'
import {restore,steps,recognizedText,normalize} from './arrival.js'
import {classroom} from './conversations.js'
import {exercises,learned} from './exercises.js'
import {store,shopAnswer} from './store.js'
import {waterTurns,waterAnswer} from './lina.js'
import {pages} from './story.js'
import {tracksFor} from './tools/lines.mjs'

test('les conversations sont en espagnol et le journal intime reste en français',()=>{
 for(const [id,line] of Object.entries(es)){
  if(line.who==='narrator')assert.equal(line,fr[id])
  else{
   assert.equal(line.lang,'es')
   assert.equal(line.who,fr[id].who)
   assert.ok(line.fr&&line.t!==line.fr,id)
  }
 }
 assert.equal(pages('chime')[2][1],es.reason)
 const clips=tracksFor(es).filter(t=>t.lang==='es')
 assert.equal(new Set(clips.map(t=>t.id)).size,clips.length)
 assert.equal(clips.filter(t=>t.profile==='neo').length,Object.values(es).filter(l=>l.who==='player').length)
})

test('les six situations correspondent aux dialogues du monde et proposent une seule réponse cible',()=>{
 const turns=[steps.hello,steps.market,classroom.dictation,waterTurns.thirst,store.welcome,store.chair]
 assert.equal(exercises.length,turns.length)
 for(const [i,{answer,options,prompt}] of exercises.entries()){
  assert.equal(prompt,turns[i].line)
  assert.equal(new Set(options).size,3)
  assert.ok(options.includes(answer))
  assert.ok(turns[i].options.some(option=>option.id===answer.id))
  assert.ok(options.every(option=>option.who==='player'))
 }
})
test('les révisions ne remplacent ni les décisions ni les objets des anciennes parties',()=>{
 const before={look:3,intro:true,stage:'done',ending:'passed',bell:'heard',water:'given',chair:true}
 assert.deepEqual(restore(before),before)
 assert.deepEqual(restore({...before,spanish:['sell','sell','buy','unknown','helloBack']}),{...before,spanish:['helloBack','sell']})
 assert.deepEqual(learned('helloBack'),[])
 assert.deepEqual(learned(['constructor','buy',null]),[])
})
test('les variantes espagnoles ne valident ni une traduction française ni un achat',()=>{
 assert.notEqual(normalize('mañana'),normalize('manana'))
 assert.equal(recognizedText('hello','Bonjour'),undefined)
 assert.equal(recognizedText('hello','Buenos días'),es.helloBack)
 assert.equal(recognizedText('market','sí, aquí está'),es.deliver)
 assert.equal(shopAnswer('welcome','De l’eau'),undefined)
 assert.equal(shopAnswer('welcome','Una botella de agua, por favor.'),store.welcome.options[0])
 assert.equal(shopAnswer('price','Sí, me lo llevo.'),undefined)
 assert.equal(waterAnswer('meet','Tu as faim ?'),undefined)
})
