import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Box3} from 'three'
import {looks} from './characters.js'
import {createTraveler} from './traveler.js'
import {character} from './habitants.js'

function check(root){
 root.updateMatrixWorld(true)
 const bounds=new Box3().setFromObject(root,true)
 assert.ok(bounds.min.y>-.12&&bounds.min.y<.12)
 assert.ok(bounds.max.y>1.64&&bounds.max.y<2.6)
 let count=0
 root.traverseVisible(node=>{
  if(!node.isMesh)return
  count++
  const {position,color}=node.geometry.attributes
  assert.equal(position.count,color.count)
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(color.array.every(Number.isFinite))
 })
 return count
}
test('les quatre voyageurs portent ensemble le panier et la gourde sans perdre leurs appuis',()=>{
 const hero=createTraveler()
 for(const i of looks.keys()){
  hero.select(i)
  hero.pose()
  const base=check(hero.root)
  hero.pose({water:'carrying',carrying:true})
  assert.equal(check(hero.root),base+2)
  hero.pose({walk:1,phase:2,jump:.75,speech:.7})
  hero.pose()
  assert.equal(check(hero.root),base)
 }
})
test('les habitants gardent leur silhouette en dialogue et au repos',()=>{
 for(const [who,maker,vendor] of [['abi'],['mbayo'],['alma'],['abi',true],['mbayo',false,true]]){
  const actor=character(new Group(),{who,maker,x:0},vendor)
  actor.pose(2,false,true,true)
  const base=check(actor.root)
  actor.pose(3,true,false,true,'cool')
  assert.equal(check(actor.root),base)
 }
})
