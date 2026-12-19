// Coordonnées en mètres. Le plan, les sentiers et les collisions utilisent le même terrain.
export const limits = { x: 78, z: 54 }
export const bridges = [24, -24]
export const river = z => 9 * Math.sin(z * Math.PI / 48)
export const spawn = { x: -5, z: 24, yaw: -Math.PI / 2 }
export const windmill = { x:34, z:-12, r:3.85 }

function landmark(model, name, x, z, degrees, description, scene) {
  const yaw = degrees * Math.PI / 180
  const gap = model === 'Fountain' ? 3.8 : 5
  const door = [x + gap * Math.sin(yaw), z + gap * Math.cos(yaw)]
  return { model, name, x, z, yaw, door, description, scene, r:model==='Fountain'?2.35:4.15 }
}

// Les noms décrivent le paysage. Les dialogues sont des extraits de démonstration.
export const sites = [
  landmark('Home', 'Le verger', -25, 39, 141, 'La petite maison aux volets verts, au bout du chemin des pommiers.'),
  landmark('Porch', 'La treille', -57, 8, 73, 'Une galerie de bois au pied de la colline fleurie.', 'lin-saludos'),
  landmark('Market', 'Les halles', 32, 17, -48, 'Les stores rayés se voient depuis le pont du sud.', 'lin-preguntas'),
  landmark('Shop', 'Les bruyères', -34, -35, 18, 'Le toit prune se cache entre les grands pins.'),
  landmark('Cafe', 'Les terrasses', 64, 39, -123, 'La dernière maison du coteau, au-dessus des prés.', 'lin-linga'),
  landmark('School', 'Le beffroi', 57, -38, -30, 'L’horloge domine la vallée depuis la rive est.'),
  landmark('Fountain', 'La source', -67, -39, 45, 'Une sculpture de bronze dans une clairière à l’écart du village.')
]
const [home, porch, market, shop, cafe, tower, spring] = sites.map(s => s.door)
const orchard = [-17, 26], oak = [-45, 12], pines = [-38, -24]
const quay = [23, 24], mill = [28, -7], bend = [8, -23]
export const trails = [
  [home, [-19,31], orchard, [-9,24], [spawn.x,spawn.z], [1,24], [17,24], quay, market],
  [orchard, [-26,21], [-36,22], oak, porch],
  [oak, [-42,4], [-45,-7], [-44,-16], pines, shop],
  [pines, [-49,-27], [-57,-35], spring],
  [pines, [-29,-22], [-19,-24], [1,-24], bend, [18,-15], mill],
  [mill, [24,3], [23,14], quay],
  [bend, [19,-30], [31,-29], [42,-35], tower],
  [mill, [37,-5], [43,-12], [46,-25], tower],
  [quay, [35,27], [42,33], [51,34], cafe],
  [cafe, [57,26], [49,15], [47,4], [37,-2], mill],
  [orchard, [-11,16], [-14,3], [-25,-6], [-29,-17], pines]
]

const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2*t)
function slope(x,z) {
  return smooth((Math.abs(x)-18)/52) *
    (5.5 - z*.055 + 1.65*Math.cos(z*.13) + 1.1*Math.sin(x*.23))
}
export function terrain(x,z) {
  const bank = Math.abs(x-river(z))
  if (bank < 6) return -1.6 * smooth((6-bank)/2.4)
  const base = slope(x,z)
  for (const site of sites) {
    const d2 = (site.x-x)**2 + (site.z-z)**2
    if (d2 < 144) {
      const h = slope(site.x, site.z)
      return h + (base-h)*smooth((Math.sqrt(d2)-6)/6)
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

// Une direction à vol d’oiseau vers un pont peut envoyer le joueur contre sa rambarde.
// Viser d’abord l’entrée, puis la sortie, même après avoir dépassé le milieu du tablier.
export function bearing(x,z,site) {
  const [tx,tz]=site.door
  const side=Math.sign(tx-river(tz))
  const crossing=onBridge(x,z)
  if (!crossing && side*(x-river(z))>0) return {x:tx,z:tz,name:site.name}
  const cost=b=>Math.hypot(x-river(b),z-b)+Math.hypot(tx-river(b),tz-b)
  const b=crossing ? bridges.find(p=>Math.abs(p-z)<=1.85)
    : cost(bridges[0])<cost(bridges[1]) ? bridges[0] : bridges[1]
  const aligned=crossing || (Math.abs(z-b)<1.2 && Math.abs(x-river(b))<10)
  return {x:river(b)+(aligned?8:-8)*side,z:b,name:b>0?'Pont du sud':'Pont du nord'}
}

export function pathDistance(x,z) {
  let best = Infinity
  for (const trail of trails) {
    for (let i=1;i<trail.length;i++) {
      const [a,b] = trail[i-1], dx = trail[i][0]-a, dz = trail[i][1]-b
      const t = Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      best = Math.min(best,(x-a-t*dx)**2 + (z-b-t*dz)**2)
    }
  }
  return Math.sqrt(best)
}
