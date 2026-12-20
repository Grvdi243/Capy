import * as T from 'three'
import {createCreature} from './creatures.js'
import {createTraveler} from './traveler.js'
import {character} from './habitants.js'
import {mesurer} from './mesures.js'
import {studioLight} from './lumiere.js'

const canvas=document.querySelector('canvas'),tabs=[...document.querySelectorAll('nav button')]
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,1,-1,.1,30)
mesurer(scene)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
await studioLight(scene,renderer)

const canvasShadow=document.createElement('canvas')
canvasShadow.width=canvasShadow.height=128
const ctx=canvasShadow.getContext('2d')
const shade=ctx.createRadialGradient(64,64,0,64,64,64)
shade.addColorStop(0,'#5d311896')
shade.addColorStop(.48,'#713e243d')
shade.addColorStop(1,'#793e2300')
ctx.fillStyle=shade
ctx.fillRect(0,0,128,128)
const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvasShadow),transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const sets=[
 [['Néo',0,.22],['Iris',1,-.12],['Yara',2,-.12],['Malo',3,-.22]],
 [['Merveille','abi',.12],['Junior','mbayo',-.18],['Alma','alma',.07],['Lina','abi',-.14]],
 [['Faon moussu','faon',-.35],['Loutre planeuse','loutre',-.14],['Chouette-chat','chouette',-.52]],
 [['Tortue-jardin','tortue',.87],['Oiseaux-lettres','oiseau',-.4],['Capybara à mare','capybara',-.89]]
]
let current,angle=0,models=[],dirty=true
const studio=new T.Group()
scene.add(studio)
// Chaque retour à l'onglet réutilise le squelette animé et ses accessoires.
const travelers=[]
function traveler(id){
 if(!travelers[id]){
  travelers[id]=createTraveler(id)
  travelers[id].root.addEventListener('loaded',()=>dirty=true)
 }
 return travelers[id]
}
function display(i){
 current=i
 angle=0
 if(i===0)travelers[0]?.pose()
 studio.clear()
 tabs.forEach((tab,k)=>tab.setAttribute('aria-pressed',String(i===k)))
 document.getElementById('names').textContent=sets[i].map(([n])=>n).join('   ·   ')
 models=[]
 const spacing=i<2?1.19:i===2?1.53:1.75
 for(const [j,[,id,rotation]] of sets[i].entries()){
  const x=(j-(sets[i].length-1)*.5)*spacing
  const group=new T.Group()
  studio.add(group)
  group.position.x=x
  const entry=i===0?traveler(id):i===1?character(group,{who:id,x:0,maker:j===3}):createCreature(id)
  group.add(entry.root)
  entry.root.position.set(0,0,0)
  const base=new T.Mesh(plane,shadow)
  base.scale.set(i<2?1.32:1.62,1,1.28)
  base.position.set(x,.001,0)
  studio.add(base)
  models.push({...entry,rotation})
  if(id==='oiseau'){
   for(const [dx,y,z,rot,k] of [[-.35,0,-.17,.69,1],[.31,0,-.28,-.85,1],[.18,.54,0,-.72,0],[-.26,.75,-.38,.67,1]]){
    const bird=createCreature(id,k)
    group.add(bird.root)
    bird.root.position.set(dx,y,z)
    models.push({...bird,rotation:rot,fly:y>0})
   }
  }
 }
 resize()
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.setSize(w,h,false)
 const height=Math.max([2.31,2.43,1.62,1.7][current],[5.16,4.84,4.8,5.55][current]*h/w)
 camera.top=height/2
 camera.bottom=-camera.top
 camera.right=height*w/(2*h)
 camera.left=-camera.right
 camera.updateProjectionMatrix()
 const mid=[.96,1.04,.61,.53][current]
 camera.position.set(0,mid+[1.4,1.35,1.7,3.8][current],10)
 camera.lookAt(0,mid,0)
 dirty=true
}
tabs.forEach((b,i)=>b.onclick=()=>display(i))
document.getElementById('turn').onclick=()=>{angle+=Math.PI;dirty=true}
document.getElementById('home').onclick=()=>{angle=0;dirty=true}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=e.movementX*.017;dirty=true}}
canvas.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 angle+=e.key==='ArrowLeft'?-.21:.21
 dirty=true
}
window.addEventListener('resize',resize)
reduced.addEventListener('change',()=>dirty=true)
display(2)
renderer.setAnimationLoop(ms=>{
 if(reduced.matches&&!dirty)return
 dirty=false
 const t=ms/1000
 for(const item of models){
  if(current===0)item.pose({breath:reduced.matches?0:.014*Math.sin(t*3),time:t,greeting:true,reduced:reduced.matches})
  else if(current===1)item.pose(t,false,reduced.matches,true)
  else item.pose(t,reduced.matches,item.fly?1:0)
  // Les découpes des voyageurs contiennent déjà le trois-quarts du visage.
  item.root.rotation.y=(current===0&&item.root.userData.modele?0:item.rotation)+angle
 }
 renderer.render(scene,camera)
})
