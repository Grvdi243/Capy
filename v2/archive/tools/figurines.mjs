// Copie de travail pour Blender. Les modèles du jeu restent les originaux.
import {writeFile} from 'node:fs/promises'
import {Group,Scene} from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {looks} from '../characters.js'
import {createTraveler} from '../traveler.js'
import {character} from '../habitants.js'
import {createCreature} from '../creatures.js'

// L'export binaire de Three utilise la lecture asynchrone du navigateur.
globalThis.FileReader ??= class {
 async readAsArrayBuffer(blob){
  this.result=await blob.arrayBuffer()
  this.onloadend()
 }
}
const scene=new Scene()
function place(root,name,x,y){
 root.name=name
 root.position.set(x,y,0)
 root.rotation.y=0
 root.traverse(node=>{
  // Le grain textile est une texture calculée pour WebGL.
  if(node.material)node.material.map=null
 })
 scene.add(root)
}
for(const [i,look] of looks.entries()){
 const hero=createTraveler()
 hero.select(i)
 place(hero.root,look.name,1.65*(i-1.5),4.22)
}
for(const [i,[name,who]] of [['Merveille','abi'],['Junior','mbayo'],['Alma','alma'],['Lina','abi'],['Vendeur','mbayo']].entries()){
 const person=character(new Group(),{who,maker:i===3,x:0},i===4)
 person.pose(0,false,true,true)
 place(person.root,name,1.65*(i-2),1.72)
}
for(const [i,id] of ['faon','loutre','chouette','faon','tortue','oiseau','capybara','oiseau'].entries()){
 const variant=Number(i===3||i===7)
 const figure=createCreature(id,variant)
 figure.pose(0,true,0,0,0)
 place(figure.root,id+(variant?' doré':''),2*(i%4-1.5),i<4?0:-1.6)
}
const asset=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true})
await writeFile(process.argv[2],new Uint8Array(asset))
