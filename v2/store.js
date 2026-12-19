import {COURSES} from '../js/lessons.js'
import {wordUrl,phraseUrl} from '../js/voice.js'
import {steps,replies,questLines,normalize,coins} from './arrival.js'

// Chaque phrase correspond à un extrait relu. Les deux interlocuteurs ont des voix distinctes.
const course=COURSES.lingala
const phrases=course.lessons.filter(l=>l.verified).flatMap(l=>[
 ...l.items,...(l.scene?.verified?l.scene.lines:[])
])
function phrase(t){
 const entry=phrases.find(p=>p.t===t)
 if(!entry)throw new Error('Réplique à relire : '+t)
 return {t,tr:entry.tr}
}
const seller=t=>({...phrase(t),who:'mbayo'})
const choice=(t,next,action)=>({...phrase(t),next,action})
const decline=choice('Te, matondo','goodbye')
const end=[choice('Matondo mingi','goodbye'),decline]

export const chairPrice=8
export function balance(progress){
 return coins(progress.stage)-(progress.chair?chairPrice:0)
}
export function chairOffer(progress){
 if(progress.chair)return 'owned'
 return balance(progress)>=chairPrice?'price':'short'
}
export function buyChair(progress){
 if(chairOffer(progress)!=='price')return progress
 return {...progress,chair:true}
}

export const store={
 welcome:{
  goal:'Le vendeur te demande ce que tu cherches. Tu peux demander de l’eau ou lui montrer le fauteuil.',
  line:seller('Olingi nini ?'),
  options:[choice('Nalingi komela mayi','water'),choice('Tala oyo','chair','Montrer le fauteuil'),choice('Te, matondo','goodbye')],
  variants:[choice('Pesa ngai mayi','water')]
 },
 water:{
  goal:'Le vendeur pose une bouteille sur le comptoir. Comment lui réponds-tu ?',
  line:seller('Mayi ezali awa.'),options:end
 },
 chair:{
  goal:'Tu montres le fauteuil. Le vendeur t’invite à l’essayer.',
  line:seller('Vanda awa'),options:[choice('Talo boni ?','price','Demander le prix'),decline]
 },
 price:{
  goal:'Le vendeur te montre le prix. Le fauteuil sera livré dans ta maison au Verger.',
  line:seller('Tala oyo'),options:[choice('Oui','purchased','Acheter pour '+chairPrice+' pièces'),decline]
 },
 short:{
  goal:'Tu peux gagner les pièces du fauteuil en rapportant le panier de Merveille à Junior.',
  line:seller('Tala oyo'),options:[choice('Nazali na mbongo te','goodbye'),decline]
 },
 owned:{
  goal:'Ton fauteuil vert est déjà installé au Verger. Le vendeur te reconnaît.',
  line:seller('Mbote na yo'),options:[]
 },
 purchased:{
  goal:'Ton fauteuil vert est installé au Verger, à gauche en entrant.',
  line:seller('Matondo mingi'),options:[]
 },
 goodbye:{
  goal:'Le vendeur te salue. Tu peux continuer à visiter la boutique.',
  line:seller('Kende malamu'),options:[]
 }
}

export function shopAnswer(key,text){
 if(key==='price')return
 const {options,variants=[]}=store[key]
 return [...options,...variants].find(({t})=>normalize(t)===normalize(text))
}

export function clipPath({t,who}){
 const url=['Mbote','Nayoki','Oui'].includes(t)?wordUrl:phraseUrl
 return url('lingala',t,who)
}
export const otherVoice=who=>who==='abi'?'mbayo':'abi'
export function recordedLines(){
 const lines=[...questLines]
 for(const step of Object.values(steps)){
  if(step.accept)lines.push({who:otherVoice(step.line.who),t:step.accept.t})
  for(const t of new Set([...(step.options??[]),...(step.accepts??[])])){
   lines.push({who:otherVoice(step.line.who),t})
  }
 }
 for(const {t} of Object.values(replies))lines.push({who:'mbayo',t})
 for(const {line,options,variants=[]} of Object.values(store)){
  lines.push(line)
  for(const {t} of [...options,...variants])lines.push({who:otherVoice(line.who),t})
 }
 return lines
}
