import {steps,looks,saveKey,restore,proceed,clue,probes,guidance,memory,replies,remember,recognizedText} from './arrival.js'
import {waterTurns,waterJournal,greeting,waterAnswer,helpLina} from './lina.js'
import {startVillage} from './game.js'
import {sites,trails,river,bridges,spawn,atDoor,bearing,itinerary,windmill,square} from './valley.js'
import {actors,cast,dialogue} from './conversations.js'
import {store,clipPath,otherVoice,shopAnswer,balance,chairPrice,chairOffer,buyChair} from './store.js'

const $=id=>document.getElementById(id)
const panel=document.querySelector('main')
let conversation=null, audio=null
let current=0, destination=-1, travel, noticeUntil=0
let player=spawn, angle=spawn.yaw
let progress=null
try{progress=restore(JSON.parse(localStorage.getItem(saveKey)))}catch{}
const selection={open:!progress,look:progress?.look??0}
const goalIndex=()=>sites.findIndex(s=>s.model===steps[progress.stage].site)
function describeLook(){
 $('look').textContent=looks[selection.look]
 $('dots').replaceChildren(...looks.map((_,i)=>{
  const dot=document.createElement('i')
  dot.classList.toggle('selected',i===selection.look)
  return dot
 }))
}
function changeLook(direction){
 selection.look=(selection.look+direction+looks.length)%looks.length
 describeLook()
}
$('beforeLook').onclick=()=>changeLook(-1)
$('afterLook').onclick=()=>changeLook(1)
function save(){
 try{localStorage.setItem(saveKey,JSON.stringify(progress))}catch{
  $('notice').textContent='Sauvegarde indisponible sur cet appareil.'
  noticeUntil=performance.now()+4000
 }
}
function journal(){
 const {stage}=progress,step=steps[stage]
 const count=balance(progress)
 $('objective').textContent=step.site?'Ma quête':'Carnet'
 $('purse').textContent=count
 $('status').textContent=step.site?'Quête principale · '+(step.site==='Porch'?'1':'2')+' / 2':'Quête terminée'
 $('goal').textContent=stage==='basket'&&progress.reply
  ?memory(progress,'Porch').goal+' Tu peux revenir à la Treille pour lui apporter ton aide.'
  :step.goal
 const item=progress.chair?'Fauteuil vert au Verger':step.site==='Market'?'Panier de Merveille':''
 $('summary').textContent=(item?item+'  ·  ':'')+count+' pièce'+(count===1?'':'s')
 $('follow').textContent=step.site?'Suivre la quête':progress.chair?'Retrouver ma maison':'Trouver la boutique'
 $('adjust').hidden=!step.site
 const side=waterJournal(progress)
 $('sideStory').hidden=!side
 if(side){
  $('sideGoal').textContent=side.goal
  $('sideFollow').textContent=side.label
 }
}
function showChooser(){
 selection.open=true
 $('world').inert=true
 $('arrival').hidden=false
 document.body.classList.add('choosing')
 describeLook()
}
function finishChoice(aid){
 if($('start').disabled)return
 if(!progress){
  progress={look:selection.look,stage:'observe'}
  destination=goalIndex()
  $('notice').textContent='Le panier de Merveille · Rejoins la Treille'
  noticeUntil=performance.now()+5000
 }else progress.look=selection.look
 if(aid)progress.aid=aid
 selection.open=false
 $('arrival').hidden=true
 $('placement').hidden=true
 document.body.classList.remove('choosing')
 $('world').inert=false
 save()
 journal()
}
function checkIn(){
 selection.open=true
 $('world').inert=true
 document.body.classList.add('choosing')
 $('arrival').hidden=true
 $('placement').hidden=false
 let familiarity
 const answers=[]
 function question(label,title,info,options,choose){
  $('probeStep').textContent=label
  $('prompt').textContent=title
  $('probeInfo').textContent=info
  $('probeChoices').replaceChildren()
  options.forEach((text,i)=>{
   const b=document.createElement('button')
   b.textContent=text
   if(options.length===1)b.className='primary'
   b.onclick=()=>choose(i)
   $('probeChoices').append(b)
  })
  $('skip').hidden=options.length===1
  $('prompt').focus({preventScroll:true})
 }
 function ask(i){
  const probe=probes[i]
  if(!probe){
   const aid=guidance(familiarity,answers)
   const note=Object.values(aid).some(Boolean)
    ?'Des indices t’accompagneront sur les expressions à découvrir.'
    :'Tu pourras répondre sans indice et afficher la traduction quand tu veux.'
   question('Lingala · Salutations','Tes repères',
    probes.map(({phrase})=>phrase.t+' — '+phrase.tr).join('\n')+'\n\n'+note,
    [progress?'Reprendre':'Entrer au village'],()=>finishChoice(aid))
   return
  }
  question('Lingala · '+(i+1)+' / '+probes.length,probe.phrase.t,'Que veut dire cette expression ?',
   [...probe.options.map(p=>p.tr),'Je ne sais pas'],index=>{
    answers.push(probe.options[index]?.t)
    ask(i+1)
   })
 }
 question('Avant la rencontre','Et ton lingala ?',
  'Deux questions pour ajuster les indices de ta première quête. Tu peux aussi passer.',
  ['Je débute','J’ai déjà des bases'],i=>{familiarity=i;ask(0)})
}
$('start').onclick=()=>progress?finishChoice():checkIn()
$('skip').onclick=()=>finishChoice()
$('adjust').onclick=()=>{closeBook();checkIn()}
if(progress){
 destination=goalIndex()
 journal()
}else showChooser()
$('journal').onclick=()=>{
 $('world').inert=true
 $('book').hidden=false
 $('resume').focus()
}
function closeBook(){
 $('book').hidden=true
 $('world').inert=false
}
$('resume').onclick=closeBook
$('follow').onclick=()=>{
 destination=progress.stage==='done'?sites.findIndex(s=>s.model===(progress.chair?'Home':'Shop')):goalIndex()
 closeBook()
}
function followLina(){
 const next=waterJournal(progress)
 if(!next)return
 destination=sites.findIndex(s=>s.model===next.model)
 if(conversation){
  const inside=conversation.inside
  leave()
  if(inside)$('exit').click()
 }else closeBook()
}
$('sideFollow').onclick=followLina
$('changeLook').onclick=()=>{
 closeBook()
 $('welcome').textContent='Ton personnage'
 $('arrival').querySelector('p').textContent='Choisis une autre apparence. Tu gardes tes pièces et ta progression.'
 $('start').textContent='Reprendre avec ce personnage'
 showChooser()
}
const discovered=new Set()
const key='capy.v2.vallee.visites'
try{
 const saved=JSON.parse(localStorage.getItem(key))
 sites.forEach((s,i)=>{if(saved?.includes(s.model))discovered.add(i)})
}catch{ /* La carte reste utilisable quand le stockage est indisponible. */ }

