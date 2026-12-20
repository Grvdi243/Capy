// Coordonnées en mètres. Le plan, les sentiers et les collisions utilisent le même terrain.
export const limits = { x: 78, z: 54 }
export const bridges = [24, -24]
export const river = z => 9 * Math.sin(z * Math.PI / 48)
export const spawn = { x: -5, z: 24, yaw: Math.PI / 2 }
export const windmill = { x:34, z:-12, r:3.85 }

// Le point d’arrivée se trouve sur le sentier existant, entre (-11,16) et (-14,3).
const center = [-11-30/13,6]
export const square = {
  model:'KiteSquare', name:'Place des Cerfs-Volants', x:center[0], z:center[1], door:center,
  yaw:-1.04, description:'Sur la mosaïque au bord de la rivière, Lina prépare ses cerfs-volants. Approche-toi de son établi pour lui parler.'
}
// Lina se tient à l'écart de la traversée, face à la mosaïque centrale.
export const makerSpot={
 x:square.x-2.7*Math.sin(square.yaw)+2.15*Math.cos(square.yaw),
 z:square.z-2.7*Math.cos(square.yaw)-2.15*Math.sin(square.yaw),
 yaw:square.yaw,r:.77
}
export const kiteStand={
 x:makerSpot.x-1.05*Math.cos(square.yaw),z:makerSpot.z+1.05*Math.sin(square.yaw),r:.58
}
export const pillars=[-20,-18].flatMap(x=>[3,7,11].map(z=>({x,z,r:.55})))
export const benches=[
  {x:-19.1,z:5,yaw:Math.PI/2,r:1.55}, {x:-19.1,z:9,yaw:Math.PI/2,r:1.55},
  {x:-10.7,z:.4,yaw:0,r:1.55}, {x:-8.5,z:11.8,yaw:Math.PI,r:1.55}
]
export const anchors=[
  {x:-8.65,z:1,r:.64}, {x:-6.85,z:5,r:.64}, {x:-5.8,z:10.5,r:.64}
]
export const furnishings=[...pillars,...benches,...anchors]

// Écarter les arbres et les herbes du dallage et de ses abords.
export function inClearing(x,z) {
  return x>=-23 && x<=-3 && z>=-3 && z<=15
}

function landmark(model, name, x, z, degrees, description, scene) {
  const yaw = degrees * Math.PI / 180
  const gap = model === 'Fountain' ? 3.8 : 5
  const door = [x + gap * Math.sin(yaw), z + gap * Math.cos(yaw)]
  // Doubler le terrain bâti vers l'arrière. Le parvis et les chemins restent en place.
  const forecourt={x,z}
  const building=model!=='Fountain'
  if(building){
    x-=gap*Math.sin(yaw)
    z-=gap*Math.cos(yaw)
  }
  return { model, name, x, z, yaw, door, forecourt, description, scene, r:building?8.3:2.35 }
}

// Les noms décrivent le paysage. Les clés de scène restent les mêmes dans toutes les langues.
export const sites = [
  landmark('Home', 'Le verger', -25, 39, 141, 'La maison à colombages et aux volets verts, au bout du chemin des pommiers.'),
  landmark('Porch', 'La treille', -57, 8, 73, 'Des grappes de glycine sous la grande verrière du coteau.', 'treille'),
  landmark('Market', 'Les halles', 32, 17, -48, 'Les stores rayés se voient depuis le pont du sud.', 'halles'),
  landmark('Shop', 'Les bruyères', -34, -35, 18, 'Sous le toit prune, entre les grands pins, le vendeur de la boutique t’accueille.'),
  landmark('Cafe', 'Les terrasses', 64, 39, -123, 'Les parasols du café surplombent les prés, au bout du chemin.', 'terrasses'),
  landmark('School', 'Le beffroi', 57, -38, -30, 'L’école d’Alma se trouve sous l’horloge du beffroi, sur la rive est.'),
  landmark('Fountain', 'La source', -67, -39, 45, 'Une sculpture de bronze dans une clairière à l’écart du village.'),
  square
]
export const solidSites = sites.filter(s=>s!==square)
// Les extrémités de ces auvents et terrasses dépassent le disque principal.
export const porchCorners=solidSites.filter(s=>['Porch','Market','Cafe','Shop'].includes(s.model))
 .flatMap(({x,z,yaw})=>[-5.65,5.65].map(u=>({
   x:x+u*Math.cos(yaw)+6.36*Math.sin(yaw),
   z:z-u*Math.sin(yaw)+6.36*Math.cos(yaw),r:.91
 })))
