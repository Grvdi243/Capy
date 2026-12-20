import {test} from 'node:test'
import assert from 'node:assert/strict'
import {glosses,tokens,helpLevels,createHelp,helpKey} from './help.js'
import {lines} from './es.js'

test('les gloses ne modifient ni les sous-titres ni la ponctuation et chaque sens a sa réplique',()=>{
 for(const [id,words] of Object.entries(glosses)){
  const line=lines[id]
  const parts=tokens(line)
  assert.equal(parts.map(p=>p.text??p).join(''),line.t)
  for(const [word,sense] of Object.entries(words))
   assert.ok(parts.some(p=>p.text?.toLowerCase()===word&&p.meaning===sense),id+' / '+word)
 }
 for(const id of ['market','ownBasket','question','baker','askMeal','askDrink','belfrySeven','reason'])
  assert.ok(glosses[id])
})

test('le stockage local ne garde que les clés connues et les niveaux 1 à 4',()=>{
 assert.deepEqual(helpLevels({ad:3,water:5,hello:0,market:4,constructor:4,x:1,askMeal:'saisie'}),{market:4})
})

test('la traduction se reverrouille à la prochaine réplique et le maximum reste mémorisé',()=>{
 const previous=globalThis.localStorage
 const data=new Map()
 globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 try{
  const button={setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]}}
  const text={replaceChildren(){},append(){}}
  const aid=createHelp(button,()=>{})
  aid.start(lines.cafeTwo,text)
  assert.ok(button.hidden)
  assert.equal(data.size,0)
  aid.replay()
  assert.equal(button.hidden,false)
  assert.deepEqual(JSON.parse(data.get(helpKey)),{cafeTwo:1})
  button.onclick()
  aid.start(lines.cafeTwo,text)
  assert.ok(button.hidden)
  aid.replay()
  assert.deepEqual(JSON.parse(data.get(helpKey)),{cafeTwo:4})
  aid.start(lines.cafeFour,text)
  assert.ok(button.hidden)
  aid.unlock()
  assert.equal(button.hidden,false)
  assert.equal(button['aria-pressed'],'false')
 }finally{
  if(previous===undefined)delete globalThis.localStorage
  else globalThis.localStorage=previous
 }
})
