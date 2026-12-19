import {lines} from '../fr.js'
import {looks,personal,recordingId} from '../characters.js'

const tracks=Object.values(lines).flatMap(line=>personal(line)
 ?looks.map(({id},index)=>({...line,id:recordingId(line,index),profile:id}))
 :[{...line,profile:line.who}])
console.log(JSON.stringify(tracks))
