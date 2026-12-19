import {COURSES} from '../js/lessons.js'
import {sites} from './valley.js'

const course=COURSES.lingala
export const cast=course.cast
const scenes=new Map(course.lessons
 .filter(lesson=>lesson.verified&&lesson.scene?.verified)
 .map(lesson=>[lesson.id,lesson.scene]))
export const dialogue=site=>scenes.get(site.scene)

// Dans le repère de la façade, +Z pointe vers le chemin.
export const actors=[{who:'mbayo',x:-1.12},{who:'abi',x:1.12}]
export const depth=4.05
export const stages=sites.filter(dialogue)
export const stageObstacles=stages.flatMap(site=>{
 const s=Math.sin(site.yaw),c=Math.cos(site.yaw)
 const parts=actors.map(({x})=>({x,z:depth,r:.81}))
 if(site.model!=='Porch')parts.push({x:0,z:3.98,r:.97})
 return parts.map(({x,z,r})=>({x:site.forecourt.x+c*x+s*z,z:site.forecourt.z-s*x+c*z,r}))
})

const phrases=course.lessons.filter(l=>l.verified).flatMap(l=>[
 ...l.items,...(l.scene?.verified?l.scene.lines:[])
])
export function phrase(t){
 const entry=phrases.find(p=>p.t===t)
 if(!entry)throw new Error('Réplique à relire : '+t)
 return {t,tr:entry.tr}
}
export const choice=(t,next,action)=>({...phrase(t),next,action})