const path=points=>points.map(([x,z])=>[x*5,z*5].join(',')).join(' ')
const silhouettes={
 Home:'M-12 10V-2L0-14 12-2V10H4V2H-4V10Z',
 Porch:'M-14 9V-5L-7-12 0-5 7-12 14-5V9Z',
 Market:'M-14-2L-10-10H10L14-2V2H11V11H6V2H-6V11H-11V2H-14Z',
 Shop:'M-14-3L-9-12H9L14-3H11V11H-11V-3ZM-6-3V2H6V-3Z',
 Cafe:'M-14-3L0-12 14-3H2V3H10V7H2V12H-2V7H-10V3H-2V-3Z',
 School:'M-7 12V-5H-11L0-16 11-5H7V12ZM-3 3A3 3 0 1 0 3 3A3 3 0 1 0-3 3',
 Fountain:'M-13 0Q0 15 13 0H2Q3-8 12-6Q7-14 0-6Q-7-14-12-6Q-3-8-2 0ZM-6 12H6'
}
function drawMap(){
 const stream=Array.from({length:131},(_,k)=>[river(k-65),k-65])
 let layer=''
 for(let i=0;i<320;i++){
  const x=410*Math.sin(i*419), z=290*Math.cos(i*524)
  layer+=`<circle cx="${x}" cy="${z}" r="${4+i%9}" fill="#609255" opacity=".3" stroke="none"/>`
 }
 for(const [color,width] of [['#f5e1b0',59],['#54b3b0',47],['#8ad6c9',27]])
  layer+=`<polyline points="${path(stream)}" fill="none" stroke="${color}" stroke-width="${width}"/>`
 for(const trail of [...trails,...sites.map(({x,z,door})=>[door,[x,z]])])
  layer+=`<polyline points="${path(trail)}" fill="none" stroke="#f8dfa7" stroke-width="14"/>`
 for(const b of bridges){
  layer+=`<rect x="${5*river(b)-37}" y="${5*b-10}" width="74" height="20" rx="4" fill="${b>0?'#e1a071':'#64aaa2'}"/>`
 }
 layer+=`<g transform="translate(${windmill.x*5} ${windmill.z*5})">
   <path fill="#fff3cd" d="M-11 13L-7-8H7L11 13Z"/>
   <path fill="#af5632" d="M-11-8L0-17 11-8Z"/>
   <path stroke-width="5" d="M-11-15L11 7M-11 7L11-15"/>
   <circle cy="-4" r="4" fill="#ffc657"/>
  </g>`
 $('land').innerHTML=layer
 $('places').innerHTML=sites.map(({name,x,z,model},i)=>`
  <g class="place" transform="translate(${5*x} ${5*z})" tabindex="0" role="button" aria-label="${name}">
   ${sites[i]===square?`
   <circle r="21" fill="#fff5df"/><path d="M0-15L13-3 0 16 -13-3Z" fill="#ad6944"/>
   <path d="M0-15V16M-13-3H13" stroke-width="2"/>
   <rect x="-179" y="-22" width="154" height="44" rx="15" fill="#fff7df"/>
   <text x="-102" y="8">La place</text>`:`
   <circle r="20" fill="#fff5df"/><path d="${silhouettes[model]}" stroke-width="2" fill-rule="evenodd"/>
   <rect x="${model==='Cafe'?-94:-75}" y="${z<0? -61:20}" width="${model==='Cafe'?178:150}" height="40" rx="15" fill="#fff7df"/>
   <text x="${model==='Cafe'?-5:0}" y="${z<0? -34:47}" style="font-size:19px">${name}</text>`}
  </g>`).join('')
 Array.from($('places').children).forEach((el,i)=>{
  el.onclick=()=>visit(i)
  el.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();visit(i)}
  }
 })
}
drawMap()
function refresh(){
 $('plan').textContent='Carte · '+discovered.size+'/'+sites.length
 Array.from($('places').children).forEach((el,i)=>{
  el.querySelector('path').setAttribute('fill',discovered.has(i)?'#167260':'#c6b89b')
 })
}
refresh()

