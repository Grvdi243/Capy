import {lines} from './es.js'

export const helpKey='capy.v2.aide'
export function helpLevels(data){
 const levels={}
 for(const [id,level] of Object.entries(data??{})){
  if(Object.hasOwn(lines,id)&&lines[id].lang==='es'&&Number.isInteger(level)&&level>=1&&level<=4)levels[id]=level
 }
 return levels
}
// Garder les aides de la session si le stockage est bloqué ou plein.
let last={},pending={},readable=true
export function helpSaved(){return readable&&!Object.keys(pending).length}
export function readHelp(){
 try{
  const raw=localStorage.getItem(helpKey)
  readable=true
  try{last=helpLevels(JSON.parse(raw??null))}catch{last={}}
 }catch{readable=false}
 const levels={...last}
 for(const [id,level] of Object.entries(pending))levels[id]=Math.max(level,levels[id]??0)
 return levels
}
export function rememberHelp(id,level){
 if(!Object.hasOwn(lines,id)||lines[id].lang!=='es'||![1,2,3,4].includes(level))return
 const levels=readHelp()
 if(level>(levels[id]??0))pending[id]=levels[id]=level
 if(!readable||helpSaved())return
 try{
  localStorage.setItem(helpKey,JSON.stringify(levels))
  last=levels
  pending={}
 }catch{ /* Le journal reste consultable jusqu’à la fermeture de l’onglet. */ }
}

// Les sens sont attachés à la réplique. Un même mot peut avoir un sens
// différent ailleurs. Les groupes insécables gardent leur sens en contexte.
export const glosses={
 firstHello:{hola:'bonjour',soy:'je suis'},
 hello:{llave:'clé',huerto:'verger',hola:'bonjour',soy:'je suis'},
 helloAgain:{hola:'bonjour',sales:'tu sors',escuela:'école'},
 greetHint:{soy:'je suis','se fue':'est parti'},
 porchOne:{hola:'bonjour','otra vez':'encore',harina:'farine',pelo:'cheveux'},
 porchTwo:{queda:'il reste',pedazo:'part',tarta:'tarte',desayuno:'petit déjeuner'},
 porchThree:{último:'dernier',pedazo:'morceau',puente:'pont'},
 porchFour:{pasó:'est passé',último:'dernier',autobús:'bus'},
 porchFive:{abrir:'ouvrir',mercado:'marché',ahora:'maintenant'},
 errand:{olvidó:'a oublié',canasta:'panier',puedes:'tu peux',llevársela:'la lui apporter',mercado:'marché',horno:'four'},
 askName:{'me llamo':'je m’appelle','y tú':'et toi'},
 writeName:{nombre:'prénom',pongo:'je mets',aquí:'ici'},
 nameHint:{nombre:'prénom','te llamas':'tu t’appelles'},
 firstCoffee:{soy:'je suis',quieres:'tu veux',café:'café'},
 listenerHint:{escucha:'écoute',hablo:'je parle',demasiado:'trop',rápido:'vite'},
 offerSlice:{quieres:'tu veux',trozo:'morceau',tarta:'tarte'},
 newOffer:{solo:'seulement',queda:'il reste',pedazo:'part',puente:'pont','de todos modos':'quand même'},
 leaveHint:{guardar:'garder','un poco':'un peu',próxima:'prochaine'},
 market:{esa:'celle-là',canasta:'panier',de:'de, à'},
 ownBasket:{esa:'cette',canasta:'panier',tuya:'à toi'},
 basketAgain:{ves:'tu vois',canasta:'panier',dejé:'j’ai laissé',manzanas:'pommes'},
 ownerHint:{canasta:'panier',quien:'la personne qui',hizo:'a fait',tarta:'tarte'},
 question:{pedazo:'part',quién:'qui','acaba de':'vient de',cruzar:'traverser',puente:'pont',vivir:'habiter',huerto:'verger'},
 baker:{quién:'qui',hizo:'a fait',tarta:'tarte',tú:'toi',yo:'moi','se quedó':'est resté'},
 reveal:{'para ti':'pour toi',guardamos:'nous gardons',pedazo:'part',llegar:'arriver',tenedores:'fourchettes'},
 bakerReply:{'te guardó':'t’a gardé',pedazo:'part',tenedores:'fourchettes'},
 howMany:{cuántas:'combien de',manzanas:'pommes',quieres:'tu veux'},
 appleOne:{necesitamos:'il nous faut',tres:'trois',manzanas:'pommes',ya:'déjà',tengo:'j’ai',dos:'deux',faltan:'manquent'},
 appleTwo:{tengo:'j’ai',una:'une',manzana:'pomme',tarta:'tarte',necesito:'il me faut',tres:'trois',faltan:'manquent'},
 appleThree:{necesito:'il me faut',tres:'trois',manzanas:'pommes',canasta:'panier',vacía:'vide',faltan:'manquent'},
 missingHint:{cuenta:'compte',solo:'seulement',faltan:'manquent'},
 littleHelp:{'me ayudas':'tu m’aides'},
 meet:{minuto:'minute',suelto:'je lâche',hilos:'fils',cometas:'cerfs-volants',caer:'tomber',río:'rivière'},
 knot:{segundo:'seconde',nudo:'nœud','se me resiste':'me résiste'},
 helpHint:{soltar:'lâcher',hilos:'fils',saber:'savoir',necesito:'il me faut'},
 thirst:{'no tengo hambre':'je n’ai pas faim',garganta:'gorge',seca:'sèche'},
 request:{agua:'eau','por favor':'s’il te plaît',tienda:'boutique',botellas:'bouteilles',gratis:'gratuitement'},
 needWater:{necesito:'il me faut',agua:'eau','por favor':'s’il te plaît'},
 needSoup:{'tengo hambre':'j’ai faim','no tengo sed':'je n’ai pas soif',traes:'tu apportes',sopa:'soupe',tienda:'boutique'},
 soupHint:{'no he comido':'je n’ai pas mangé',nada:'rien',caliente:'chaud'},
 back:{encontraste:'tu as trouvé',tienda:'boutique'},
 askDrink:{ya:'déjà',comió:'a mangé','tiene sed':'a soif',nada:'rien',dulce:'sucré',sirvo:'je sers'},
 askMeal:{ya:'déjà',bebió:'a bu','tiene hambre':'a faim',algo:'quelque chose',caliente:'chaud',sirvo:'je sers'},
 drinkHint:{fresco:'frais','sin azúcar':'sans sucre'},
 mealHint:{caliente:'chaud',comer:'manger'},
 welcome:{buscas:'tu cherches',algo:'quelque chose'},
 water:{botella:'bouteille',agua:'eau',fresca:'fraîche',llenarla:'la remplir'},
 soup:{sopa:'soupe',caliente:'chaude',botella:'bouteille',térmica:'isotherme'},
 priceHint:{sillón:'fauteuil',verde:'vert',saber:'connaître',precio:'prix',antes:'avant',decidir:'décider'},
 eightCoins:{cuesta:'ça coûte',ocho:'huit',monedas:'pièces'},
 chair:{verde:'vert',siéntate:'assieds-toi',nadie:'personne',levantarse:'se lever'},
 price:{ocho:'huit',monedas:'pièces',entrega:'livraison',mando:'j’envoie'},
 short:{cuesta:'ça coûte',ocho:'huit',monedas:'pièces',guardo:'je garde'},
 belfryFour:{ayer:'hier',mañana:'demain',comida:'repas'},
 belfrySix:{tocaba:'faisait sonner',campana:'cloche',gritaba:'criais',palabra:'mot'},
 belfrySeven:{adivinas:'tu devines',crees:'tu crois',gritaba:'je criais'},
 belfryNine:{maestro:'maître',tienda:'boutique',bosque:'forêt',abrir:'ouvrir'},
 reason:{anuncio:'annonce',carta:'lettre',nombres:'prénoms',nadie:'personne',preguntado:'demandé'}
}

