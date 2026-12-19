import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {createCreature} from './creatures.js'
import {wildlife} from './faune.js'
import {pathDistance,sites,atDoor} from './valley.js'

function poseOf(root){
 root.updateMatrixWorld(true)
 const pose=[]
 root.traverse(o=>pose.push(...o.matrixWorld.elements))
 assert.ok(pose.every(Number.isFinite))
 return pose
}
test('les six créatures reprennent leur pose de repos en mouvement réduit',()=>{
 for(const id of ['faon','loutre','chouette','tortue','capybara','oiseau']){
  const {root,pose}=createCreature(id)
  pose(0,true)
  const still=poseOf(root)
  pose(1,false,1)
  assert.notDeepEqual(poseOf(root),still)
  pose(5,true,1)
  assert.deepEqual(poseOf(root),still)
 }
})
test('le faon fauve alterne les appuis par diagonale et retrouve son repos',()=>{
 const {root,pose}=createCreature('faon',1)
 const still=poseOf(root)
 const head=root.getObjectByName('tête').geometry
 assert.notEqual(head,createCreature('faon').root.getObjectByName('tête').geometry)
 assert.equal(head,createCreature('faon',1).root.getObjectByName('tête').geometry)
 const legs=root.children[0].children.filter(item=>item.name.startsWith('patte'))
 assert.equal(legs.length,4)
 for(const phase of [0,Math.PI]){
  pose(1,false,1,phase)
  for(const leg of legs){
   const raised=leg.position.x*leg.position.z*Math.cos(phase)<0
   assert.equal(leg.position.y>365,raised)
  }
 }
 pose(2,true,1,Math.PI/2)
 assert.deepEqual(poseOf(root),still)
})
test('au repos le faon fauve regarde vers le joueur des deux côtés du sentier',()=>{
 const {root,pose}=createCreature('faon',1)
 const head=root.getObjectByName('tête')
 for(const side of [-1,1]){
  pose(0,true,0,0,side)
  assert.equal(Math.sign(head.rotation.y),side)
  const rest=poseOf(root)
  pose(11,true,1,1,side)
  assert.deepEqual(poseOf(root),rest)
  pose(0,false,1,0,side)
  assert.equal(Math.abs(head.rotation.y),0)
 }
})
test('la faune libre se tient à l’écart des chemins et exclut le compagnon du joueur',()=>{
 const scene=new Group(),update=wildlife(scene)
 assert.deepEqual(new Set(scene.children.map(o=>o.name)),new Set(['tortue','capybara','oiseau']))
 for(const animal of scene.children){
  const {x,z}=animal.position
  for(let i=0;i<32;i++){
   update(i,.05,{x,z},false)
   const pos=animal.position
   assert.ok(pathDistance(pos.x,pos.z)>1.9,animal.name)
   assert.ok(sites.every(site=>!atDoor(pos,site)))
  }
 }
})