function update(pos,yaw,near){
 player=pos
 angle=yaw
 if(near>=0){
  if(near===destination){destination=-1;noticeUntil=0}
  if(!discovered.has(near)){
   discovered.add(near)
   try{localStorage.setItem(key,JSON.stringify([...discovered].map(i=>sites[i].model)))}catch{}
   refresh()
   $('notice').textContent=sites[near].name+' · Lieu découvert'
   noticeUntil=performance.now()+2800
  }
 }
 $('notice').hidden=performance.now()>noticeUntil
 $('bearing').hidden=destination<0
 if(destination<0)return
 const {x,z}=player
 const site=sites[destination]
 const {name,x:tx,z:tz,length}=bearing(x,z,site)
 const direction=Math.atan2(tx-x,z-tz)+yaw
 $('bearing').firstElementChild.style.transform='rotate('+direction+'rad)'
 const text=(name===square.name?'La place':name)+' · '+Math.round(name===site.name?length:Math.hypot(tx-x,tz-z))+' m'
 if($('bearing').lastElementChild.textContent!==text)$('bearing').lastElementChild.textContent=text
}

function action(label,fn,primary=false){
 const b=document.createElement('button')
 b.textContent=label
 if(primary)b.className='primary'
 b.onclick=fn
 $('actions').append(b)
}
function visit(i){
 current=i
 $('actions').replaceChildren()
 const {name,description}=sites[i]
 const visited=discovered.has(i)
 Array.from($('places').children).forEach((el,j)=>el.classList.toggle('chosen',i===j))
 $('title').textContent=name
 const route=itinerary(player.x,player.z,sites[i])
 $('route').setAttribute('points',path(route.points))
 const nearby=atDoor(player,sites[i])
 $('info').textContent=(i===goalIndex()?steps[progress.stage].goal:description)+' '+(visited?'Déjà visité.':'À découvrir à pied.')+
  (!nearby?' Environ '+Math.round(route.length)+' m par les sentiers.':'')
 if(!nearby){
  action(destination===i?'Retirer le repère':'Indiquer la direction',()=>{
   destination=destination===i?-1:i
   closeMap()
  },true)
  if(visited&&travel)action('Retour rapide',()=>{
   destination=-1
   travel(i)
   closeMap()
  })
 }
 if(visited&&nearby){
  if(sites[i]===square)action('Parler à Lina',()=>enter(i),true)
  if(i===goalIndex())action('Continuer la quête',()=>enter(i),true)
  else if(memory(progress,sites[i].model))action('Parler à '+(sites[i].model==='Porch'?'Merveille':'Junior'),()=>enter(i))
  if(dialogue(sites[i]))action('Écouter la conversation',()=>enter(i,false),i!==goalIndex())
  action('Continuer à explorer',closeMap)
 }
}

