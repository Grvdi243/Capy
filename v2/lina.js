import {lines as fr} from './fr.js'
import {choice} from './conversations.js'
import {normalize} from './arrival.js'

const ask=choice(fr.need,'request')
const later=choice(fr.noThanks,'later')
const give=choice(fr.bring,'gift','Donner la bouteille')

export const waterTurns={
 meet:{goal:'Le fil mord dans les doigts de Lina.',line:fr.meet,options:[choice(fr.hungry,'thirst'),ask,later]},
 thirst:{goal:'Lina secoue la tête et montre sa gorge.',line:fr.thirst,options:[ask,later]},
 request:{goal:'Une rafale secoue la toile.',line:fr.request,options:[choice(fr.wait,'promise','Proposer ton aide'),later]},
 promise:{goal:'Va chercher de l’eau à la boutique des Bruyères.',line:fr.promise,options:[]},
 later:{goal:'Lina rit. Tu pourras revenir quand tu auras le temps.',line:fr.later,options:[]},
 return:{goal:'Lina reconnaît ton sac.',line:fr.back,options:[choice(fr.laterOn,'pause'),give]},
 pause:{goal:'La bouteille reste dans ton sac.',line:fr.pause,options:[give]},
 gift:{goal:'La voile corail trouvera sa place au-dessus de ton lit, au Verger.',line:fr.gift,options:[choice(fr.acceptGift,'farewell')]},
 farewell:{goal:'Lina te montre comment tenir le fil.',line:fr.farewell,options:[]},
 friend:{goal:'Lina te montre son dernier nœud.',line:fr.friend,options:[choice(fr.hiLina,'friendEnd')]},
 friendEnd:{goal:'Elle tire sur le fil et la voile remonte.',line:fr.friendEnd,options:[]}
}

const entries={
 discover:{goal:'Au bord de la rivière, Lina tente de retenir ses cerfs-volants.',model:'KiteSquare',label:'Vers la place'},
 asked:{goal:'Demande de l’eau au vendeur des Bruyères pour Lina.',model:'Shop',label:'Vers la boutique'},
 carrying:{goal:'La bouteille est dans ton sac. Rapporte-la à Lina sur la place.',model:'KiteSquare',label:'Vers Lina'},
 given:{goal:'Lina t’a offert son cerf-volant. Il est accroché au Verger.',model:'Home',label:'Voir le cadeau'}
}
export function waterJournal({water,stage}){
 return entries[water]??(stage==='done'?entries.discover:null)
}
export function greeting(water){
 return water==='given'?'friend':water==='carrying'?'return':water==='asked'?'promise':'meet'
}
export function waterAnswer(turn,text){
 return waterTurns[turn]?.options?.find(({t})=>normalize(t)===normalize(text))
}

// Les paroles transitoires restent dans le dialogue. Seuls ces trois gestes
// changent la sauvegarde, indépendamment de la livraison du panier.
export function helpLina(progress,model,turn,id){
 const {water}=progress
 if(model==='Shop'&&water==='asked'&&turn==='water'&&id==='takeWater')
  return {...progress,water:'carrying'}
 if(model!=='KiteSquare')return progress
 const next=waterTurns[turn]?.options.find(o=>o.id===id)?.next
 if(!water&&next==='promise')return {...progress,water:'asked'}
 if(water==='carrying'&&next==='gift')return {...progress,water:'given'}
 return progress
}
