import {clipPath} from './store.js'
import {exercises,learned} from './exercises.js'

export function createPractice(progress,remember){
 const $=id=>document.getElementById(id)
 const audio=new Audio()
 let queue=[],step=0
 function stop(){
  audio.pause()
  $('hearPractice').textContent='Réécouter'
 }
 function listen(line){
  stop()
  audio.src=clipPath(line,progress().look)
  $('hearPractice').textContent='Arrêter'
  audio.play().catch(error=>{
   if(error.name!=='AbortError'){
    stop()
    $('practiceResult').textContent='Audio indisponible. Tu peux continuer à lire.'
   }
  })
 }
 audio.onended=stop
 function answer(option){
  const task=queue[step]
  listen(option)
  const correct=option===task.answer
  $('practiceResult').textContent=correct?'Bien vu ! '+task.tip:'« '+option.t+' » signifie « '+option.fr+' ». Essaie encore.'
  if(!correct)return
  remember(option.id)
  $('practiceOptions').hidden=true
  $('practiceNext').hidden=false
  $('practiceNext').textContent=step===queue.length-1?'Retour au carnet':'Suite'
  $('practicePhrase').textContent=option.t
  $('practiceFrench').textContent=option.fr
  $('practiceTranslate').hidden=true
  $('practiceFrench').hidden=false
  $('practiceNext').focus({preventScroll:true})
 }
 function show(){
  const {place,goal,prompt,options}=queue[step]
  $('practicePlace').textContent=place+' · '+(step+1)+' / '+queue.length
  $('practiceGoal').textContent=goal
  $('practicePhrase').textContent=prompt.t
  $('practiceFrench').textContent=prompt.fr
  $('practiceFrench').hidden=true
  $('practiceTranslate').hidden=false
  $('practiceTranslate').textContent='Traduire'
  $('practiceResult').textContent=''
  $('practiceNext').hidden=true
  $('practiceOptions').hidden=false
  $('practiceOptions').replaceChildren(...options.map(option=>{
   const b=document.createElement('button')
   b.textContent=option.t
   b.onclick=()=>answer(option)
   return b
  }))
  $('practice').scrollTop=0
  listen(prompt)
 }
 function close(){
  stop()
  $('practice').hidden=true
  $('bookMain').hidden=false
  $('revise').focus({preventScroll:true})
 }
 $('revise').onclick=()=>{
  const done=learned(progress().spanish)
  queue=exercises.filter(e=>!done.includes(e.answer.id))
  if(!queue.length)queue=exercises
  step=0
  $('bookMain').hidden=true
  $('practice').hidden=false
  show()
  $('hearPractice').focus({preventScroll:true})
 }
 $('practiceNext').onclick=()=>{if(++step===queue.length)close();else show()}
 $('practiceBack').onclick=close
 $('hearPractice').onclick=()=>{
  if(!audio.paused)return stop()
  const task=queue[step]
  listen($('practiceNext').hidden?task.prompt:task.answer)
 }
 $('practiceTranslate').onclick=()=>{
  const text=$('practiceFrench')
  text.hidden=!text.hidden
  $('practiceTranslate').textContent=text.hidden?'Traduire':'Masquer'
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('resize',()=>{if($('rotate').offsetWidth)stop()})
 return {close}
}
