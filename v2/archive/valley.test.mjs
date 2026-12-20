import {test} from 'node:test'
import assert from 'node:assert/strict'
import {atDoor, bearing, bridges, floor, makerSpot, kiteStand, porchCorners, furnishings, itinerary, pathDistance, posts, river, sites, solidSites, spawn, square, terrain, trails, walkable, windmill} from './valley.js'

import {actors,cast,dialogue,stageObstacles,stages} from './conversations.js'

const obstacles=[makerSpot,kiteStand,...stageObstacles,...porchCorners,...solidSites,windmill,...posts,...furnishings]

test('le réseau relie le départ à toutes les portes sans entrer dans un obstacle', () => {
  const edges = new Map()
  function link(a,b) {
    if (!edges.has(a)) edges.set(a,new Set())
    edges.get(a).add(b)
  }
  for (const trail of trails) {
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1], b=trail[i]
      link(a,b)
      link(b,a)
      for(let j=0;j<=100;j++){
        const [x,z]=a.map((v,k)=>v+(b[k]-v)*j/100)
        assert.ok(walkable(x,z), 'sentier impraticable en '+[x,z])
        for (const obstacle of obstacles) {
          assert.ok(Math.hypot(x-obstacle.x,z-obstacle.z)>obstacle.r, 'collision en '+[x,z])
        }
      }
    }
  }
  const seen=new Set([trails[0][0]])
  for(const a of seen)for(const b of edges.get(a))seen.add(b)
  assert.ok(walkable(spawn.x,spawn.z))
  assert.ok([...seen].some(([x,z])=>x===spawn.x && z===spawn.z))
  for (const site of sites) {
    assert.ok(seen.has(site.door),site.name)
    assert.equal(floor(...site.door),terrain(site.x,site.z))
  }
})

test('les deux côtés de la table du café restent accessibles à pied',()=>{
  const cafe=sites.find(s=>s.model==='Cafe')
  const [x,z]=cafe.door,c=Math.cos(cafe.yaw),s=Math.sin(cafe.yaw)
  const local=(u,v)=>({x:x+c*u+s*v,z:z-s*u+c*v})
  for(const side of [-1,1]){
    assert.ok(atDoor(local(2.6*side,-2.05),cafe))
    assert.ok(!atDoor(local(4*side,-2.05),cafe))
  }
  assert.ok(!atDoor(local(0,2.6),cafe))
  assert.ok(!atDoor(local(0,-10),cafe))
  assert.ok(!atDoor({x:square.x-2.6,z:square.z},square))
  assert.ok(atDoor(makerSpot,square))
  for(const spot of [makerSpot,kiteStand]){
    assert.equal(floor(spot.x,spot.z),0)
    assert.ok(pathDistance(spot.x,spot.z)>spot.r+1.5)
    assert.ok(furnishings.every(p=>Math.hypot(p.x-spot.x,p.z-spot.z)>p.r+spot.r))
  }
})

test('les six bâtiments agrandis laissent les parvis et les chemins dégagés',()=>{
  const buildings=solidSites.filter(s=>s.model!=='Fountain')
  assert.equal(buildings.length,6)
  for(const site of buildings){
    const {x,z,door,yaw}=site
    assert.ok(Math.abs(Math.hypot(door[0]-x,door[1]-z)-10)<1e-6,site.name)
    assert.ok(pathDistance(x,z)>site.r+1.6,site.name)
    for(const u of [-6,6])for(const v of [-4.8,4.8]){
      const a=x+Math.cos(yaw)*u+Math.sin(yaw)*v
      const b=z-Math.sin(yaw)*u+Math.cos(yaw)*v
      assert.equal(terrain(a,b),floor(...door),site.name)
      assert.ok(walkable(a,b),site.name)
    }
  }
  for(const p of [...porchCorners,...stageObstacles])assert.ok(pathDistance(p.x,p.z)>p.r)
})

