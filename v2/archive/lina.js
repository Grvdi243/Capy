import {lines as es} from './es.js'
import {choice} from './conversations.js'
import {normalize} from './arrival.js'

const ask=choice(es.need,'request')
const later=choice(es.noThanks,'later')
const give=choice(es.bring,'gift','Donner la bouteille')

export const waterTurns={
 meet:{goal:'Le fil mord dans les doigts de Lina.',line:es.meet,options:[choice(es.hungry,'thirst'),ask,later]},
 thirst:{goal:'Lina resserre sa prise sur les fils.',line:es.thirst,options:[ask,later]},
 request:{goal:'Une rafale secoue la toile.',line:es.request,options:[choice(es.wait,'promise','Proposer ton aide'),later]},
 promise:{goal:'La boutique des Bruyères peut aider Lina.',line:es.promise,options:[]},
 later:{goal:'Lina rit. Tu pourras revenir quand tu auras le temps.',line:es.later,options:[]},
 return:{goal:'Lina reconnaît ton sac.',line:es.back,options:[choice(es.laterOn,'pause'),give]},
 pause:{goal:'La bouteille reste dans ton sac.',line:es.pause,options:[give]},
 gift:{goal:'La voile corail trouvera sa place au-dessus de ton lit, au Verger.',line:es.gift,options:[choice(es.acceptGift,'farewell')]},
 farewell:{goal:'Lina te montre comment tenir le fil.',line:es.farewell,options:[]},
 friend:{goal:'Lina te montre son dernier nœud.',line:es.friend,options:[choice(es.hiLina,'friendEnd')]},
 friendEnd:{goal:'Elle tire sur le fil et la voile remonte.',line:es.friendEnd,options:[]}
}

const entries={
 discover:{goal:'Au bord de la rivière, Lina tente de retenir ses cerfs-volants.',model:'KiteSquare',label:'Vers la place'},
 asked:{goal:'Retrouve le vendeur des Bruyères pour Lina.',model:'Shop',label:'Vers la boutique'},
 carrying:{goal:'La bouteille est dans ton sac. Rapporte-la à Lina sur la place.',model:'KiteSquare',label:'Vers Lina'},
 given:{goal:'Lina t’a offert son cerf-volant. Il est accroché au Verger.',model:'Home',label:'Voir le cadeau'}
}
export function waterJournal({water,stage}){
 return entries[water]??(stage==='done'?entries.discover:null)
}
export function greeting(water){
 return water==='given'?'friend':water==='carrying'?'return':water==='asked'?'promise':'meet'
}
export function meetingAt(turn,progress){
 const step=waterTurns[turn]
 if(!step||progress?.situations?.meal!=='askSoup')return step
 if(turn==='request')return {...step,line:es.needSoup}
 if(turn==='thirst')return {...step,line:es.soupHint}
 if(turn==='return'||turn==='pause')return {...step,options:step.options.map(o=>o.id==='bring'?choice(es.bringSoup,'gift','Donner la bouteille'):o)}
 return step
}
export function waterAnswer(turn,text,progress){
 return meetingAt(turn,progress)?.options?.find(({t})=>normalize(t)===normalize(text))
}

// Les paroles transitoires restent dans le dialogue. Seuls ces trois gestes
// changent la sauvegarde, indépendamment de la livraison du panier.
export function helpLina(progress,model,turn,id){
 const {water}=progress
 if(model==='Shop'&&water==='asked'&&turn==='water'&&id==='takeWater')
  return {...progress,water:'carrying'}
 if(model!=='KiteSquare')return progress
 const next=meetingAt(turn,progress)?.options.find(o=>o.id===id)?.next
 if(!water&&next==='promise')return {...progress,water:'asked'}
 if(water==='carrying'&&next==='gift')return {...progress,water:'given'}
 return progress
}
