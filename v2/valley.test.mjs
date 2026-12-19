import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bearing, bridges, floor, itinerary, pathDistance, posts, river, sites, spawn, terrain, trails, walkable, windmill} from './valley.js'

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
        for (const obstacle of [...sites,windmill]) {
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

test('suivre la flèche depuis le départ et entre les sept lieux mène à chaque porte', () => {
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
      assert.ok([windmill,...sites,...posts].every(p=>Math.hypot(x-p.x,z-p.z)>p.r))
    }
  }
})

test('les poteaux restent sur les bas-côtés et indiquent des lieux différents', () => {
  for(const post of posts){
    assert.ok(pathDistance(post.x,post.z)>1.65+post.r)
    assert.equal(new Set(post.boards.map(b=>b.name)).size,post.boards.length)
    assert.ok(post.boards.every(b=>Number.isFinite(b.yaw)))
  }
})
