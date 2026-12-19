import {lines as es} from './es.js'
import {forLook,looks} from './characters.js'

// Un tirage par partie. Les sauvegardes qui transportent déjà une bouteille
// gardent leur ancienne commande, y compris au retour chez Lina.
const variants={
 market:['market','ownBasket'],news:['question','baker'],
 apples:['appleOne','appleTwo','appleThree'],meal:['askWater','askSoup']
}
export function readSituations(value){
 const result={}
 for(const [key,allowed] of Object.entries(variants)){
  if(!allowed.includes(value?.[key]))return
  result[key]=value[key]
 }
 return result
}
export function drawSituations(progress,random=Math.random){
 const result=readSituations(progress.situations)
 if(result)return result
 const orders={}
 for(const [key,items] of Object.entries(variants))orders[key]=items[Math.floor(random()*items.length)]
 if(progress.water)orders.meal='askWater'
 return orders
}

export const apples={
 appleOne:[es.oneApple,es.countOne],appleTwo:[es.twoApples,es.countTwo],appleThree:[es.threeApples,es.countThree]
}

export function target(progress,field){
 const s=progress.situations
 if(field.turn==='apples')return apples[s?.apples??'appleTwo'][0]
 if(field.turn==='welcome')return es[s?.meal??'askWater']
 if(field.turn==='market'&&progress.stage==='market'&&s?.market==='ownBasket')return es.hers
 return field.answer
}

export function chapterStep(steps,stage,progress){
 const s=progress?.situations,base=steps[stage]
 if(stage==='market'&&s?.market==='ownBasket')return {...base,
  line:es.ownBasket,options:[es.mine,es.hers,es.yours],answer:es.hers,
  accepts:['No','No es mía','No, es de ella','Es de Merveille','La canasta es de Merveille','Es suya','Es de ella']}
 if(stage==='news'&&s?.news==='baker')return {...base,line:es.baker,answer:es.her,
  accepts:['Merveille','Ella','Fue Merveille','La hizo Merveille','Ella la hizo','Fue ella'],
  hint:'Piensa en el horno. Qui est resté près du four ?'}
 if(stage==='done'&&s?.news==='baker')return {...base,line:es.bakerReply}
 return base
}

// Les options peuvent changer de place sans changer la correction.
export function mix(options){
 const result=[...options]
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}
export const normalize=t=>t.toLowerCase().normalize('NFD').replace(/\u0301/gu,'').normalize('NFC')
 .replace(/[¡¿.!?…,]/gu,' ').replace(/\s+/gu,' ').trim()

const variantsByAnswer={
 helloBack:['Hola','Buenos días','Buenas tardes','Buenas','Buenos días Merveille'],
 slower:['más despacio','más lento por favor','más lento','puede hablar más despacio'],
 repeat:['puedes repetir','otra vez por favor'],
 noThanks:['no muchas gracias','no gracias de verdad','no'],
 oneApple:['una','una manzana','quiero una manzana','una por favor','1'],
 twoApples:['dos','dos manzanas','quiero dos manzanas','dos por favor','2'],
 threeApples:['tres','tres manzanas','quiero tres manzanas','tres por favor','3'],
 need:['qué te hace falta','qué necesitas tú'],
 deliver:['sí','aquí está','aquí tienes','ahí está','sí aquí tienes','aquí tienes la canasta'],
 askWater:['agua','un poco de agua','una botella de agua','quiero agua','quisiera agua','quisiera agua por favor','me da agua por favor','una botella de agua por favor'],
 askSoup:['sopa','un poco de sopa','una botella de sopa','quiero sopa','quisiera sopa','quisiera sopa por favor','me da sopa por favor','una botella de sopa por favor'],
 askJuice:['jugo','zumo','zumo por favor','un jugo','un zumo'],
 askChair:['el sillón','un sillón','sillón','un sillón verde','el sillón verde por favor','quiero el sillón verde','quisiera un sillón'],
 sell:['el precio','cuánto vale','cuánto es','cuánto cuesta el sillón','cuánto vale el sillón verde','cuánto cuesta el sillón verde'],
 takeWater:['gracias','muchas gracias']
}
export function optionFor(options,value,look){
 if(typeof value!=='string')return
 const input=normalize(value)
 for(const original of options){
  const line=forLook(original,look)
  const aliases=line.id==='myName'?['soy '+looks[look].name,'yo me llamo '+looks[look].name]:variantsByAnswer[line.id]
  if(normalize(line.t)===input||aliases?.some(t=>normalize(t)===input))return line
 }
}

export const orderOptions=[es.askSoup,es.askWater,es.askJuice]
export function orderAtShop(progress){
 const hungry=progress.situations?.meal==='askSoup'
 return {line:hungry?es.askMeal:es.askDrink,answer:hungry?es.askSoup:es.askWater,
  options:orderOptions,again:hungry?es.mealHint:es.drinkHint,
  goal:'Le vendeur connaît les habitudes de Lina. Il attend ta commande.'}
}
export const priceOptions=[es.howHeavy,es.sell,es.howManyLeft]

export function situationFor(progress,field,options,{shop,waterTurn,browse}){
 if(shop==='welcome'&&!browse&&(field?.turn==='welcome'||progress.water==='asked'))
  return {...orderAtShop(progress),next:'water'}
 if(shop==='chair'&&field?.turn==='chair')
  return {line:es.priceHint,options:priceOptions,answer:es.sell,goal:field.goal,next:'price'}
 if(waterTurn==='meet'&&field?.turn==='meet')
  return {line:es.littleHelp,options:options.meet,answer:es.need,goal:field.goal,again:es.helpHint,next:'request'}
}