export function tokens(line){
 const words=glosses[line.id]
 if(!words)return [line.t]
 const re=new RegExp('(?<![\\p{L}])('+Object.keys(words).join('|')+')(?![\\p{L}])','giu')
 return line.t.split(re).map((text,i)=>i%2?{text,meaning:words[text.toLowerCase()]}:text)
}

// Le déverrouillage est propre à l’écoute en cours. Les maxima persistés
// n’autorisent pas une traduction automatique à la rencontre suivante.
export function createHelp(button,display){
 let line,selected
 function reset(){
  if(selected)selected.setAttribute('aria-pressed','false')
  selected=null
  button.textContent='Traduire'
  button.setAttribute('aria-pressed','false')
  display('',false)
 }
 function unlock(){
  if(line?.fr)button.hidden=false
 }
 function start(current,container){
  line=current
  button.hidden=true
  reset()
  if(!line?.fr||!container)return
  container.replaceChildren()
  for(const item of tokens(line)){
   if(typeof item==='string'){container.append(item);continue}
   const word=document.createElement('button')
   word.type='button'
   word.className='word'
   word.textContent=item.text
   word.setAttribute('aria-pressed','false')
   word.setAttribute('aria-label','Sens de « '+item.text+' »')
   word.onclick=()=>{
    const same=word===selected
    reset()
    if(same)return
    selected=word
    selected.setAttribute('aria-pressed','true')
    rememberHelp(line.id,3)
    unlock()
    display(item.text+' · '+item.meaning,false)
   }
   container.append(word)
  }
 }
 button.onclick=()=>{
  const visible=button.getAttribute('aria-pressed')==='true'
  reset()
  if(visible)return
  rememberHelp(line.id,4)
  button.setAttribute('aria-pressed','true')
  button.textContent='Masquer'
  display(line.fr,true)
 }
 return {start,unlock,replay(){
  if(!line?.fr)return
  rememberHelp(line.id,1)
  unlock()
 },read(){if(line?.fr)rememberHelp(line.id,2)}}
}
