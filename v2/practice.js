import {createHelp} from './help.js'
import {clipPath} from './store.js'
import {mix as shuffled} from './situations.js'
import {forLook} from './characters.js'
import {chapters,exercises,course,study} from './exercises.js'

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

export function createPractice(progress,save,exit,talk,log){
 const $=id=>document.getElementById(id)
 const audio=new Audio()
 const help=createHelp($('lessonTranslate'),text=>{
  $('lessonHelp').hidden=!text
  $('lessonHelp').textContent=text
 })
 let promptActive=false
 function listenPrompt(line,element){
  promptActive=true
  help.start(line,element)
  hear.onclick=()=>{help.replay();listen(line)}
  listen(line)
 }
 const options=$('practiceOptions'),result=$('practiceResult'),next=$('practiceNext'),hear=$('hearPractice')
 function stop(){
  audio.pause()
  if(!$('practiceIndex').hidden)hear.textContent='Réécouter'
 }
 function listen(line){
  stop()
  audio.src=clipPath(line,progress().look)
  hear.textContent=promptActive?'Réécouter':'Arrêter'
  audio.play().catch(error=>{
   if(error.name!=='AbortError'){
    stop()
    result.textContent='Audio indisponible. Tu peux continuer à lire.'
   }
  })
 }
 audio.onended=stop
 function page(stage,title,tip,line){
  promptActive=false
  help.start(null)
  stop()
  hear.textContent='Réécouter'
  $('lessonStage').textContent=stage
  $('practiceGoal').lang=title===line?.t?'es':'fr'
  $('practiceGoal').textContent=title
  $('lessonTip').lang='fr'
  $('lessonTip').textContent=tip
  options.replaceChildren()
  result.lang='fr'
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
 function index(chapter){
  const {index:current,step,done}=course(progress())
  const group=chapter??Math.floor(Math.min(current,exercises.length-1)/3)
  const {title,goal}=chapters[group]
  $('practicePlace').textContent='École du beffroi · '+done.length+'/'+exercises.length+' en pratique'
  page('Espagnol · Étape '+(group+1)+'/'+chapters.length,title,done.length===exercises.length?'Tu as pratiqué toutes les leçons. Tu peux les revoir à ton rythme.':goal)
  hear.hidden=false
  hear.textContent='Parler à Alma'
  hear.onclick=()=>{close();talk()}
  options.className='catalogue'
  const tabs=document.createElement('nav')
  tabs.setAttribute('aria-label','Étapes du parcours')
  chapters.forEach(({title},i)=>{
   const tab=button('Étape '+(i+1),()=>index(i))
   tab.setAttribute('aria-label',title)
   tab.setAttribute('aria-pressed',String(group===i))
   tabs.append(tab)
  })
  options.append(tabs)
  exercises.forEach((unit,i)=>{
   if(Math.floor(i/3)!==group)return
   const active=i===current,completed=done.includes(unit.answer.id)
   const state=completed?'Revoir':!active?'À venir':step==='field'?'À pratiquer':['discover','recall'].includes(step)?'Commencer':'Reprendre'
   const b=button((i+1)+'. '+unit.title,()=>lesson(i,active?step:'discover'),state)
   b.disabled=!active&&!completed
   if(active)b.setAttribute('aria-current','step')
   options.append(b)
  })
 }
 function lesson(i,step){
  const unit=exercises[i],{title,tip,goal,place,prompt}=unit
  const avatar=line=>forLook(line,progress().look)
  const answer=avatar(unit.answer)
  const current=course(progress())
  const review=current.index!==i||current.step!==step
  const key=unit.answer.id+'.'+step
  log.reach(key)
  $('practicePlace').textContent=(review?'Révision':'Leçon')+' '+(i+1)+' · '+title
  options.className='phrases'
  function advance(value,nextStep){
   const updated=study(progress(),unit,step,value)
   if(updated!==progress())save(updated)
   lesson(i,nextStep)
  }
  if(step==='recall'){
   const previous=exercises.find(e=>e.answer.id===unit.recall)
   const known=avatar(previous.answer)
   page('De mémoire',known.fr,'Comment le dirais-tu en espagnol ? Retrouve la phrase avant de passer à la suite.',known)
   hear.textContent='Un indice sonore'
   for(const option of shuffled(previous.options.map(avatar))){
    const b=button(option.t,()=>{
     if(option.id===known.id){
      result.textContent='Bien vu ! '+known.fr
      for(const other of options.children)other.disabled=other!==b
      onward('Découvrir la suite',()=>advance(option.id,'discover'))
     }else{
      log.reach(key,true)
      b.disabled=true
      result.textContent='Cette phrase signifie « '+option.fr+' ». Essaie encore.'
     }
     listen(option)
    })
    b.lang='es'
    options.append(b)
   }
  }else if(step==='discover'){
   page('1 / 3 · Découvrir',answer.t,tip,answer)
   for(const line of [answer,...unit.options.filter(o=>o.id!==answer.id).map(avatar)]){
    const b=button('▶  '+line.t,()=>listen(line),line.fr)
    b.lang='es'
    options.append(b)
   }
   onward('Écouter et comprendre',()=>advance(null,'meaning'))
   listen(answer)
  }else if(step==='meaning'){
   page('2 / 3 · Comprendre',unit.question,prompt.t,prompt)
   $('lessonTip').lang='es'
   for(const meaning of shuffled(unit.meanings)){
    const b=button(meaning,()=>{
     if(meaning===unit.meanings[0])return advance(meaning,'build')
     log.reach(key,true)
     b.disabled=true
     help.unlock()
     result.textContent='Écoute encore. Un mot souligné peut t’aider.'
     listen(prompt)
    })
    options.append(b)
   }
   listenPrompt(prompt,$('lessonTip'))
  }else if(step==='build'){
   page('3 / 3 · Reconstruire',answer.fr,'Forme la phrase en espagnol. Touche un mot pour le retirer.',answer)
   assemble({...unit,answer},phrase=>advance(phrase,'field'))
  }else{
   const active=course(progress()).field===unit
   if(active){
    // L’exemple de classe n’est pas forcément la réponse attendue dehors.
    page('À toi de jouer',place,goal)
    $('practiceIndex').hidden=false
   }else{
    page('Révision terminée',answer.t,answer.fr,answer)
    listen(answer)
   }
   const task=document.createElement('p')
   task.textContent=active?unit.listenFor:'Tu as déjà pratiqué cette phrase dans le village.'
   options.append(task)
   const example=button('Réécouter l’exemple du cours',()=>{
    if(promptActive){help.replay();listen(prompt);return}
    result.lang='es'
    listenPrompt(prompt,result)
   })
   options.append(example)
   if(active){
    options.append(button('Revoir la leçon',()=>lesson(i,'discover')))
    onward('Sortir · '+place,()=>{close();exit()})
   }else onward('Mes leçons',()=>index(Math.floor(i/3)))
  }
 }
 function assemble(unit,done){
  const words=unit.answer.t.split(' ')
  const extra=unit.options.flatMap(o=>o.t.split(' ')).find(word=>!words.includes(word)&&!word.includes('Iris'))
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
   log.reach(unit.answer.id+'.build',true)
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
 $('practiceIndex').onclick=()=>index()
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('resize',()=>{if($('rotate').offsetWidth)stop()})
 return {open,close}
}
