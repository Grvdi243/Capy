// Une commande possède son propre pointeur, même si un autre doigt porte déjà le joystick.
export function bindGesture(element,{press,move,tap,release}){
 let active=null
 function stop(){
  if(!active)return
  const {id}=active
  active=null
  if(element.hasPointerCapture(id))element.releasePointerCapture(id)
  release?.()
 }
 element.onpointerdown=e=>{
  if(active||e.button!==0)return
  e.preventDefault()
  active={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false}
  element.setPointerCapture(e.pointerId)
  press?.(e)
 }
 const moved=e=>Math.hypot(active.startX-e.clientX,active.startY-e.clientY)>5
 element.onpointermove=e=>{
  if(active?.id!==e.pointerId)return
  active.moved||=moved(e)
  move?.(e,e.clientX-active.x,e.clientY-active.y)
  active.x=e.clientX
  active.y=e.clientY
 }
 element.onpointerup=e=>{
  if(active?.id!==e.pointerId)return
  const tapped=!active.moved&&!moved(e)
  stop()
  if(tapped)tap?.(e)
 }
 element.onpointercancel=element.onlostpointercapture=e=>{
  if(active?.id===e.pointerId)stop()
 }
 return stop
}

export function bindAction(button,action){
 const cancel=bindGesture(button,{
  press:()=>{
   button.classList.add('held')
   action()
  },
  release:()=>button.classList.remove('held')
 })
 // Le clic clavier ou assisté reste utilisable. Ne pas rejouer le clic qui suit un appui.
 button.onclick=e=>{if(e.detail===0)action()}
 return cancel
}
