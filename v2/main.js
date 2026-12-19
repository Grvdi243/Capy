import {steps,looks,saveKey,restore,proceed,followBell,finishChapter,endings,memory,replies,remember,recognizedText,normalize} from './arrival.js'
import {chapterStep,drawSituations,mix,optionFor,situationFor} from './situations.js'
import {meetingAt,waterJournal,greeting,waterAnswer,helpLina} from './lina.js'
import {lines as es} from './es.js'
import {initPlaytest} from './playtest.js'
import {createHelp} from './help.js'
import {createStory} from './story.js'
import {forLook} from './characters.js'
import {exercises,course,practiceInVillage,encounter,fieldOptions} from './exercises.js'
import {createPractice} from './practice.js'
import {startVillage} from './game.js'
import {sites,trails,river,bridges,spawn,atDoor,bearing,itinerary,windmill,square} from './valley.js'
import {actors,cast,dialogue,classroom} from './conversations.js'
import {store,clipPath,shopAnswer,balance,chairPrice,chairOffer,buyChair} from './store.js'

const $=id=>document.getElementById(id)
const panel=document.querySelector('main')
const log=initPlaytest()
let conversation=null, audio=null
let current=0, destination=-1, travel, noticeUntil=0
let player=spawn, angle=spawn.yaw
let progress=null
try{progress=restore(JSON.parse(localStorage.getItem(saveKey)))}catch{}
const selection={open:!progress,look:progress?.look??0}
const pendingEnding=()=>progress.stage==='done'&&!progress.ending
const goalIndex=()=>sites.findIndex(s=>s.model===(pendingEnding()?'Market':steps[progress.stage].site))
const clues={
 start:{site:'School',label:'Vers le beffroi',goal:'Une page du carnet porte le dessin du beffroi. Entre dans l’école pour examiner l’horloge.'},
 read:{site:'Cafe',label:'Vers les Terrasses',goal:'Merveille te laisse un mot au dos du dessin. Retrouve-la avec Junior au café des Terrasses pour connaître l’histoire de la cloche.'},
 told:{site:'Shop',label:'Vers les Bruyères',goal:'Le maître d’école a ouvert une boutique. Pousse la porte des Bruyères pour entendre la cloche.'},
 heard:{goal:'Deux fourchettes et une cloche dans mon carnet. Je connais enfin le mot qui a fait venir tout le quartier à table.'}
}
const epilogue=()=>clues[progress.bell??'start']
const storyTarget=()=>progress.ending?sites.findIndex(s=>s.model===epilogue().site):goalIndex()
function guide(){
 const {site}=epilogue()
 destination=storyTarget()
 $('notice').textContent=site?epilogue().label:'La part du pont · Fin de l’histoire'
 noticeUntil=performance.now()+4000
}
function continueBell(event){
 const next=followBell(progress,event)
 if(next===progress)return
 progress=next
 save()
 journal()
 guide()
}
const story=createStory((chapter,complete)=>{
 if(chapter==='intro'&&!progress.intro){
  progress.intro=true
  if(progress.stage==='observe')guideCourse()
  save()
 }
 if(chapter==='ending'&&!progress.bell)guide()
 if(complete)continueBell(chapter)
},()=>progress.look,log)
function tell(chapter,play=true){
 if(conversation)leave()
 if(!panel.hidden)closeMap()
 if(!$('book').hidden)closeBook()
 story.open(chapter,progress.ending,play)
}
let sample=null
function stopSample(label='Écouter'){
 sample?.pause()
 sample=null
 selection.speaking=false
 $('previewVoice').lastElementChild.textContent=label
 $('previewVoice').setAttribute('aria-label',label+' la voix de '+looks[selection.look].name)
}
$('previewVoice').onclick=()=>{
 if(sample)return stopSample()
 const clip=new Audio(clipPath(es.introduce,selection.look))
 sample=clip
 $('previewVoice').lastElementChild.textContent='Arrêter'
 $('previewVoice').setAttribute('aria-label','Arrêter la voix de '+looks[selection.look].name)
 clip.onplaying=()=>{if(sample===clip)selection.speaking=true}
 clip.onended=()=>{if(sample===clip)stopSample()}
 clip.play().catch(()=>{if(sample===clip)stopSample('Réessayer')})
}
function describeLook(){
 stopSample()
 const {name,voice}=looks[selection.look]
 $('look').textContent=name
 $('voiceType').textContent=voice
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
const schoolIndex=sites.findIndex(s=>s.model==='School')
function courseTarget(){
 const {field,task}=course(progress)
 if(!task)return storyTarget()
 return field?sites.findIndex(s=>s.model===field.model):schoolIndex
}
function guideCourse(){
 destination=courseTarget()
 const {field,task,index}=course(progress)
 $('notice').textContent=field?field.goal:task?'Leçon '+(index+1)+' · Alma t’attend à l’école du beffroi.':'Toutes les leçons sont pratiquées !'
 noticeUntil=performance.now()+5000
}
function recordCourse(next){
 const previous=course(progress)
 if(previous.field&&course(next).done.includes(previous.field.answer.id))
  log.reach(previous.field.answer.id+'.applied')
 progress=next
 save()
 journal()
}
function applyLesson(turn,id){
 const next=practiceInVillage(progress,conversation.site.model,turn,id)
 if(next===progress)return false
 conversation.credit='Leçon '+(course(progress).index+1)+' pratiquée'
 recordCourse(next)
 destination=courseTarget()
 return true
}
const practice=createPractice(()=>progress,recordCourse,()=>{
 $('exit').click()
 guideCourse()
},()=>enter(schoolIndex,true,'alma',true,true),log)
$('revise').onclick=()=>{
 closeBook()
 if(course(progress).task)guideCourse()
 else destination=schoolIndex
}
function journal(){
 const {stage}=progress,step=steps[stage]
 const count=balance(progress)
 $('objective').textContent='Carnet'
 const {index,task,step:phase,field,done}=course(progress)
 $('courseName').textContent=task?'Leçon '+(index+1)+' · '+task.title+' · '+done.length+'/'+exercises.length+' pratiquées':'Espagnol · Parcours terminé'
 $('courseGoal').textContent=field?field.goal:task?(['discover','recall'].includes(phase)?'Retrouve Alma':'Reprends ta leçon')+' à l’école du beffroi.':'Tu peux revoir toutes les leçons chez Alma.'
 $('revise').textContent=field?'Me guider':task?'Vers l’école':'Réviser'
 $('purse').textContent=count
 $('status').textContent=progress.ending?(progress.bell==='heard'?'La part du pont · Fin':'Épilogue · La cloche'):'Chapitre 1 · '+(step.site==='Porch'?'La Treille':'Les halles')
 $('goal').textContent=stage==='basket'&&progress.reply
  ?memory(progress,'Porch').goal+' Tu peux revenir à la Treille pour lui apporter ton aide.'
  :progress.ending?epilogue().goal:
   pendingEnding()?'Aux halles, Junior attend ta décision. Que vas-tu faire de la part du pont ?':step.goal
 const item=progress.chair?'Fauteuil vert au Verger':step.site==='Market'?'Panier de Merveille':''
 $('summary').textContent=(item?item+'  ·  ':'')+count+' pièce'+(count===1?'':'s')
 $('follow').hidden=progress.bell==='heard'
 $('follow').textContent=progress.ending?epilogue().label??'':'Suivre le récit'
 $('readEnding').hidden=!progress.ending
 $('readChime').hidden=progress.bell!=='heard'
 $('adjust').hidden=!step.site
 $('adjust').textContent=progress.aid?.hello?'Masquer les indices':'Afficher les indices'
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
function finishChoice(){
 if($('start').disabled)return
 stopSample()
 const first=!progress
 if(first){
  progress={look:selection.look,stage:'observe',situations:drawSituations({})}
  destination=courseTarget()
 }else progress.look=selection.look
 selection.open=false
 $('arrival').hidden=true
 document.body.classList.remove('choosing')
 $('world').inert=false
 save()
 journal()
 if(first)tell('intro')
}
$('start').onclick=finishChoice
$('adjust').onclick=()=>{
 const enabled=!progress.aid?.hello
 progress.aid={hello:enabled,market:enabled,news:enabled}
 save()
 journal()
}
$('readIntro').onclick=()=>tell('intro')
$('readEnding').onclick=()=>tell('ending')
$('readChime').onclick=()=>tell('chime')
if(progress){
 if(!progress.situations){
  progress.situations=drawSituations(progress)
  save()
 }
 destination=courseTarget()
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
 destination=storyTarget()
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
 $('arrival').querySelector('p').textContent='Écoute sa voix avant de choisir. Tu gardes tes pièces et ta progression.'
 $('start').textContent='Reprendre'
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
 $('plan').lastElementChild.textContent='Carte · '+discovered.size+'/'+sites.length
 Array.from($('places').children).forEach((el,i)=>{
  el.querySelector('path').setAttribute('fill',discovered.has(i)?'#167260':'#c6b89b')
 })
}
refresh()

function update(pos,yaw,near){
 player=pos
 angle=yaw
 const north=-84*Math.sin(yaw)
 $('needle').setAttribute('transform','translate('+north+','+(north*north*.0016+5)+')')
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
 const label=site.model==='School'&&name===site.name?'École':name===square.name?'La place':name
 const text=label+' · '+Math.round(name===site.name?length:Math.hypot(tx-x,tz-z))+' m'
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
 const school=i===courseTarget()&&course(progress).task
 $('info').textContent=(school?$('courseGoal').textContent:i===storyTarget()?$('goal').textContent:description)+' '+(visited?'Déjà visité.':'À découvrir à pied.')+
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
  if(course(progress).field?.model===sites[i].model&&sites[i].scene)
   action('Pratiquer la leçon',()=>enter(i),true)
  else if(sites[i]===square)action('Parler à Lina',()=>enter(i),true)
  else if(i===goalIndex())action('Continuer la quête',()=>enter(i),true)
  else if(memory(progress,sites[i].model))action('Parler à '+(sites[i].model==='Porch'?'Merveille':'Junior'),()=>enter(i))
  if(dialogue(sites[i]))action('Écouter la conversation',()=>enter(i,false),i!==goalIndex())
  action('Continuer à explorer',closeMap)
 }
}

function enterLabel(i){
 const model=sites[i].model
 if(model==='Home')return 'Ouvrir mon carnet'
 if(model==='School')return progress.ending?'Examiner l’horloge':'Lire le tableau'
 if(model==='Fountain')return 'Lire la gravure'
 if(sites[i]===square&&course(progress).field?.model===model)return 'Pratiquer · Lina'
 if(sites[i]===square)return progress.water==='carrying'?'Retrouver Lina':'Parler à Lina'
 if(course(progress).field?.model===model&&model!=='Shop')return 'Pratiquer · '+(model==='Porch'?'Merveille':'Junior')
 if(model==='Cafe'&&progress.bell==='read')return 'Écouter l’histoire de la cloche'
 if(i===goalIndex())return (progress.stage==='observe'?'Écouter · ':'Parler · ')+sites[i].name
 if(progress.stage==='done'&&sites[i].model==='Porch')return 'Parler à Merveille'
 if(progress.stage==='done'&&sites[i].model==='Market')return 'Parler à Junior'
 return (dialogue(sites[i])?'Écouter · ':'')+sites[i].name
}
function enter(i,quest=true,who=null,inside=false,chat=false){
 const site=sites[i],scene=dialogue(site,progress.ending,quest?progress.bell:null)
 if(site.model==='Fountain')return tell('spring')
 const teacher=inside&&site.model==='School'&&who==='alma'
 if(teacher&&!chat)return practice.open()
 if(inside&&!teacher&&['School','Home'].includes(site.model))return tell(site.model.toLowerCase())
 const shopping=inside&&site.model==='Shop'
 if(!scene&&!shopping&&!teacher&&site!==square)return openMap(i)
 stop()
 $('back').textContent=inside?'Retour dans la pièce':'Retour au village'
 current=i
 panel.hidden=true
 $('world').inert=true
 $('scene').hidden=false
 $('scene').classList.remove('translated')
 document.body.classList.add('listening')
 $('location').textContent=site===square?'Lina':site.name
 $('priceTag').hidden=true
 $('context').textContent=scene?.where??''
 $('actors').replaceChildren()
 const buttons={}
 for(const {who} of teacher?[{who:'alma'}]:actors){
  const button=document.createElement('button')
  button.onclick=()=>{
   if(conversation.lines[conversation.index]?.who!==who){
    const {lines,index}=conversation
    const next=lines.findIndex((line,n)=>n>index&&line.who===who)
    show(next<0?lines.findIndex(line=>line.who===who):next)
   }else if(!audio)help.replay()
   play()
  }
  $('actors').append(button)
  buttons[who]=button
 }
 const mission=quest&&i===goalIndex()
 conversation={site,lines:scene?.lines??[],index:0,buttons,speaking:null,mission,inside}
 const visit=quest&&encounter(progress,site.model)
 if(visit){
  if(site===square)conversation.waterTurn='visit'
  conversation.visit=visit
  exchange('practice')
 }else if(teacher){
  conversation.lesson='schoolWelcome'
  exchange('lesson')
 }else if(site===square){
  conversation.waterTurn=greeting(progress.water)
  exchange('lina')
 }else if(shopping)shopTurn('welcome')
 else if(mission&&pendingEnding())exchange()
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
 $('replayLine').disabled=false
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
  $('replayLine').disabled=true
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
 clip.timeout=setTimeout(()=>finish(true),20000)
 speaker.src=clipPath(line,progress.look)
 speaker.playbackRate=conversation.slow&&!after ? .75 : 1
 speaker.play().catch(()=>finish(true))
}
function play(){
 if(audio)return stop()
 const line=conversation.lines[conversation.index]
 if(line)voice(line)
}
function say(line,action){
 const before=conversation.lines
 voice(line,()=>{
  action()
  if(conversation&&conversation.lines!==before&&conversation.lines.length)play()
 })
}

function advance(answer){
 const {stage}=progress
 const next=proceed(stage,conversation.site.model,answer,progress)
 if(stage===next){
  return retry()
 }
 const updated=practiceInVillage(progress,conversation.site.model,stage,answer)
 if(updated!==progress)conversation.credit='Leçon '+(course(progress).index+1)+' pratiquée'
 recordCourse({...updated,stage:next})
 if(conversation.credit)destination=courseTarget()
 if(next==='market'){
  destination=course(progress).task?courseTarget():goalIndex()
  leave()
  tell('road')
 }else exchange()
}

function replyButton(label,fn,primary=false,detail='',spoken=null){
 const b=document.createElement('button')
 b.textContent=label
 if(spoken){
  b.lang='es'
  if(!detail)detail=spoken.fr
 }
 if(primary)b.className='primary'
 if(detail){
  const meaning=document.createElement('span')
  meaning.lang='fr'
  if(spoken&&detail===spoken.fr)meaning.className='answerMeaning'
  meaning.textContent=detail
  b.append(meaning)
 }
 b.onclick=()=>{stop();if(spoken)say(spoken,fn);else fn()}
 $('replies').append(b)
}
const help=createHelp($('translate'),(text,translated)=>{
 $('scene').classList.toggle('translated',translated)
 $('context').textContent=text||conversation.context
})
function prepareTranslation(){
 conversation.context=$('context').textContent
 const line=conversation.lines[conversation.index]
 $('replayLine').hidden=!line?.fr
 $('replayLine').textContent=conversation.exchange&&conversation.prompt?.id!==line?.id?'Question initiale':'Réécouter'
 help.start(line,$('subtitles').hidden?$('utterance'):$('caption'))
}
$('replayLine').onclick=()=>{
 if(!conversation||audio?.answer)return
 if(conversation.exchange&&conversation.prompt.id!==conversation.lines[0].id){
  conversation.lines=[conversation.prompt]
  $('context').textContent=conversation.context
  prepareTranslation()
 }
 help.replay()
 voice(conversation.lines[conversation.index])
}
function chooseReply(key){
 const line=replies[key]
 replyButton(line.t,()=>{
  progress=remember(progress,conversation.site.model,key)
  save()
  journal()
  exchange('reaction')
 },false,'',line)
}
function shopTurn(key){
 conversation.shop=key==='price'?chairOffer(progress):key
 exchange('shop')
}
// Le choix et la saisie empruntent la même voie, après la voix du joueur.
function respond({id,next}){
 if(conversation.lesson){
  conversation.lesson=next
  return exchange('lesson')
 }
 const {waterTurn,shop,site}=conversation
 if(shop==='welcome'&&next==='water'){
  conversation.soup=id==='askSoup'
  conversation.forLina=progress.water==='asked'&&conversation.task?.answer.id===id
 }
 // Un achat personnel ne donne aucun crédit pour la commande de Lina.
 if(shop!=='welcome'||conversation.task)applyLesson(waterTurn??shop,id)
 const updated=shop==='water'&&!conversation.forLina?progress:helpLina(progress,site.model,waterTurn??shop,id)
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
 say(es.buy,()=>shopTurn('purchased'))
}
// Relancer l’écoute sans changer la réponse attendue ni les souvenirs.
function retry(again){
 const original=conversation.prompt
 again??={hello:es.greetHint,market:es.ownerHint,ownBasket:es.ownerHint}[original.id]
 log.reach('scene.'+original.id,true)
 const line=again&&conversation.lines[0]?.id!==again.id?{...again,who:original.who}:original
 conversation.lines=[line]
 $('utterance').textContent=line.t
 $('context').textContent=conversation.context
 prepareTranslation()
 help.unlock()
 $('feedback').textContent='Écoute encore. Tu peux modifier ta réponse.'
}
function respondToVisit(option){
 const {field}=course(progress)
 if(field.turn==='coffee'&&option.id==='repeat'){
  exchange('practice')
  $('feedback').textContent='Junior répète. Son débit reste le même.'
  return
 }
 if(!applyLesson(field.turn,option.id))return retry(conversation.visit.again)
 conversation.slow=conversation.visit.slow
 exchange('practiced')
}
function respondToSituation(option){
 const task=conversation.task
 if(option.id!==task.answer.id)return retry(task.again)
 respond({id:option.id,next:task.next})
}
function exchange(mode='quest'){
 stop()
 conversation.exchange=true
 const stage=progress.stage
 const recollection=mode==='reunion'||stage==='basket'?memory(progress,conversation.site.model,mode==='reaction'):null
 const shop=mode==='shop'?store[conversation.shop]:null
 const meeting=meetingAt(conversation.waterTurn,progress)
 const lesson=classroom[conversation.lesson]
 const bell=mode==='bell'?{
  line:es.belfrySeven,goal:'Merveille reprend son souffle au milieu du récit.',
  hint:'Il faut que tout le monde vienne tout de suite.',options:[es.yesterday,es.now,es.tomorrow]
 }:null
 const {field}=course(progress)
 const {visit,site}=conversation
 const practiceTurn=mode==='practice'?{...field,line:visit.line,options:fieldOptions[field.turn]}:
  mode==='practiced'?{line:visit.reply,goal:visit.result}:null
 const task=situationFor(progress,field,fieldOptions,conversation)
 conversation.task=task
 let step=task??practiceTurn??bell??lesson??meeting??shop??recollection??chapterStep(steps,stage,progress)
 if(conversation.shop==='water'&&conversation.soup)step={...step,line:es.soup,goal:'Le vendeur pose une bouteille isotherme sur le comptoir.'}
 if(conversation.waterTurn==='request'&&conversation.credit&&progress.situations.meal==='askWater')
  step={...step,line:es.needWater}
 conversation.mood=step.mood
 // Le vendeur et Lina partagent le squelette des personnages de la vallée.
 const line={...step.line,who:shop?'mbayo':site===square?'abi':step.line?.who}
 conversation.prompt=line
 log.reach('scene.'+line.id)
 conversation.lines=step.line?[line]:[]
 conversation.index=0
 const collecting=conversation.forLina&&conversation.shop==='water'
 const taskHere=field?.model===site.model&&(
  field.turn===stage||field.turn===conversation.waterTurn||conversation.waterTurn==='thirst'||
  shop&&(conversation.shop==='welcome'||conversation.shop==='chair'&&field.turn==='chair'))
 const hint=step.hint
 $('context').textContent=collecting?'Le vendeur pose la bouteille sur le comptoir. Remercie-le pour l’emporter à Lina.':task?task.goal:taskHere?field.goal:step.goal
 if(conversation.credit)$('location').textContent=conversation.credit
 $('subtitles').hidden=true
 $('exchange').hidden=false
 $('feedback').textContent=''
 $('utterance').textContent=step.line.t
 const guided=hint&&progress.aid?.[stage]
 $('gloss').hidden=!guided
 $('gloss').textContent=hint??''
 $('reveal').hidden=!hint
 $('reveal').textContent=guided?'Masquer':'Indice'
 $('writeMode').hidden=!!bell||!step.options?.length||conversation.shop==='price'
 setWriting(false)
 $('replies').replaceChildren()
 updateButtons()
 if(mode==='practice'||task){
  for(const choice of mix(step.options)){
   const option=forLook(choice,progress.look)
   replyButton(option.t,()=>task?respondToSituation(option):respondToVisit(option),false,'',option)
  }
  if(task&&shop)replyButton('Autre demande',()=>{
   conversation.browse=true
   shopTurn('welcome')
   play()
  })
 }else if(mode==='practiced'){
  replyButton(visit.line===es.firstHello?'Découvrir le panier':'Continuer à discuter',()=>enter(current,true,null,conversation.inside))
  replyButton('Repartir',leave,true)
 }else if(bell){
  for(const option of mix(bell.options))replyButton(option.t,()=>{
   if(option!==es.now){
    return retry()
   }
   conversation.exchange=false
   conversation.lines=[es.belfryEight,es.belfryNine]
   $('context').textContent='Merveille se lève et fait mine de pousser la brouette.'
   show(0)
  },false,'',option)
 }else if(meeting||lesson){
  for(const option of step.options){
   replyButton(option.t,()=>respond(option),false,option.action,option)
  }
  if(!step.options.length){
   if(['promise','farewell'].includes(conversation.waterTurn))
    replyButton(waterJournal(progress).label,followLina,true)
   replyButton(lesson?'Retour en classe':'Reprendre ma route',leave)
  }
 }else if(shop){
  const quote=['price','short'].includes(conversation.shop)
  const delivered=['owned','purchased'].includes(conversation.shop)
  $('priceTag').hidden=!quote&&!delivered
  $('priceTag').textContent=(quote?'Fauteuil · '+chairPrice+' pièces':'Livré au Verger')+'  ·  Solde '+balance(progress)
  for(const option of shop.options){
   const {t,next,action}=option
   if(next==='purchased')replyButton(t,confirmChair,true,action)
   else replyButton(t,()=>respond(option),false,collecting&&option.id==='takeWater'?'Prendre pour Lina':action,option)
  }
  if(conversation.shop==='welcome'&&conversation.browse){
   $('context').textContent='Le vendeur met la commande de Lina de côté. Tu peux demander quelque chose pour toi.'
   replyButton('Commande de Lina',()=>{
    conversation.browse=false
    shopTurn('welcome')
    play()
   })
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
  $('feedback').textContent='La façon de dire non peut changer la réaction de Merveille.'
  chooseReply('polite')
  chooseReply('direct')
  replyButton('Retour',()=>exchange())
 }else if(stage==='basket'){
  const take=steps.basket.accept
  if(mode==='reaction')replyButton('Repartir',leave,true)
  else replyButton(take.t,()=>advance(take.id),true,'Prendre le panier',take)
  if(!progress.reply)replyButton('Refuser…',()=>exchange('decline'))
  if(progress.reply==='direct')chooseReply('apology')
 }else if(stage==='done'){
  for(const [decision,option] of Object.entries(endings)){
   replyButton(option.t,()=>{
    progress=finishChapter(progress,decision)
    save()
    journal()
    tell('ending')
   },false,'',option)
  }
 }else{
  for(const answer of mix(step.options))replyButton(answer.t,()=>advance(answer.id),false,'',answer)
 }
 $('utterance').lang=mode==='decline'?'fr':'es'
 prepareTranslation()
 const focus=conversation.buttons[line.who]??$('replies').firstElementChild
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
 if(conversation.visit||conversation.task){
  const {task}=conversation
  const option=optionFor(task?.options??fieldOptions[course(progress).field.turn],$('answer').value,progress.look)
  if(option)say(option,()=>task?respondToSituation(option):respondToVisit(option))
  else{retry(task?.again??conversation.visit?.again);play()}
  return
 }
 if(conversation.shop||conversation.waterTurn||conversation.lesson){
  const value=$('answer').value
  const choice=conversation.lesson?classroom[conversation.lesson].options.find(o=>normalize(o.t)===normalize(value)):
   conversation.shop?shopAnswer(conversation.shop,value):waterAnswer(conversation.waterTurn,value,progress)
  if(choice)say(choice,()=>respond(choice))
  else{log.reach('scene.'+conversation.prompt.id,true);help.unlock();$('feedback').textContent='Essaie en espagnol ou consulte les choix.'}
  return
 }
 const answer=recognizedText(progress.stage,$('answer').value,progress)
 if(answer)say(answer,()=>advance(answer.id))
 else{retry();play()}
}
$('reveal').onclick=()=>{
 $('gloss').hidden=!$('gloss').hidden
 if(!$('gloss').hidden)help.read()
 $('reveal').textContent=$('gloss').hidden?'Indice':'Masquer'
}
function show(n){
 if(!$('subtitles').hidden)$('context').textContent=conversation.context
 $('subtitles').hidden=false
 $('exchange').hidden=true
 stop()
 const {lines,buttons}=conversation
 conversation.index=n
 const line=lines[n]
 log.reach('scene.'+line.id)
 updateButtons()
 $('speaker').textContent=cast[line.who]
 $('counter').textContent=(n+1)+' / '+lines.length
 $('caption').textContent=line.t
 prepareTranslation()
 $('hint').hidden=true
 $('prev').disabled=n===0
 $('next').textContent=n===lines.length-1?(conversation.mission||line===es.belfrySeven?'À toi':'Terminer'):'Suivante'
 buttons[line.who].focus({preventScroll:true})
}
function leave(){
 stop()
 setWriting(false)
 if(conversation?.credit){
  $('notice').textContent=conversation.credit+(course(progress).task?' · Nouvelle leçon chez Alma':' · Parcours terminé !')
  noticeUntil=performance.now()+4000
 }
 conversation=null
 $('scene').hidden=true
 document.body.classList.remove('listening')
 $('world').inert=false
 $('enter').focus({preventScroll:true})
}
$('prev').onclick=()=>{show(conversation.index-1);play()}
$('next').onclick=()=>{
 if(conversation.index+1<conversation.lines.length){show(conversation.index+1);play()}
 else if(conversation.lines.at(-1)===es.belfrySeven)exchange('bell')
 else if(conversation.lines.at(-1)===es.belfryNine){continueBell('cafe');leave()}
 else if(conversation.mission){advance('observe');play()}
 else leave()
}
$('back').onclick=leave
function silence(){
 stop()
 if(sample)stopSample()
}
window.addEventListener('resize',()=>{if($('rotate').offsetWidth)silence()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})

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
 if(story.page()){
  if(e.key==='Escape')story.exit()
  return
 }
 if(selection.open){
  if(e.key==='ArrowRight')changeLook(1)
  if(e.key==='ArrowLeft')changeLook(-1)
  if(e.key==='Escape'&&progress){selection.look=progress.look;finishChoice()}
  return
 }
 if(e.key!=='Escape')return
 if(!$('written').hidden)setWriting(false)
 else if(conversation)leave()
 else if(!$('report').hidden)$('reportBack').click()
 else if(!$('practice').hidden)practice.close()
 else if(!$('book').hidden)closeBook()
 else if($('world').classList.contains('indoor'))$('exit').click()
 else closeMap()
})
startVillage({enter,enterLabel,tell,preview:()=>selection,listening:()=>conversation,progress:()=>progress,story:story.page,
 paused:()=>!panel.hidden||!$('book').hidden,update}).then(fn=>{
 travel=fn
 $('start').disabled=false
 $('start').textContent=progress?'Continuer':'Ouvrir la lettre'
 if(progress&&!progress.intro)tell('intro',false)
}).catch(error=>{
 console.error(error)
 $('start').textContent='Chargement impossible · Recharge la page'
 $('help').textContent='Impossible de charger la vallée. Vérifie WebGL puis recharge la page.'
})