// Les PNJ se tiennent de part et d'autre du chemin. Inclure les deux côtés
// du perron, sans déclencher la découverte plus tôt en arrivant de face.
export function atDoor(pos,site){
 const x=pos.x-site.door[0],z=pos.z-site.door[1]
 if(site===square)return Math.hypot(x,z)<2.5||Math.hypot(pos.x-makerSpot.x,pos.z-makerSpot.z)<2.7
 if(site.model==='Fountain')return Math.hypot(x,z)<2.5
 const s=Math.sin(site.yaw),c=Math.cos(site.yaw)
 const depth=x*s+z*c
 return Math.abs(x*c-z*s)<3.35&&depth>=-3&&depth<2.5
}

const [home, porch, market, shop, cafe, tower, spring] = sites.map(s => s.door)
const orchard = [-17, 26], oak = [-45, 12], pines = [-38, -24]
const quay = [23, 24], mill = [28, -7], bend = [8, -23]
export const trails = [
  [home, [-19,31], orchard, [-9,24], [spawn.x,spawn.z], [1,24], [17,24], quay, market],
  [orchard, [-26,21], [-36,22], oak, porch],
  [oak, [-42,4], [-45,-7], [-44,-16], pines, shop],
  [pines, [-49,-27], [-57,-35], spring],
  [pines, [-29,-22], [-17,-24], [-1,-24], bend, [18,-15], mill],
  [mill, [24,3], [23,14], quay],
  [bend, [19,-30], [31,-29], [42,-35], tower],
  [mill, [37,-5], [43,-12], [46,-25], tower],
  [quay, [35,27], [42,33], [51,34], cafe],
  [cafe, [57,26], [49,15], [47,4], [37,-2], mill],
  [orchard, [-11,16], square.door, [-14,3], [-25,-6], [-29,-17], pines]
]

const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2*t)
function slope(x,z) {
  return smooth((Math.abs(x)-18)/52) *
    (5.5 - z*.055 + 1.65*Math.cos(z*.13) + 1.1*Math.sin(x*.23))
}
export function terrain(x,z) {
  const bank = Math.abs(x-river(z))
  if (bank < 6) return -1.6 * smooth((6-bank)/2.4)
  // Raccorder le dallage horizontal à la pente à l'ouest.
  const base = slope(x,z)*smooth(Math.max(-20.9-x,Math.abs(z-6)-7.2)/3)
  for (const site of solidSites) {
    const d2 = (site.x-x)**2 + (site.z-z)**2
    const fountain=site.model==='Fountain'
    const radius=fountain?6:11
    const blend=fountain?6:7
    if (d2 < (radius+blend)**2) {
      const h = slope(site.x, site.z)
      return h + (base-h)*smooth((Math.sqrt(d2)-radius)/blend)
    }
  }
  return base
}

export function onBridge(x,z) {
  return bridges.some(b => Math.abs(z-b) <= 1.85 && Math.abs(x-river(b)) <= 7)
}

export function floor(x,z) {
  return onBridge(x,z) ? .13 : terrain(x,z)
}

export function walkable(x,z) {
  if (Math.abs(x)>limits.x || Math.abs(z)>limits.z) return false
  if (bridges.some(b => Math.abs(x-river(b))<7 && Math.abs(z-b)<2.65)) return onBridge(x,z)
  return Math.abs(x-river(z)) >= 5.85
}

