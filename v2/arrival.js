import {COURSES} from '../js/lessons.js'

export const looks=['Veste safran','Veste turquoise','Veste prune']
export const saveKey='capy.v2.arrivee'
export const reward=12
const lesson=COURSES.lingala.lessons.find(l=>l.id==='lin-saludos'&&l.verified)
const item=t=>lesson.items.find(i=>i.t===t)
const line=(who,t)=>({who,...item(t)})
const greetings=['Mbote','Mbote na yo']
const news=lesson.drills[0]
const expression=(id,t)=>COURSES.lingala.lessons.find(l=>l.id===id&&l.verified).items.find(i=>i.t===t)

// Repères pour cette rencontre seulement. Ne conserver ni les réponses ni le texte saisi.
export const probes=[
 {phrase:item('Mbote'),options:['Limbisa ngai','Mbote','Matondo mingi'].map(item)},
 {phrase:item('Sango nini ?'),options:['Sango nini ?','Olalaki malamu ?','Sango te'].map(item)}
]
export function guidance(familiarity,answers){
 const knows=i=>answers[i]===probes[i].phrase.t
 return {
  hello:familiarity===0||!knows(0),
  market:!knows(0),
  news:!knows(1)
 }
}
export const normalize=t=>t.trim().toLowerCase().replace(/\s+/gu,' ').replace(/[.!?…]+$/u,'').trim()
export function recognizedText(stage,text){
 if(typeof text==='string')return steps[stage].accepts?.find(t=>normalize(t)===normalize(text))
}

// Chaque étape nommée est un point de reprise. Les visites seules ne font rien avancer.
export const steps={
 observe:{site:'Porch',goal:'Retrouve Merveille à la Treille et découvre comment elle salue Junior.',next:'hello'},
 hello:{
  site:'Porch',goal:'Junior est parti. Merveille te salue. Dis-lui bonjour.',
  line:line('abi','Mbote na yo'),options:['Limbisa ngai','Mbote','Tikala malamu'],
  accepts:greetings,hint:'Écoute le premier mot de Merveille.',next:'basket'
 },
 basket:{
  site:'Porch',goal:'Junior a oublié le panier que Merveille lui avait préparé. Elle te propose de le lui apporter aux halles.',
  line:{who:'abi',...expression('lin-imperativo','Salisa ngai')},accept:expression('lin-te','Nayoki'),
  action:'Prendre le panier',next:'market'
 },
 market:{
  site:'Market',goal:'Rapporte le panier aux halles. Commence par saluer Junior.',
  line:line('mbayo','Mbote na yo'),options:['Mbote na yo','Matondo mingi','Kende malamu'],
  accepts:greetings,hint:'Reprends la salutation apprise à la Treille.',next:'news'
 },
 news:{
  site:'Market',goal:'Junior prend de tes nouvelles. Dis-lui que tu n’as rien de neuf à raconter.',
  line:line('mbayo','Sango nini ?'),options:[...news.wrong,news.a],
  accepts:[news.a],hint:'À la Treille, Junior a répondu en reprenant le mot « Sango ».',next:'done'
 },
 done:{
  site:null,goal:'Junior a récupéré son panier. Il te remercie et te donne '+reward+' pièces.',
  line:line('mbayo','Matondo mingi')
 }
}

// Seule une décision explicite à la Treille peut changer ce souvenir.
export const replies={
 polite:expression('lin-te','Te, matondo'),
 direct:expression('lin-linga','Nalingi te'),
 apology:item('Limbisa ngai')
}
const reactions={
 farewell:line('abi','Kende malamu'),
 displeased:{who:'abi',...expression('lin-te','Ezali malamu te')},
 thanks:line('abi','Matondo mingi'),
 welcome:line('mbayo','Mbote na yo')
}
export function remember(progress,site,reply){
 if(progress.stage!=='basket'||site!=='Porch')return progress
 if(!progress.reply&&(reply==='polite'||reply==='direct'))return {...progress,reply}
 if(progress.reply==='direct'&&reply==='apology')return {...progress,reply}
 return progress
}
export function memory({stage,reply},site,immediate=false){
 if(stage==='done'&&site==='Market')return {
  goal:'Junior te reconnaît. Il te montre le panier que tu lui as rapporté et te salue de loin.',
  line:reactions.welcome,mood:'warm'
 }
 if(site!=='Porch')return null
 if(stage==='done')return {
  goal:reply==='apology'?'Merveille se souvient de tes excuses et du panier livré. Elle te remercie avec un sourire.':
   reply?'Merveille se souvient que tu as changé d’avis pour l’aider. Junior lui a bien confirmé la livraison.':
    'Junior a raconté à Merveille comment tu lui as rapporté son panier. Elle tient à te remercier.',
  line:reactions.thanks,mood:'warm'
 }
 if(stage!=='basket')return null
 switch(reply){
  case 'polite':return {
   goal:immediate?'Merveille accepte ton refus. Elle met le panier de côté et te dit au revoir.':
    'Merveille se souvient que tu as décliné sa demande. Elle te montre le panier, toujours à la même place.',
   line:immediate?reactions.farewell:steps.hello.line
  }
  case 'direct':return {
   goal:immediate?'Merveille a trouvé ta réponse un peu sèche. Elle fronce les sourcils.':
    'Merveille se rappelle ton « Nalingi te ». Elle te salue avec réserve.',
   line:immediate?reactions.displeased:steps.hello.line,mood:'cool'
  }
  case 'apology':return {
   goal:immediate?'Merveille accepte tes excuses. Elle te remercie. Le panier peut attendre.':
    'Merveille se souvient que tu as pris le temps de t’excuser. Elle te sourit en te voyant revenir.',
   line:immediate?reactions.thanks:steps.hello.line,mood:'warm'
  }
  default:return null
 }
}
export const questLines=[...Object.values(steps).map(s=>s.line).filter(Boolean),...Object.values(reactions)]
export function restore(save){
 if(!Number.isInteger(save?.look)||!looks[save.look])return null
 const known=typeof save.stage==='string'&&Object.hasOwn(steps,save.stage)
 const result={look:save.look,stage:known?save.stage:'observe'}
 if(['asked','carrying','given'].includes(save.water))result.water=save.water
 if(result.stage==='done'&&save.chair===true)result.chair=true
 if(!['observe','hello'].includes(result.stage)&&typeof save.reply==='string'&&Object.hasOwn(replies,save.reply))
  result.reply=save.reply
 if(save.aid)result.aid={hello:!!save.aid.hello,market:!!save.aid.market,news:!!save.aid.news}
 return result
}
export function proceed(stage,site,action){
 const step=steps[stage]
 if(!step?.next||step.site!==site)return stage
 if(step.options)return recognizedText(stage,action)?step.next:stage
 return action===(step.action??'observe')?step.next:stage
}
export function clue(stage,answer){
 const translation=item(answer)?.tr
 return (translation?'« '+translation+' ». ':'')+steps[stage].hint
}
export function coins(stage){
 return stage==='done'?reward:0
}
