import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cleanJournal,createJournal,formatReport,journalKey,localDay} from './playtest.js'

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
