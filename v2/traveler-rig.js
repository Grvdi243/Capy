import {AnimationMixer,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'

// Le fichier, ses matériaux et ses clips sont partagés. Chaque voyageur a son
// propre squelette, y compris si la galerie affiche plusieurs exemplaires.
const files=new Map()
const models=import.meta.env?.DEV?'/Capy/v2/public/modeles/':'/Capy/v2/modeles/'
let props

// Les objets de quête ont les mêmes pivots en main et sur un comptoir.
// Conserver la pose et la visibilité tant que le fichier partagé se charge.
export function attachProp(mesh,name){
 if(typeof document==='undefined')return mesh
 props??=new GLTFLoader().loadAsync(models+'accessoires.glb').catch(error=>{
  console.warn('Accessoires de repli',error)
 })
 props.then(file=>{
  const prop=file?.scene.getObjectByName(name)
  if(!prop?.isMesh)return
  mesh.geometry.dispose()
  mesh.geometry=prop.geometry
  mesh.material=prop.material
  mesh.castShadow=mesh.receiveShadow=true
 })
 return mesh
}
// Le panier occupe la main opposée à la besace.
const carriers=new Map([
 ['neo',{side:'L',grip:.09,reach:.68,bottleDepth:-.14}],
 ['iris',{side:'R',grip:.048,reach:.92,bottleDepth:-.085}],
 ['yara',{side:'R',grip:.05,reach:.85,bottleDepth:-.09}],
 ['malo',{side:'R',grip:.053,reach:1.15,bottleDepth:-.09}]
])
const gestures=['idle','walk','run','talk','wave']

// Une foulée entre deux appuis du même pied, en mètres comme dans _leg.
// Incrémenter le cycle conserve le pied d'appui lors d'un changement d'allure.
// En l'air, les jambes avancent d'un demi-cycle en un saut, même sur place.
export function advanceCycle(cycle,distance,running,airTime=0){
 const stride=2*Math.PI*(running?2.75:2)/7
 return (cycle+(airTime ? airTime*.7 : distance/stride))%1
}

export function loadTraveler(id){
 if(typeof document==='undefined'||!carriers.has(id))return
 if(!files.has(id)){
  const file={asset:null}
  file.ready=new GLTFLoader().loadAsync(models+id+'.glb').then(gltf=>{
   const valid=gestures.every(name=>gltf.animations.some(clip=>clip.name===name&&clip.duration>0))
   // GLTFLoader enlève les points des noms d'os (hand.L devient handL).
   const {side}=carriers.get(id)
   if(!valid||!['hips','upper_arm'+side,'hand'+side].every(name=>gltf.scene.getObjectByName(name)?.isBone)){
    throw new Error('Squelette ou gestes incomplets')
   }
   file.asset=gltf
  }).catch(error=>{
   console.warn('Voyageur de repli pour '+id,error)
  })
  files.set(id,file)
 }
 return files.get(id)
}

export function animateTraveler({scene,animations},basket,bottle,id='neo'){
 const root=clone(scene)
 // Les GLB regardent vers −Z. Le cap et la caméra du jeu attendent +Z.
 root.rotation.y=Math.PI
 root.traverse(node=>{
  if(node.isMesh)node.castShadow=node.receiveShadow=true
 })
 const mixer=new AnimationMixer(root)
 const actions=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
 const {side,grip,reach,bottleDepth}=carriers.get(id),sign=side==='L'?1:-1
 const arm=root.getObjectByName('upper_arm'+side)
 const hand=root.getObjectByName('hand'+side)
 const fingers=root.getObjectByName('grip'+side),tips=root.getObjectByName('tips'+side)
 const open=fingers?.quaternion.clone(),straight=tips?.quaternion.clone()
 hand.add(basket)
 // Milieu de la paume, le long de l'axe local de l'os.
 basket.position.set(0,grip,0)
 if(fingers&&tips)basket.position.set(.0155,grip,.023)
 // Dos de la besace, hors du balancement du bras. Le sac suit le bassin.
 bottle.position.set(-.32*sign,.60,bottleDepth)
 root.getObjectByName('hips').attach(bottle)
 const previous=new Quaternion(),rotation=new Quaternion()
 const from=new Vector3(),target=new Vector3()
 const weights=new Map()
 let action,start,lastTime,welcome
 function carry(){
  // Écarter le bras à partir de la pose animée, sans toucher à la marche.
  const parent=arm.parent
  parent.worldToLocal(hand.getWorldPosition(from)).sub(arm.position).normalize()
  parent.worldToLocal(root.localToWorld(target.set(-reach*sign,.85,-.15))).sub(arm.position).normalize()
  arm.quaternion.premultiply(rotation.setFromUnitVectors(from,target))
  // L'anse reste horizontale dans le repère du personnage.
  hand.getWorldQuaternion(basket.quaternion).invert().multiply(root.getWorldQuaternion(rotation))
  basket.rotateY(Math.PI/2)
 }
 function pose({walk=0,phase=0,cycle,jump=0,carrying=false,water,speech=0,running=false,
                breath=0,time,reduced=false,wave=false,greeting=false}={}){
  // Le mixer n'écrit que les poses qui changent. Retirer la correction de
  // portage avant chaque évaluation, même sur une image de repos répétée.
  if(basket.visible)arm.quaternion.copy(previous)
  // Un seul salut par entrée en galerie ou en sélection. La préécoute
  // l'interrompt et ne doit pas le relancer après la réplique.
  if(!greeting)welcome=undefined
  else if(speech||reduced)welcome=-Infinity
  else welcome??=time
  const elapsed=time-welcome
  const salute=elapsed>=.35&&elapsed<.35+actions.wave.getClip().duration
  let name='idle'
  if(!reduced){
   if(speech)name='talk'
   else if(wave||salute)name='wave'
   else if(jump||(walk&&running))name='run'
   else if(walk)name='walk'
  }
  // Conserver les poids du fondu en cours, même si on change à nouveau
  // d'allure avant sa fin. Les poses isolées restent déterministes.
  const continuous=!reduced&&time!=null&&lastTime!=null&&time>=lastTime&&time-lastTime<.25
  const dt=continuous?time-lastTime:0
  lastTime=reduced?undefined:time
  if(!continuous){
   for(const clip of weights.keys())if(clip!==actions[name])clip.stop()
   weights.clear()
   action=actions[name].play()
   weights.set(action,1)
   start=time
  }else if(action!==actions[name]){
   for(const clip of weights.keys())weights.set(clip,clip.weight)
   action=actions[name].play()
   if(!weights.has(action))weights.set(action,0)
   start=time
  }
  const t=continuous?Math.min(1,(time-start)/.16):1
  const fade=t*t*(3-2*t)
  cycle??=advanceCycle(0,phase/7,running,jump?(time??jump):0)
  for(const [clip,weight] of weights){
   if(clip!==action&&t===1){
    clip.stop()
    weights.delete(clip)
    continue
   }
   const duration=clip.getClip().duration
   let clock=time??speech*.25
   if(reduced)clock=0
   else if(clip===actions.walk||clip===actions.run)clock=cycle*duration
   else if(clip!==action)clock=clip.time+dt
   else if(name==='wave'&&salute)clock=elapsed-.35
   else if(name==='idle'&&time==null&&breath){
    clock=(1+Math.asin(Math.max(-1,Math.min(1,breath/.016)))/(2*Math.PI))*duration
   }
   clip.time=clock%duration
   clip.setEffectiveWeight(weight*(1-fade)+(clip===action?fade:0))
  }
  mixer.update(0)
  // Le premier échantillon de chaque clip réécrit aussi les phalanges.
  // Refermer la prise après le mixer, depuis les deux axes posés dans Blender.
  if(fingers&&tips){
   fingers.quaternion.copy(open)
   tips.quaternion.copy(straight)
   if(carrying){
    fingers.rotateY(.63)
    tips.rotateY(1.13)
   }
  }
  bottle.visible=water==='carrying'
  basket.visible=carrying
  if(carrying){
   previous.copy(arm.quaternion)
   carry()
  }
 }
 basket.visible=false
 pose()
 return {root,pose}
}
