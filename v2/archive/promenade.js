import {walkable} from './valley.js'

// Décalage en mètres dans le repère horizontal de la caméra.
export function beside(pos,c,s,obstacles){
 for(const offset of [.98,.74,-.98,-.74]){
  const x=pos.x+c*offset+s*.08,z=pos.z-s*offset+c*.08
  if(walkable(x,z)&&!obstacles.some(o=>(o.x-x)**2+(o.z-z)**2<o.r**2)){
   return {x,z,side:Math.sign(offset)}
  }
 }
 return null
}
