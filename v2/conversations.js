import {lines as fr} from './fr.js'
import {sites} from './valley.js'

export const cast={abi:'Merveille',mbayo:'Junior'}
const scenes={
 treille:{where:'Sous les glycines, Junior se penche au-dessus d’une tarte encore chaude.',
  lines:[fr.porchOne,fr.porchTwo,fr.porchThree,fr.porchFour,fr.porchFive]},
 halles:{where:'En rangeant les pommes, Junior en glisse une sous le comptoir.',
  lines:[fr.hallOne,fr.hallTwo,fr.hallThree,fr.hallFour,fr.hallFive]},
 terrasses:{where:'Junior a fait servir deux cafés. Merveille passe devant sa table.',
  lines:[fr.cafeOne,fr.cafeTwo,fr.cafeThree,fr.cafeFour,fr.cafeFive,fr.cafeSix]}
}
export function dialogue(site,ending,bell){
 const scene=scenes[site.scene]
 if(site.scene!=='terrasses'||!ending)return scene
 const after=ending==='shared'?[fr.cafeTogether,fr.cafeSplit]:[fr.cafeBench,fr.cafeHand]
 if(!bell)return {...scene,lines:[...scene.lines,...after]}
 return {where:'Je pose le dessin de l’horloge entre les deux tasses.',lines:[
  ...after,fr.cafeBell,fr.cafeSecret,fr.belfryTwo,fr.belfryThree,fr.belfryFour,fr.belfryFive,fr.belfrySix,fr.belfrySeven
 ]}
}

// Dans le repère de la façade, +Z pointe vers le chemin.
export const actors=[{who:'mbayo',x:-1.12},{who:'abi',x:1.12}]
export const depth=4.05
export const stages=sites.filter(site=>dialogue(site))
export const stageObstacles=stages.flatMap(site=>{
 const s=Math.sin(site.yaw),c=Math.cos(site.yaw)
 const parts=actors.map(({x})=>({x,z:depth,r:.81}))
 if(site.model!=='Porch')parts.push({x:0,z:3.98,r:.97})
 return parts.map(({x,z,r})=>({x:site.forecourt.x+c*x+s*z,z:site.forecourt.z-s*x+c*z,r}))
})


export const choice=(line,next,action)=>({...line,next,action})
