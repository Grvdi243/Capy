import {startVillage} from './game.js'
import {sites,trails,river,bridges,spawn,bearing,itinerary,windmill,square} from './valley.js'
import {actors,cast,dialogue} from './conversations.js'
import {phraseUrl} from '../js/voice.js'

const $=id=>document.getElementById(id)
const panel=document.querySelector('main')
let conversation=null, audio=null
let current=0, destination=-1, travel, noticeUntil=0
let player=spawn, angle=spawn.yaw
const discovered=new Set()
const key='capy.v2.vallee.visites'
try{
 const saved=JSON.parse(localStorage.getItem(key))
 sites.forEach((s,i)=>{if(saved?.includes(s.model))discovered.add(i)})
}catch{ /* La carte reste utilisable quand le stockage est indisponible. */ }

const path=points=>points.map(([x,z])=>[x*5,z*5].join(',')).join(' ')
function drawMap(){
 const stream=Array.from({length:131},(_,k)=>[river(k-65),k-65])
 let layer=''
 for(let i=0;i<320;i++){
  const x=410*Math.sin(i*419), z=290*Math.cos(i*524)
  layer+=`<circle cx="${x}" cy="${z}" r="${4+i%9}" fill="#609255" opacity=".3" stroke="none"/>`
 }
 for(const [color,width] of [['#f5e1b0',59],['#54b3b0',47],['#8ad6c9',27]])
  layer+=`<polyline points="${path(stream)}" fill="none" stroke="${color}" stroke-width="${width}"/>`
 for(const trail of trails)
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
 $('places').innerHTML=sites.map(({name,x,z},i)=>`
  <g class="place" transform="translate(${5*x} ${5*z})" tabindex="0" role="button" aria-label="${name}">
   ${sites[i]===square?`
   <circle r="21" fill="#fff5df"/><path d="M0-15L13-3 0 16 -13-3Z" fill="#ad6944"/>
   <path d="M0-15V16M-13-3H13" stroke-width="2"/>
   <rect x="-179" y="-22" width="154" height="44" rx="15" fill="#fff7df"/>
   <text x="-102" y="8">La place</text>`:`
   <circle r="20" fill="#fff5df"/><path d="M-11 10V-2L0-13 11-2V10Z" fill="#ad6944"/>
   <rect x="-78" y="${z<0? -61:20}" width="156" height="40" rx="15" fill="#fff7df"/>
   <text y="${z<0? -34:47}">${name}</text>`}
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
  if(near===destination)destination=-1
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
 const {name,description,scene,door}=sites[i]
 const visited=discovered.has(i)
 Array.from($('places').children).forEach((el,j)=>el.classList.toggle('chosen',i===j))
 $('title').textContent=name
 const route=itinerary(player.x,player.z,sites[i])
 $('route').setAttribute('points',path(route.points))
 const dist=Math.hypot(player.x-door[0],player.z-door[1])
 $('info').textContent=description+' '+(visited?'Déjà visité.':'À découvrir à pied.')+
  (dist>=2.5?' Environ '+Math.round(route.length)+' m par les sentiers.':'')
 if(dist>=2.5){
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
 if(visited&&dist<2.5){
  if(dialogue(sites[i]))action('Écouter la conversation',()=>enter(i),true)
  action('Continuer à explorer',closeMap)
 }
}

function enter(i){
 const site=sites[i],scene=dialogue(site)
 if(!scene)return openMap(i)
 current=i
 panel.hidden=true
 $('world').inert=true
 $('scene').hidden=false
 document.body.classList.add('listening')
 $('location').textContent=site.name
 $('context').textContent=scene.where
 $('actors').replaceChildren()
 const buttons={}
 for(const {who} of actors){
  const button=document.createElement('button')
  button.onclick=()=>{
   if(conversation.lines[conversation.index].who!==who)show(conversation.index+1)
   play()
  }
  $('actors').append(button)
  buttons[who]=button
 }
 conversation={site,lines:scene.lines,index:0,buttons,speaking:null}
 show(0)
}
function updateButtons(){
 const {lines,index,buttons}=conversation
 for(const [who,b] of Object.entries(buttons)){
  const reply=conversation.heard&&!audio&&who!==lines[index].who&&who===lines[index+1]?.who
  b.disabled=who!==lines[index].who&&!reply
  b.textContent=(b.disabled?'':audio?'■  ':'▶  ')+cast[who]
  b.setAttribute('aria-label',(b.disabled?'':reply?'Écouter la réponse de ':audio?'Arrêter ':'Écouter ')+cast[who])
  b.classList.toggle('reply',reply)
  b.classList.toggle('speaking',conversation.speaking===who)
 }
}
function stop(){
 if(!audio)return
 audio.pause()
 audio=null
 conversation.speaking=null
 updateButtons()
}
function play(){
 if(audio)return stop()
 const {lines,index}=conversation
 const {t,who}=lines[index]
 const clip=new Audio(import.meta.env.BASE_URL+phraseUrl('lingala',t,who))
 audio=clip
 $('hint').hidden=true
 updateButtons()
 // Un ancien chargement peut aboutir après le passage à la réplique suivante.
 clip.onplaying=()=>{
  if(audio!==clip)return
  conversation.speaking=who
  updateButtons()
 }
 clip.onwaiting=()=>{
  if(audio!==clip)return
  conversation.speaking=null
  updateButtons()
 }
 clip.onpause=clip.onended=()=>{
  if(audio!==clip)return
  if(clip.ended)conversation.heard=true
  stop()
 }
 clip.onerror=()=>{
  if(audio!==clip)return
  stop()
  $('hint').textContent='Audio indisponible. Tu peux lire le sous-titre.'
  $('hint').hidden=false
 }
 clip.play().catch(clip.onerror)
}
function show(n){
 stop()
 const {lines,buttons}=conversation
 conversation.index=n
 conversation.heard=false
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
 $('next').textContent=n===lines.length-1?'Terminer':'Suivante'
 buttons[line.who].focus({preventScroll:true})
}
function leave(){
 stop()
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
$('prev').onclick=()=>show(conversation.index-1)
$('next').onclick=()=>conversation.index+1===conversation.lines.length?leave():show(conversation.index+1)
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
window.addEventListener('keydown',e=>{if(e.key==='Escape')conversation?leave():closeMap()})
startVillage({enter,listening:()=>conversation,paused:()=>!panel.hidden,update}).then(fn=>{travel=fn}).catch(error=>{
 console.error(error)
 $('help').textContent='Impossible de charger la vallée. Vérifie WebGL puis recharge la page.'
})
