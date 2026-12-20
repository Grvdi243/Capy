import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cleanJournal,createJournal,formatReport,journalKey,localDay} from './playtest.js'
import {rememberHelp,readHelp,helpKey} from './help.js'

test('reprendre un ancien onglet conserve les ouvertures et les erreurs des deux onglets',()=>{
 const values=new Map()
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 const a=createJournal(storage)
 a.open(new Date(2026,11,19))
 const b=createJournal(storage)
 a.reach('scene.ownBasket',true)
 b.open(new Date(2026,11,20))
 b.reach('scene.ownBasket',true)
 b.reach('helloBack.build')
 assert.equal(a.data.steps['scene.ownBasket'],2)
 a.open(new Date(2026,11,21))
 a.reach('scene.ownBasket',true)
 const latest=createJournal(storage).data
 assert.deepEqual(latest.days,['2026-12-19','2026-12-20','2026-12-21'])
 assert.deepEqual(latest.steps,{'scene.ownBasket':3,'helloBack.build':0})
 assert.match(formatReport(latest,{}),/2026-12-20\) — oui/)
})

test('les aides restent exportables quand le téléphone refuse les écritures',()=>{
 const previous=globalThis.localStorage
 const values=new Map([[helpKey,JSON.stringify({market:3})]])
 globalThis.localStorage={getItem:k=>values.get(k),setItem(){throw Error('quota')}}
 try{
  rememberHelp('ownBasket',4)
  rememberHelp('ownBasket',1)
  rememberHelp('saisie privée',4)
  assert.deepEqual(readHelp(),{market:3,ownBasket:4})
  const report=formatReport({days:['2026-12-19']},readHelp(),'4','2026-12-21',false)
  assert.match(report,/Journal incomplet/)
  assert.match(report,/Traduction · Junior · ownBasket/)
  assert.match(report,/2026-12-20\) — inconnu/)
  globalThis.localStorage.setItem=(k,v)=>values.set(k,v)
  rememberHelp('market',4)
  assert.deepEqual(JSON.parse(values.get(helpKey)),{market:4,ownBasket:4})
 }finally{
  if(previous===undefined)delete globalThis.localStorage
  else globalThis.localStorage=previous
 }
})

test('les réouvertures comptent par jour local, même autour du changement d’année',()=>{
 const values=new Map()
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 const log=createJournal(storage)
 log.open(new Date(2026,11,31,23,56))
 log.open(new Date(2026,11,31,23,59))
 assert.deepEqual(log.data.days,['2026-12-31'])
 assert.match(formatReport(log.data,{},'','2027-01-01'),/en attente/)
 assert.match(formatReport(log.data,{},'','2027-01-02'),/non observé/)
 const next=createJournal(storage)
 next.open(new Date(2027,0,1,0,2))
 assert.match(formatReport(next.data,{},'3'),/Testeur 3[^]*2027-01-01\) — oui/)
 assert.equal(localDay(new Date(2028,1,29,0,1)),'2028-02-29')
 assert.match(formatReport({days:['2028-02-28','2028-02-29']},{}),/— oui/)
})

test('les erreurs se cumulent par étape sans conserver de texte ni enregistrer les relectures comme erreurs',()=>{
 const values=new Map()
 const journal=createJournal({getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)})
 journal.reach('scene.ownBasket')
 journal.reach('scene.ownBasket',true)
 journal.reach('scene.ownBasket')
 journal.reach('scene.ownBasket',true)
 journal.reach('helloBack.build',true)
 journal.reach('saisie privée',true)
 assert.deepEqual(journal.data.steps,{'scene.ownBasket':2,'helloBack.build':1})
 const report=formatReport(journal.data,{ownBasket:4,market:3,answer:'saisie privée'},'saisie privée')
 assert.match(report,/Traduction · Junior · ownBasket/)
 assert.match(report,/Mot à mot · Junior · market/)
 assert.doesNotMatch(report+values.get(journalKey),/saisie privée/)
 assert.deepEqual(cleanJournal({days:['2025-02-29','2025-13-40',9],steps:{'scene.ownBasket':-1,'helloBack.build':'inconnu'}}),{days:[],steps:{}})
})

test('sans stockage persistant le journal reste lisible pour la session',()=>{
 const log=createJournal()
 log.open(new Date(2026,11,19))
 log.reach('scene.question',true)
 assert.equal(log.saved,false)
 assert.match(formatReport(log.data,{}),/question — 1/)
})

test('une erreur en attente est ajoutée une seule fois après le retour du stockage',()=>{
 const values=new Map()
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 const a=createJournal(storage)
 const limited={...storage,setItem(){throw Error('quota')}}
 const b=createJournal(limited)
 a.open(new Date(2026,11,19))
 b.reach('scene.ownBasket',true)
 a.reach('scene.ownBasket',true)
 assert.equal(b.saved,false)
 assert.equal(b.data.steps['scene.ownBasket'],2)
 assert.equal(a.data.steps['scene.ownBasket'],1)
 limited.setItem=storage.setItem
 b.open(new Date(2026,11,20))
 b.open(new Date(2026,11,20))
 assert.equal(b.saved,true)
 assert.equal(a.data.steps['scene.ownBasket'],2)
 assert.deepEqual(a.data.days,['2026-12-19','2026-12-20'])
})
