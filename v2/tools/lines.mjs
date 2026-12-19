import {lines} from '../fr.js'
import {looks,personal,recordingId} from '../characters.js'

export const tracks=Object.values(lines).flatMap(line=>personal(line)
 ?looks.map(({id},index)=>({...line,id:recordingId(line,index),profile:id}))
 :[{...line,profile:line.who}])
if(import.meta.main)console.log(JSON.stringify(tracks))
