import {lines as es} from './es.js'
import {looks} from './characters.js'
import {learned,restoreSchool} from './exercises.js'

export {looks}
export const saveKey='capy.v2.arrivee'
export const reward=12

import {normalize,chapterStep,readSituations} from './situations.js'
export {normalize}
export function recognizedText(stage,text,progress){
 if(typeof text!=='string')return
 const step=chapterStep(steps,stage,progress)
 if(!step?.options)return
 if(step.accepts?.some(t=>normalize(t)===normalize(text)))return step.answer
 return step.options?.find(option=>normalize(option.t)===normalize(text))
}

// Les étapes et les décisions sont indépendantes des mots de la langue jouée.
export const steps={
 observe:{site:'Porch',goal:'À la Treille, deux voix s’élèvent sous les glycines. Quelqu’un semble reconnaître ta clé.',next:'hello'},
 hello:{
  site:'Porch',goal:'La personne près de la table reconnaît ta clé et s’approche.',
  line:es.hello,options:[es.hiLina,es.helloBack,es.hiJunior],
  answer:es.helloBack,accepts:['Hola','Buenos días','Buenas tardes','Buenas'],hint:'Écoute le prénom après « soy ».',next:'basket'
 },
 basket:{
  site:'Porch',goal:'Un torchon à carreaux recouvre le panier. Ça sent la pomme chaude.',
  line:es.errand,accept:es.take,next:'market'
 },
 market:{
  site:'Market',goal:'Retrouve Junior aux halles, sous le store rayé. Une fourchette tinte dans le panier.',
  line:es.market,options:[es.deliver,es.yours,es.denial],
  answer:es.deliver,accepts:['Sí','Aquí está','Sí, es de Merveille','Es de Merveille','Sí, aquí tienes','Aquí tienes la canasta','Es la canasta de Merveille'],
  hint:'Écoute à qui Junior attribue le panier.',next:'news'
 },
 news:{
  site:'Market',goal:'Junior soulève le torchon et sourit. Deux fourchettes brillent au fond du panier.',
  line:es.question,options:[es.her,es.you,es.me],
  answer:es.me,accepts:['Yo','Yo soy','Acabo de llegar'],hint:'« ¿Quién? » signifie « Qui ? ». La clé du Verger est dans ta poche.',next:'done'
 },
 done:{
  site:null,goal:'Junior te verse '+reward+' pièces pour la course. Il attend ta réponse, une fourchette dans chaque main.',
  line:es.reveal
 }
}
export const replies={polite:es.noThanks,direct:es.refuse,apology:es.apology}
export const endings={shared:es.share,passed:es.bench}
export function finishChapter(progress,decision){
 if(progress.stage!=='done'||progress.ending||!Object.hasOwn(endings,decision))return progress
 return {...progress,ending:decision}
}
export function followBell(progress,event){
 if(!progress.ending)return progress
 if(!progress.bell&&event==='school')return {...progress,bell:'read'}
 if(progress.bell==='read'&&event==='cafe')return {...progress,bell:'told'}
 if(progress.bell==='told'&&event==='chime')return {...progress,bell:'heard'}
 return progress
}
export function remember(progress,site,reply){
 if(progress.stage!=='basket'||site!=='Porch')return progress
 if(!progress.reply&&(reply==='polite'||reply==='direct'))return {...progress,reply}
 if(progress.reply==='direct'&&reply==='apology')return {...progress,reply}
 return progress
}

export function memory({stage,reply,ending},site,immediate=false){
 if(stage==='done'&&site==='Market')return {
  goal:'Junior te fait signe de passer derrière son étal.',
  line:ending==='shared'?es.rememberedShare:ending==='passed'?es.rememberedBench:es.remembered,mood:'warm'
 }
 if(site!=='Porch')return null
 if(stage==='done')return {
  goal:reply==='apology'?'Merveille se souvient de tes excuses. Elle te fait une place à table.':
   'Merveille laisse refroidir une nouvelle fournée sur le rebord de la fenêtre.',
  line:reply==='apology'?es.reconciled:reply?es.changed:es.thanks,mood:'warm'
 }
 if(stage!=='basket')return null
 switch(reply){
  case 'polite':return {
   goal:immediate?'Elle retire doucement la main de l’anse.':'Le panier est toujours là. Merveille hésite à te le proposer.',
   line:immediate?es.polite:es.again
  }
  case 'direct':return {
   goal:immediate?'Merveille repose le panier un peu fort. Les couverts s’entrechoquent.':
    'À ton retour, Merveille garde une main sur le panier.',
   line:immediate?es.blunt:es.cool,mood:'cool'
  }
  case 'apology':return {
   goal:immediate?'Merveille se détend. Elle rapproche le panier.':'Merveille accueille ton retour avec un sourire.',
   line:immediate?es.sorry:es.again,mood:'warm'
  }
  default:return null
 }
}
export function restore(save){
 if(!Number.isInteger(save?.look)||!looks[save.look])return null
 const known=typeof save.stage==='string'&&Object.hasOwn(steps,save.stage)
 const result={look:save.look,stage:known?save.stage:'observe'}
 const situations=readSituations(save.situations)
 if(situations)result.situations=situations
 const school=restoreSchool(save.school)
 if(school)result.school=school
 const spanish=learned(save.spanish)
 if(spanish.length)result.spanish=spanish
 if(['asked','carrying','given'].includes(save.water))result.water=save.water
 if(save.intro===true)result.intro=true
 if(result.stage==='done'&&typeof save.ending==='string'&&Object.hasOwn(endings,save.ending))result.ending=save.ending
 if(result.ending&&['read','told','heard'].includes(save.bell))result.bell=save.bell
 if(result.stage==='done'&&save.chair===true)result.chair=true
 if(!['observe','hello'].includes(result.stage)&&typeof save.reply==='string'&&Object.hasOwn(replies,save.reply))
  result.reply=save.reply
 if(save.aid)result.aid={hello:!!save.aid.hello,market:!!save.aid.market,news:!!save.aid.news}
 return result
}

export function proceed(stage,site,action,progress){
 const step=chapterStep(steps,stage,progress)
 if(!step?.next||step.site!==site)return stage
 const expected=step.answer??step.accept
 return action===(expected?.id??'observe')?step.next:stage
}
export function clue(stage,answer){
 const wrong=steps[stage].options?.find(o=>o.id===answer)??(es[answer]?.who==='player'?es[answer]:null)
 return (wrong?'« '+wrong.t+' » signifie « '+wrong.fr+' ». ':'')+steps[stage].hint
}
export function coins(stage){
 return stage==='done'?reward:0
}
