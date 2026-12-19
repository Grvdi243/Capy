import {clipPath} from './store.js'
import {exercises,course,study} from './exercises.js'

function shuffled(items){
 const copy=[...items]
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
function button(label,action,detail){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=action
 if(detail){
  const span=document.createElement('span')
  span.lang='fr'
  span.textContent=detail
  b.append(span)
 }
 return b
}

export function createPractice(progress,save,exit,talk){
 const $=id=>document.getElementById(id)
 const audio=new Audio()
 const options=$('practiceOptions'),result=$('practiceResult'),next=$('practiceNext'),hear=$('hearPractice')
 function stop(){
  audio.pause()
  if(!$('practiceIndex').hidden)hear.textContent='Réécouter'
 }
 function listen(line){
  stop()
  audio.src=clipPath(line,progress().look)
  hear.textContent='Arrêter'
  audio.play().catch(error=>{
   if(error.name!=='AbortError'){
    stop()
    result.textContent='Audio indisponible. Tu peux continuer à lire.'
   }
  })
 }
 audio.onended=stop
 function page(stage,title,tip,line){
  stop()
  hear.textContent='Réécouter'
  $('lessonStage').textContent=stage
  $('practiceGoal').lang=title===line?.t?'es':'fr'
  $('practiceGoal').textContent=title
  $('lessonTip').textContent=tip
  options.replaceChildren()
  result.textContent=''
  next.hidden=true
  hear.hidden=!line
  hear.onclick=()=>audio.paused?listen(line):stop()
  $('practiceIndex').hidden=!line
  $('practiceGoal').focus({preventScroll:true})
  $('practice').scrollTop=0
 }
 function onward(label,action){
  next.textContent=label
  next.onclick=action
  next.disabled=false
  next.hidden=false
 }
 function index(){
  const {index,step}=course(progress())
  $('practicePlace').textContent='École du beffroi'
  page('Alma · Espagnol','Mes leçons',index===exercises.length?'Tu as pratiqué les six leçons. Tu peux les revoir à ton rythme.':
   'On découvre les mots ensemble. Ensuite, tu les essaies avec les habitants.')
  hear.hidden=false
  hear.textContent='Parler à Alma'
  hear.onclick=()=>{close();talk()}
  options.className='catalogue'
  exercises.forEach((unit,i)=>{
   const active=i===index
   const state=i<index?'Pratiquée · Revoir':i>index?'À venir':step==='field'?'À pratiquer':step==='discover'?'Commencer':'Reprendre'
   const b=button((i+1)+'. '+unit.title,()=>lesson(i,active?step:'discover'),state)
   b.disabled=i>index
   if(active)b.setAttribute('aria-current','step')
   options.append(b)
  })
 }
 function lesson(i,step){
  const unit=exercises[i],{title,answer,tip,goal,place}=unit
  const current=course(progress())
  const review=current.index!==i||current.step!==step
  $('practicePlace').textContent=(review?'Révision':'Leçon')+' '+(i+1)+' · '+title
  options.className='phrases'
  function advance(value,nextStep){
   const updated=study(progress(),unit,step,value)
   if(updated!==progress())save(updated)
   lesson(i,nextStep)
  }
  if(step==='discover'){
   page('1 / 3 · Découvrir',answer.t,tip,answer)
   for(const line of [answer,...unit.options.filter(o=>o!==answer)]){
    const b=button('▶  '+line.t,()=>listen(line),line.fr)
    b.lang='es'
    options.append(b)
   }
   onward('Passer à la compréhension',()=>advance(null,'meaning'))
   listen(answer)
  }else if(step==='meaning'){
   page('2 / 3 · Comprendre',answer.t,'Que veut dire cette phrase ?',answer)
   for(const line of shuffled(unit.options)){
    const b=button(line.fr,()=>{
     if(line===answer)return advance(line.id,'build')
     b.disabled=true
     result.textContent='Tu as choisi « '+line.t+' ». Écoute encore.'
     listen(answer)
    })
    options.append(b)
   }
   listen(answer)
  }else if(step==='build'){
   page('3 / 3 · Reconstruire',answer.fr,'Remets les mots en espagnol dans l’ordre. Touche un mot pour le retirer.',answer)
   assemble(unit,phrase=>advance(phrase,'field'))
  }else{
   const active=course(progress()).field===unit
   page(active?'En classe · Acquis':'Révision terminée',answer.t,answer.fr,answer)
   const task=document.createElement('p')
   task.textContent=active?goal:'Tu as déjà pratiqué cette phrase dans le village.'
   options.append(task)
   options.append(button('Écouter un exemple',()=>{
    result.textContent=unit.prompt.t+'  ·  '+unit.prompt.fr
    listen(unit.prompt)
   }))
   if(active){
    options.append(button('Revoir la leçon',()=>lesson(i,'discover')))
    onward('Sortir · '+place,()=>{close();exit()})
   }else onward('Mes leçons',index)
   listen(answer)
  }
 }
 function assemble(unit,done){
  const words=unit.answer.t.split(' ')
  const extra=unit.options.find(o=>o!==unit.answer).t.split(' ')[0]
  const line=document.createElement('div'),bank=document.createElement('div')
  options.className='assembly'
  line.lang=bank.lang='es'
  options.append(line,bank)
  const tiles=shuffled([...words,extra])
  if(tiles.slice(0,-1).join(' ')===unit.answer.t)tiles.reverse()
  for(const word of tiles){
   const b=button(word,()=>{
    if(b.parentElement===bank)line.append(b)
    else bank.append(b)
    result.textContent=''
    next.disabled=line.children.length<words.length
   })
   bank.append(b)
  }
  onward('Vérifier',()=>{
   const value=Array.from(line.children,b=>b.textContent).join(' ')
   if(value===unit.answer.t)return done(value)
   result.textContent='Essaie encore. '+unit.tip
   bank.append(...line.children)
   next.disabled=true
   listen(unit.answer)
  })
  next.disabled=true
 }
 function open(){
  $('world').inert=true
  $('book').hidden=false
  $('bookMain').hidden=true
  $('practice').hidden=false
  $('book').setAttribute('aria-labelledby','practiceGoal')
  index()
 }
 function close(){
  stop()
  $('practice').hidden=true
  $('bookMain').hidden=false
  $('book').setAttribute('aria-labelledby','chapter')
  $('book').hidden=true
  $('world').inert=false
  $('teacher').focus({preventScroll:true})
 }
 $('practiceBack').onclick=close
 $('practiceIndex').onclick=index
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('resize',()=>{if($('rotate').offsetWidth)stop()})
 return {open,close}
}
