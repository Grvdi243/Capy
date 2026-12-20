import {createCreature} from './creatures.js'
import {river,terrain,sites} from './valley.js'

// Figurants sans événement de quête. Leurs positions ne consomment aucun tirage du paysage.
export function wildlife(scene){
 const source=sites.find(s=>s.model==='Fountain')
 function place(id,x,z,angle,variant){
  const animal=createCreature(id,variant)
  animal.root.position.set(x,terrain(x,z),z)
  animal.root.rotation.y=angle
  scene.add(animal.root)
  return {...animal,x,z,angle}
 }
 const turtle=place('tortue',source.x-1.6,source.z+3.68,0)
 const capy=place('capybara',river(27.5)-6.18,27.5,-1.98)
 const birds=[[.6,21.5,-1],[.05,21.28,-.43],[-7.6,26.5,2.38],[-7.1,26.25,2.85],
  [21.2,26.8,1.2],[21.5,26.55,-.45],[-19.1,-21.5,1.8],[-19.52,-21.62,2.1]]
  .map(([x,z,a],i)=>({...place('oiseau',x,z,a,i%2),lift:0}))
 function near(animal,pos,d){
  return animal.root.visible=Math.hypot(pos.x-animal.x,pos.z-animal.z)<d
 }
 return function update(time,dt,pos,reduced){
  if(near(turtle,pos,24)){
   const a=reduced?0:time*.25
   const x=turtle.x+.97*Math.sin(a),z=turtle.z+.58*Math.cos(a)
   turtle.root.position.set(x,terrain(x,z),z)
   turtle.root.rotation.y=Math.atan2(.97*Math.cos(a),-.58*Math.sin(a))
   turtle.pose(time,reduced,1)
  }
  if(near(capy,pos,20))capy.pose(time,reduced)
  for(const bird of birds){
   if(!near(bird,pos,16))continue
   const {x,z,root,angle}=bird
   const close=Math.hypot(pos.x-x,pos.z-z)<2.95
   bird.lift=reduced?0:Math.min(1,Math.max(0,bird.lift+dt*(close?1.5:-.56)))
   const f=bird.lift
   root.position.set(x+f*f*1.35,terrain(x,z)+f*(2.5+.32*Math.sin(time*4+x)),z+f*(z<0?1:Math.sign(z-24))*1.4)
   root.rotation.y=angle+f*(1.9-angle)
   bird.pose(time+x,reduced,f)
  }
 }
}
