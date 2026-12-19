import {lines} from '../fr.js'
import {looks,personal,recordingId,forLook} from '../characters.js'

export const tracksFor=script=>Object.values(script).flatMap(line=>personal(line)
 ?looks.map(({id},index)=>({...forLook(line,index),id:recordingId(line,index),profile:id}))
 :[{...line,profile:line.who}])
if(import.meta.main)console.log(JSON.stringify(tracksFor(lines)))
