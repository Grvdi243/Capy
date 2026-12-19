import {choice} from './conversations.js'
import {normalize,coins} from './arrival.js'
import {lines as fr} from './fr.js'
import {recordingId} from './characters.js'

const decline=choice(fr.noThanks,'goodbye')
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
  goal:'Derrière le comptoir, le vendeur referme son livre de comptes.',line:fr.welcome,
  options:[choice(fr.askWater,'water'),choice(fr.askChair,'chair'),choice(fr.nothing,'goodbye')]
 },
 water:{
  goal:'Une goutte d’eau descend le long de la bouteille.',line:fr.water,
  options:[choice(fr.takeWater,'goodbye'),decline]
 },
 packed:{goal:'La bouteille est dans ton sac. Lina t’attend sur la place.',line:fr.packed,options:[]},
 chair:{
  goal:'Le velours porte encore une petite tache de café.',line:fr.chair,
  options:[choice(fr.sell,'price'),decline]
 },
 price:{
  goal:'Le vendeur sort son crayon et attend ton accord.',line:fr.price,
  options:[choice(fr.buy,'purchased','Acheter pour '+chairPrice+' pièces'),decline]
 },
 short:{goal:'La livraison du panier te rapportera douze pièces.',line:fr.short,options:[choice(fr.budget,'goodbye'),decline]},
 owned:{goal:'Le vendeur te fait un clin d’œil.',line:fr.owned,options:[]},
 purchased:{goal:'Le vendeur te tend le reçu.',line:fr.purchased,options:[]},
 goodbye:{goal:'La petite cloche de la porte tinte dans le courant d’air.',line:fr.goodbye,options:[]}
}

export function shopAnswer(key,text){
 if(key==='price')return
 const input=normalize(text)
 const option=store[key].options.find(({t})=>normalize(t)===input)
 if(option)return option
 const terms={
  welcome:[['eau','de l’eau','une bouteille d’eau','je voudrais de l’eau'],['le fauteuil','un fauteuil','fauteuil','le fauteuil vert']],
  chair:[['le prix',"c'est combien",'combien']],
  water:[['merci','merci beaucoup']]
 }
 const i=terms[key]?.findIndex(group=>group.some(variant=>normalize(variant)===input))
 if(i>=0)return store[key].options[i]
}

export function clipPath(line,look){
 return (import.meta.env?.DEV?'/Capy/v2/public/':'/Capy/v2/')+'voix-fr/'+recordingId(line,look)+'.wav'
}
