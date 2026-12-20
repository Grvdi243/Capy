// Depuis la racine, après l'export Blender : node v2/tools/alleger_modeles.mjs neo
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,KHRMeshQuantization} from '@gltf-transform/extensions'
import {dedup,prune,quantize,resample,textureCompress,weld} from '@gltf-transform/functions'
import sharp from 'sharp'

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
const actions=['idle','run','talk','walk','wave']

function animationNames(root){
 for(const clip of root.listAnimations()){
  // Selon le mode d'export, Blender peut écrire « Armature|walk.001 ».
  const name=clip.getName().toLowerCase().split('|').at(-1).replace(/\.\d{3}$/,'')
  clip.setName(name)
 }
 assert.deepEqual(root.listAnimations().map(a=>a.getName()).sort(),actions,
  'Les cinq animations du personnage sont requises, chacune une seule fois.')
}

function skeleton(root){
 // Plusieurs pièces de vêtement peuvent partager la même armature après dedup().
 const joints=root.listNodes().filter(n=>n.getSkin()).map(n=>n.getSkin().listJoints().map(bone=>bone.getName()))
 assert.ok(joints[0]?.length,'Squelette absent')
 const clips=root.listAnimations().map(clip=>{
  const channels=clip.listChannels()
  assert.ok(channels.length,'Animation vide '+clip.getName())
  return [clip.getName(),channels.map(channel=>[
   channel.getTargetNode().getName(),channel.getTargetPath(),
   channel.getSampler().getInput().getArray().at(-1)
  ])]
 })
 return {joints,clips}
}

export async function alleger(raw){
 const doc=await io.readBinary(raw)
 const root=doc.getRoot()
 animationNames(root)
 const before=skeleton(root)
 // Ne fusionner que les sommets strictement identiques, y compris poids et UV.
 await doc.transform(
  weld(),resample({tolerance:0}),
  quantize({pattern:/^(NORMAL|TEXCOORD_0|WEIGHTS_0)$/,quantizeNormal:12,
   quantizeTexcoord:16,quantizeWeight:8,cleanup:false}),dedup(),
  prune({keepLeaves:true,keepSolidTextures:true})
 )
 // Les positions restent flottantes. Les normales entières ont néanmoins
 // besoin de cette extension pour les lecteurs glTF en dehors du jeu.
 if(root.listMeshes().some(m=>m.listPrimitives().some(p=>
  p.getAttribute('NORMAL')?.getArray() instanceof Int16Array))){
  doc.createExtension(KHRMeshQuantization).setRequired(true)
 }
 assert.equal(root.listTextures().length,1,'Une seule texture cuite par personnage')
 const [atlas]=root.listTextures()
 const original=atlas.getImage(),mime=atlas.getMimeType()
 let glb
 for(const quality of [90,85,80]){
  // Repartir du fichier source à chaque essai pour éviter une double compression.
  atlas.setImage(original).setMimeType(mime)
  await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality,effort:100}))
  glb=await io.writeBinary(doc)
  if(glb.length<=700000)break
 }
 // Relire avant de remplacer le fichier du jeu et vérifier les pistes et leur durée.
 const result=(await io.readBinary(glb)).getRoot()
 assert.deepEqual(skeleton(result),before)
 const [texture]=result.listTextures()
 assert.equal(texture.getMimeType(),'image/webp')
 assert.deepEqual(texture.getSize(),[1024,1024])
 return glb
}

if(import.meta.main){
 const name=process.argv[2]
 if(!name||!/^[a-z][a-z0-9-]*$/.test(name))throw new Error('Usage : node v2/tools/alleger_modeles.mjs neo')
 const base=join(import.meta.dirname,'..')
 const dest=join(base,'public','modeles')
 const raw=await readFile(join(base,'Desgin','glb-bruts',name+'.glb'))
 const glb=await alleger(raw)
 await mkdir(dest,{recursive:true})
 await writeFile(join(dest,name+'.glb'),glb)
 console.log(name+'.glb',raw.length,'→',glb.length,'octets')
 if(glb.length>700000)console.warn('Cible de 700 ko dépassée. Vérifier les coutures UV dans Blender.')
}
