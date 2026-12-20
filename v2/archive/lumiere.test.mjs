import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import rig from './eclairage.json' with {type:'json'}
import {buildInterior} from './interiors.js'

test('le ciel Cycles est un panorama HDR complet et son rebond est plus chaud que le zénith',()=>{
 const hdr=readFileSync(new URL('./public/lumiere/vallee.hdr',import.meta.url))
 const head=hdr.subarray(0,512).toString('ascii')
 assert.match(head,/FORMAT=32-bit_rle_rgbe/)
 const [,h,w]=head.match(/-Y (\d+) \+X (\d+)/)
 assert.equal(Number(w),2*Number(h))
 assert.ok(rig.sol[0]>rig.sol[2]&&rig.ciel[2]>rig.sol[2])
 assert.ok(rig.reflets>=0&&rig.reflets<=1)
})

test('chaque scène Blender fournit des directions unitaires et un seul soleil portant ombre',()=>{
 for(const profile of [rig.studio,rig.vallee,rig.interieur,rig.cafe]){
  assert.deepEqual(Object.keys(profile).filter(key=>profile[key].ombre),['soleil'])
  assert.ok(profile.soleil.direction[1]>0)
  assert.ok(profile.contour.energie>0)
  for(const light of Object.values(profile)){
   assert.ok(Math.abs(Math.hypot(...light.direction)-1)<1e-5)
   assert.ok(light.couleur.every(x=>Number.isFinite(x)&&x>=0))
  }
 }
})

test('les six intérieurs reprennent le soleil exporté de Blender, avec la variante du café',()=>{
 for(const model of ['Market','Shop','Cafe','Porch','School','Home']){
  const {scene}=buildInterior(model)
  const lights=scene.children.filter(n=>n.isLight&&n.castShadow)
  assert.equal(lights.length,1)
  const expected=(model==='Cafe'?rig.cafe:rig.interieur).soleil
  const sun=lights[0]
  assert.deepEqual(sun.color.toArray(),expected.couleur)
  assert.equal(sun.intensity,expected.energie)
  sun.position.normalize().toArray().forEach((value,i)=>assert.ok(Math.abs(value-expected.direction[i])<1e-5))
 }
})
