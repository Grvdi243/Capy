// Rendu hors jeu. L'inclinaison de la caméra est compensée pour conserver
// exactement cinq unités SVG par mètre sur le plan au niveau de la rivière.
import * as T from 'three'
import {buildWorld} from '../world.js'
import {installMarket} from '../marche.js'
import {afternoon} from '../lumiere.js'
import {sites,floor} from '../valley.js'

const renderer=new T.WebGLRenderer({antialias:true})
const scene=new T.Scene()
const {sun,fill}=afternoon(scene,renderer)
scene.fog=null
fill.visible=false
const {clearSight}=await buildWorld(scene)
await installMarket(scene)
sun.position.set(-58,110,52)
Object.assign(sun.shadow.camera,{left:-112,right:112,bottom:-112,top:112,near:1,far:280})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(4096,4096)
function sheet(width,height,name){
 const canvas=document.createElement('canvas')
 canvas.width=width
 canvas.height=height
 const a=document.createElement('a')
 a.download=a.textContent=name+'.webp'
 document.body.append(a,canvas)
 return {ctx:canvas.getContext('2d'),save(){a.href=canvas.toDataURL('image/webp',.94)}}
}
const map=sheet(1720,1272,'atlas')
const depth=63.6*Math.cos(.32)
const top=new T.OrthographicCamera(-86,86,depth,-depth,1,280)
top.position.set(0,164,164*Math.tan(.32))
top.lookAt(0,0,0)
renderer.setSize(1720,1272)
renderer.render(scene,top)
map.ctx.drawImage(renderer.domElement,0,0)
map.save()

const cards=sheet(4*600,2*336,'lieux')
renderer.setSize(600,336)
scene.fog=new T.FogExp2(0xffeac4,.013)
for(const [i,site] of sites.entries()){
 const {x,z,model,yaw}=site
 const tower=model==='School',small=model==='Fountain',square=model==='KiteSquare'
 const pivot=new T.Vector3(x,floor(x,z),z)
 const span=tower?18:small?7:square?15:15.5
 const height=span*336/600
 const lens=new T.OrthographicCamera(-span,span,height,-height,12,100)
 const a=yaw+.49
 lens.position.set(x+Math.sin(a)*24,pivot.y+(square?27:16),z+Math.cos(a)*24)
 lens.lookAt(x,pivot.y+(tower?6:small||square?1:4.15),z)
 clearSight(pivot,lens.position)
 renderer.render(scene,lens)
 cards.ctx.drawImage(renderer.domElement,(i%4)*600,Math.floor(i/4)*336)
}
cards.save()
