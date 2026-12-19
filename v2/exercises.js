import {lines as es} from './es.js'
import {apples,priceOptions,orderOptions,target} from './situations.js'
import {forLook} from './characters.js'

export const chapters=[
 {title:'Faire connaissance',goal:'Salue tes voisins, dis ton prénom et apprends à faire ralentir la conversation.'},
 {title:'Préparer la tarte',goal:'À la Treille et aux halles, réponds à une offre, montre un panier et demande des pommes.'},
 {title:'Se débrouiller en ville',goal:'Écoute Lina, passe commande et renseigne-toi sur un prix avant de décider.'}
]

// Chaque écoute introduit une intention. La réponse sera reconstruite puis
// utilisée auprès d’un habitant. Les rappels reviennent dans une autre leçon.
export const exercises=[
 {title:'Saluer',model:'Porch',turn:'hello',place:'La Treille',
  listenFor:'Quel prénom entends-tu quand la personne se présente ?',
  goal:'À la Treille, quelqu’un t’accueille sous les glycines.',prompt:es.firstHello,
  question:'Que fait Merveille ?',meanings:['Elle te dit bonjour.','Elle te dit au revoir.','Elle te remercie.'],
  answer:es.helloBack,options:[es.thankYou,es.helloBack,es.farewellNow],
  tip:'« Hola » pour dire bonjour, « gracias » pour remercier, « hasta luego » pour se quitter.'},
 {title:'Se présenter',model:'KiteSquare',turn:'name',place:'La place',recall:'helloBack',
  listenFor:'Écoute Lina. Quel nom veut-elle inscrire sur la voile ?',
  goal:'Sur la place, Lina prépare une inscription sur sa voile.',prompt:es.askName,
  question:'Quel est son prénom ?',meanings:['Lina','Merveille','Alma'],
  answer:es.myName,options:[es.hiLina,es.thankYou,es.myName],
  tip:'« Me llamo » signifie « je m’appelle ». Quand tu entends « ¿Y tú? » (et toi ?), donne ton prénom.'},
 {title:'Faire répéter',model:'Cafe',turn:'coffee',place:'Les Terrasses',recall:'myName',
  listenFor:'Si Junior répète à la même vitesse, essaie une autre formule.',
  goal:'Aux Terrasses, Junior parle si vite que tu perds le fil.',prompt:es.firstCoffee,
  question:'Que propose Junior ?',meanings:['Un café','Une pomme','De l’eau'],
  answer:es.slower,options:[es.thankYou,es.repeat,es.slower],
  tip:'« ¿Quieres un café? » veut dire « Tu veux un café ? ». Pour réécouter, demande de répéter ou de parler plus lentement.'},
 {title:'Dire oui ou non',model:'Porch',turn:'offer',place:'La Treille',recall:'helloBack',
  listenFor:'Écoute ce que propose Merveille. Pense à la personne qui arrivera après toi.',
  goal:'À la Treille, la dernière part est réservée au prochain voyageur.',prompt:es.offerSlice,
  question:'Que veut savoir Merveille ?',meanings:['Si tu veux de la tarte.','Comment tu t’appelles.','Si tu veux un café.'],
  answer:es.noThanks,options:[es.yesPlease,es.noThanks,es.thankYou],
  tip:'Tu connais « ¿Quieres…? ». Cette fois, « tarta » désigne la tarte. « Sí » pour accepter, « no » pour refuser.'},
 {title:'Montrer un objet',model:'Market',turn:'market',place:'Les halles',recall:'myName',
  listenFor:'Junior cherche-t-il le panier ou veut-il savoir à qui il appartient ?',
  goal:'Aux halles, le panier intrigue Junior.',prompt:es.market,
  question:'De quel objet parle Junior ?',meanings:['Du panier','De la tarte','Du café'],
  answer:es.deliver,options:[es.deliver,es.hers,es.denial],
  tip:'« Aquí está » signifie « le voici ». Pour le panier, écoute à qui il appartient. « Tuya » veut dire « à toi » et « mía », « à moi ».'},
 {title:'Compter et demander',model:'Market',turn:'apples',place:'Les halles',recall:'slower',
  listenFor:'Écoute ce que Junior a déjà dans son panier. Combien lui en manque-t-il ?',
  goal:'Aux halles, il manque des fruits pour la tarte.',prompt:es.howMany,
  question:'Que demande Junior ?',meanings:['Le nombre de pommes','Le prix des pommes','Ton prénom'],
  answer:es.twoApples,options:[es.oneApple,es.threeApples,es.twoApples],
  tip:'« Una, dos, tres » pour compter jusqu’à trois. « ¿Cuántas? » veut dire « Combien ? » et « ¿Cuántas faltan? », « Combien en manque-t-il ? ».'},
 {title:'Proposer son aide',model:'KiteSquare',turn:'meet',place:'La place',recall:'noThanks',
  listenFor:'Découvre ce qui pourrait lui rendre service.',
  goal:'Sur la place, Lina ne peut pas lâcher ses fils.',prompt:es.littleHelp,
  question:'Que cherche Lina ?',meanings:['Un coup de main','Ton prénom','Un prix'],
  answer:es.need,options:[es.hungry,es.need,es.laterOn],
  tip:'« ¿Me ayudas? » veut dire « Tu m’aides ? ». Demande ce qu’il lui faut avec « ¿Qué necesitas? ».'},
 {title:'Commander',model:'Shop',turn:'welcome',place:'Les Bruyères',recall:'twoApples',
  listenFor:'Le vendeur connaît Lina. Quels indices te donne-t-il sur ce qui lui ferait plaisir ?',
  goal:'Aux Bruyères, le vendeur peut préparer la commande de Lina.',prompt:es.needWater,
  question:'Que demande Lina dans cet exemple ?',meanings:['De l’eau','De la soupe','Du jus'],
  answer:es.askWater,options:orderOptions,
  tip:'« Tiene hambre » signifie « elle a faim » et « tiene sed », « elle a soif ». Écoute aussi « no » qui change le sens. Ajoute « por favor » pour commander.'},
 {title:'Demander le prix',model:'Shop',turn:'chair',place:'Les Bruyères',recall:'need',
  listenFor:'Avant de te décider, vérifie si tu as assez de pièces.',
  goal:'Aux Bruyères, un siège en velours vert te plaît, mais ta bourse est légère.',prompt:es.eightCoins,
  question:'Quel prix entends-tu ?',meanings:['8 pièces','2 pièces','3 pièces'],
  answer:es.sell,options:[es.askChair,es.budget,es.sell],
  tip:'« ¿Cuánto cuesta? » pour le prix. « Cuesta ocho monedas » signifie « Ça coûte huit pièces ». Tu restes libre de refuser.'}
]

