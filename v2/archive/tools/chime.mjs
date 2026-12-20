import {writeFileSync} from 'node:fs'

// Deux coups d'une petite cloche de porte, avec des partiels inharmoniques.
const rate=16000
const samples=rate*3
const wav=Buffer.alloc(44+2*samples)
wav.write('RIFF')
wav.writeUInt32LE(wav.length-8,4)
wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16)
wav.writeUInt16LE(1,20)
wav.writeUInt16LE(1,22)
wav.writeUInt32LE(rate,24)
wav.writeUInt32LE(rate*2,28)
wav.writeUInt16LE(2,32)
wav.writeUInt16LE(16,34)
wav.write('data',36)
wav.writeUInt32LE(samples*2,40)
function strike(t){
 if(t<=0)return 0
 const partial=(hz,decay)=>Math.sin(2*Math.PI*hz*t)*Math.exp(-t*decay)
 return Math.min(t*250,1)*(partial(843,2.4)+.48*partial(1259,3.8)+.24*partial(2051,6)+.14*partial(3375,16))
}
for(let n=0;n<samples;n++){
 const t=n/rate
 wav.writeInt16LE(Math.round(11900*(strike(t)+.73*strike(t-.31))),44+n*2)
}
writeFileSync(new URL('../public/voix-fr/chime.wav',import.meta.url),wav)