test('la rivière se traverse seulement sur les deux ponts, garde-corps compris', () => {
  for(let z=-54;z<=54;z++){
    assert.equal(walkable(river(z),z),bridges.some(b=>Math.abs(b-z)<=1.85))
  }
  for(const b of bridges){
    for(let dx=-8;dx<=8;dx+=.2)assert.ok(walkable(river(b)+dx,b))
    assert.ok(!walkable(river(b)+6.4,b+2.2))
    assert.ok(!walkable(river(b)-6.4,b-2.2))
  }
})

test('la boussole guide vers la sortie du pont avant de viser le bâtiment', () => {
  for (const z of bridges) {
    for (const side of [-1,1]) {
      const target = sites.find(s=>Math.sign(s.x)===side && Math.sign(s.z)===Math.sign(z))
      const x=river(z)
      assert.equal(bearing(x-side*14,z,target).x,x-side*8)
      assert.equal(bearing(x-side*8,z,target).x,x+side*8)
      assert.equal(bearing(x+side*4,z,target).x,x+side*8)
      assert.equal(bearing(x+side*8,z,target).name,target.name)
    }
  }
})

test('suivre la flèche depuis le départ et entre les huit lieux mène à chaque arrivée', () => {
  const starts=[[spawn.x,spawn.z],...sites.map(s=>s.door)]
  for(const site of sites)for(const start of starts){
    let [x,z]=start
    const goal=site.door
    const route=itinerary(x,z,site)
    assert.deepEqual(route.points.at(-1),goal)
    const step=.25
    let walked=0
    while(Math.hypot(goal[0]-x,goal[1]-z)>=2.5){
      const {x:tx,z:tz}=bearing(x,z,site)
      const ratio=step/Math.hypot(tx-x,tz-z)
      x+=(tx-x)*ratio
      z+=(tz-z)*ratio
      walked+=step
      assert.ok(walked<=route.length+1, 'boucle vers '+site.name)
      assert.ok(walkable(x,z), 'sortie du terrain vers '+site.name)
      assert.ok(obstacles.every(p=>Math.hypot(x-p.x,z-p.z)>p.r))
    }
  }
})

test('la place se traverse librement et ses bancs laissent le chemin dégagé', () => {
  assert.equal(sites.at(-1),square)
  assert.equal(solidSites.includes(square),false)
  assert.equal(trails.filter(line=>line.includes(square.door)).length,1)
  for(const p of furnishings){
    assert.ok(walkable(p.x,p.z))
    assert.ok(pathDistance(p.x,p.z)>p.r+1.6)
    assert.ok(Math.hypot(p.x-square.x,p.z-square.z)>p.r+3)
  }
})

test('au clavier, le guidage vers la place sort du virage du verger sans demi-tour', () => {
  for(const step of [.1,.16,.22,.33]){
    let {x,z}=spawn
    for(let d=0;d<42 && Math.hypot(x-square.x,z-square.z)>=2.5;d+=step){
      const aim=bearing(x,z,square)
      const angle=Math.round(Math.atan2(aim.z-z,aim.x-x)*4/Math.PI)*Math.PI/4
      x+=step*Math.cos(angle)
      z+=step*Math.sin(angle)
      assert.ok(walkable(x,z))
      assert.ok(obstacles.every(p=>Math.hypot(x-p.x,z-p.z)>p.r))
    }
    assert.ok(Math.hypot(x-square.x,z-square.z)<2.5, 'pas de '+step+' m')
  }
})

test('les poteaux restent sur les bas-côtés et indiquent des lieux différents', () => {
  for(const post of posts){
    assert.ok(pathDistance(post.x,post.z)>1.65+post.r)
    assert.equal(new Set(post.boards.map(b=>b.name)).size,post.boards.length)
    assert.ok(post.boards.every(b=>Number.isFinite(b.yaw)))
  }
})

test('les conversations sont relues et chaque voix a un personnage sur place',()=>{
  assert.deepEqual(stages.map(s=>s.model),['Porch','Market','Cafe'])
  for(const site of stages){
    const {where,lines}=dialogue(site)
    assert.ok(where && lines.length)
    assert.deepEqual(new Set(lines.map(l=>l.who)),new Set(actors.map(a=>a.who)))
    for(const line of lines)assert.ok(cast[line.who] && line.t && line.id)
  }
})