// La classe présente des exemples. En situation, plusieurs formulations
// proches obligent à identifier ce que l’habitant vient de dire.
export const fieldOptions={
 hello:[es.helloBack,es.hiLina,es.hiJunior],
 name:[es.hisName,es.myName,es.yourName],
 coffee:[es.faster,es.slower,es.repeat],
 offer:[es.noThanks,es.yesPlease,es.morePie],
 market:[es.deliver,es.yours,es.denial],
 apples:[es.oneApple,es.twoApples,es.threeApples],
 meet:[es.need,es.whereLive,es.whatSell],
 welcome:orderOptions,chair:priceOptions
}
export function learned(ids){
 return exercises.map(e=>e.answer.id).filter(id=>Array.isArray(ids)&&ids.includes(id))
}

const legacy=['helloBack','deliver','slower','need','askWater','sell']
const stages=['recall','discover','meaning','build','field']
function nextSchool(done){
 const next=exercises.find(e=>!done.includes(e.answer.id))
 if(!next)return {unit:'end',done}
 return {unit:next.answer.id,step:done.includes(next.recall)?'recall':'discover',done}
}

// L’ancien format indiquait seulement la prochaine leçon dans une série de six.
// Garder les acquis par identifiant, même si les leçons ont changé de place.
export function restoreSchool(value){
 if(!value||typeof value!=='object')return
 const task=exercises.find(e=>e.answer.id===value.unit)
 const modern=Array.isArray(value.done)
 const previousCount=value.unit==='end'?legacy.length:Math.max(0,legacy.indexOf(value.unit))
 const done=learned(modern?value.done:legacy.slice(0,previousCount))
 if(value.unit==='end')return nextSchool(done)
 if(!task||!stages.includes(value.step))return modern?nextSchool(done):undefined
 if(done.includes(value.unit)||(!modern&&value.step==='discover'))return nextSchool(done)
 const step=value.step==='recall'&&!done.includes(task.recall)?'discover':value.step
 return {unit:value.unit,step,done}
}

export function course(progress){
 const {unit,step,done}=restoreSchool(progress.school)??nextSchool([])
 const index=unit==='end'?exercises.length:exercises.findIndex(e=>e.answer.id===unit)
 const task=exercises[index]
 return {index,task,step,done,field:step==='field'?task:null}
}

export function study(progress,task,step,answer){
 const current=course(progress)
 if(!task||task!==current.task||step!==current.step||step==='field')return progress
 if(step==='recall'&&answer!==task.recall)return progress
 if(step==='meaning'&&answer!==task.meanings[0])return progress
 if(step==='build'&&answer!==forLook(task.answer,progress.look).t)return progress
 return {...progress,school:{unit:task.answer.id,step:stages[stages.indexOf(step)+1],done:current.done}}
}

export function practiceInVillage(progress,model,turn,id){
 const {done,field}=course(progress)
 if(!field||field.model!==model||target(progress,field).id!==id)return progress
 if(field.turn!==turn&&!(turn==='thirst'&&field.turn==='meet'))return progress
 const school=nextSchool(learned([...done,field.answer.id]))
 const stage=turn==='hello'&&['observe','hello'].includes(progress.stage)?'basket':progress.stage
 return {...progress,stage,school}
}

export function encounter(progress,model){
 const {field}=course(progress)
 if(field?.model!==model)return null
 const {stage,water}=progress
 switch(field.turn){
  case 'hello':return ['observe','hello'].includes(stage)
   ?{line:es.firstHello,reply:es.welcomeHere,again:es.greetHint,result:'Merveille te sourit et te montre un panier.'}
   :{line:es.helloAgain,reply:es.helloReply,result:'Merveille a un message pour Alma.'}
  case 'name':return {line:water?es.writeName:es.askName,reply:es.signKite,again:es.nameHint,result:'Lina inscrit ton prénom sur une voile.'}
  case 'coffee':return {line:es.firstCoffee,reply:es.firstCoffee,slow:true,again:es.listenerHint,result:'Junior répète sa question plus lentement.'}
  case 'offer':return {line:es.newOffer,reply:es.saveSlice,again:es.leaveHint,result:'Merveille met ta part de côté.'}
  case 'market':return stage==='market'?null:{line:es.basketAgain,reply:es.basketThanks,basket:true,result:'Junior retrouve son panier près des pommes.'}
  case 'apples':{
   const key=progress.situations?.apples
   return {line:key?es[key]:es.howMany,reply:apples[key??'appleTwo'][1],again:es.missingHint,result:'Junior finit de remplir le panier pour la tarte.'}
  }
  case 'meet':return water?{line:es.knot,reply:es.knotHelp,again:es.helpHint,result:'Lina te tend un fil et défait le nœud.'}:null
  default:return null
 }
}
