// L’ordre correspond au champ look des sauvegardes. Ajouter les nouveaux visages à la fin.
export const looks=[
 {id:'neo',name:'Néo',voice:'Voix masculine',
  skin:0x88442d,hair:0x281e26,coat:0xf69a21,scarf:0x147572,pants:0x354259,bag:0x206865},
 {id:'iris',name:'Iris',voice:'Voix féminine',
  skin:0xf2af82,hair:0xa34224,coat:0x1b9991,scarf:0xfab738,pants:0x443446,bag:0xb1492e},
 {id:'yara',name:'Yara',voice:'Voix féminine',
  skin:0xc97948,hair:0x492426,coat:0x803e70,scarf:0xff9d31,pants:0x263e48,bag:0xb85428},
 {id:'malo',name:'Malo',voice:'Voix masculine',
  skin:0xd9a071,hair:0x30202a,coat:0x31538a,scarf:0xd84427,pants:0x40434b,bag:0x8e4721}
]

export const personal=line=>line.who==='player'||line.who==='narrator'

export function recordingId(line,look){
 if(!personal(line))return line.id
 const {id}=looks[look]??looks[0]
 // Iris conserve les pistes de la première version française.
 return id==='iris'?line.id:line.id+'-'+id
}

// Iris est l’exemple du manuscrit. À l’écran comme à l’enregistrement,
// la présentation emploie le prénom du personnage qui parle.
export function forLook(line,look){
 if(line.id!=='myName')return line
 const {name}=looks[look]??looks[0]
 const t=line.t.replace('Iris',name)
 return line.fr?{...line,t,fr:line.fr.replace('Iris',name)}:{...line,t}
}
