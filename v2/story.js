import {lines as fr} from './fr.js'
import {clipPath} from './store.js'

const intro=[
 ['Le vieux journal',fr.ad,'valley'],
 ['La réponse',fr.doubt,'home'],
 ['Le pont du sud',fr.bridge,'bridge'],
 ['Le dessin',fr.directions,'porch']
]
export function pages(chapter,ending){
 switch(chapter){
  case 'intro':return intro
  case 'road':return [['Sous le torchon',fr.road]]
  case 'home':return [['Chez moi',ending?fr.houseLate:fr.houseEarly]]
  case 'spring':return [['Sur la pierre',fr.spring]]
  case 'school':return ending?[
   ['Le dessin',fr.schoolLate],['Au dos du papier',fr.schoolNote]
  ]:[['Au tableau',fr.schoolEarly]]
  case 'chime':return [
   ['Les Bruyères',{id:'chime',t:'Deux notes claires à l’ouverture de la porte.'}],
   ['Dans le livre de comptes',fr.behindCounter],
   ['Le maître d’école',fr.reason],
   ['Au bas de la page',fr.lastPage]
  ]
  case 'ending':return [
   ending==='shared'?['À deux',fr.together,'market']:['Sur le banc',fr.passItOn,'bridge'],
   ['La première page',fr.firstPage,'home'],
   ['La part du pont',fr.finalPage,'valley'],
   ['Entre les pages',fr.bell,'school']
  ]
 }
}

export function createStory(close,currentLook){
 const $=id=>document.getElementById(id)
 const audio=new Audio()
 let sequence=null,index=0,chapter
 function stop(){
  audio.pause()
  $('listenStory').textContent='Écouter'
 }
 function listen(){
  if(!audio.paused)return stop()
  if(audio.ended)audio.currentTime=0
  $('listenStory').textContent='Pause'
  audio.play().catch(()=>stop())
 }
 audio.onended=audio.onerror=stop
 function show(play){
  stop()
  const [title,line]=sequence[index]
  $('storyTitle').textContent=title
  $('storyCount').textContent=(chapter==='intro'?'Prologue':chapter==='ending'?'Fin du chapitre':'Mon carnet')+
   (sequence.length>1?'  ·  '+(index+1)+' / '+sequence.length:'')
  $('storyText').textContent=line.t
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
 $('listenStory').onclick=listen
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