function enterLabel(i){
 if(sites[i]===square)return progress.water==='carrying'?'Retrouver Lina':'Parler à Lina'
 if(i===goalIndex())return (progress.stage==='observe'?'Écouter · ':'Parler · ')+sites[i].name
 if(progress.stage==='done'&&sites[i].model==='Porch')return 'Parler à Merveille'
 if(progress.stage==='done'&&sites[i].model==='Market')return 'Parler à Junior'
 return (dialogue(sites[i])?'Écouter · ':'')+sites[i].name
}
function enter(i,quest=true,who=null,inside=false){
 const site=sites[i],scene=dialogue(site)
 const shopping=inside&&site.model==='Shop'
 if(!scene&&!shopping&&site!==square)return openMap(i)
 stop()
 $('back').textContent=inside?'Retour dans la pièce':'Retour au village'
 current=i
 panel.hidden=true
 $('world').inert=true
 $('scene').hidden=false
 document.body.classList.add('listening')
 $('location').textContent=site===square?'Lina':site.name
 $('priceTag').hidden=true
 $('context').textContent=scene?.where??''
 $('actors').replaceChildren()
 const buttons={}
 for(const {who} of actors){
  const button=document.createElement('button')
  button.onclick=()=>{
   if(conversation.lines[conversation.index]?.who!==who){
    const {lines,index}=conversation
    const next=lines.findIndex((line,n)=>n>index&&line.who===who)
    show(next<0?lines.findIndex(line=>line.who===who):next)
   }
   play()
  }
  $('actors').append(button)
  buttons[who]=button
 }
 const mission=quest&&i===goalIndex()
 conversation={site,lines:scene?.lines??[],index:0,buttons,speaking:null,mission,inside}
 if(site===square){
  conversation.waterTurn=greeting(progress.water)
  exchange('lina')
 }else if(shopping)shopTurn('welcome')
 else if(quest&&progress.stage==='done'&&memory(progress,site.model))exchange('reunion')
 else if(mission&&progress.stage!=='observe')exchange()
 else show(who?scene.lines.findIndex(line=>line.who===who):0)
 if(conversation.lines.length)play()
}
function updateButtons(){
 const {lines,index,buttons}=conversation
 for(const [who,b] of Object.entries(buttons)){
  const active=who===lines[index]?.who
  const name=conversation.waterTurn?'Lina':conversation.shop?'Vendeur':cast[who]
  b.hidden=!!conversation.exchange&&!active
  b.disabled=b.hidden||!!audio?.answer
  const playing=active&&audio&&!audio.answer
  b.textContent=(playing?'■  ':'▶  ')+name
  b.setAttribute('aria-label',(playing?'Arrêter ':'Écouter ')+name)
  b.classList.toggle('reply',!active)
  b.classList.toggle('speaking',conversation.speaking===who)
 }
}

