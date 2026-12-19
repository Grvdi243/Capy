import {choice} from './conversations.js'
import {normalize,coins} from './arrival.js'
import {lines as es} from './es.js'
import {recordingId} from './characters.js'

const decline=choice(es.noThanks,'goodbye')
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
  goal:'Derrière le comptoir, le vendeur referme son livre de comptes.',line:es.welcome,
  options:[choice(es.askWater,'water'),choice(es.askChair,'chair'),choice(es.nothing,'goodbye')]
 },
 water:{
  goal:'Une goutte d’eau descend le long de la bouteille.',line:es.water,
  options:[choice(es.takeWater,'goodbye'),decline]
 },
 packed:{goal:'La bouteille est dans ton sac. Lina t’attend sur la place.',line:es.packed,options:[]},
 chair:{
  goal:'Le velours porte encore une petite tache de café.',line:es.chair,
  options:[choice(es.sell,'price'),decline]
 },
 price:{
  goal:'Le vendeur sort son crayon et attend ton accord.',line:es.price,
  options:[choice(es.buy,'purchased','Acheter pour '+chairPrice+' pièces'),decline]
 },
 short:{goal:'La livraison du panier te rapportera douze pièces.',line:es.short,options:[choice(es.budget,'goodbye'),decline]},
 owned:{goal:'Le vendeur te fait un clin d’œil.',line:es.owned,options:[]},
 purchased:{goal:'Le vendeur te tend le reçu.',line:es.purchased,options:[]},
 goodbye:{goal:'La petite cloche de la porte tinte dans le courant d’air.',line:es.goodbye,options:[]}
}

export function shopAnswer(key,text){
 if(key==='price')return
 const input=normalize(text)
 const option=store[key].options.find(({t})=>normalize(t)===input)
 if(option)return option
 const terms={
  welcome:[['agua','un poco de agua','una botella de agua','quiero agua','quisiera agua','quisiera agua por favor','me da agua por favor','una botella de agua por favor'],
   ['el sillón','un sillón','sillón','un sillón verde','el sillón verde por favor','quiero el sillón verde','quisiera un sillón']],
  chair:[['el precio','cuánto vale','cuánto es','cuánto cuesta el sillón']],
  water:[['gracias','muchas gracias']]
 }
 const i=terms[key]?.findIndex(group=>group.some(variant=>normalize(variant)===input))
 if(i>=0)return store[key].options[i]
}

export function clipPath(line,look){
 const folder=line.lang==='es'?'voix-es/':'voix-fr/'
 return (import.meta.env?.DEV?'/Capy/v2/public/':'/Capy/v2/')+folder+recordingId(line,look)+'.wav'
}
