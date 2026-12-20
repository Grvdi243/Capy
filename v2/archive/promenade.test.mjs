import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bridges,river,onBridge,spawn} from './valley.js'
import {beside} from './promenade.js'

test('le faon reste sur chaque tablier, y compris au bord du pont',()=>{
 for(const b of bridges){
  for(const dz of [0,1.8,-1.8]){
   for(const direction of [1,-1]){
    const pos={x:river(b),z:b+dz}
    const spot=beside(pos,0,direction,[])
    assert.ok(onBridge(spot.x,spot.z))
   }
  }
 }
})

test('le faon change de côté devant un obstacle et laisse les passages étroits libres',()=>{
 const first=beside(spawn,0,-1,[])
 assert.equal(first.side,1)
 const right={...first,r:.55}
 const second=beside(spawn,0,-1,[right])
 assert.equal(second.side,-1)
 assert.equal(beside(spawn,0,-1,[right,{...second,r:.55}]),null)
})