// Réutiliser le lecteur déverrouillé par le geste pour enchaîner les deux voix.
const speaker=new Audio()
function stop(){
 if(!audio)return
 clearTimeout(audio.timeout)
 audio=null
 speaker.pause()
 conversation.speaking=null
 $('said').hidden=true
 $('exchange').inert=false
 updateButtons()
}
function voice(line,after){
 stop()
 const clip={answer:!!after}
 audio=clip
 $('hint').hidden=true
 if(after){
  $('said').textContent='Toi · '+line.t
  $('said').hidden=false
  $('exchange').inert=true
 }
 updateButtons()
 function finish(failed){
  if(audio!==clip)return
  stop()
  if(after)after()
  else if(failed){
   const hint=$('exchange').hidden?$('hint'):$('feedback')
   hint.textContent='Audio indisponible. Tu peux lire le sous-titre.'
   hint.hidden=false
  }
 }
 speaker.onplaying=()=>{
  if(audio!==clip)return
  conversation.speaking=after?null:line.who
  updateButtons()
 }
 speaker.onwaiting=()=>{
  if(audio!==clip)return
  conversation.speaking=null
  updateButtons()
 }
 speaker.onended=()=>{if(speaker.ended)finish(false)}
 speaker.onerror=()=>finish(true)
 clip.timeout=setTimeout(()=>finish(true),8000)
 speaker.src=import.meta.env.BASE_URL+clipPath(line)
 speaker.play().catch(()=>finish(true))
}
function play(){
 if(audio)return stop()
 const line=conversation.lines[conversation.index]
 if(line)voice(line)
}
function say(t,action){
 const who=otherVoice(conversation.lines[0]?.who??'abi')
 const before=conversation.lines
 voice({who,t},()=>{
  action()
  if(conversation&&conversation.lines!==before&&conversation.lines.length)play()
 })
}

function advance(answer,written=false){
 const {stage}=progress
 const next=proceed(stage,conversation.site.model,answer)
 if(stage===next){
  $('feedback').textContent=written?'Essaie une phrase de la scène ou affiche les choix.':clue(stage,answer)
  return
 }
 progress.stage=next
 save()
 journal()
 if(next==='market'){
  destination=goalIndex()
  leave()
  $('notice').textContent='Panier en main · Rejoins Junior aux halles'
  noticeUntil=performance.now()+4500
 }else exchange()
}