const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
const bank = ([x,z]) => Math.sign(x-river(z))
const edges = trails.flatMap(line => line.slice(1).map((b,i) => {
  const a=line[i]
  return {a,b,length:distance(a,b),bridge:bank(a)!==bank(b)}
}))

// Les carrefours partagent le même point dans les différents sentiers.
// Calculer une fois par porte le prochain pas depuis chaque sommet du réseau.
function pathsTo(door) {
  const paths=new Map([[door,{distance:0}]])
  const queue=[door]
  for (const point of queue) {
    for (const {a,b,length} of edges) {
      if (point!==a && point!==b) continue
      const from=point===a?b:a
      const total=paths.get(point).distance+length
      if (total >= (paths.get(from)?.distance ?? Infinity)) continue
      paths.set(from,{distance:total,next:point})
      queue.push(from)
    }
  }
  return paths
}
const routes=new Map(sites.map(s=>[s.door,pathsTo(s.door)]))

// La pointe de la flèche suit le premier tronçon à la sortie du carrefour.
function post(x,z,fork,...destinations) {
  const boards=destinations.map(door=>{
    const [tx,tz]=routes.get(door).get(fork).next
    const site=sites.find(s=>s.door===door)
    return {name:site===square?'La place':site.name,yaw:Math.atan2(fork[1]-tz,tx-fork[0])}
  })
  return {x,z,r:.68,boards}
}
export const posts=[
  post(-15,28.5,orchard,home,porch,square.door),
  post(-41.4,12,oak,porch,home,spring),
  post(-40,-27,pines,spring,shop,square.door),
  post(20.7,27.1,quay,market,cafe,tower),
  post(30,-9,mill,tower,market,cafe),
  post(7,-26,bend,tower,shop,market),
]

const trailRadius=1.65
function nearest(x,z,paths) {
  let best=Infinity, edge, point, remaining=Infinity
  const side=Math.sign(x-river(z))
  const crossing=onBridge(x,z)
  for (const segment of edges) {
    const {a,b,length,bridge}=segment
    if (paths && !bridge && (crossing || bank(a)!==side)) continue
    const dx=b[0]-a[0], dz=b[1]-a[1]
    let t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(length*length)))
    // Hors du pont, rejoindre une extrémité et jamais le milieu de la rambarde.
    if (paths && bridge && !crossing) t=side===bank(a)?0:1
    const px=a[0]+t*dx,pz=a[1]+t*dz
    const d=(px-x)**2+(pz-z)**2
    // Au croisement de deux sentiers, éviter de renvoyer le joueur vers la branche
    // qu'il vient de quitter quand il tourne avec les huit directions du clavier.
    if (paths && d<=trailRadius**2) {
      const cost=Math.min(paths.get(a).distance+t*length,paths.get(b).distance+(1-t)*length)
      if(cost>=remaining)continue
      remaining=cost
    }else if(d>=best)continue
    best=d
    edge=segment
    point=[px,pz]
  }
  return {edge,point,offset:Math.sqrt(best)}
}

export function pathDistance(x,z) {
  return nearest(x,z).offset
}

export function itinerary(x,z,site) {
  const paths=routes.get(site.door)
  const {edge:{a,b},point,offset}=nearest(x,z,paths)
  const cost=p=>distance(point,p)+paths.get(p).distance
  let node=cost(a)<cost(b)?a:b
  const length=offset+cost(node)
  const points=[[x,z],point]
  while(node){
    points.push(node)
    node=paths.get(node).next
  }
  return {points,length}
}

export function bearing(x,z,site) {
  const {points,length}=itinerary(x,z,site)
  const next=points.slice(1).find(p=>distance(points[0],p)>trailRadius) ?? site.door
  const bridge=bridges.find(b=>next[1]===b && Math.abs(next[0]-river(b))===8)
  const name=bridge ? (bridge>0?'Pont du sud':'Pont du nord') : site.name
  return {x:next[0],z:next[1],name,length}
}
