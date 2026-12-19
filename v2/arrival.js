import {COURSES} from '../js/lessons.js'

export const looks=['Veste safran','Veste turquoise','Veste prune']
export const saveKey='capy.v2.arrivee'
export const reward=12
const lesson=COURSES.lingala.lessons.find(l=>l.id==='lin-saludos'&&l.verified)
const item=t=>lesson.items.find(i=>i.t===t)
const line=(who,t)=>({who,...item(t)})
const greetings=['Mbote','Mbote na yo']
const news=lesson.drills[0]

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
const normalize=t=>t.trim().toLowerCase().replace(/\s+/gu,' ').replace(/[.!?…]+$/u,'').trim()
function recognizes(stage,text){
 return typeof text==='string'&&steps[stage].accepts.some(t=>normalize(t)===normalize(text))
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
export const questLines=Object.values(steps).map(s=>s.line).filter(Boolean)
export function restore(save){
 if(!Number.isInteger(save?.look)||!looks[save.look])return null
 const known=typeof save.stage==='string'&&Object.hasOwn(steps,save.stage)
 const result={look:save.look,stage:known?save.stage:'observe'}
 if(save.aid)result.aid={hello:!!save.aid.hello,market:!!save.aid.market,news:!!save.aid.news}
 return result
}
export function proceed(stage,site,action){
 const step=steps[stage]
 if(!step?.next||step.site!==site)return stage
 if(step.options)return recognizes(stage,action)?step.next:stage
 return action===(step.action??'observe')?step.next:stage
}
export function clue(stage,answer){
 const translation=item(answer)?.tr
 return (translation?'« '+translation+' ». ':'')+steps[stage].hint
}
export function coins(stage){
 return stage==='done'?reward:0
}
