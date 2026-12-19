import {lines as es} from './es.js'
import {createHelp} from './help.js'
import {clipPath} from './store.js'

const intro=[
 ['Le vieux journal',es.ad,'valley'],
 ['La réponse',es.doubt,'home'],
 ['Le pont du sud',es.bridge,'bridge'],
 ['Le dessin',es.directions,'porch']
]
export function pages(chapter,ending){
 switch(chapter){
  case 'intro':return intro
  case 'road':return [['Sous le torchon',es.road]]
  case 'home':return [['Chez moi',ending?es.houseLate:es.houseEarly]]
  case 'spring':return [['Sur la pierre',es.spring]]
  case 'school':return ending?[
   ['Le dessin',es.schoolLate],['Au dos du papier',es.schoolNote]
  ]:[['Au tableau',es.schoolEarly]]
  case 'chime':return [
   ['Les Bruyères',{id:'chime',t:'Deux notes claires à l’ouverture de la porte.'}],
   ['Dans le livre de comptes',es.behindCounter],
   ['Le maître d’école',es.reason],
   ['Au bas de la page',es.lastPage]
  ]
  case 'ending':return [
   ending==='shared'?['À deux',es.together,'market']:['Sur le banc',es.passItOn,'bridge'],
   ['La première page',es.firstPage,'home'],
   ['La part du pont',es.finalPage,'valley'],
   ['Entre les pages',es.bell,'school']
  ]
 }
}

export function createStory(close,currentLook,log){
 const $=id=>document.getElementById(id)
 const audio=new Audio()
 let sequence=null,index=0,chapter
 const help=createHelp($('storyTranslate'),text=>{
  $('storyNote').hidden=!text
  $('storyNote').textContent=text
 })
 function stop(){
  audio.pause()
  $('listenStory').textContent=sequence?.[index][1].fr?'Réécouter':'Écouter'
 }
 function listen(){
  if(!audio.paused)return stop()
  if(audio.ended)audio.currentTime=0
  $('listenStory').textContent=sequence[index][1].fr?'Réécouter':'Pause'
  audio.play().catch(()=>stop())
 }
 audio.onended=audio.onerror=stop
 function show(play){
  stop()
  const [title,line]=sequence[index]
  log.reach('scene.'+line.id)
  $('storyTitle').textContent=title
  $('storyCount').textContent=(chapter==='intro'?'Prologue':chapter==='ending'?'Fin du chapitre':'Mon carnet')+
   (sequence.length>1?'  ·  '+(index+1)+' / '+sequence.length:'')
  $('storyText').textContent=line.t
  $('storyText').lang=line.lang??'fr'
  help.start(line,$('storyText'))
  $('storyPrev').hidden=!index
  $('storyNext').textContent=index<sequence.length-1?'Suite':'Reprendre ma route'
  $('storySkip').hidden=index===sequence.length-1
  audio.src=clipPath(line,currentLook())
  if(play)listen()
  $('storyNext').focus({preventScroll:true})
 }
 function exit(){
  if(!sequence)return
  stop()
  const complete=index===sequence.length-1
  sequence=null
  $('story').hidden=true
  document.body.classList.remove('telling')
  $('world').inert=false
  close(chapter,complete)
 }
 $('storyPrev').onclick=()=>{if(index){index--;show(true)}}
 $('storyNext').onclick=()=>{
  if(index+1===sequence.length)return exit()
  index++
  show(true)
 }
 $('storySkip').onclick=exit
 $('listenStory').onclick=()=>{
  if(sequence[index][1].fr){
   help.replay()
   stop()
   audio.currentTime=0
  }
  listen()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('resize',()=>{if($('rotate').offsetWidth)stop()})
 return {
  page:()=>sequence?.[index],
  exit,
  open(name,ending,play=true){
   chapter=name
   sequence=pages(name,ending)
   index=0
   $('story').hidden=false
   $('world').inert=true
   document.body.classList.add('telling')
   show(play)
  }
 }
}
