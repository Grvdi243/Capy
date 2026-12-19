import {lines as es} from './es.js'

// Chaque réponse est aussi utilisable en situation dans le village.
export const exercises=[
 {title:'Saluer',model:'Porch',turn:'hello',place:'La Treille',goal:'Salue Merveille à la Treille.',prompt:es.hello,
  answer:es.helloBack,options:[es.thankYou,es.helloBack,es.farewellNow],tip:'Dis « Hola » pour saluer. Ajoute le prénom de la personne. « Hasta luego » sert à prendre congé.'},
 {title:'Présenter un objet',model:'Market',turn:'market',place:'Les halles',goal:'Montre le panier à Junior aux halles.',prompt:es.market,
  answer:es.deliver,options:[es.deliver,es.denial,es.sell],tip:'« Aquí » veut dire « ici ». Pour montrer le panier, la canasta, dis « Aquí está ».'},
 {title:'Parler moins vite',model:'Cafe',turn:'coffee',place:'Les Terrasses',goal:'Au café des Terrasses, demande à Junior de parler plus lentement.',prompt:es.dictation,
  answer:es.slower,options:[es.thankYou,es.repeat,es.slower],tip:'« Repetir » signifie répéter. Pour changer le rythme, demande « más despacio ».'},
 {title:'Proposer son aide',model:'KiteSquare',turn:'meet',place:'La place',goal:'Sur la place des Cerfs-Volants, demande à Lina ce dont elle a besoin.',prompt:es.thirst,
  answer:es.need,options:[es.hungry,es.need,es.laterOn],tip:'« ¿Qué…? » veut dire « Quoi ? ». Avec « necesitas », tu demandes ce qu’il faut à quelqu’un.'},
 {title:'Commander',model:'Shop',turn:'welcome',place:'Les Bruyères',goal:'Entre aux Bruyères et demande de l’eau au vendeur.',prompt:es.welcome,
  answer:es.askWater,options:[es.askWater,es.nothing,es.askChair],tip:'« Agua » veut dire eau et « el sillón verde » le fauteuil vert. Ajoute « por favor » pour une demande polie.'},
 {title:'Demander le prix',model:'Shop',turn:'chair',place:'Les Bruyères',goal:'Aux Bruyères, montre le fauteuil vert au vendeur puis demande son prix.',prompt:es.chair,
  answer:es.sell,options:[es.buy,es.budget,es.sell],tip:'« El sillón verde » désigne le fauteuil vert. « ¿Cuánto cuesta? » te donne le prix avant de décider.'}
]

export function learned(ids){
 return exercises.map(e=>e.answer.id).filter(id=>Array.isArray(ids)&&ids.includes(id))
}

// La première leçon inachevée suffit à retrouver le parcours. La révision
// d’une leçon antérieure ne déplace jamais ce repère.
const stages=['discover','meaning','build','field']
export function restoreSchool(value){
 if(value?.unit==='end')return {unit:'end'}
 if(exercises.some(e=>e.answer.id===value?.unit)&&stages.includes(value.step))
  return {unit:value.unit,step:value.step}
}
export function course(progress){
 const {unit,step}=restoreSchool(progress.school)??{unit:exercises[0].answer.id,step:stages[0]}
 const index=unit==='end'?exercises.length:exercises.findIndex(e=>e.answer.id===unit)
 const task=exercises[index]
 return {index,task,step,field:step==='field'?task:null}
}

export function study(progress,task,step,answer){
 const current=course(progress)
 if(!task||task!==current.task||step!==current.step||step==='field')return progress
 if(step==='meaning'&&answer!==task.answer.id)return progress
 if(step==='build'&&answer!==task.answer.t)return progress
 return {...progress,school:{unit:task.answer.id,step:stages[stages.indexOf(step)+1]}}
}

export function practiceInVillage(progress,model,turn,id){
 const {index,field}=course(progress)
 if(!field||field.model!==model||field.answer.id!==id)return progress
 if(field.turn!==turn&&!(turn==='thirst'&&field.turn==='meet'))return progress
 const next=exercises[index+1]
 return {...progress,school:next?{unit:next.answer.id,step:'discover'}:{unit:'end'}}
}

// Réutiliser la quête si elle offre encore le bon échange. Sinon, proposer
// une rencontre qui n’accorde ni objet ni récompense une deuxième fois.
export function encounter(progress,model){
 const {field}=course(progress)
 if(field?.model!==model)return null
 const {stage,water}=progress
 switch(field.turn){
  case 'hello':
   if(['observe','hello'].includes(stage))return null
   return {line:es.helloAgain,reply:es.helloReply}
  case 'market':
   if(stage==='market')return null
   return {line:es.basketAgain,reply:es.basketThanks}
  case 'coffee':return {line:es.cafeTwo,reply:es.cafeTwo,slow:true}
  case 'meet':return water?{line:es.knot,reply:es.knotHelp}:null
  default:return null
 }
}