function replyButton(label,fn,primary=false,translation='',spoken=null){
 const b=document.createElement('button')
 b.textContent=label
 if(primary)b.className='primary'
 if(translation){
  const meaning=document.createElement('span')
  meaning.textContent=translation
  b.append(meaning)
 }
 b.onclick=()=>{stop();if(spoken)say(spoken,fn);else fn()}
 $('replies').append(b)
}
function chooseReply(key){
 const {t,tr}=replies[key]
 replyButton(t,()=>{
  progress=remember(progress,conversation.site.model,key)
  save()
  journal()
  exchange('reaction')
 },false,tr,t)
}
function shopTurn(key){
 conversation.shop=key==='price'?chairOffer(progress):key
 exchange('shop')
}
// Le choix et la saisie empruntent la même voie, après la voix du joueur.
function respond({t,next}){
 const {waterTurn,shop,site}=conversation
 const updated=helpLina(progress,site.model,waterTurn??shop,t)
 if(updated!==progress){
  progress=updated
  save()
  journal()
  if(shop)return shopTurn('packed')
 }
 if(shop)return shopTurn(next)
 conversation.waterTurn=next
 exchange('lina')
}
function confirmChair(){
 if(conversation?.shop!=='price'||chairOffer(progress)!=='price')return
 // Seul le bouton de confirmation valide l’achat, indépendamment du lecteur.
 progress=buyChair(progress)
 save()
 journal()
 say('Oui',()=>shopTurn('purchased'))
}
function exchange(mode='quest'){
 stop()
 conversation.exchange=true
 const stage=progress.stage
 const recollection=mode==='reunion'||stage==='basket'?memory(progress,conversation.site.model,mode==='reaction'):null
 const shop=mode==='shop'?store[conversation.shop]:null
 const meeting=waterTurns[conversation.waterTurn]
 const step=meeting??shop??recollection??steps[stage]
 conversation.mood=step.mood
 conversation.lines=step.line?[step.line]:[]
 conversation.index=0
 const collecting=progress.water==='asked'&&conversation.shop==='water'
 $('context').textContent=collecting?'Le vendeur pose la bouteille sur le comptoir. Remercie-le pour l’emporter à Lina.':step.goal
 $('subtitles').hidden=true
 $('exchange').hidden=false
 $('feedback').textContent=''
 $('utterance').textContent=step.line?step.line.t:'Le panier de Merveille'
 const guided=mode==='reaction'||(!shop&&!meeting&&step.options&&progress.aid?.[stage])
 $('gloss').hidden=!guided
 $('gloss').textContent=step.line?.tr??''
 $('reveal').hidden=!step.line
 $('reveal').textContent=guided?'Masquer':'Traduire'
 $('writeMode').hidden=!step.options?.length||conversation.shop==='price'
 setWriting(false)
 $('replies').replaceChildren()
 updateButtons()
 if(meeting){
  for(const option of meeting.options){
   const {t,action,tr}=option
   replyButton(t,()=>respond(option),false,action??(progress.aid?.hello?tr:''),t)
  }
  if(!meeting.options.length){
   if(['promise','farewell'].includes(conversation.waterTurn))
    replyButton(waterJournal(progress).label,followLina,true)
   replyButton('Reprendre ma route',leave)
  }
 }else if(shop){
  const quote=['price','short'].includes(conversation.shop)
  const delivered=['owned','purchased'].includes(conversation.shop)
  $('priceTag').hidden=!quote&&!delivered
  $('priceTag').textContent=(quote?'Fauteuil · '+chairPrice+' pièces':'Livré au Verger')+'  ·  Solde '+balance(progress)
  for(const option of shop.options){
   const {t,next,action}=option
   if(next==='purchased')replyButton(t,confirmChair,true,action)
   else replyButton(t,()=>respond(option),false,collecting&&t==='Matondo mingi'?'Prendre pour Lina':action,t)
  }
  if(!shop.options.length){
   if(conversation.shop==='packed')replyButton('Vers Lina',followLina,true)
   if(delivered)replyButton('Me guider au Verger',()=>{
    destination=sites.findIndex(s=>s.model==='Home')
    leave()
    $('exit').click()
   },true)
   replyButton('Autre demande',()=>{shopTurn('welcome');play()})
   if(!delivered)replyButton('Repartir',leave,conversation.shop!=='packed')
  }
 }else if(mode==='reunion'){
  replyButton('Réécouter la scène',()=>enter(current,false,null,conversation.inside))
  replyButton('Repartir',leave,true)
 }else if(mode==='decline'){
  conversation.lines=[]
  updateButtons()
  $('reveal').hidden=true
  $('context').textContent='Comment veux-tu refuser ? Tu pourras changer d’avis plus tard.'
  $('utterance').textContent='Dire non'
  $('feedback').textContent='« Te » exprime ici la négation.'
  chooseReply('polite')
  chooseReply('direct')
  replyButton('Retour',()=>exchange())
 }else if(stage==='basket'){
  const take=steps.basket.action
  if(mode==='reaction')replyButton('Repartir',leave,true)
  else replyButton(take,()=>advance(take),true,'',steps.basket.accept.t)
  if(!progress.reply)replyButton('Refuser…',()=>exchange('decline'))
  if(progress.reply==='direct')chooseReply('apology')
 }else if(stage==='done'){
  replyButton('Reprendre ma route',leave,true)
 }else{
  for(const answer of step.options)replyButton(answer,()=>advance(answer),false,'',answer)
 }
 const focus=conversation.buttons[step.line?.who]??$('replies').firstElementChild
 focus.focus({preventScroll:true})
}
function setWriting(enabled){
 $('written').hidden=!enabled
 $('replies').hidden=enabled
 $('writeMode').textContent=enabled?'Voir les choix':'Écrire'
 $('answer').value=''
 $('feedback').textContent=''
 if(enabled)$('answer').focus()
}
$('writeMode').onclick=()=>setWriting($('written').hidden)
// Le clavier tactile peut recouvrir une partie du paysage sans redimensionner la page.
window.visualViewport?.addEventListener('resize',()=>{
 const covered=innerHeight-visualViewport.height-visualViewport.offsetTop
 $('exchange').style.setProperty('--keyboard',Math.max(0,covered)+'px')
})
$('written').onsubmit=e=>{
 e.preventDefault()
 if(!conversation?.exchange||$('written').hidden)return
 stop()
 if(conversation.shop||conversation.waterTurn){
  const value=$('answer').value
  const choice=conversation.shop?shopAnswer(conversation.shop,value):waterAnswer(conversation.waterTurn,value)
  if(choice)say(choice.t,()=>respond(choice))
  else $('feedback').textContent='Essaie une des phrases proposées.'
  return
 }
 const text=recognizedText(progress.stage,$('answer').value)
 if(text)say(text,()=>advance(text,true))
 else advance($('answer').value,true)
}
$('reveal').onclick=()=>{
 $('gloss').hidden=!$('gloss').hidden
 $('reveal').textContent=$('gloss').hidden?'Traduire':'Masquer'
}
function show(n){
 $('subtitles').hidden=false
 $('exchange').hidden=true
 stop()
 const {lines,buttons}=conversation
 conversation.index=n
 const line=lines[n]
 updateButtons()
 $('speaker').textContent=cast[line.who]
 $('counter').textContent=(n+1)+' / '+lines.length
 $('caption').textContent=line.t
 $('meaning').hidden=true
 $('meaning').textContent=line.tr
 $('translate').textContent='Traduire'
 $('hint').hidden=true
 $('prev').disabled=n===0
 $('next').textContent=n===lines.length-1?(conversation.mission?'À toi':'Terminer'):'Suivante'
 buttons[line.who].focus({preventScroll:true})
}
function leave(){
 stop()
 setWriting(false)
 conversation=null
 $('scene').hidden=true
 document.body.classList.remove('listening')
 $('world').inert=false
 $('enter').focus({preventScroll:true})
}
$('translate').onclick=()=>{
 $('meaning').hidden=!$('meaning').hidden
 $('translate').textContent=$('meaning').hidden?'Traduire':'Masquer'
}
$('prev').onclick=()=>{show(conversation.index-1);play()}
$('next').onclick=()=>{
 if(conversation.index+1<conversation.lines.length){show(conversation.index+1);play()}
 else if(conversation.mission){advance('observe');play()}
 else leave()
}
$('back').onclick=leave
window.addEventListener('resize',()=>{if($('rotate').offsetWidth)stop()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})

