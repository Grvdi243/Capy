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
test('la faune se tient à l’écart des chemins, les compagnons restent dans la galerie',()=>{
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
