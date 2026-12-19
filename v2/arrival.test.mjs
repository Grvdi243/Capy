import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {phraseUrl} from '../js/voice.js'
import {clue,coins,looks,proceed,questLines,restore,reward,steps,guidance,probes,remember,memory} from './arrival.js'
import {stages} from './conversations.js'
import {createTraveler} from './traveler.js'

test('les trois personnages gardent une pose valide au repos, en marche et en saut',()=>{
 const hero=createTraveler()
 const outfits=new Set()
 for(const look of looks.keys()){
  hero.select(look)
  const meshes=[]
  hero.root.traverse(o=>{if(o.isMesh)meshes.push(o.geometry.id)})
  outfits.add(meshes.join(','))
  for(const [walk,jump] of [[0,0],[1,0],[1,.85]]){
   hero.pose({walk,jump,phase:1.3,carrying:true})
   hero.root.updateMatrixWorld()
   hero.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 assert.equal(outfits.size,looks.length)
})

test('le parcours ne se valide ni par visite ni dans le désordre',()=>{
 assert.equal(proceed('observe','Market','observe'),'observe')
 assert.equal(proceed('observe','Porch','Mbote'),'observe')
 assert.equal(proceed('observe','Porch','observe'),'hello')
 assert.equal(proceed('hello','Porch','Tikala malamu'),'hello')
 assert.match(clue('hello','Tikala malamu'),/Au revoir/)
 assert.equal(proceed('market','Porch','Mbote na yo'),'market')
 assert.equal(proceed('news','Market','Mbote na yo'),'news')
})
test('les repères adaptent chaque indice et laissent les anciennes sauvegardes lisibles',()=>{
 const known=probes.map(p=>p.phrase.t)
 assert.deepEqual(guidance(0,known),{hello:true,market:false,news:false})
 assert.deepEqual(guidance(1,known),{hello:false,market:false,news:false})
 assert.deepEqual(guidance(1,[undefined,known[1]]),{hello:true,market:true,news:false})
 const aid=guidance(1,[known[0],undefined])
 assert.deepEqual(aid,{hello:false,market:false,news:true})
 const before={look:2,stage:'market'}
 assert.deepEqual(restore(before),before)
 assert.deepEqual(restore({...before,aid,answer:'texte'}),{...before,aid})
})
test('la saisie accepte les variantes relues sans changer le sens de la réponse',()=>{
 assert.equal(proceed('hello','Porch','  MBOTE  na yo ! '),'basket')
 assert.equal(proceed('market','Market','mbote.'),'news')
 assert.equal(proceed('news','Market',' Sango   te…'),'done')
 for(const t of ['Sango nini ?', 'Sango', '', 'Sango te puis autre chose'])
  assert.equal(proceed('news','Market',t),'news')
})
test('un seul chemin complet avec reprise à chaque étape et récompense unique',()=>{
 let stage='observe'
 for(const [site,action,next] of [
  ['Porch','observe','hello'],['Porch','Mbote','basket'],['Porch','Prendre le panier','market'],
  ['Market','Mbote na yo','news'],['Market','Sango te','done']
 ]){
  assert.equal(coins(stage),0)
  stage=proceed(stage,site,action)
  assert.equal(stage,next)
  for(const look of looks.keys())assert.deepEqual(restore({stage,look}),{stage,look})
 }
 assert.equal(coins(stage),reward)
 assert.equal(coins(proceed(stage,'Market','Sango te')),reward)
})
test('une sauvegarde locale invalide ne donne aucun gain',()=>{
 for(const bad of [null,{}, {look:-1},{look:'0'},{look:3}])assert.equal(restore(bad),null)
 assert.deepEqual(restore({look:0,stage:'constructor'}),{look:0,stage:'observe'})
 assert.deepEqual(restore({look:0,stage:['done']}),{look:0,stage:'observe'})
})
test('seule une décision de dialogue explicite laisse un souvenir à la Treille',()=>{
 const offered={look:0,stage:'basket'}
 for(const reply of ['Limbisa ngai','apology','',undefined,'Nalingi te'])
  assert.equal(remember(offered,'Porch',reply),offered)
 assert.equal(remember(offered,'Market','direct'),offered)
 const hello={look:1,stage:'hello'}
 assert.equal(remember(hello,'Porch','direct'),hello)
 assert.deepEqual(restore({...hello,reply:'direct'}),hello)
 assert.deepEqual(restore({...offered,reply:'n’importe quoi'}),offered)
 const polite=restore(remember(offered,'Porch','polite'))
 assert.equal(memory(polite,'Porch',true).line.t,'Kende malamu')
 assert.notEqual(memory(polite,'Porch').mood,'cool')
 assert.equal(memory(polite,'Market'),null)
 assert.equal(proceed(polite.stage,'Porch',steps.basket.action),'market')
})
test('les excuses apaisent Merveille et Junior ne connaît que la livraison',()=>{
 const refused=restore(remember({look:1,stage:'basket'},'Porch','direct'))
 assert.equal(memory(refused,'Porch',true).line.t,'Ezali malamu te')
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
test('chaque étape se joue avec les scènes, choix et voix de la démo',()=>{
 for(const [stage,step] of Object.entries(steps)){
  if(step.site)assert.ok(stages.some(s=>s.model===step.site))
  if(step.options){
   assert.ok(step.options.some(t=>step.accepts.includes(t)))
   for(const option of step.options)assert.ok(clue(stage,option).includes('«'))
  }
 }
 for(const {who,t,tr} of questLines){
  assert.ok(t&&tr)
  assert.ok(existsSync('public/'+phraseUrl('lingala',t,who)))
 }
})