function closeMap(){
 $('world').inert=false
 panel.hidden=true
}
function openMap(i){
 $('world').inert=true
 panel.hidden=false
 $('here').setAttribute('transform',`translate(${player.x*5} ${player.z*5}) rotate(${-angle*180/Math.PI})`)
 visit(i)
}
$('plan').onclick=()=>openMap(destination<0?current:destination)
$('bearing').onclick=()=>openMap(destination)
$('closeMap').onclick=closeMap
window.addEventListener('keydown',e=>{
 if(selection.open){
  if(!$('placement').hidden){
   if(e.key==='Escape')finishChoice()
   return
  }
  if(e.key==='ArrowRight')changeLook(1)
  if(e.key==='ArrowLeft')changeLook(-1)
  if(e.key==='Escape'&&progress){selection.look=progress.look;finishChoice()}
  return
 }
 if(e.key!=='Escape')return
 if(!$('written').hidden)setWriting(false)
 else if(conversation)leave()
 else if(!$('book').hidden)closeBook()
 else if($('world').classList.contains('indoor'))$('exit').click()
 else closeMap()
})
startVillage({enter,enterLabel,preview:()=>selection,listening:()=>conversation,progress:()=>progress,
 paused:()=>!panel.hidden||!$('book').hidden,update}).then(fn=>{
 travel=fn
 $('start').disabled=false
 $('start').textContent='Continuer'
}).catch(error=>{
 console.error(error)
 $('start').textContent='Chargement impossible · Recharge la page'
 $('help').textContent='Impossible de charger la vallée. Vérifie WebGL puis recharge la page.'
})
