import {lines} from './es.js'
import {exercises} from './exercises.js'
import {readHelp,helpLevels} from './help.js'

export const journalKey='capy.v2.essai'
const labels=new Map()
const speakers={mbayo:'Junior',abi:'Merveille',lina:'Lina',seller:'Vendeur',alma:'Alma',narrator:'Récit'}
for(const [id,line] of Object.entries(lines)){
 if(line.who!=='player')labels.set('scene.'+id,(speakers[line.who]??'Récit')+' · '+id)
}
const phases={recall:'rappel',discover:'découverte',meaning:'écoute',build:'phrase',field:'sortie',applied:'pratiquée'}
for(const [i,unit] of exercises.entries()){
 for(const [phase,name] of Object.entries(phases))
  labels.set(unit.answer.id+'.'+phase,'Leçon '+(i+1)+' · '+unit.title+' · '+name)
}
const helpNames=['','Réécoute','Lecture de l’indice','Mot à mot','Traduction']
const pad=n=>String(n).padStart(2,'0')
export const localDay=date=>date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())
function tomorrow(day){
 const [y,m,d]=day.split('-').map(Number)
 return localDay(new Date(y,m-1,d+1,12))
}
export function cleanJournal(raw){
 const days=Array.isArray(raw?.days)?raw.days.filter(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&
  Number.isFinite(Date.parse(d))&&localDay(new Date(d+'T12:00:00'))===d):[]
 const steps={}
 for(const [id,value] of Object.entries(raw?.steps??{})){
  if(labels.has(id)&&Number.isSafeInteger(value)&&value>=0)steps[id]=value
 }
 return {days:[...new Set(days)].sort(),steps}
}
export function createJournal(storage){
 let log
 try{log=cleanJournal(JSON.parse(storage.getItem(journalKey)))}catch{log=cleanJournal()}
 let saved=!!storage
 function save(){
  try{storage.setItem(journalKey,JSON.stringify(log));saved=true}catch{saved=false}
 }
 function open(date=new Date()){
  const day=localDay(date)
  if(log.days.includes(day))return
  log.days.push(day)
  save()
 }
 function reach(id,error=false){
  if(!labels.has(id)||(!error&&Object.hasOwn(log.steps,id)))return
  log.steps[id]=(log.steps[id]??0)+(error?1:0)
  save()
 }
 return {open,reach,get data(){return cleanJournal(log)},get saved(){return saved}}
}

export function formatReport(raw,levels,number='',today=localDay(new Date())){
 const {days,steps}=cleanJournal(raw)
 const next=days.length?tomorrow(days[0]):null
 const returned=!next?'inconnu':days.includes(next)?'oui':today<=next?'en attente':'non observé'
 const tester=typeof number==='string'&&/^[1-5]$/.test(number)?' · Testeur '+number:''
 const rows=['Capy V2 · Essai local'+tester,
  'Jours d’ouverture — '+(days.join(', ')||'aucun'),
  'Retour le lendemain'+(next?' ('+next+')':'')+' — '+returned,'',
  'Étapes atteintes · erreurs']
 for(const [id,count] of Object.entries(steps))rows.push(labels.get(id)+' — '+count)
 if(!Object.keys(steps).length)rows.push('Aucune étape enregistrée.')
 rows.push('','Aide maximale demandée par réplique')
 const entries=Object.entries(helpLevels(levels)).sort((a,b)=>b[1]-a[1])
 for(const [id,level] of entries){
  // L’extrait provient exclusivement du script livré, jamais de la saisie.
  const text=lines[id].t
  rows.push(level+' · '+helpNames[level]+' · '+(speakers[lines[id].who]??'Dialogue')+' · '+id+' — '+text.slice(0,60)+(text.length>60?'…':''))
 }
 if(!entries.length)rows.push('Aucune aide demandée.')
 return rows.join('\n')
}

export function initPlaytest(){
 let storage
 try{storage=window.localStorage}catch{}
 const journal=createJournal(storage)
 const opened=()=>{if(!document.hidden)journal.open()}
 opened()
 window.addEventListener('pageshow',opened)
 document.addEventListener('visibilitychange',opened)
 const $=id=>document.getElementById(id)
 const area=$('reportText'),status=$('reportStatus')
 function preview(){
  area.value=formatReport(journal.data,readHelp(),$('testerNumber').value)
  status.textContent=journal.saved?'':'Stockage indisponible. Ce journal ne couvre que cette session.'
 }
 $('testerNumber').onchange=preview
 $('openReport').onclick=()=>{
  preview()
  $('bookMain').hidden=true
  $('report').hidden=false
  $('book').setAttribute('aria-labelledby','reportTitle')
  $('reportBack').focus({preventScroll:true})
 }
 $('reportBack').onclick=()=>{
  $('report').hidden=true
  $('bookMain').hidden=false
  $('book').setAttribute('aria-labelledby','chapter')
  $('openReport').focus({preventScroll:true})
 }
 $('copyReport').onclick=async()=>{
  area.focus()
  area.select()
  area.setSelectionRange(0,area.value.length)
  try{
   await navigator.clipboard.writeText(area.value)
   status.textContent='Journal copié. Tu choisis à qui le transmettre.'
  }catch{
   status.textContent='Texte sélectionné. Utilise « Copier » sur ton appareil.'
  }
 }
 return journal
}
