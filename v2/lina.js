import {phrase,choice} from './conversations.js'
import {normalize} from './arrival.js'

const lina=t=>({...phrase(t),who:'abi'})
const ask=choice('Olingi nini ?','request')
const wait=choice('Zela moke','promise','Proposer ton aide')
const later=choice('Te, matondo','later')

// Une question sur la faim révèle une négation utile. Les deux chemins
// permettent à Lina d'expliquer son besoin, sans échec ni perte de pièces.
export const waterTurns={
 meet:{
  goal:'Lina retient les fils des cerfs-volants. Elle t’appelle sans oser les lâcher.',
  line:lina('Ozali na ntango ?'),
  options:[choice('Ozali na nzala ?','thirst'),ask,later]
 },
 thirst:{
  goal:'Lina secoue la tête. « Te » veut dire « non ». Demande-lui ce qu’elle voudrait.',
  line:lina('Te, nazali na posa ya komela.'),options:[ask,later]
 },
 request:{
  goal:'Le vent se lève. Lina doit tenir les fils. Tu peux lui demander d’attendre le temps de faire une course.',
  line:lina('Nalingi komela mayi'),options:[wait,later]
 },
 promise:{
  goal:'Lina garde les fils tendus. Aux Bruyères, demande de l’eau au vendeur et prends la bouteille pour elle.',
  line:lina('Nakozela yo'),options:[]
 },
 later:{
  goal:'Lina te fait signe de la main. Tu pourras revenir quand tu auras le temps.',
  line:lina('Kende malamu'),options:[]
 },
 return:{
  goal:'Lina reconnaît ton sac. Dis-lui que tu as rapporté de l’eau.',
  line:lina('Nazali kozela yo !'),
  options:[choice('Zela moke','pause'),choice('Mayi ezali awa.','gift','Donner la bouteille')]
 },
 pause:{
  goal:'La bouteille reste dans ton sac. Lina attend près des rubans.',
  line:lina('Nakozela yo'),options:[choice('Mayi ezali awa.','gift','Donner la bouteille')]
 },
 gift:{
  goal:'Lina t’offre son premier cerf-volant cousu à la main. Il décore maintenant ta maison au Verger.',
  line:lina('Matondo. Nazali na libonza mpo na yo.'),
  options:[choice('Mpo na ngai ? Matondo mingi !','farewell')]
 },
 farewell:{
  goal:'Le vent reprend. Lina te salue avant de reprendre les fils.',
  line:lina('Kende malamu'),options:[]
 },
 friend:{
  goal:'Lina te reconnaît aussitôt. Elle te montre la bouteille que tu lui as rapportée.',
  line:lina('Moninga na ngai'),options:[choice('Mbote na yo','farewell')]
 }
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
export function helpLina(progress,model,turn,text){
 const {water}=progress
 if(model==='Shop'&&water==='asked'&&turn==='water'&&text==='Matondo mingi')
  return {...progress,water:'carrying'}
 if(model!=='KiteSquare')return progress
 const next=waterAnswer(turn,text)?.next
 if(!water&&next==='promise')return {...progress,water:'asked'}
 if(water==='carrying'&&next==='gift')return {...progress,water:'given'}
 return progress
}
