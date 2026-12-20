// Outil Node hors du jeu. Sans --render, aucun accès au compte.
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {parseArgs,parseEnv} from 'node:util'
import {tracksFor} from './lines.mjs'
import {lines as french} from '../fr.js'
import {lines as spanish} from '../es.js'

const frenchCast={
 neo:'YwEKgPNrswweXodAZi29',    // Jérôme
 iris:'2mKBTbY0l488i1XZBHuM',   // Sandra Madie
 yara:'FGY2WhTYpPnrIDTdsKH5',   // Laura
 malo:'LyP5UoOYPUqzd2tEP5jc',   // Steve
 abi:'XTAYpp1U7l1afYLNuHII',    // Merveille · Abi
 mbayo:'W7cPrdsmulsYkUzeQZYe',  // Junior · Mbayo
 seller:'W7gPf09CF58wFFfr22VS', // Christian
 lina:'cgSgspJ2msm6clMCkdW9',   // Jessica
 alma:'EXAVITQu4vr4xnSDxMaL'    // Sarah
}
const spanishCast={
 neo:'DZksvRcjbVkbnIwYVMEQ',    // Esaú
 iris:'vd5eFrNnNg7NspuqnpfP',   // Andrea
 yara:'A9OFofjAh6JEy1MNk5Mz',   // Paulina
 malo:'pUMGuUt2CdIr0gdKAupW',   // Fausto
 abi:frenchCast.abi,mbayo:frenchCast.mbayo,
 seller:'VruOb5dShCEHVlBLW07h', // Joshua
 lina:'XrExE9yKIg1WjnnlVkGX',   // Matilda
 alma:frenchCast.alma
}
const {values:args}=parseArgs({options:{
 es:{type:'boolean'},
 render:{type:'boolean'},limit:{type:'string'},preview:{type:'boolean'},install:{type:'boolean'}
}})
const cast=args.es?spanishCast:frenchCast
const tracks=args.es?tracksFor(spanish).filter(t=>t.lang==='es'):tracksFor(french)
const studio=new URL(args.es?'../voix-test/es/':'../voix-test/',import.meta.url)
const records=new URL('prises.json',studio)
const cache=existsSync(records)?JSON.parse(readFileSync(records,'utf8')):{}
const samples=args.es?['introduce','hello','market','welcome','meet','schoolWelcome']:['introduce']
const jobs=tracks.filter(t=>!args.preview||samples.includes(t.id.split('-')[0])).map(({id,profile,t})=>{
 if(!cast[profile]||!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Piste inconnue '+id)
 const voice=cast[profile]
 const body={model_id:'eleven_multilingual_v2',text:t,voice_settings:{
  stability:profile==='alma'?0.65:0.5,similarity_boost:0.75,speed:id==='slowly'?0.74:profile==='alma'?0.94:1
 }}
 // Donner la langue de la conversation au modèle, même sur un seul mot.
 if(args.es)body.previous_text='¿Qué tal? Estamos en el pueblo, al lado del puente.'
 else if(t.length<22)body.previous_text=profile==='abi'||profile==='mbayo'
  ?'On se retrouve au village ?':'Je viens de traverser le pont.'
 const file=new URL(id+'.wav',studio)
 const signature=JSON.stringify([voice,body])
 return {id,voice,body,file,signature}
})
const pending=jobs.filter(j=>cache[j.id]!==j.signature||!existsSync(j.file))
const cost=pending.reduce((n,j)=>n+j.body.text.length,0)
console.log(pending.length+' prises manquantes sur '+jobs.length+', '+cost+' caractères')

function check(wav,id){
 const start=wav.indexOf('data')+8
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE'||start<44||
    wav.readUInt16LE(20)!==1||wav.readUInt16LE(22)!==1||wav.readUInt16LE(34)!==16||
    wav.readUInt32LE(24)!==24000||wav.length<start+7200)throw Error('WAV invalide '+id)
 let peak=0
 for(let i=start;i+1<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)))
 if(peak<250)throw Error('Piste silencieuse '+id)
 return start
}
// Même niveau de parole pour les neuf rôles. Mesurer les blocs audibles
// de 20 ms sans compter les pauses et arrondir les crêtes au-delà de 75 %.
function mix(file,id){
 const wav=readFileSync(file)
 const start=check(wav,id)
 let power=0,samples=0
 for(let offset=start;offset<wav.length;offset+=960){
  const end=Math.min(wav.length,offset+960)
  let energy=0
  for(let i=offset;i<end;i+=2)energy+=(wav.readInt16LE(i)/32768)**2
  const count=(end-offset)/2
  if(energy/count>0.000063){power+=energy;samples+=count}
 }
 if(!samples)throw Error('Niveau trop faible '+id)
 const gain=Math.min(5,0.1/Math.sqrt(power/samples))
 for(let i=start;i<wav.length;i+=2){
  const x=wav.readInt16LE(i)*gain/32768
  const y=Math.abs(x)<=0.75?x:Math.sign(x)*(0.75+0.2*Math.tanh((Math.abs(x)-0.75)/0.2))
  wav.writeInt16LE(Math.round(y*32768),i)
 }
 return wav
}
async function generate(){
 const limit=Number(args.limit)
 if(!Number.isSafeInteger(limit)||limit<cost)throw Error('Préciser --limit avec le plafond de caractères autorisé')
 const key=process.env.ELEVENLABS_API_KEY||parseEnv(readFileSync(new URL('../../.env',import.meta.url),'utf8')).ELEVENLABS_API_KEY
 if(!key)throw Error('Clé ElevenLabs absente')
 async function call(path,body){
  const res=await fetch('https://api.elevenlabs.io/'+path,{
   method:body?'POST':'GET',headers:{'xi-api-key':key,'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(60000)
  })
  if(!res.ok){
   const data=await res.json().catch(()=>({}))
   throw Error('ElevenLabs HTTP '+res.status+' '+(data.detail?.status??''))
  }
  return res
 }
 async function balance(){
  const sub=await (await call('v1/user/subscription')).json()
  if(sub.status!=='active'||!Number.isFinite(sub.character_limit-sub.character_count))throw Error('Abonnement à vérifier')
  return sub.character_limit-sub.character_count
 }
 const before=await balance()
 if(before<cost*2)throw Error('Crédits inclus insuffisants pour la marge de sécurité')
 mkdirSync(studio,{recursive:true})
 let count=0,stopped=false
 async function run(){
  while(pending.length&&!stopped){
   const {id,voice,body,file,signature}=pending.shift()
   try{
    const res=await call('v1/text-to-speech/'+voice+'?output_format=wav_24000',body)
    const wav=Buffer.from(await res.arrayBuffer())
    check(wav,id)
    writeFileSync(file,wav)
    cache[id]=signature
    const tmp=new URL('prises.tmp',studio)
    writeFileSync(tmp,JSON.stringify(cache))
    renameSync(tmp,records)
    if(++count%10===0||count<=4)console.log(count,id,(wav.length/48000).toFixed(2)+' s')
   }catch(error){
    stopped=true
    throw Error(id+' · '+error.message)
   }
  }
 }
 const results=await Promise.allSettled([run(),run(),run()])
 console.log('Variation du solde pendant les prises',before-await balance())
 const error=results.find(r=>r.status==='rejected')
 if(error)throw error.reason
}

if(args.render&&pending.length)await generate()
if(args.install){
 if(args.render||args.preview||pending.length)throw Error('Vérifier toutes les prises avant installation')
 const ready=jobs.map(({file,id})=>({id,wav:mix(file,id)}))
 const output=new URL(args.es?'../public/voix-es/':'../public/voix-fr/',import.meta.url)
 mkdirSync(output,{recursive:true})
 for(const {id,wav} of ready)writeFileSync(new URL(id+'.wav',output),wav)
 console.log(jobs.length+' pistes installées')
}
