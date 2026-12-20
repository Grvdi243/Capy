import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindAction,bindGesture} from './controls.js'

function pad(){
 const classes=new Set()
 let capture
 return {
  classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)},
  setPointerCapture:id=>{capture=id},
  hasPointerCapture:id=>id===capture,
  releasePointerCapture:()=>{capture=null},
  emit(type,pointerId,clientX=0){
   this['onpointer'+type]({pointerId,clientX,clientY:0,button:0,preventDefault(){}})
  }
 }
}

test('trois doigts peuvent avancer, courir et sauter avant tout relâchement',()=>{
 const stick=pad(),run=pad(),jump=pad()
 let walking=false,running=false,jumps=0
 bindGesture(stick,{press:()=>{walking=true},release:()=>{walking=false}})
 bindAction(run,()=>{running=!running})
 bindAction(jump,()=>{jumps++})
 stick.emit('down',1)
 run.emit('down',2)
 jump.emit('down',3)
 assert.deepEqual([walking,running,jumps],[true,true,1])
 run.emit('up',2)
 run.onclick({detail:1})
 jump.emit('up',3)
 jump.onclick({detail:1})
 assert.deepEqual([walking,running,jumps],[true,true,1])
 stick.emit('up',1)
 assert.equal(walking,false)
 run.onclick({detail:0})
 assert.equal(running,false)
})

test('la perte de capture, une annulation et la pause libèrent le pointeur une seule fois',()=>{
 const stick=pad()
 let stops=0
 const cancel=bindGesture(stick,{release:()=>{stops++}})
 stick.emit('down',1)
 stick.emit('cancel',2)
 assert.equal(stops,0)
 stick.emit('cancel',1)
 stick.onlostpointercapture({pointerId:1})
 stick.emit('down',2)
 stick.onlostpointercapture({pointerId:2})
 stick.emit('down',3)
 cancel()
 cancel()
 assert.equal(stops,3)
})

test('un geste de caméra aller-retour ou un second doigt ne déclenche pas la marche',()=>{
 const canvas=pad()
 const taps=[],moves=[]
 bindGesture(canvas,{move:(_,dx)=>moves.push(dx),tap:e=>taps.push(e.pointerId)})
 canvas.emit('down',1)
 canvas.emit('down',2)
 canvas.emit('move',1,20)
 canvas.emit('up',2)
 canvas.emit('move',1,0)
 canvas.emit('up',1)
 canvas.emit('down',3)
 canvas.emit('up',3,2)
 assert.deepEqual(moves,[20,-20])
 assert.deepEqual(taps,[3])
})
