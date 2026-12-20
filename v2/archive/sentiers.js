import {trails,terrain,river,inClearing,solidSites,pathDistance} from './valley.js'

// Bruit local du revêtement, indépendant de la séquence de plantation.
const bruit=n=>{
 const v=Math.sin(n*127.1+311.7)*43758.5453
 return v-Math.floor(v)
}

function segments(trace){
 for(const ligne of trails){
  for(let i=1;i<ligne.length;i++)trace(...ligne[i-1],...ligne[i])
 }
}

// Trois lisières superposées, dessinées une seule fois dans la carte du sol.
// Les petits écarts de largeur laissent le centre des tracés intact.
export function paintTrails(ctx){
 const traces=[]
 function tracer(x,z,tx,tz){
  const n=Math.ceil(Math.hypot(tx-x,tz-z)*2)
  for(let i=0;i<n;i++){
   const a=x+(tx-x)*i/n,b=z+(tz-z)*i/n
   traces.push([a,b,.158*Math.sin(1.43*a+b)+.104*Math.cos(a-2.37*b)+.089*bruit(a+b)])
  }
 }
 segments(tracer)
 for(const {door,x,z} of solidSites)tracer(...door,x,z)
 ctx.save()
 for(const [color,r] of [['#b9bf64',2.03],['#dabe7d',1.803],['#eac48b',1.712],['#f0d39f',1.512]]){
  ctx.fillStyle=color
  for(const [x,z,v] of traces){
   ctx.beginPath()
   ctx.arc(x,z,r+v,0,Math.PI*2)
   ctx.fill()
  }
 }
 traces.forEach(([x,z],i)=>{
  for(let j=0;j<9;j++){
   const n=i*9+j,a=n*2.39996,r=1.39+.74*bruit(n)
   ctx.fillStyle=n%3?'#98ac5080':'#eec88d8a'
   ctx.beginPath()
   ctx.ellipse(x+r*Math.sin(a),z+r*Math.cos(a),.081+.145*bruit(-n),.054+.085*bruit(n+.37),a*.5,0,Math.PI*2)
   ctx.fill()
  }
  for(let j=0;j<4;j++){
   const n=i*4+j,a=n*2.39996,r=bruit(n)*1.62
   ctx.fillStyle=n%3?'#ae7c4235':'#fff1c261'
   ctx.beginPath()
   ctx.ellipse(x+r*Math.sin(a),z+r*Math.cos(a),.064+.16*bruit(-n),.053+.066*bruit(n+.37),a*.5,0,Math.PI*2)
   ctx.fill()
  }
 })
 ctx.restore()
}

// Aucune marche ne change le relief physique. Les traverses suivent la pente,
// et les touffes de bordure s'écartent des croisements et des seuils.
export function trailDetails({frame,block,add,leaf},patch){
 let idx=0
 const forks=new Map()
 segments((x,z,tx,tz)=>{
  const length=Math.hypot(tx-x,tz-z),dx=(tx-x)/length,dz=(tz-z)/length
  const yaw=-Math.atan2(dz,dx)
  for(const [u,v] of [[x,z],[tx,tz]]){
   const key=u+','+v
   if(!forks.has(key))forks.set(key,{u,v,degree:0,yaw})
   forks.get(key).degree++
  }
  for(let d=.53;d<length;d+=.67){
   const u=x+d*dx,v=z+d*dz
   idx++
   if(Math.abs(u-river(v))<7.3||inClearing(u,v))continue
   for(const side of [-1,1]){
    const seed=idx*3+side
    if(bruit(seed)<.18)continue
    const dist=side*(1.65+1.12*bruit(-seed)),along=.55*(bruit(seed+.7)-.5)
    const a=u-dz*dist+dx*along,b=v+dx*dist+dz*along
    if(pathDistance(a,b)>1.64&&Math.abs(a-river(b))>5.85&&!inClearing(a,b)){
     patch(a,b,Math.floor(bruit(seed+.4)*1000),true)
     for(let i=1;i<=3;i++){
      const e=bruit(seed+i)*.59,f=side*(bruit(seed-i)-.25)*.86
      const x=a+dx*e-dz*f,z=b+dz*e+dx*f
      if(pathDistance(x,z)>1.65&&Math.abs(x-river(z))>5.85&&!inClearing(x,z))patch(x,z,1,true)
     }
    }
   }
   if(idx%3===0){
    const side=idx%2?1:-1
    frame(u-side*dz*1.25,v+side*dx*1.25,yaw)
    add(leaf,0,.009,0,.155+.17*bruit(idx),.071,.165,idx%2?0xc1a070:0xe1bf89)
   }
   const slope=(terrain(u+.3*dx,v+.3*dz)-terrain(u-.3*dx,v-.3*dz))/.6
   if(Math.abs(slope)<.22||d<1.6||d>length-1.6)continue
   // Les trois morceaux épousent aussi le dévers de la colline.
   for(const s of [-1,0,1]){
    frame(u-dz*s*.81,v+dx*s*.81,yaw)
    block(0,.01,0,.196,.099,.823,idx%2?0xae7641:0xba8450,Math.atan(slope))
   }
  }
 })
 for(const {u,v,degree,yaw} of forks.values()){
  if(degree<3||inClearing(u,v))continue
  for(let i=-3;i<=3;i++){
   const x=u+Math.cos(yaw)*i*.56-.16*Math.sin(yaw)*(i%2)
   const z=v-Math.sin(yaw)*i*.56-.16*Math.cos(yaw)*(i%2)
   frame(x,z,yaw+.21*Math.sin(i*12))
   add(leaf,0,.004,0,.661,.121,.853+bruit(i)*.27,i%2?0xc5ac85:0xe5ceaa)
  }
 }
}
