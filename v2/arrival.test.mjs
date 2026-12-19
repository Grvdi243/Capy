import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clue,coins,looks,proceed,restore,reward,steps,recognizedText,remember,memory,finishChapter,followBell} from './arrival.js'
import {stages,dialogue} from './conversations.js'
import {pages} from './story.js'
import {lines as fr} from './fr.js'
import {createTraveler} from './traveler.js'

test('les personnages gardent une pose valide au repos, en préécoute, en marche et en saut',()=>{
 const hero=createTraveler()
 const outfits=new Set()
 for(const look of looks.keys()){
  hero.select(look)
  const meshes=[]
  hero.root.traverse(o=>{if(o.isMesh)meshes.push(o.geometry.id)})
  outfits.add(meshes.join(','))
  for(const [walk,jump,speech] of [[0,0,0],[0,0,1],[1,0,0],[1,.85,0]]){
   hero.pose({walk,jump,speech,phase:1.3,carrying:true})
   hero.root.updateMatrixWorld()
   hero.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 assert.equal(outfits.size,looks.length)
})

test('le parcours ne se valide ni par visite ni dans le désordre',()=>{
 assert.equal(proceed('observe','Market','observe'),'observe')
 assert.equal(proceed('observe','Porch','helloBack'),'observe')
 assert.equal(proceed('observe','Porch','observe'),'hello')
 assert.equal(proceed('hello','Porch','farewellNow'),'hello')
 assert.match(clue('hello','farewellNow'),/Au revoir/)
 assert.equal(proceed('market','Porch','deliver'),'market')
 assert.equal(proceed('news','Market','deliver'),'news')
})
test('les anciennes sauvegardes conservent leurs objets et leurs indices, jamais le texte saisi',()=>{
 const old={look:2,stage:'done',chair:true,water:'given',reply:'polite',aid:{hello:true,market:false,news:true}}
 assert.deepEqual(restore({...old,answer:'texte'}),old)
 const current=restore({...old,ending:'constructor',bell:'heard'})
 assert.deepEqual(current,old)
 assert.equal(finishChapter(current,'shared').chair,true)
})
test('la saisie reconnaît les variantes françaises et les réponses incorrectes proposées',()=>{
 assert.equal(recognizedText('hello','  BONJOUR  Merveille ! '),fr.helloBack)
 assert.equal(recognizedText('market','Voici le panier.'),fr.deliver)
 assert.equal(recognizedText('news'," C'est   moi…"),fr.me)
 assert.equal(recognizedText('news','C’est Merveille'),fr.her)
 for(const t of ['C’est moi ou toi ?', 'Je', '', 'C’est moi puis autre chose'])
  assert.equal(recognizedText('news',t),undefined)
})
test('un seul chemin complet avec reprise à chaque étape et récompense unique',()=>{
 let stage='observe'
 for(const [site,action,next] of [
  ['Porch','observe','hello'],['Porch','helloBack','basket'],['Porch','take','market'],
  ['Market','deliver','news'],['Market','me','done']
 ]){
  assert.equal(coins(stage),0)
  stage=proceed(stage,site,action)
  assert.equal(stage,next)
  for(const look of looks.keys())assert.deepEqual(restore({stage,look}),{stage,look})
 }
 assert.equal(coins(stage),reward)
 assert.equal(coins(proceed(stage,'Market','me')),reward)
})
test('une sauvegarde locale invalide ne donne aucun gain',()=>{
 for(const bad of [null,{}, {look:-1},{look:'0'},{look:looks.length}])assert.equal(restore(bad),null)
 assert.deepEqual(restore({look:0,stage:'constructor'}),{look:0,stage:'observe'})
 assert.deepEqual(restore({look:0,stage:['done']}),{look:0,stage:'observe'})
})
test('seule une décision de dialogue explicite laisse un souvenir à la Treille',()=>{
 const offered={look:0,stage:'basket'}
 for(const reply of ['Pardon','apology','',undefined,'Non'])
  assert.equal(remember(offered,'Porch',reply),offered)
 assert.equal(remember(offered,'Market','direct'),offered)
 const hello={look:1,stage:'hello'}
 assert.equal(remember(hello,'Porch','direct'),hello)
 assert.deepEqual(restore({...hello,reply:'direct'}),hello)
 assert.deepEqual(restore({...offered,reply:'n’importe quoi'}),offered)
 const polite=restore(remember(offered,'Porch','polite'))
 assert.equal(memory(polite,'Porch',true).line,fr.polite)
 assert.notEqual(memory(polite,'Porch').mood,'cool')
 assert.equal(memory(polite,'Market'),null)
 assert.equal(proceed(polite.stage,'Porch',steps.basket.accept.id),'market')
})
test('les excuses apaisent Merveille et Junior ne connaît que la livraison',()=>{
 const refused=restore(remember({look:1,stage:'basket'},'Porch','direct'))
 assert.equal(memory(refused,'Porch',true).line,fr.blunt)
 assert.equal(memory(refused,'Porch').mood,'cool')
 assert.equal(coins(refused.stage),0)
 const forgiven=restore(remember(refused,'Porch','apology'))
 assert.equal(memory(forgiven,'Porch').mood,'warm')
 const delivered=restore({...forgiven,stage:'done'})
 assert.match(memory(delivered,'Porch').goal,/excuses/)
 assert.deepEqual(memory(delivered,'Market'),memory({stage:'done'},'Market'))
 assert.equal(memory(delivered,'Cafe'),null)
 assert.equal(remember(delivered,'Porch','direct'),delivered)
 assert.equal(coins(delivered.stage),reward)
})
test('les choix proposés et leurs formulations écrites donnent les mêmes réponses',()=>{
 for(const [stage,step] of Object.entries(steps)){
  if(step.site)assert.ok(stages.some(s=>s.model===step.site))
  if(step.options){
   assert.ok(step.options.includes(step.answer))
   for(const option of step.options){
    assert.equal(recognizedText(stage,option.t),option)
    assert.ok(clue(stage,option.id).includes('«'))
   }
  }
 }
})
test('le carnet et les habitants gardent la trace de chaque fin sans révéler la cloche avant le beffroi',()=>{
 const cafe=stages.find(s=>s.model==='Cafe')
 const early={stage:'basket',look:1}
 assert.equal(finishChapter(early,'shared'),early)
 assert.equal(followBell(early,'school'),early)
 assert.deepEqual(pages('intro').map(p=>p[1]),[fr.ad,fr.doubt,fr.bridge,fr.directions])
 assert.equal(pages('school')[0][1],fr.schoolEarly)
 for(const [ending,first,market,cup] of [
  ['shared',fr.together,fr.rememberedShare,fr.cafeTogether],
  ['passed',fr.passItOn,fr.rememberedBench,fr.cafeBench]
 ]){
  let p=restore(finishChapter({stage:'done',look:1,intro:true},ending))
  assert.equal(p.ending,ending)
  assert.equal(finishChapter(p,'shared'),p)
  assert.equal(pages('ending',ending)[0][1],first)
  assert.equal(memory(p,'Market').line,market)
  assert.equal(dialogue(cafe,ending).lines.at(-2),cup)
  assert.equal(pages('school',ending).at(-1)[1],fr.schoolNote)
  assert.equal(followBell(p,'cafe'),p)
  assert.equal(followBell(p,'chime'),p)
  for(const [event,status] of [['school','read'],['cafe','told'],['chime','heard']]){
   p=restore(followBell(p,event))
   assert.equal(p.bell,status)
   assert.equal(followBell(p,'school'),p)
   assert.equal(dialogue(cafe,ending,p.bell).lines.at(-1),fr.belfrySeven)
   assert.equal(coins(p.stage),reward)
  }
 }
})
