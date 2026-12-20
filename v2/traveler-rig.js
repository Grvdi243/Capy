import {AnimationMixer,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'

// Le fichier, ses matériaux et ses clips sont partagés. Chaque voyageur a son
// propre squelette, y compris si la galerie affiche plusieurs exemplaires.
const files=new Map()
const available=new Set(['neo'])
const gestures=['idle','walk','run','talk','wave']

export function loadTraveler(id){
 if(typeof document==='undefined'||!available.has(id))return
 if(!files.has(id)){
  const base=import.meta.env?.DEV?'/Capy/v2/public/':'/Capy/v2/'
  const file={asset:null}
  file.ready=new GLTFLoader().loadAsync(base+'modeles/'+id+'.glb').then(gltf=>{
   const valid=gestures.every(name=>gltf.animations.some(clip=>clip.name===name&&clip.duration>0))
   // GLTFLoader enlève les points des noms d'os (hand.L devient handL).
   if(!valid||!['hips','upper_armL','handL'].every(name=>gltf.scene.getObjectByName(name)?.isBone)){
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

export function animateTraveler({scene,animations},basket,bottle){
 const root=clone(scene)
 // Les GLB regardent vers −Z. Le cap et la caméra du jeu attendent +Z.
 root.rotation.y=Math.PI
 root.traverse(node=>{if(node.isMesh)node.castShadow=true})
 const mixer=new AnimationMixer(root)
 const actions=Object.fromEntries(animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
 const arm=root.getObjectByName('upper_armL')
 const hand=root.getObjectByName('handL')
 hand.add(basket)
 // Milieu de la paume de Néo, le long de l'axe local de l'os.
 basket.position.set(0,.052,0)
 // Dos de la besace, hors du balancement du bras. Le sac suit le bassin.
 bottle.position.set(-.32,.60,-.14)
 root.getObjectByName('hips').attach(bottle)
 const previous=new Quaternion(),rotation=new Quaternion()
 const from=new Vector3(),target=new Vector3()
 let action,previousAction,start,lastTime,welcome
 function carry(){
  // Écarter le bras à partir de la pose animée, sans toucher à la marche.
  const parent=arm.parent
  parent.worldToLocal(hand.getWorldPosition(from)).sub(arm.position).normalize()
  parent.worldToLocal(root.localToWorld(target.set(-.68,.85,-.15))).sub(arm.position).normalize()
  arm.quaternion.premultiply(rotation.setFromUnitVectors(from,target))
  // L'anse reste horizontale dans le repère du personnage.
  hand.getWorldQuaternion(basket.quaternion).invert().multiply(root.getWorldQuaternion(rotation))
  basket.rotateY(Math.PI/2)
 }
 function pose({walk=0,phase=0,jump=0,carrying=false,water,speech=0,running=false,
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
  // Garder brièvement la dernière pose pour sortir la main du manteau
  // quand une marche ou un geste commence. Une pose isolée reste déterministe.
  const continuous=!reduced&&time!=null&&lastTime!=null&&time>=lastTime&&time-lastTime<.25
  lastTime=reduced?undefined:time
  if(!continuous||action!==actions[name]){
   previousAction?.stop()
   previousAction=undefined
   if(action!==actions[name]){
    if(continuous)previousAction=action
    else action?.stop()
    start=time
    action=actions[name].play()
   }
  }
  const duration=action.getClip().duration
  let clock=time??speech*.25
  if(reduced)clock=0
  else if(name==='wave'&&salute)clock=elapsed-.35
  else if(name==='walk'||name==='run'){
   // Le saut est déplacé par game.js. Figer les jambes pendant la suspension.
   const stride=phase/(2*Math.PI*(running?2.75:2))
   clock=(jump ? .75 : stride)*duration
  }else if(name==='idle'&&time==null&&breath){
   clock=(1+Math.asin(Math.max(-1,Math.min(1,breath/.016)))/(2*Math.PI))*duration
  }
  let weight=1
  if(previousAction){
   const t=Math.min(1,(time-start)/.16)
   weight=t*t*(3-2*t)
   previousAction.setEffectiveWeight(1-weight)
   if(t===1){
    previousAction.stop()
    previousAction=undefined
   }
  }
  action.time=clock%duration
  action.setEffectiveWeight(weight)
  mixer.update(0)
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
